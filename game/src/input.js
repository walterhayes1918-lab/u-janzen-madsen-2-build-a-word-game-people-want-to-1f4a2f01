'use strict';
/* Mouse + keyboard input. Render registers clickable rectangles in Hot.list;
   input checks them first, then the grid. Typing a letter picks an adjacent
   tile carrying it, so the keyboard plays the same game as the mouse. */
const Hot = { list: [] };
function hotClear() { Hot.list.length = 0; }
function hotAdd(id, x, y, w, h) { Hot.list.push({ id, x, y, w, h }); }
function hotAt(x, y) {
  for (let i = Hot.list.length - 1; i >= 0; i--) {
    const b = Hot.list[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

function tileFromPoint(x, y) {
  const N = CONFIG.GRID_SIZE;
  const gx = CONFIG.GRID_X;
  const gy = CONFIG.GRID_Y;
  const step = CONFIG.TILE + CONFIG.GAP;
  const c = Math.floor((x - gx) / step);
  const r = Math.floor((y - gy) / step);
  if (r < 0 || r >= N || c < 0 || c >= N) return null;
  const lx = x - (gx + c * step);
  const ly = y - (gy + r * step);
  if (lx > CONFIG.TILE || ly > CONFIG.TILE) return null;
  return { r, c };
}

function attachInput(canvas, game) {
  function toGameCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (CONFIG.CANVAS_W / rect.width),
      y: (e.clientY - rect.top) * (CONFIG.CANVAS_H / rect.height),
    };
  }
  canvas.addEventListener('click', (e) => {
    const p = toGameCoords(e);
    const id = hotAt(p.x, p.y);
    if (id) { game.pressButton(id); return; }
    const t = tileFromPoint(p.x, p.y);
    if (t) game.clickTile(t.r, t.c);
  });
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === 'Enter') { game.submit(); e.preventDefault(); }
    else if (k === 'Backspace') { game.backspace(); e.preventDefault(); }
    else if (k === 'Escape') { game.clearCurrent(); }
    else if (k === 'h' || k === 'H') { game.hint(); }
    else if (k === 'r' || k === 'R') { game.reshuffle(); }
    else if (/^[a-zA-Z]$/.test(k)) { game.typeLetter(k.toUpperCase()); }
  });
}
