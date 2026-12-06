// Grandma's Attic — configuration: palettes, layout, dialogue, items.
// Every number here is a design choice for the painted attic scene:
// a warm gold late afternoon that slides into deep maghrib amber as
// Aira solves each step of the puzzle. Dusk is milestone-driven, never timed.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The round window is the light source and the story's compass.
export const WINDOW = { x: 640, y: 225, r: 90 };
// The bird's nest sits OUTSIDE the window, on the outer gable ledge:
// visible through the pane, too dim to read until the telescope + chart
// alignment reveals the glint inside it.
export const NEST = { x: 682, y: 295, r: 26 };

// Hotspot anchor points (centres) and hit radii.
export const HOTSPOTS = {
  gramophone: { x: 290, y: 400, r: 105, label: 'Gramophone', hint: 'Dusty old gramophone' },
  trunk: { x: 590, y: 472, r: 105, label: 'Locked Trunk', hint: 'A locked trunk' },
  telescope: { x: 946, y: 372, r: 105, label: 'Telescope', hint: 'Brass telescope' },
  window: { x: 640, y: 225, r: 98, label: 'Round Window', hint: "The round window" },
};

// Where the dropped brass key rests: on the crate top, just right of the
// gramophone box, glinting beside it before pickup.
export const KEY_SPOT = { x: 368, y: 470, r: 34 };

// Aira stands off-centre, facing right toward the gramophone and the light,
// so her gaze leads the eye into the mystery.
export const AIRA = { x: 424, y: 532, height: 178 };

// Bottom HUD safe zone: y 598..696, 24px bottom margin, 26px side margins.
export const HUD = { y: 598, height: 98, margin: 26 };
export const DIALOGUE = { x: 26, y: 598, w: 816, h: 98 };
export const SATCHEL = { x: 868, y: 598, w: 386, h: 98 };

// Palettes: [normal gold afternoon, maghrib dusk]. The renderer lerps
// between them by duskLevel / 3, so the light temperature, shadow colour
// and window colour all shift gradually — never a flat dark overlay.
export const PALETTES = {
  normal: {
    wallTop: '#182830', wallMid: '#3e2a1e', wallLow: '#22343b',
    tealShadow: '#13303a', tealBounce: '#1f4752',
    woodDark: '#211612', woodMid: '#573521', woodRim: '#f2b857',
    floorDark: '#241914', floorPool: '#694124',
    skyTop: '#6ca1b0', skyMid: '#e8a84c', skyLow: '#ffe394', skySun: '#fff8d6',
    hills: '#2b454c', rim: '#ffd678', hudBorder: '#e0ab53',
    hudFill: 'rgba(15, 29, 36, 0.89)', hudText: '#fff2d9',
    beam: [0.25, 0.13, 0.0], vignette: 0.62,
  },
  dusk: {
    wallTop: '#131722', wallMid: '#2c191a', wallLow: '#1b242c',
    tealShadow: '#0c1d26', tealBounce: '#183745',
    woodDark: '#181012', woodMid: '#3b2018', woodRim: '#e87e38',
    floorDark: '#141013', floorPool: '#3d2016',
    skyTop: '#141b33', skyMid: '#7d2d3b', skyLow: '#f28130', skySun: '#ffbe59',
    hills: '#1a1829', rim: '#ff9b47', hudBorder: '#d97a36',
    hudFill: 'rgba(14, 18, 26, 0.90)', hudText: '#fce6ca',
    beam: [0.20, 0.11, 0.0], vignette: 0.72,
  },
};

// The four satchel items. Slots 1-2 are filled from the start; slots 3-4
// start as subtle empty sockets and fill as the puzzle advances.
export const ITEMS = {
  duster: { id: 'duster', name: 'Feather Duster', slot: 0 },
  photo: { id: 'photo', name: 'Old Photo', slot: 1 },
  key: { id: 'key', name: 'Brass Key', slot: 2 },
  chart: { id: 'chart', name: 'Star Chart', slot: 3 },
};

// Every line Aira can say. A click never fails silently: each guard has
// its own hint line that points at the next step.
export const LINES = {
  opening: "Maghrib is almost here — I have to find Grandma's ring before dark! Grandma handed me her old photo, and I grabbed the feather duster on my way up.",
  photoNote: "The back of the photo, in Grandma's handwriting: “I hid it where the stars watch.” The stars… the telescope!",
  gramophoneHint: 'The horn and needle are choked with attic dust — maybe I can sweep it clean. (Try the feather duster on it.)',
  gramophonePlays: 'The gramophone crackles to life — Grandma’s favourite song! And look — something brass tumbled out onto the crate… a key!',
  keyPickup: 'A brass key! It looks old and heavy — the kind that opens a trunk.',
  trunkHint: 'Locked tight with a heavy brass padlock. I need a key.',
  trunkOpen: "The trunk clicks open! No ring inside… but Grandma's star chart, folded so carefully. The stars will show me where to look.",
  telescopeHint: 'Through the lens I can see the outer roof eaves and an empty-looking sky… without knowing which star Grandma meant, I don’t know where to aim.',
  telescopeAim: 'The chart says: align under the Evening Star, above the outer gable… wait — something golden is glinting inside that magpie nest!',
  windowHint: 'Just the late afternoon light… wait, there’s a bird’s nest out on the outer eave. Too far to see clearly from here.',
  windowNest: 'There it is — Grandma’s ring, tucked into the magpie’s nest, catching the last light!',
  ending: 'I found it! Grandma’s wedding ring — the last point of light as maghrib falls. She’ll be so happy.',
  selectDuster: 'Feather duster — ready. What needs sweeping?',
  selectPhoto: 'Grandma’s old photo. I wonder what the note on the back says…',
  selectKey: 'Brass key — ready. What does it unlock?',
  selectChart: 'Star chart — ready. The telescope will know where to aim.',
  idle: 'Somewhere in this attic is Grandma’s ring. The gramophone, the trunk, the telescope…',
};

// Deterministic seeded random (mulberry32) so dust motes, brush dabs and
// god-ray shimmer are identical on every load — screenshots are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Lerp helpers for the palette crossfade.
export function lerp(a, b, t) { return a + (b - a) * t; }
export function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mixHex(h1, h2, t) {
  const a = hexRgb(h1), b = hexRgb(h2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}
export function mixRgba(rgba, hex, t) {
  // rgba string "rgba(r,g,b,a)" mixed toward a hex colour, alpha kept.
  const m = rgba.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/);
  const b = hexRgb(hex);
  return `rgba(${Math.round(lerp(+m[1], b[0], t))},${Math.round(lerp(+m[2], b[1], t))},${Math.round(lerp(+m[3], b[2], t))},${m[4]})`;
}
