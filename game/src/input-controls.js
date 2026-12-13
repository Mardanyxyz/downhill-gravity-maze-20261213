// Input: Q/E or arrow keys rotate the world, U undoes, R restarts,
// M mutes. Mouse players click the big rotate buttons or drag the board
// sideways to tilt it. Every route lands in the same rotate(turn) call.
export function bindControls(game) {
  const on = (id, fn) => document.getElementById(id).addEventListener("click", () => { game.sound.wake(); fn(); });
  on("btn-rot-left", () => game.rotate(-1));
  on("btn-rot-right", () => game.rotate(1));
  on("btn-undo", () => game.undo());
  on("btn-restart", () => game.restartLevel());
  on("btn-levels", () => game.showLevelPick());
  on("btn-help", () => game.showHelp());
  on("btn-sound", () => game.toggleSound());

  window.addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    if (["arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    game.sound.wake();
    if (k === "q" || k === "arrowleft" || k === "a") game.rotate(-1);
    else if (k === "e" || k === "arrowright" || k === "d") game.rotate(1);
    else if (k === "u" || k === "z") game.undo();
    else if (k === "r") game.restartLevel();
    else if (k === "m") game.toggleSound();
    else if (k === "enter" || k === " ") game.confirmOverlay();
  });

  // Drag-to-tilt: a firm sideways drag rotates once, like tipping a tray.
  const board = document.getElementById("board");
  let dragX = null;
  board.addEventListener("pointerdown", e => { dragX = e.clientX; game.sound.wake(); });
  board.addEventListener("pointermove", e => {
    if (dragX === null) return;
    const dx = e.clientX - dragX;
    if (Math.abs(dx) > 70) {
      game.rotate(dx > 0 ? 1 : -1);
      dragX = e.clientX;
    }
  });
  const endDrag = () => { dragX = null; };
  board.addEventListener("pointerup", endDrag);
  board.addEventListener("pointercancel", endDrag);
  board.addEventListener("pointerleave", endDrag);
}
