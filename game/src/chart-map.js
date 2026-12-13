// Expedition chart: the minimap that fills as you go. Corridors the orb
// has rolled through are inked gold; the rest stays pale parchment, so
// charting the whole maze is a visible second goal beside the EXIT.
export class ChartMap {
  constructor(canvas) {
    this.ctx = canvas.getContext("2d");
    this.size = canvas.width;
  }
  draw(maze, visited, orbCell, shardsGot) {
    const { ctx, size } = this;
    const c = size / maze.size;
    ctx.clearRect(0, 0, size, size);
    for (let y = 0; y < maze.size; y++) for (let x = 0; x < maze.size; x++) {
      ctx.fillStyle = visited.has(x + "," + y) ? "#e9a13b" : "#f8eed6";
      ctx.fillRect(x * c, y * c, c + 0.5, c + 0.5);
    }
    ctx.strokeStyle = "#14555a";
    ctx.lineWidth = Math.max(1.4, c * 0.16);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let y = 0; y < maze.size; y++) for (let x = 0; x < maze.size; x++) {
      const w = maze.walls[y][x];
      if (w & 1) { ctx.moveTo(x * c, y * c); ctx.lineTo((x + 1) * c, y * c); }
      if (w & 8) { ctx.moveTo(x * c, y * c); ctx.lineTo(x * c, (y + 1) * c); }
      if (y === maze.size - 1 && (w & 4)) { ctx.moveTo(x * c, (y + 1) * c); ctx.lineTo((x + 1) * c, (y + 1) * c); }
      if (x === maze.size - 1 && (w & 2)) { ctx.moveTo((x + 1) * c, y * c); ctx.lineTo((x + 1) * c, (y + 1) * c); }
    }
    ctx.stroke();
    const dot = (cell, color, r) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc((cell.x + 0.5) * c, (cell.y + 0.5) * c, r, 0, Math.PI * 2);
      ctx.fill();
    };
    maze.thorns.forEach(t => dot(t, "#b3372e", c * 0.20));
    maze.portals.forEach(p => dot(p, "#7b5ea7", c * 0.22));
    maze.shards.forEach((s, i) => { if (!shardsGot.has(i)) dot(s, "#c65d33", c * 0.20); });
    dot(maze.exit, "#2e8b57", c * 0.34);
    ctx.strokeStyle = "#175c38"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc((maze.exit.x + 0.5) * c, (maze.exit.y + 0.5) * c, c * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    dot(orbCell, "#22333b", c * 0.30);
    dot(orbCell, "#ffd98a", c * 0.18);
  }
  static chartedPercent(maze, visited) {
    return Math.round((visited.size / (maze.size * maze.size)) * 100);
  }
}
