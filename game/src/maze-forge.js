// Maze forging: a seeded recursive-backtracker maze, dressed with shards,
// thorns, moss and portals, then proven solvable by a gravity solver.
// The solver's shortest rotation count becomes the level's par, so every
// par in the game is a number a perfect player can actually hit.
import { slideOrb, DIRS } from "./gravity.js";

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// walls[y][x] is a bitmask of closed sides: 1=N 2=E 4=S 8=W
export function carveMaze(size, rand) {
  const walls = Array.from({ length: size }, () => new Array(size).fill(15));
  const seen = Array.from({ length: size }, () => new Array(size).fill(false));
  const stack = [[0, 0]];
  seen[0][0] = true;
  const sides = [
    { dx: 0, dy: -1, bit: 1, opp: 4 }, { dx: 1, dy: 0, bit: 2, opp: 8 },
    { dx: 0, dy: 1, bit: 4, opp: 1 }, { dx: -1, dy: 0, bit: 8, opp: 2 },
  ];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const open = sides.filter(s => {
      const nx = x + s.dx, ny = y + s.dy;
      return nx >= 0 && ny >= 0 && nx < size && ny < size && !seen[ny][nx];
    });
    if (!open.length) { stack.pop(); continue; }
    const s = open[Math.floor(rand() * open.length)];
    const nx = x + s.dx, ny = y + s.dy;
    walls[y][x] &= ~s.bit;
    walls[ny][nx] &= ~s.opp;
    seen[ny][nx] = true;
    stack.push([nx, ny]);
  }
  // Knock out a few extra walls so gravity has loops to overshoot into,
  // instead of one forced corridor. More loops in bigger mazes.
  const loops = Math.floor(size * 2.4);
  for (let i = 0; i < loops; i++) {
    const x = 1 + Math.floor(rand() * (size - 2));
    const y = 1 + Math.floor(rand() * (size - 2));
    const s = sides[Math.floor(rand() * 4)];
    const nx = x + s.dx, ny = y + s.dy;
    if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
    walls[y][x] &= ~s.bit;
    walls[ny][nx] &= ~s.opp;
  }
  return walls;
}

function cellKey(x, y) { return x + "," + y; }

// Breadth-first search over (resting cell, gravity direction). One move is
// one 90-degree rotation, after which the orb slides to its next rest.
export function solveMaze(maze) {
  const start = { x: maze.start.x, y: maze.start.y, dir: 2 }; // gravity starts DOWN
  const seen = new Map([[cellKey(start.x, start.y) + ":" + start.dir, null]]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    for (const turn of [-1, 1]) {
      const dir = (cur.dir + turn + 4) % 4;
      const slide = slideOrb(maze, cur.x, cur.y, dir);
      if (slide.fell) continue;
      const id = cellKey(slide.x, slide.y) + ":" + dir;
      if (seen.has(id)) continue;
      seen.set(id, { from: cellKey(cur.x, cur.y) + ":" + cur.dir, turn, dir, x: slide.x, y: slide.y, path: slide.path });
      if (slide.won) {
        const moves = [];
        let node = seen.get(id);
        while (node) { moves.unshift(node); node = seen.get(node.from); }
        return { par: moves.length, moves };
      }
      queue.push({ x: slide.x, y: slide.y, dir });
    }
  }
  return null;
}

function deadEnds(maze) {
  const out = [];
  for (let y = 0; y < maze.size; y++) for (let x = 0; x < maze.size; x++) {
    const w = maze.walls[y][x];
    const openSides = [1, 2, 4, 8].filter(b => !(w & b)).length;
    if (openSides === 1) out.push({ x, y });
  }
  return out;
}

function pickCells(rand, candidates, count, taken) {
  const pool = candidates.filter(c => !taken.has(cellKey(c.x, c.y)));
  const picked = [];
  while (picked.length < count && pool.length) {
    const i = Math.floor(rand() * pool.length);
    const c = pool.splice(i, 1)[0];
    picked.push(c);
    taken.add(cellKey(c.x, c.y));
  }
  return picked;
}

// Forge one campaign level. Tries nudged seeds and keeps the layout whose
// solver par lands nearest the campaign target: long enough to plan,
// short enough that beating par feels earned rather than endured.
export function forgeLevel(def, levelIndex) {
  const targetPar = 7 + levelIndex * 2;
  let best = null;
  for (let attempt = 0; attempt < 90; attempt++) {
    const rand = seededRandom(def.seed + attempt * 7919);
    const size = def.size;
    const maze = {
      size, walls: carveMaze(size, rand),
      start: { x: 0, y: 0 }, exit: { x: size - 1, y: size - 1 },
      shards: [], thorns: [], moss: [], portals: [],
    };
    const taken = new Set([cellKey(0, 0), cellKey(size - 1, size - 1)]);
    const all = [];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) all.push({ x, y });
    // Shards prefer dead ends: the places a gravity slide never stops.
    maze.shards = pickCells(rand, [...deadEnds(maze), ...all], def.shards, taken);
    maze.moss = pickCells(rand, all, def.moss, taken);
    if (def.portals) maze.portals = pickCells(rand, all, 2, taken);
    // Thorns last, and never where they would seal the only route: the
    // solver check below rejects any layout they make unbeatable.
    maze.thorns = pickCells(rand, all, def.thorns, taken);
    const solution = solveMaze(maze);
    if (!solution || solution.par < 5) continue;
    maze.par = solution.par;
    maze.solution = solution.moves;
    if (!best || Math.abs(solution.par - targetPar) < Math.abs(best.par - targetPar)) best = maze;
    if (Math.abs(solution.par - targetPar) <= 1) break;
  }
  if (!best) throw new Error("could not forge a solvable maze for " + def.name);
  return best;
}

export { DIRS };
