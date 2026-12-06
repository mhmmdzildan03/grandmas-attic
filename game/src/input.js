// Grandma's Attic — input: mouse hit-testing, click dispatch, keyboard.
//
// Clicking is the whole game: pick an item from the satchel (or press 1-4),
// then click a hotspot; or click a hotspot directly for a hint. The key
// and the nest are their own small click targets. Nothing is hidden:
// every clickable thing glows and carries a label.

import { HOTSPOTS, KEY_SPOT, SATCHEL, CANVAS_W } from './config.js';
import { selectItem, useOnHotspot, pickUpKey, readPhoto, resetGame } from './state.js';

function dist(x1, y1, x2, y2) {
  return Math.hypot(x1 - x2, y1 - y2);
}

// Which hotspot (if any) sits under the pointer. The window is checked
// last so the telescope's label area never steals its clicks.
export function hitTest(state, x, y) {
  if (state.keyDropped && !state.keyCollected && dist(x, y, KEY_SPOT.x, KEY_SPOT.y) < KEY_SPOT.r) {
    return 'key';
  }
  for (const key of ['gramophone', 'trunk', 'telescope']) {
    const h = HOTSPOTS[key];
    if (dist(x, y, h.x, h.y) < h.r) return key;
  }
  const w = HOTSPOTS.window;
  if (dist(x, y, w.x, w.y) < w.r) return 'window';
  // Replay button on the ending card.
  if (state.ringFound && x > CANVAS_W / 2 - 90 && x < CANVAS_W / 2 + 90 && y > 330 && y < 374) {
    return 'replay';
  }
  // Satchel slots.
  const slotW = 84, slotH = 56, gap = 8;
  const sx0 = SATCHEL.x + 12, sy0 = SATCHEL.y + 32;
  for (let i = 0; i < 4; i++) {
    const sx = sx0 + i * (slotW + gap);
    if (x >= sx && x <= sx + slotW && y >= sy0 && y <= sy0 + slotH) {
      return { slot: i };
    }
  }
  return null;
}

export function handleClick(state, x, y) {
  const hit = hitTest(state, x, y);
  if (hit === null) {
    state.selected = null;
    return 'none';
  }
  if (hit === 'replay') {
    resetGame(state);
    return 'replay';
  }
  if (hit === 'key') {
    pickUpKey(state);
    return 'key-pickup';
  }
  if (typeof hit === 'object' && hit.slot !== undefined) {
    const id = state.inventory[hit.slot];
    if (!id) return 'empty-slot';
    if (id === 'photo') {
      readPhoto(state);
      return 'photo-read';
    }
    selectItem(state, id);
    return 'select';
  }
  return useOnHotspot(state, hit);
}

export function handleKey(state, key) {
  const map = { 1: 0, 2: 1, 3: 2, 4: 3 };
  if (key in map) {
    const id = state.inventory[map[key]];
    if (!id) return 'empty-slot';
    if (id === 'photo') {
      readPhoto(state);
      return 'photo-read';
    }
    selectItem(state, id);
    return 'select';
  }
  if (key === 'Escape') {
    state.selected = null;
    return 'deselect';
  }
  return 'none';
}

// Hover tracking for glow + label expansion.
export function hoverTarget(state, x, y) {
  const hit = hitTest(state, x, y);
  if (typeof hit === 'string' && hit in HOTSPOTS) return hit;
  return null;
}
