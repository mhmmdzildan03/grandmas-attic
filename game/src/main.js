// Grandma's Attic — a point and click game in one painted attic.
//
// Aira has until maghrib to find Grandma's lost wedding ring. The whole
// game is one canvas scene: click the hotspots, use satchel items on them,
// follow the chain — duster, key, chart, telescope, nest — and watch the
// afternoon gold slide into dusk as each step is solved.
//
// Play it: open index.html in a desktop browser. No network requests,
// no libraries, no build step. ?shot=start|gramophone|telescope|ending
// jumps to a frozen moment of the story (used for the screenshots).

import { CANVAS_W, CANVAS_H } from './config.js';
import { createState } from './state.js';
import { render } from './render.js';
import { handleClick, handleKey, hoverTarget } from './input.js';
import { applyShot, SHOT_TIME } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (params.get('bare') === '1') document.body.classList.add('bare');
const state = createState();
const ui = { hover: null, frozen: false };

if (shot) {
  // Deterministic capture mode: a real game state, frozen in time.
  applyShot(state, shot);
  ui.frozen = true;
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (CANVAS_W / rect.width),
    y: (event.clientY - rect.top) * (CANVAS_H / rect.height),
  };
}

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = canvasPos(event);
  ui.hover = hoverTarget(state, x, y);
  canvas.style.cursor = ui.hover || handleHoverSlot(x, y) ? 'pointer' : 'default';
});

canvas.addEventListener('click', (event) => {
  const { x, y } = canvasPos(event);
  handleClick(state, x, y);
});

window.addEventListener('keydown', (event) => {
  if (['1', '2', '3', '4', 'Escape'].includes(event.key)) {
    handleKey(state, event.key);
  }
});

// Satchel slots are clickable too, so they get the pointer cursor.
function handleHoverSlot(x, y) {
  return x > 868 && x < 1254 && y > 630 && y < 686;
}

let startTime = performance.now();
function frame(now) {
  const t = ui.frozen ? SHOT_TIME : (now - startTime) / 1000;
  render(ctx, state, ui, t);
  if (!ui.frozen) requestAnimationFrame(frame);
}

// In frozen shot mode one frame is enough; live play animates forever.
if (ui.frozen) {
  render(ctx, state, ui, SHOT_TIME);
} else {
  requestAnimationFrame(frame);
}

// Expose the live state for play-testing and debugging.
window.__aira = { state, ui };
