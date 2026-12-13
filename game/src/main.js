// DOWNHILL — The Gravity Maze. Boot, game state, the rotate-then-fall
// animation, scoring, screens and the campaign loop. You never move the
// orb: Q/E rotate the whole maze 90 degrees and gravity does the walking,
// through 8 solver-proven mazes of shards, thorn pits, moss brakes and
// twin portals, charting the map gold as you roll.
import { CAMPAIGN, SCORE } from "./levels.js";
import { forgeLevel } from "./maze-forge.js";
import { slideOrb, shardsOnPath } from "./gravity.js";
import { BoardRenderer } from "./board-renderer.js";
import { ChartMap } from "./chart-map.js";
import { Hud, formatTime } from "./hud.js";
import { SoundBank } from "./sound-bank.js";
import { bindControls } from "./input-controls.js";
import { applyShotPreset } from "./shot-presets.js";

const easeOutBack = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
const easeInOut = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

class DownhillGame {
  constructor() {
    this.renderer = new BoardRenderer(document.getElementById("board"));
    this.chart = new ChartMap(document.getElementById("chart"));
    this.hud = new Hud();
    this.sound = new SoundBank();
    this.done = new Set(this.load("downhill-done", []));
    this.best = this.load("downhill-best", {});
    this.levelIndex = 0;
    this.mode = "title";
    this.anim = null;
    this.lastFrame = performance.now();
    bindControls(this);
    this.startLevel(0);
    const shot = new URLSearchParams(location.search).get("shot");
    if (shot) applyShotPreset(this, shot);
    else this.showTitle();
    requestAnimationFrame(now => this.frame(now));
  }

  load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }
  save() {
    try {
      localStorage.setItem("downhill-done", JSON.stringify([...this.done]));
      localStorage.setItem("downhill-best", JSON.stringify(this.best));
    } catch { /* private mode: progress simply does not persist */ }
  }

  startLevel(index) {
    this.levelIndex = index;
    const def = CAMPAIGN[index];
    this.state = {
      maze: forgeLevel(def, index),
      orb: { x: 0, y: 0 }, rest: { x: 0, y: 0 },
      dir: 2, angle: 0, orbSpin: 0, squash: 0,
      rotations: 0, falls: 0, elapsed: 0, started: false,
      shardsGot: new Set(), visited: new Set(["0,0"]), charted: new Set(),
      trail: [{ x: 0, y: 0 }],
      particles: [], score: 0, undoStack: [],
    };
    this.inkChart(this.state, 0, 0);
    this.anim = null;
    this.mode = "playing";
    this.hud.showLevel(index, def, this.state.maze.par);
    this.hud.campaignDots(index, this.done);
    const best = this.best[index];
    this.hud.bestLine(best ? `${formatTime(best.time)} · ${best.rotations} rotations · ${best.score} pts` : "no clear yet — set one");
    this.refreshHud();
  }

  // Surveying: rolling through a cell inks it and its neighbours onto the
  // expedition chart, so the map visibly fills gold as the run explores.
  inkChart(s, x, y) {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 2) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < s.maze.size && ny < s.maze.size) {
        s.charted.add(nx + "," + ny);
      }
    }
  }

  restartLevel() {
    if (this.mode === "title") return;
    this.sound.click();
    this.startLevel(this.levelIndex);
    this.hud.hideOverlay();
    this.hud.toast("Maze reset — gravity is patient");
  }

  snapshot() {
    const s = this.state;
    return {
      rest: { ...s.rest }, dir: s.dir, angle: s.angle, rotations: s.rotations,
      falls: s.falls, elapsed: s.elapsed, shardsGot: new Set(s.shardsGot),
      visited: new Set(s.visited), charted: new Set(s.charted), trail: [...s.trail],
    };
  }
  undo() {
    const s = this.state;
    if (this.anim || !s.undoStack.length || this.mode !== "playing") return;
    const snap = s.undoStack.pop();
    Object.assign(s, snap, { orb: { ...snap.rest } });
    this.sound.click();
    this.hud.toast("Undone — the world tilts back");
    this.refreshHud();
  }

  // turn: +1 rotates the board clockwise on screen (E), -1 counter (Q).
  rotate(turn) {
    const s = this.state;
    if (this.mode !== "playing" || this.anim || this.hud.overlayOpen()) return;
    s.undoStack.push(this.snapshot());
    s.started = true;
    s.rotations++;
    s.dir = (s.dir - turn + 4) % 4;
    const slide = slideOrb(s.maze, s.rest.x, s.rest.y, s.dir);
    this.anim = {
      phase: "rotate", t: 0, dur: 0.30,
      fromAngle: s.angle, toAngle: s.angle + turn * Math.PI / 2,
      slide, restBefore: { ...s.rest }, cellIndex: 0, cellT: 0,
    };
    this.sound.rotate();
    this.refreshHud();
  }

  finishSlide() {
    const s = this.state;
    const { slide, restBefore } = this.anim;
    this.anim = null;
    s.squash = 1;
    if (slide.fell) {
      s.falls++;
      s.elapsed += SCORE.fallPenaltySeconds;
      s.orb = { ...restBefore };
      s.rest = { ...restBefore };
      this.burst(slide.x, slide.y, "#b3372e", 16);
      this.sound.fall();
      this.hud.toast(`Thorn pit! +${SCORE.fallPenaltySeconds}s — back to your last rest`);
    } else {
      s.rest = { x: slide.x, y: slide.y };
      s.orb = { ...s.rest };
      if (slide.braked) { this.sound.brake(); this.hud.toast("Moss brake — parked mid-slide"); }
      else if (slide.portalUsed) this.hud.toast("Portal! Momentum kept");
      else this.sound.thud();
      this.burst(slide.x, slide.y, "#e9a13b", 8);
      if (slide.won) return this.winLevel();
    }
    this.refreshHud();
  }

  winLevel() {
    const s = this.state;
    this.mode = "won";
    this.done.add(this.levelIndex);
    const chartPct = ChartMap.chartedPercent(s.maze, s.charted);
    const bonuses = [];
    if (s.rotations <= s.maze.par) bonuses.push(`Beat par ${s.maze.par}: +${SCORE.parBonus}`);
    if (chartPct >= 100) bonuses.push(`Chart 100% inked: +${SCORE.chartFull}`);
    if (s.shardsGot.size === s.maze.shards.length) bonuses.push("All sun shards: +150");
    s.score = this.computeScore() + (s.rotations <= s.maze.par ? SCORE.parBonus : 0)
      + (chartPct >= 100 ? SCORE.chartFull : 0)
      + (s.shardsGot.size === s.maze.shards.length ? 150 : 0);
    const prev = this.best[this.levelIndex];
    if (!prev || s.score > prev.score) {
      this.best[this.levelIndex] = { time: s.elapsed, rotations: s.rotations, score: s.score };
    }
    this.save();
    this.sound.win();
    this.burst(s.maze.exit.x, s.maze.exit.y, "#2e8b57", 34);
    this.burst(s.maze.exit.x, s.maze.exit.y, "#e9a13b", 24);
    const last = this.levelIndex === CAMPAIGN.length - 1;
    const stars = (s.rotations <= s.maze.par ? 1 : 0) + (s.shardsGot.size === s.maze.shards.length ? 1 : 0) + (s.falls === 0 ? 1 : 0);
    this.hud.campaignDots(this.levelIndex, this.done);
    this.refreshHud();
    setTimeout(() => this.hud.showOverlay({
      title: last ? "🏆 CAMPAIGN CLEAR!" : "⛳ EXIT REACHED!",
      body: last
        ? "All eight gravity mazes charted. The orb rests, the chart is gold."
        : `${CAMPAIGN[this.levelIndex].name} cleared — the next maze tilts harder.`,
      stats: `${"★".repeat(stars)}${"☆".repeat(3 - stars)}   Time ${formatTime(s.elapsed)} · Rotations ${s.rotations} (par ${s.maze.par})\nShards ${s.shardsGot.size}/${s.maze.shards.length} · Falls ${s.falls} · Map ${chartPct}% charted\nScore ${s.score}${bonuses.length ? "\n" + bonuses.join(" · ") : ""}`,
      buttons: [
        ...(last ? [] : [{ label: "Next maze →", onClick: () => { this.hud.hideOverlay(); this.startLevel(this.levelIndex + 1); } }]),
        { label: "Replay for par", alt: true, onClick: () => { this.hud.hideOverlay(); this.startLevel(this.levelIndex); } },
        { label: "☰ Levels", alt: true, onClick: () => this.showLevelPick() },
      ],
    }), 650);
  }

  computeScore() {
    const s = this.state;
    const chartPct = ChartMap.chartedPercent(s.maze, s.charted);
    return Math.max(0, 500 + s.shardsGot.size * SCORE.shard + chartPct * 3
      - s.rotations * 8 - s.falls * 60 - Math.floor(s.elapsed) * 2);
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 0.6 + Math.random() * 2.2;
      this.state.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1,
        r: 3 + Math.random() * 5, life: 1, color,
      });
    }
  }

  refreshHud() {
    const s = this.state;
    if (this.mode !== "won") s.score = this.computeScore();
    this.hud.update(s, ChartMap.chartedPercent(s.maze, s.charted));
  }

  showTitle() {
    this.mode = "title";
    this.hud.showOverlay({
      title: "◐ DOWNHILL",
      body: "The gravity maze. You never move the orb —\nyou rotate the world, and gravity does the walking.\n\nQ / E tilt the maze 90°. The orb slides until a wall,\nmoss pad, thorn pit, portal or the EXIT stops it.\nChart the map gold, grab the sun shards, beat par.",
      stats: "8 mazes · timed & counted · every par solver-proven",
      buttons: [
        { label: "▶ Start rolling", onClick: () => { this.sound.wake(); this.hud.hideOverlay(); this.mode = "playing"; } },
        { label: "☰ Levels", alt: true, onClick: () => this.showLevelPick() },
      ],
    });
  }
  showHelp() {
    this.sound.click();
    this.hud.showOverlay({
      title: "HOW TO PLAY",
      body: "Q / ← rotate the world left · E / → rotate right.\nAfter each tilt the orb falls in the gravity direction\nuntil something stops it. That stop is your next decision.\n\n◆ Sun shards +250 · ✋ moss brakes a slide\nThorn pit: +5s and back to your last rest\nPortals keep momentum · U undo · R restart\nScore loves few rotations, a full gold chart, no falls.",
      stats: "",
      buttons: [{ label: "Back to the maze", onClick: () => { this.hud.hideOverlay(); if (this.mode === "title") this.mode = "playing"; } }],
    });
  }
  showLevelPick() {
    this.sound.click();
    this.hud.showOverlay({
      title: "☰ EIGHT MAZES",
      body: "Pick a maze. ✓ means cleared; par is solver-proven.",
      stats: "",
      buttons: [{ label: "Close", alt: true, onClick: () => { this.hud.hideOverlay(); if (this.mode === "title") this.mode = "playing"; } }],
    });
    const grid = document.createElement("div");
    grid.className = "level-pick";
    CAMPAIGN.forEach((def, i) => {
      const btn = document.createElement("button");
      btn.className = this.done.has(i) ? "done" : "";
      btn.innerHTML = `${this.done.has(i) ? "✓" : i + 1} · ${def.size}×${def.size}<small>${def.name}</small>`;
      btn.addEventListener("click", () => {
        this.hud.hideOverlay();
        this.mode = "playing";
        this.startLevel(i);
      });
      grid.appendChild(btn);
    });
    document.getElementById("overlay-stats").appendChild(grid);
  }
  confirmOverlay() {
    if (!this.hud.overlayOpen()) return;
    const first = document.querySelector("#overlay-buttons .big-btn");
    if (first) first.click();
  }
  toggleSound() {
    this.sound.muted = !this.sound.muted;
    document.getElementById("btn-sound").textContent = this.sound.muted ? "♪ Sound off" : "♪ Sound on";
    if (!this.sound.muted) { this.sound.wake(); this.sound.click(); }
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const s = this.state;
    if (this.mode === "playing" && s.started && !this.hud.overlayOpen()) {
      s.elapsed += dt;
      this.refreshHud();
    }
    if (this.anim) this.stepAnimation(dt);
    s.squash = Math.max(0, s.squash - dt * 5);
    for (const p of s.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 3.5 * dt; p.life -= dt * 1.4;
    }
    s.particles = s.particles.filter(p => p.life > 0);
    this.renderer.draw(s, now);
    this.chart.draw(s.maze, s.charted, { x: Math.round(s.orb.x), y: Math.round(s.orb.y) }, s.shardsGot);
    requestAnimationFrame(t => this.frame(t));
  }

  stepAnimation(dt) {
    const s = this.state;
    const a = this.anim;
    if (a.phase === "rotate") {
      a.t += dt / a.dur;
      const k = easeOutBack(Math.min(1, a.t));
      s.angle = a.fromAngle + (a.toAngle - a.fromAngle) * k;
      if (a.t >= 1) {
        s.angle = a.toAngle;
        a.phase = "slide";
        a.cellIndex = 0; a.cellT = 0;
        if (a.slide.path.length < 2) this.finishSlide();
      }
      return;
    }
    // Slide: roll cell to cell along the physics path.
    const path = a.slide.path;
    const speed = 15; // cells per second
    a.cellT += dt * speed;
    while (a.cellT >= 1 && a.cellIndex < path.length - 1) {
      a.cellT -= 1;
      a.cellIndex++;
      const cell = path[a.cellIndex];
      if (cell.teleported) {
        this.sound.portal();
        this.burst(cell.x, cell.y, "#7b5ea7", 14);
      } else {
        this.sound.tick(a.cellIndex);
        s.visited.add(cell.x + "," + cell.y);
        this.inkChart(s, cell.x, cell.y);
        s.trail.push({ x: cell.x, y: cell.y });
        for (const i of shardsOnPath(s.maze, [cell], s.shardsGot)) {
          s.shardsGot.add(i);
          this.sound.shard();
          this.burst(cell.x, cell.y, "#e9a13b", 14);
          this.hud.toast(`◆ Sun shard ${s.shardsGot.size}/${s.maze.shards.length} · +${SCORE.shard}`);
        }
      }
      s.orbSpin += 0.7;
      this.refreshHud();
    }
    const from = path[a.cellIndex];
    const to = path[Math.min(a.cellIndex + 1, path.length - 1)];
    if (to.teleported) {
      s.orb = { x: to.x, y: to.y };
    } else {
      const k = easeInOut(Math.min(1, a.cellT));
      s.orb = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
    }
    if (a.cellIndex >= path.length - 1) this.finishSlide();
  }
}

new DownhillGame();
