# ◐ DOWNHILL — The Gravity Maze

![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-f7df1e)
![No build step](https://img.shields.io/badge/build-none-brightgreen)
![Offline](https://img.shields.io/badge/network-none-blue)
![License](https://img.shields.io/badge/license-MIT-green)
[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Mardanyxyz/downhill-gravity-maze-20261213/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Mardanyxyz/downhill-gravity-maze-20261213/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**You never move the orb. You rotate the world — gravity does the walking.**

DOWNHILL is a maze game where the player has no direct movement at all.
Press **Q / E** (or click ⟲ ⟳, or drag the board) to rotate the whole maze
90°, and the sun-orb slides downhill until a wall, a moss brake pad, a
thorn pit, a twin portal or the EXIT gate decides where it stops. Every
stop is your next decision; every wrong rotation costs time and count.

Entry for the make.fun bounty
[Make the best maze game](https://make.fun/c/best-maze-game-20261212-1200).

## What's inside

- **8 campaign mazes** (9×9 → 17×17), each introduced with one new tool:
  moss brakes, thorn pits (+5s and back to your last rest), twin portals
  that keep your momentum.
- **Solver-proven pars** — a breadth-first search over (resting cell,
  gravity direction) proves every maze beatable and sets its par; layouts
  are forged until par lands near the campaign target.
- **A map that fills as you go** — rolled corridors ink gold onto the
  expedition chart; chart 100% for a cartographer's bonus.
- **Timed and counted runs** — time, rotations vs par, falls, sun shards,
  score, star rating, persistent bests and campaign progress.
- **Feel** — the board physically rotates on screen so gravity always
  points down the page, landing squash, particles, trail ribbon, and a
  fully synthesized WebAudio sound bank (no audio files).
- **Undo, restart, level picker, help, mute**, keyboard + mouse + drag.

## Play

Static files, no build step, no network. Serve the `game/` folder with any
static server and open `index.html`:

```sh
python3 -m http.server --directory game
# then open http://localhost:8000
```

Controls: `Q`/`←` rotate left · `E`/`→` rotate right · `U` undo ·
`R` restart · `M` mute · mouse click or drag to tilt.

## Structure

| File | Job |
| --- | --- |
| `game/index.html` + `game/style.css` | Page, HUD panels, expedition chart frame |
| `game/src/main.js` | Game state, rotate-then-fall animation, scoring, screens |
| `game/src/maze-forge.js` | Seeded maze generation + gravity solver (par) |
| `game/src/gravity.js` | The one physics rule: slide until stopped |
| `game/src/board-renderer.js` | Canvas board: rotating world, orb, EXIT, particles |
| `game/src/chart-map.js` | The minimap that fills gold as you explore |
| `game/src/levels.js` | The eight-maze campaign definition |
| `game/src/hud.js` | Time / rotations / par / shards / score panels |
| `game/src/input-controls.js` | Keyboard, buttons, drag-to-tilt |
| `game/src/sound-bank.js` | Synthesized WebAudio effects |
| `game/src/shot-presets.js` | Deterministic screenshot states |
| `main.ts` | Hands `game/` + `screenshots/` in as a dossier |

## License

MIT — see `LICENSE`.
