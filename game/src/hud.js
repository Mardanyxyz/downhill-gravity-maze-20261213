// HUD: every number the run is judged by, kept in the side panels so the
// board stays clean — time, rotations vs solver par, falls, shards, score,
// gravity direction, chart percentage and campaign progress.
import { DIRS } from "./gravity.js";
import { CAMPAIGN } from "./levels.js";

const $ = id => document.getElementById(id);

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ":" + s.toFixed(1).padStart(4, "0");
}

export class Hud {
  constructor() {
    this.el = {
      levelName: $("level-name"), levelGoal: $("level-goal"), time: $("stat-time"),
      rot: $("stat-rot"), par: $("stat-par"), falls: $("stat-falls"),
      shards: $("shard-icons"), score: $("stat-score"),
      gravityArrow: $("gravity-arrow"), gravityWord: $("gravity-word"),
      chartBar: $("chart-bar"), chartLabel: $("chart-label"),
      dots: $("campaign-dots"), best: $("best-line"),
      overlay: $("overlay"), overlayTitle: $("overlay-title"),
      overlayBody: $("overlay-body"), overlayStats: $("overlay-stats"),
      overlayButtons: $("overlay-buttons"), toast: $("toast"),
    };
    this.toastTimer = 0;
  }
  showLevel(index, def, par) {
    this.el.levelName.textContent = `LEVEL ${index + 1} · ${def.name}`;
    this.el.levelGoal.textContent = def.goal;
    this.el.par.textContent = par;
  }
  update(state, chartPct) {
    this.el.time.textContent = formatTime(state.elapsed);
    this.el.rot.textContent = state.rotations;
    this.el.rot.style.color = state.rotations <= state.maze.par ? "#2e8b57" : "#b3372e";
    this.el.falls.textContent = state.falls;
    this.el.score.textContent = state.score;
    this.el.shards.innerHTML = state.maze.shards
      .map((_, i) => `<span class="${state.shardsGot.has(i) ? "got" : ""}">◆</span>`).join(" ");
    const dir = DIRS[state.dir];
    this.el.gravityWord.textContent = "GRAVITY: " + dir.name;
    this.el.gravityArrow.textContent = dir.arrow;
    this.el.chartBar.style.width = chartPct + "%";
    this.el.chartLabel.textContent = `MAP ${chartPct}% CHARTED`;
  }
  campaignDots(current, done) {
    this.el.dots.innerHTML = CAMPAIGN.map((_, i) =>
      `<i class="${i === current ? "now" : done.has(i) ? "done" : ""}">${done.has(i) ? "✓" : i + 1}</i>`).join("");
  }
  bestLine(text) { this.el.best.textContent = text; }
  toast(text) {
    this.el.toast.textContent = text;
    this.el.toast.classList.remove("hidden");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.el.toast.classList.add("hidden"), 1900);
  }
  showOverlay({ title, body, stats, buttons }) {
    this.el.overlayTitle.textContent = title;
    this.el.overlayBody.textContent = body || "";
    this.el.overlayStats.textContent = stats || "";
    this.el.overlayButtons.innerHTML = "";
    for (const b of buttons) {
      const btn = document.createElement("button");
      btn.className = "big-btn" + (b.alt ? " alt" : "");
      btn.textContent = b.label;
      btn.addEventListener("click", b.onClick);
      this.el.overlayButtons.appendChild(btn);
    }
    this.el.overlay.classList.remove("hidden");
  }
  hideOverlay() { this.el.overlay.classList.add("hidden"); }
  overlayOpen() { return !this.el.overlay.classList.contains("hidden"); }
}
