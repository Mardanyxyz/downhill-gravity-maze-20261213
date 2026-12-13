// Screenshot presets (?shot=cover|deep|win|levels): deterministic real
// game states for the entry screenshots. Each one plays the solver's own
// solution part-way through the live physics, so what the screenshot shows
// is exactly what a player mid-run sees — chart inked, trail laid, orb at
// rest, gravity pointing wherever the last rotation left it.
import { slideOrb, shardsOnPath } from "./gravity.js";

function playSolution(game, levelIndex, fraction, elapsed) {
  game.startLevel(levelIndex);
  game.mode = "playing";
  game.hud.hideOverlay();
  const s = game.state;
  const moves = s.maze.solution;
  const count = Math.max(1, Math.floor(moves.length * fraction));
  for (let i = 0; i < count; i++) {
    const dir = moves[i].dir;
    const slide = slideOrb(s.maze, s.rest.x, s.rest.y, dir);
    for (const cell of slide.path) {
      if (!cell.teleported) {
        s.visited.add(cell.x + "," + cell.y);
        game.inkChart(s, cell.x, cell.y);
        s.trail.push({ x: cell.x, y: cell.y });
      }
    }
    for (const got of shardsOnPath(s.maze, slide.path, s.shardsGot)) s.shardsGot.add(got);
    s.rest = { x: slide.x, y: slide.y };
    s.orb = { ...s.rest };
    s.dir = dir;
    s.rotations++;
  }
  s.angle = (2 - s.dir) * Math.PI / 2;
  s.elapsed = elapsed;
  s.started = true;
  game.refreshHud();
  return s;
}

export function applyShotPreset(game, shot) {
  if (shot === "cover") {
    const s = playSolution(game, 4, 0.62, 47.3);
    game.hud.toast(`◆ Sun shard ${Math.max(1, s.shardsGot.size)}/3 · the chart is filling gold`);
  } else if (shot === "deep") {
    playSolution(game, 6, 0.48, 96.8);
    game.hud.toast("Thorn Garden — plan two rotations ahead");
  } else if (shot === "win") {
    const s = playSolution(game, 2, 1, 38.6);
    s.orb = { ...s.maze.exit };
    game.winLevel();
  } else if (shot === "levels") {
    game.done = new Set([0, 1, 2, 3]);
    game.startLevel(4);
    game.mode = "playing";
    game.showLevelPick();
  } else {
    game.showTitle();
  }
}
