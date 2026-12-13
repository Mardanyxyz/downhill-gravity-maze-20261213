// Board renderer: draws the whole maze on one canvas. The board itself
// rotates on screen so gravity always points down the page — the player
// sees the world tilt, the orb fall, and the EXIT stay findable. Labels
// counter-rotate so EXIT / START always read upright.
const COLORS = {
  floorA: "#fdf3dc", floorB: "#f6e7c6", visited: "rgba(233,161,59,.34)",
  wall: "#14555a", wallTop: "#1d737a", clay: "#c65d33", gold: "#e9a13b",
  green: "#2e8b57", red: "#b3372e", moss: "#7ba05b", portal: "#7b5ea7", ink: "#22333b",
};

export class BoardRenderer {
  constructor(canvas) {
    this.ctx = canvas.getContext("2d");
    this.size = canvas.width;
    this.margin = 54;
  }
  cellPx(maze) { return (this.size - this.margin * 2) / maze.size; }
  center(maze, cx, cy) {
    const c = this.cellPx(maze);
    return [this.margin + (cx + 0.5) * c, this.margin + (cy + 0.5) * c];
  }

  draw(state, now) {
    const { ctx, size } = this;
    const maze = state.maze;
    ctx.clearRect(0, 0, size, size);
    this.drawBackdrop(now);
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(state.angle);
    ctx.translate(-size / 2, -size / 2);
    this.drawFloor(state);
    this.drawTrail(state);
    this.drawFeatures(state, now);
    this.drawWalls(maze);
    this.drawOrb(state, now);
    this.drawParticles(state);
    ctx.restore();
    this.drawExitLabel(state);
    this.drawGravityFrame(state, now);
  }

  drawBackdrop(now) {
    const { ctx, size } = this;
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, "#fff6df");
    grad.addColorStop(1, "#f3dfba");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    // Faint falling streaks: gravity is always on.
    ctx.strokeStyle = "rgba(198,93,51,.16)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let i = 0; i < 26; i++) {
      const x = ((i * 173) % size) + 12;
      const y = ((i * 311 + now * 0.09) % (size + 60)) - 30;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.stroke();
    }
  }

  drawFloor(state) {
    const { ctx } = this;
    const maze = state.maze;
    const c = this.cellPx(maze);
    for (let y = 0; y < maze.size; y++) for (let x = 0; x < maze.size; x++) {
      ctx.fillStyle = (x + y) % 2 ? COLORS.floorA : COLORS.floorB;
      ctx.fillRect(this.margin + x * c, this.margin + y * c, c + 1, c + 1);
      if (state.visited.has(x + "," + y)) {
        ctx.fillStyle = COLORS.visited;
        ctx.fillRect(this.margin + x * c, this.margin + y * c, c + 1, c + 1);
      }
    }
    // Start pad.
    const [sx, sy] = this.center(maze, maze.start.x, maze.start.y);
    ctx.fillStyle = "rgba(20,85,90,.18)";
    ctx.beginPath(); ctx.arc(sx, sy, c * 0.34, 0, Math.PI * 2); ctx.fill();
    this.uprightLabel(state, sx, sy + c * 0.52, "START", c * 0.30, COLORS.wall);
  }

  drawTrail(state) {
    if (state.trail.length < 2) return;
    const { ctx } = this;
    const maze = state.maze;
    const c = this.cellPx(maze);
    ctx.strokeStyle = "rgba(198,93,51,.55)";
    ctx.lineWidth = c * 0.16;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    state.trail.forEach((p, i) => {
      const [px, py] = this.center(maze, p.x, p.y);
      if (i === 0 || p.teleported) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  drawFeatures(state, now) {
    const { ctx } = this;
    const maze = state.maze;
    const c = this.cellPx(maze);
    // Moss brake pads.
    for (const m of maze.moss) {
      const [x, y] = this.center(maze, m.x, m.y);
      ctx.fillStyle = COLORS.moss;
      ctx.beginPath(); ctx.ellipse(x, y, c * 0.38, c * 0.30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.75)";
      ctx.font = `900 ${c * 0.34}px Trebuchet MS, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("✋", x, y + 1);
    }
    // Thorn pits.
    for (const t of maze.thorns) {
      const [x, y] = this.center(maze, t.x, t.y);
      ctx.fillStyle = "#4a2320";
      ctx.beginPath(); ctx.ellipse(x, y, c * 0.40, c * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = COLORS.red; ctx.lineWidth = Math.max(2, c * 0.07); ctx.lineCap = "round";
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * c * 0.15, y + c * 0.24);
        ctx.lineTo(x + i * c * 0.15 + c * 0.05, y - c * 0.26);
        ctx.stroke();
      }
    }
    // Twin portals.
    maze.portals.forEach((p, i) => {
      const [x, y] = this.center(maze, p.x, p.y);
      const pulse = 1 + Math.sin(now * 0.006 + i * 2) * 0.08;
      ctx.strokeStyle = COLORS.portal; ctx.lineWidth = c * 0.11;
      ctx.beginPath(); ctx.arc(x, y, c * 0.33 * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(123,94,167,.45)"; ctx.lineWidth = c * 0.07;
      ctx.beginPath(); ctx.arc(x, y, c * 0.20 * pulse, now * 0.004, now * 0.004 + Math.PI * 1.5); ctx.stroke();
      this.uprightLabel(state, x, y + c * 0.52, i === 0 ? "PORTAL A" : "PORTAL B", c * 0.26, COLORS.portal);
    });
    // Sun shards.
    maze.shards.forEach((s, i) => {
      if (state.shardsGot.has(i)) return;
      const [x, y] = this.center(maze, s.x, s.y);
      const bob = Math.sin(now * 0.005 + i * 2.1) * c * 0.05;
      ctx.save();
      ctx.translate(x, y + bob); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = COLORS.gold;
      ctx.strokeStyle = "#9c6a1e"; ctx.lineWidth = 2;
      const r = c * 0.24;
      ctx.beginPath(); ctx.rect(-r, -r, r * 2, r * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "rgba(233,161,59,.35)";
      ctx.beginPath(); ctx.arc(x, y + bob, c * 0.36, 0, Math.PI * 2); ctx.fill();
    });
    // The EXIT gate: a glowing arch, always labelled, never subtle.
    const [ex, ey] = this.center(maze, maze.exit.x, maze.exit.y);
    const glow = 0.5 + Math.sin(now * 0.007) * 0.22;
    ctx.fillStyle = `rgba(46,139,87,${glow})`;
    ctx.beginPath(); ctx.arc(ex, ey, c * 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.green;
    ctx.strokeStyle = "#175c38"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ex - c * 0.32, ey + c * 0.36);
    ctx.lineTo(ex - c * 0.32, ey - c * 0.08);
    ctx.arc(ex, ey - c * 0.08, c * 0.32, Math.PI, 0);
    ctx.lineTo(ex + c * 0.32, ey + c * 0.36);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#eafff1";
    ctx.beginPath();
    ctx.moveTo(ex - c * 0.17, ey + c * 0.36);
    ctx.lineTo(ex - c * 0.17, ey - c * 0.02);
    ctx.arc(ex, ey - c * 0.02, c * 0.17, Math.PI, 0);
    ctx.lineTo(ex + c * 0.17, ey + c * 0.36);
    ctx.closePath(); ctx.fill();
    // The EXIT word itself is drawn in screen space (drawExitLabel) so it
    // never clips a corner however the board is rotated.
  }

  uprightLabel(state, x, y, text, px, color) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-state.angle);
    ctx.font = `900 ${Math.max(11, px)}px Trebuchet MS, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(253,243,220,.9)";
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  drawWalls(maze) {
    const { ctx } = this;
    const c = this.cellPx(maze);
    const m = this.margin;
    ctx.lineCap = "round";
    for (const pass of [{ w: c * 0.20, col: COLORS.wall, dy: 0 }, { w: c * 0.09, col: COLORS.wallTop, dy: -c * 0.035 }]) {
      ctx.strokeStyle = pass.col;
      ctx.lineWidth = Math.max(3, pass.w);
      ctx.beginPath();
      for (let y = 0; y < maze.size; y++) for (let x = 0; x < maze.size; x++) {
        const w = maze.walls[y][x];
        const px = m + x * c, py = m + y * c + pass.dy;
        if (w & 1) { ctx.moveTo(px, py); ctx.lineTo(px + c, py); }
        if (w & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + c); }
        if (y === maze.size - 1 && (w & 4)) { ctx.moveTo(px, py + c); ctx.lineTo(px + c, py + c); }
        if (x === maze.size - 1 && (w & 2)) { ctx.moveTo(px + c, py); ctx.lineTo(px + c, py + c); }
      }
      ctx.stroke();
    }
  }

  drawOrb(state, now) {
    const { ctx } = this;
    const maze = state.maze;
    const c = this.cellPx(maze);
    const [x, y] = this.center(maze, state.orb.x, state.orb.y);
    const r = c * 0.34;
    // Sun rays, slowly turning.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(now * 0.0012 + state.orbSpin);
    ctx.fillStyle = "rgba(233,161,59,.85)";
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(r * 0.95, -r * 0.20); ctx.lineTo(r * 1.45, 0); ctx.lineTo(r * 0.95, r * 0.20);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Body with landing squash.
    const squash = state.squash;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 + squash * 0.35, 1 - squash * 0.35);
    const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.15, 0, 0, r);
    grad.addColorStop(0, "#ffe3a1"); grad.addColorStop(0.55, COLORS.gold); grad.addColorStop(1, COLORS.clay);
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#8a4b16"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Face, counter-rotated so the orb always looks at the player.
    ctx.rotate(-state.angle);
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath(); ctx.arc(-r * 0.34, -r * 0.12, r * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.34, -r * 0.12, r * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = Math.max(2, r * 0.09); ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.42, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    ctx.restore();
  }

  drawParticles(state) {
    const { ctx } = this;
    const maze = state.maze;
    for (const p of state.particles) {
      const [x, y] = this.center(maze, p.x, p.y);
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // EXIT label in screen space: find where the gate ended up after the
  // board rotation, then pin a green pill beside it, toward the centre.
  drawExitLabel(state) {
    const { ctx, size } = this;
    const maze = state.maze;
    const [ex, ey] = this.center(maze, maze.exit.x, maze.exit.y);
    const cos = Math.cos(state.angle), sin = Math.sin(state.angle);
    const dx = ex - size / 2, dy = ey - size / 2;
    const sx = size / 2 + dx * cos - dy * sin;
    const sy = size / 2 + dx * sin + dy * cos;
    const inward = Math.atan2(size / 2 - sy, size / 2 - sx);
    const lx = sx + Math.cos(inward) * 62;
    const ly = sy + Math.sin(inward) * 62;
    ctx.save();
    ctx.font = "900 30px Trebuchet MS, sans-serif";
    const w = ctx.measureText("EXIT ⛳").width + 30;
    ctx.fillStyle = "#175c38";
    ctx.strokeStyle = "#eafff1"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(lx - w / 2, ly - 22, w, 44, 22);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#eafff1";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("EXIT ⛳", lx, ly + 1);
    ctx.restore();
  }

  // Screen-space frame: rotation hints in the corners, one huge gravity
  // arrow along the bottom edge so the rule reads at a glance.
  drawGravityFrame(state, now) {
    const { ctx, size } = this;
    ctx.fillStyle = COLORS.wall;
    ctx.font = "900 34px Trebuchet MS, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("⟲ Q", 52, 30);
    ctx.fillText("E ⟳", size - 52, 30);
    const bob = Math.sin(now * 0.008) * 4;
    ctx.fillStyle = COLORS.clay;
    ctx.font = "900 30px Trebuchet MS, sans-serif";
    ctx.fillText("⬇  GRAVITY  ⬇", size / 2, size - 26 + bob * 0.4);
  }
}
