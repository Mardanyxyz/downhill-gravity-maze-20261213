// Gravity physics: the one rule of DOWNHILL. The player rotates the world
// in 90-degree steps; the orb then slides cell by cell in the gravity
// direction until a wall, a moss pad, a thorn pit, a portal or the EXIT
// decides where it stops. Pure and deterministic, so the level solver and
// the live game run the exact same slide.

export const DIRS = [
  { dx: 0, dy: -1, bit: 1, name: "UP", arrow: "⬆" },
  { dx: 1, dy: 0, bit: 2, name: "RIGHT", arrow: "➡" },
  { dx: 0, dy: 1, bit: 4, name: "DOWN", arrow: "⬇" },
  { dx: -1, dy: 0, bit: 8, name: "LEFT", arrow: "⬅" },
];

function hasCell(list, x, y) {
  return list.some(c => c.x === x && c.y === y);
}

export function portalPartner(maze, x, y) {
  if (maze.portals.length < 2) return null;
  const [a, b] = maze.portals;
  if (a.x === x && a.y === y) return b;
  if (b.x === x && b.y === y) return a;
  return null;
}

// Slide from (x, y) under gravity `dir`. Returns the resting cell, the full
// path rolled through (for charting and animation), and what ended it.
export function slideOrb(maze, x, y, dir) {
  const d = DIRS[dir];
  const path = [{ x, y }];
  let cx = x, cy = y, portalUsed = false;
  for (let guard = 0; guard < maze.size * maze.size * 4; guard++) {
    if (maze.walls[cy][cx] & d.bit) break;           // wall ahead: rest here
    cx += d.dx; cy += d.dy;
    path.push({ x: cx, y: cy });
    if (cx === maze.exit.x && cy === maze.exit.y) {
      return { x: cx, y: cy, path, won: true, fell: false, braked: false, portalUsed };
    }
    if (hasCell(maze.thorns, cx, cy)) {
      return { x: cx, y: cy, path, won: false, fell: true, braked: false, portalUsed };
    }
    const partner = portalPartner(maze, cx, cy);
    if (partner && !portalUsed) {
      portalUsed = true;
      cx = partner.x; cy = partner.y;
      path.push({ x: cx, y: cy, teleported: true });
      continue;                                       // momentum carries on
    }
    if (hasCell(maze.moss, cx, cy)) {
      return { x: cx, y: cy, path, won: false, fell: false, braked: true, portalUsed };
    }
  }
  return { x: cx, y: cy, path, won: false, fell: false, braked: false, portalUsed };
}

// Which shards a slide path rolls over (teleport jumps collect nothing).
export function shardsOnPath(maze, path, alreadyGot) {
  const found = [];
  for (const cell of path) {
    const i = maze.shards.findIndex(s => s.x === cell.x && s.y === cell.y);
    if (i >= 0 && !alreadyGot.has(i) && !found.includes(i)) found.push(i);
  }
  return found;
}
