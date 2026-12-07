// Grandma's Attic — painterly canvas renderer.
//
// One 1280x720 scene painted in strict back-to-front layers: warm wall
// washes, perspective floorboards, the round window with its outer nest,
// clutter, roof beams, glowing hotspots, Aira, volumetric god-rays, dust
// motes, labels, vignette, then the HUD. Nothing is a flat fill: every
// surface is a gradient with a warm honey lit side and a cool teal shadow
// side, lit from the window at (640, 225).
//
// The palette lerps from gold afternoon to maghrib dusk as the puzzle
// milestones advance, so the light temperature, shadow colour and window
// colour shift gradually — the ring stays the brightest point at the end.

import {
  CANVAS_W, CANVAS_H, WINDOW, NEST, HOTSPOTS, KEY_SPOT, AIRA, HUD,
  DIALOGUE, SATCHEL, PALETTES, ITEMS, mulberry32, mixHex, mixRgba, lerp,
} from './config.js';

// Seeded scatters, fixed once, so every load paints the same attic.
const dabRand = mulberry32(20261206);
const BRUSH_DABS = Array.from({ length: 95 }, () => ({
  x: dabRand() * CANVAS_W, y: dabRand() * 500,
  rx: 28 + dabRand() * 90, ry: 10 + dabRand() * 34,
  rot: (dabRand() - 0.5) * 0.9, warm: dabRand() > 0.45,
  a: 0.025 + dabRand() * 0.02,
}));
const moteRand = mulberry32(777);
const MOTES = Array.from({ length: 58 }, (_, i) => {
  const along = moteRand();
  return {
    bx: 640 - along * 110 + (moteRand() - 0.5) * 260 * (0.4 + along),
    by: 200 + along * 380 + (moteRand() - 0.5) * 60,
    r: 1.5 + moteRand() * 4.2, ampX: 6 + moteRand() * 14, ampY: 5 + moteRand() * 12,
    sp: 0.35 + moteRand() * 0.65, ph: moteRand() * Math.PI * 2,
    a: 0.32 + moteRand() * 0.62,
  };
});
const NOTE_SEED = mulberry32(4242);
const NOTES = Array.from({ length: 7 }, (_, i) => ({
  x: 300 + NOTE_SEED() * 60, y: 330 + NOTE_SEED() * 40,
  sp: 14 + NOTE_SEED() * 12, ph: NOTE_SEED() * Math.PI * 2, size: 13 + NOTE_SEED() * 7,
}));

// Dusk easing: the renderer chases the state's target so the ending
// crossfades over ~1.5s instead of snapping.
let duskAnim = 0;

function pal(state) {
  const t = duskAnim;
  const n = PALETTES.normal, d = PALETTES.dusk;
  const out = {};
  for (const k of ['wallTop', 'wallMid', 'wallLow', 'tealShadow', 'tealBounce',
    'woodDark', 'woodMid', 'woodRim', 'floorDark', 'floorPool', 'skyTop',
    'skyMid', 'skyLow', 'skySun', 'hills', 'rim', 'hudBorder', 'hudText']) {
    out[k] = mixHex(n[k], d[k], t);
  }
  out.hudFill = mixRgba(n.hudFill, d.hudFill.slice(0, 7) === 'rgba(14' ? '#0e121a' : '#0e121a', t);
  out.beam = n.beam.map((v, i) => lerp(v, d.beam[i], t));
  out.vignette = lerp(n.vignette, d.vignette, t);
  out.duskT = t;
  return out;
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

function contactShadow(ctx, x, y, rx) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(1, 0.23);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, 'rgba(10,6,4,0.55)'); g.addColorStop(1, 'rgba(10,6,4,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- Layer 1: back gable wall -------------------------------------------
function drawWall(ctx, p) {
  const g = ctx.createLinearGradient(0, 0, 0, 500);
  g.addColorStop(0, p.wallTop); g.addColorStop(0.45, p.wallMid); g.addColorStop(1, p.wallLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, CANVAS_W, 500);
  // Warm bounce of window light on the plaster.
  const bounce = ctx.createRadialGradient(640, 225, 40, 640, 225, 560);
  bounce.addColorStop(0, 'rgba(255,214,120,0.34)');
  bounce.addColorStop(0.5, 'rgba(255,190,100,0.15)');
  bounce.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = bounce; ctx.fillRect(0, 0, CANVAS_W, 500);
  // Vertical plank seams.
  for (let x = 34; x < CANVAS_W; x += 68) {
    const sg = ctx.createLinearGradient(x, 0, x + 12, 0);
    sg.addColorStop(0, 'rgba(8,10,12,0)'); sg.addColorStop(0.5, 'rgba(8,10,12,0.34)');
    sg.addColorStop(1, 'rgba(242,184,87,0.04)');
    ctx.fillStyle = sg; ctx.fillRect(x, 0, 12, 500);
  }
  // Soft painterly brush dabs, warm ochre against cool teal.
  for (const d of BRUSH_DABS) {
    ctx.save();
    ctx.translate(d.x, d.y); ctx.rotate(d.rot);
    const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, d.rx);
    rg.addColorStop(0, d.warm ? `rgba(214,140,70,${d.a})` : `rgba(31,71,82,${d.a})`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.ellipse(0, 0, d.rx, d.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ---- Layer 2: perspective floorboards ------------------------------------
function drawFloor(ctx, p) {
  const g = ctx.createLinearGradient(0, 465, 0, CANVAS_H);
  g.addColorStop(0, p.woodMid); g.addColorStop(0.55, p.floorDark); g.addColorStop(1, '#120d0a');
  ctx.fillStyle = g; ctx.fillRect(0, 465, CANVAS_W, CANVAS_H - 465);
  // Seams converging on the vanishing point (640, 210).
  ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(12,7,5,0.55)';
  for (let i = -16; i <= 16; i++) {
    const x0 = 640 + i * 52;
    ctx.beginPath(); ctx.moveTo(x0, 465); ctx.lineTo(640 + i * 150, CANVAS_H); ctx.stroke();
  }
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(242,184,87,0.10)';
  for (let i = -16; i <= 16; i++) {
    const x0 = 640 + i * 52 + 3;
    ctx.beginPath(); ctx.moveTo(x0, 465); ctx.lineTo(640 + i * 150 + 4, CANVAS_H); ctx.stroke();
  }
  // Horizontal plank joints.
  ctx.strokeStyle = 'rgba(12,7,5,0.4)'; ctx.lineWidth = 2;
  for (const y of [486, 514, 548, 590]) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); ctx.stroke();
  }
  // The pool of window light on the floor.
  ctx.save();
  ctx.translate(585, 535); ctx.scale(1, 0.42);
  const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 285);
  pool.addColorStop(0, `rgba(255,214,130,${0.36 - p.duskT * 0.08})`);
  pool.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = pool; ctx.beginPath(); ctx.arc(0, 0, 285, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---- Layer 3: round window + outer nest ----------------------------------
function drawWindow(ctx, p, state, t) {
  const { x, y, r } = WINDOW;
  // Ambient glow around the frame.
  const glow = ctx.createRadialGradient(x, y, 84, x, y, 152);
  glow.addColorStop(0, 'rgba(255,220,140,0.45)'); glow.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 152, 0, Math.PI * 2); ctx.fill();
  // Sky inside the circle.
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const sky = ctx.createLinearGradient(0, y - r, 0, y + r);
  sky.addColorStop(0, p.skyTop); sky.addColorStop(0.45, p.skyMid);
  sky.addColorStop(0.8, p.skyLow); sky.addColorStop(1, p.skySun);
  ctx.fillStyle = sky; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // Sun disc, sinking as dusk falls.
  const sunY = y + 16 + p.duskT * 28;
  const sun = ctx.createRadialGradient(x, sunY, 4, x, sunY, 54);
  sun.addColorStop(0, p.skySun); sun.addColorStop(0.6, 'rgba(255,230,160,0.55)');
  sun.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(x, sunY, 54, 0, Math.PI * 2); ctx.fill();
  // Dusk: crescent moon + first stars fade in.
  if (p.duskT > 0.15) {
    ctx.fillStyle = `rgba(252,240,210,${0.9 * p.duskT})`;
    ctx.beginPath(); ctx.arc(x - 42, y - 48, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.skyTop;
    ctx.beginPath(); ctx.arc(x - 36, y - 52, 11, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 4; i++) {
      const sx = x - 60 + i * 34, sy = y - 62 + (i % 2) * 18;
      const tw = 1.4 + 0.8 * Math.abs(Math.sin(t * 1.4 + i * 2.1));
      ctx.fillStyle = `rgba(255,244,200,${(0.55 + 0.4 * tw) * p.duskT})`;
      ctx.beginPath(); ctx.arc(sx, sy, tw, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Distant hills silhouette.
  ctx.fillStyle = p.hills;
  ctx.beginPath();
  ctx.moveTo(x - r, y + 58);
  ctx.quadraticCurveTo(x - 40, y + 28, x + 10, y + 52);
  ctx.quadraticCurveTo(x + 55, y + 70, x + r, y + 44);
  ctx.lineTo(x + r, y + r); ctx.lineTo(x - r, y + r); ctx.closePath(); ctx.fill();
  // The nest: twig silhouette on the outer ledge, lower-right of the pane.
  drawNest(ctx, p, state, t);
  // Diagonal glass sheen.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.moveTo(x - 70, y - r); ctx.lineTo(x - 10, y - r); ctx.lineTo(x - 60, y + r); ctx.lineTo(x - r, y + r);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Cross muntins with a sunlit bevel.
  ctx.strokeStyle = p.woodMid; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,120,0.28)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - r, y + 5); ctx.lineTo(x + r, y + 5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 5, y - r); ctx.lineTo(x + 5, y + r); ctx.stroke();
  // Timber frame + teal outer shadow rim.
  const frame = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  frame.addColorStop(0, p.woodRim); frame.addColorStop(0.5, p.woodMid); frame.addColorStop(1, p.woodDark);
  ctx.strokeStyle = frame; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(19,48,58,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r + 13, 0, Math.PI * 2); ctx.stroke();
}

function drawNest(ctx, p, state, t) {
  const nx = NEST.x, ny = NEST.y;
  // Twig cup: layered quadratic strokes, chunky enough to read as a nest
  // silhouette through the pane even before the ring glints.
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const a = -0.15 * i + 0.2;
    ctx.strokeStyle = i % 2 ? '#966338' : '#2e1a0e';
    ctx.lineWidth = 3.2 - (i % 3) * 0.6;
    ctx.beginPath();
    ctx.moveTo(nx - 26, ny + 4 + i * 1.6);
    ctx.quadraticCurveTo(nx + a * 34, ny + 18 + (i % 4), nx + 26, ny + 2 + i * 1.4);
    ctx.stroke();
  }
  // The ring: a dim gold hint before it is spotted, a bright glint after.
  const spotted = state.ringSpotted || state.ringFound;
  const glint = spotted ? 0.65 + 0.35 * Math.sin(t * 3.2) : 0.22;
  ctx.save();
  ctx.translate(nx + 2, ny - 2);
  ctx.fillStyle = `rgba(255,214,120,${0.35 + glint * 0.65})`;
  ctx.beginPath(); ctx.ellipse(0, 0, 6.2, 4.0, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(255,240,180,${glint})`; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(0, 0, 6.2, 4.0, -0.3, 0, Math.PI * 2); ctx.stroke();
  if (spotted) {
    ctx.strokeStyle = `rgba(255,246,200,${0.5 + 0.5 * Math.sin(t * 3.2)})`;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 9, Math.sin(ang) * 9);
      ctx.lineTo(Math.cos(ang) * 15, Math.sin(ang) * 15);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---- Layer 4: attic clutter ----------------------------------------------
function drawClutter(ctx, p) {
  // Left crates.
  contactShadow(ctx, 150, 560, 110);
  const crate = ctx.createLinearGradient(90, 470, 210, 570);
  crate.addColorStop(0, p.woodMid); crate.addColorStop(1, p.tealShadow);
  ctx.fillStyle = crate; ctx.fillRect(92, 478, 118, 82);
  ctx.fillStyle = p.woodDark; ctx.fillRect(92, 478, 118, 8);
  ctx.strokeStyle = 'rgba(242,184,87,0.28)'; ctx.lineWidth = 2.2;
  ctx.strokeRect(92, 478, 118, 82);
  ctx.fillStyle = crate; ctx.fillRect(140, 428, 84, 52);
  ctx.strokeRect(140, 428, 84, 52);
  // Leaning rolled rug.
  ctx.save();
  ctx.translate(238, 520); ctx.rotate(0.28);
  const rug = ctx.createLinearGradient(-14, 0, 14, 0);
  rug.addColorStop(0, '#7a3b2e'); rug.addColorStop(0.5, '#a85f3f'); rug.addColorStop(1, p.tealShadow);
  ctx.fillStyle = rug; roundRect(ctx, -13, -58, 26, 116, 12); ctx.fill();
  ctx.restore();
  contactShadow(ctx, 240, 578, 40);
  // Right shelf + leaning painting.
  contactShadow(ctx, 1120, 560, 110);
  const shelf = ctx.createLinearGradient(1050, 400, 1210, 520);
  shelf.addColorStop(0, p.woodMid); shelf.addColorStop(1, p.tealShadow);
  ctx.fillStyle = shelf; ctx.fillRect(1052, 402, 158, 118);
  ctx.fillStyle = p.woodDark; ctx.fillRect(1052, 402, 158, 10);
  ctx.strokeStyle = 'rgba(242,184,87,0.28)'; ctx.lineWidth = 2.2;
  ctx.strokeRect(1052, 402, 158, 118);
  // Books on the shelf, spines leaning.
  const bookCols = ['#8a4a2f', '#4a6a72', '#a87c3f', '#5d3a4a'];
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = bookCols[i % 4];
    ctx.save(); ctx.translate(1072 + i * 24, 396); ctx.rotate(i === 4 ? 0.22 : 0);
    ctx.fillRect(-8, -34, 16, 34); ctx.restore();
  }
  // Leaning painting, gilt frame, dusky landscape inside.
  ctx.save();
  ctx.translate(1150, 430); ctx.rotate(-0.1);
  ctx.fillStyle = '#6d4a22'; ctx.fillRect(-52, -66, 104, 132);
  ctx.fillStyle = p.skyMid; ctx.fillRect(-44, -58, 88, 116);
  ctx.fillStyle = p.hills; ctx.fillRect(-44, 6, 88, 52);
  ctx.strokeStyle = p.rim; ctx.lineWidth = 2; ctx.strokeRect(-52, -66, 104, 132);
  ctx.restore();
}

// ---- Layer 5: roof beams ---------------------------------------------------
function drawBeams(ctx, p) {
  // Knee braces first, so the roof slopes cap their upper ends.
  ctx.strokeStyle = p.woodMid; ctx.lineWidth = 22; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(60, 300); ctx.lineTo(150, 190); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1220, 300); ctx.lineTo(1130, 190); ctx.stroke();
  // Slanted roof slopes.
  const slopeL = ctx.createLinearGradient(0, 0, 640, 295);
  slopeL.addColorStop(0, p.woodDark); slopeL.addColorStop(1, p.woodMid);
  ctx.fillStyle = slopeL;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(640, 0); ctx.lineTo(640, 38); ctx.lineTo(0, 295); ctx.closePath(); ctx.fill();
  const slopeR = ctx.createLinearGradient(1280, 0, 640, 295);
  slopeR.addColorStop(0, p.woodDark); slopeR.addColorStop(1, p.woodMid);
  ctx.fillStyle = slopeR;
  ctx.beginPath(); ctx.moveTo(1280, 0); ctx.lineTo(640, 0); ctx.lineTo(640, 38); ctx.lineTo(1280, 295); ctx.closePath(); ctx.fill();
  // Collar tie beam + king post.
  ctx.fillStyle = p.woodMid; ctx.fillRect(425, 110, 430, 24);
  ctx.fillStyle = p.woodDark; ctx.fillRect(628, 36, 24, 78);
  ctx.strokeStyle = 'rgba(242,184,87,0.28)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(425, 112); ctx.lineTo(855, 112); ctx.stroke();
  // Foreground rafters with warm rim highlights.
  ctx.fillStyle = p.woodDark;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(34, 0); ctx.lineTo(120, 295); ctx.lineTo(86, 295); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1280, 0); ctx.lineTo(1246, 0); ctx.lineTo(1160, 295); ctx.lineTo(1194, 295); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(242,184,87,0.28)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(120, 295); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1246, 0); ctx.lineTo(1160, 295); ctx.stroke();
  // Cobweb arcs in the corners.
  ctx.strokeStyle = 'rgba(255,240,200,0.16)'; ctx.lineWidth = 1.2;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath(); ctx.arc(0, 0, i * 26, 0, Math.PI / 2.4); ctx.stroke();
    ctx.beginPath(); ctx.arc(1280, 0, i * 26, Math.PI - Math.PI / 2.4, Math.PI); ctx.stroke();
  }
}

// ---- Layer 6: hotspot affordance halos ------------------------------------
// One focal glow per hotspot, pulsing softly. The gramophone glows a touch
// brighter while it plays; nothing else competes with it.
function drawHalos(ctx, state, hover, t) {
  for (const key of ['gramophone', 'trunk', 'telescope']) {
    const h = HOTSPOTS[key];
    const isHover = hover === key;
    const base = 0.12 + 0.07 * (0.55 + 0.45 * Math.sin(2.8 * t + h.x));
    let alpha = isHover ? 0.34 : base;
    if (key === 'gramophone' && state.gramophoneClean) alpha = Math.max(alpha, 0.22);
    const R = h.r * (isHover ? 1.12 : 0.96);
    const g = ctx.createRadialGradient(h.x, h.y, R * 0.18, h.x, h.y, R);
    g.addColorStop(0, `rgba(255,214,120,${alpha})`);
    g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(h.x, h.y, R, 0, Math.PI * 2); ctx.fill();
  }
  // The window glows when the ring is spotted — the eye goes to the nest.
  if (state.ringSpotted && !state.ringFound) {
    const g = ctx.createRadialGradient(WINDOW.x, WINDOW.y, 20, WINDOW.x, WINDOW.y, 150);
    g.addColorStop(0, `rgba(255,220,140,${0.18 + 0.1 * Math.sin(2.8 * t)})`);
    g.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(WINDOW.x, WINDOW.y, 150, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- Layer 7: the three hotspot props --------------------------------------
function drawGramophone(ctx, p, state, t) {
  const cx = 290, cy = 418;
  contactShadow(ctx, cx, 540, 120);
  // Crate it stands on.
  const crate = ctx.createLinearGradient(cx - 80, cy + 40, cx + 80, cy + 120);
  crate.addColorStop(0, p.woodMid); crate.addColorStop(1, p.tealShadow);
  ctx.fillStyle = crate; ctx.fillRect(cx - 82, cy + 62, 164, 62);
  ctx.strokeStyle = 'rgba(242,184,87,0.28)'; ctx.lineWidth = 2;
  ctx.strokeRect(cx - 82, cy + 62, 164, 62);
  // Mahogany box.
  const box = ctx.createLinearGradient(cx - 62, cy - 8, cx + 62, cy + 46);
  box.addColorStop(0, '#7a3b22'); box.addColorStop(0.5, '#4a2415'); box.addColorStop(1, p.tealShadow);
  ctx.fillStyle = box; roundRect(ctx, cx - 62, cy - 6, 124, 52, 6); ctx.fill();
  ctx.strokeStyle = p.rim; ctx.lineWidth = 1.6; roundRect(ctx, cx - 62, cy - 6, 124, 52, 6); ctx.stroke();
  // Vinyl disc — a record spins around its spindle, so the disc itself
  // stays flat and only a light streak travels around it while it plays.
  ctx.save();
  ctx.translate(cx - 8, cy - 14);
  ctx.fillStyle = '#181210';
  ctx.beginPath(); ctx.ellipse(0, 0, 40, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(0, 0, 28, 8, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
  if (state.gramophoneClean) {
    const a = t * 1.8;
    ctx.strokeStyle = 'rgba(255,230,170,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 5.4);
    ctx.lineTo(Math.cos(a) * 34, Math.sin(a) * 10.2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#c98a3f';
  ctx.beginPath(); ctx.ellipse(cx - 8, cy - 14, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
  // Swan-neck brass arm + flared morning-glory horn, kept low and tight
  // to the box so it never reads as a shape floating over Aira's head.
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx + 48, cy + 28); ctx.quadraticCurveTo(cx + 70, cy - 6, cx + 54, cy - 44); ctx.stroke();
  const horn = ctx.createLinearGradient(cx + 40, cy - 96, cx + 104, cy - 28);
  horn.addColorStop(0, '#f6cf6d'); horn.addColorStop(0.5, '#c9973f');
  horn.addColorStop(0.85, '#7a5426'); horn.addColorStop(1, '#4a2c14');
  ctx.fillStyle = horn;
  ctx.beginPath();
  ctx.moveTo(cx + 54, cy - 44);
  ctx.quadraticCurveTo(cx + 86, cy - 88, cx + 112, cy - 70);
  ctx.quadraticCurveTo(cx + 96, cy - 38, cx + 66, cy - 30);
  ctx.closePath(); ctx.fill();
  const mouth = ctx.createRadialGradient(cx + 100, cy - 56, 2, cx + 100, cy - 56, 22);
  mouth.addColorStop(0, 'rgba(20,10,6,0.9)'); mouth.addColorStop(1, 'rgba(20,10,6,0)');
  ctx.fillStyle = mouth;
  ctx.beginPath(); ctx.ellipse(cx + 100, cy - 56, 18, 12, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.4)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + 62 + i * 9, cy - 50 + i * 5);
    ctx.quadraticCurveTo(cx + 84 + i * 7, cy - 72, cx + 102, cy - 64 + i * 3);
    ctx.stroke();
  }
  // The dropped brass key, glinting beside the gramophone (shot 2's moment).
  if (state.keyDropped && !state.keyCollected) {
    const kx = KEY_SPOT.x, ky = KEY_SPOT.y;
    const glint = 0.55 + 0.45 * Math.sin(t * 3.4);
    const kg = ctx.createRadialGradient(kx, ky, 2, kx, ky, 34);
    kg.addColorStop(0, `rgba(255,220,140,${0.5 * glint})`); kg.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = kg; ctx.beginPath(); ctx.arc(kx, ky, 34, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(kx, ky); ctx.rotate(-0.5);
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath(); ctx.arc(-6, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(0, -3, 18, 6);
    ctx.fillRect(13, 3, 4, 7); ctx.fillRect(18, 3, 4, 5);
    ctx.strokeStyle = `rgba(255,246,200,${glint})`; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(-6, 0, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // Floating music notes while it plays.
  if (state.gramophoneClean) drawNotes(ctx, t);
}

function drawNotes(ctx, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,220,140,0.9)';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  const glyphs = ['♪', '♫', '♪', '♫', '♪', '♫', '♪'];
  for (let i = 0; i < NOTES.length; i++) {
    const n = NOTES[i];
    const rise = ((t * n.sp + n.ph * 30) % 90);
    const alpha = rise < 70 ? 0.95 - rise / 110 : 0;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = `bold ${n.size}px Georgia, serif`;
    ctx.fillText(glyphs[i], n.x + Math.sin(t + n.ph) * 8, n.y - rise);
  }
  ctx.restore();
}

function drawTrunk(ctx, p, state, t) {
  const x0 = 502, x1 = 678, y0 = 428, y1 = 520;
  contactShadow(ctx, 590, 528, 120);
  const body = ctx.createLinearGradient(x0, y0, x1, y1);
  body.addColorStop(0, '#6d3a20'); body.addColorStop(0.5, '#4a2415'); body.addColorStop(1, p.tealShadow);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x0, y1); ctx.lineTo(x0, y0 + 34);
  ctx.quadraticCurveTo((x0 + x1) / 2, y0 - 26, x1, y0 + 34);
  ctx.lineTo(x1, y1); ctx.closePath(); ctx.fill();
  // Sunlit top rim on the domed lid.
  ctx.strokeStyle = 'rgba(240,178,84,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0 + 4, y0 + 32);
  ctx.quadraticCurveTo((x0 + x1) / 2, y0 - 22, x1 - 4, y0 + 32);
  ctx.stroke();
  // Leather straps with brass studs.
  ctx.fillStyle = '#2c160c';
  ctx.fillRect(x0 + 26, y0 - 2, 16, y1 - y0 + 2);
  ctx.fillRect(x1 - 42, y0 - 2, 16, y1 - y0 + 2);
  ctx.fillStyle = '#d9a441';
  for (const sy of [y0 + 22, y0 + 62, y0 + 96]) {
    ctx.beginPath(); ctx.arc(x0 + 34, sy, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x1 - 34, sy, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // Brass lockplate + keyhole — or the open lid with the chart's glow.
  if (state.trunkOpened) {
    ctx.fillStyle = '#1c0f08';
    ctx.beginPath();
    ctx.moveTo(x0 + 10, y0 + 30);
    ctx.quadraticCurveTo((x0 + x1) / 2, y0 - 60, x1 - 10, y0 + 30);
    ctx.lineTo(x1 - 10, y0 + 44);
    ctx.quadraticCurveTo((x0 + x1) / 2, y0 - 8, x0 + 10, y0 + 44);
    ctx.closePath(); ctx.fill();
    const cg = ctx.createRadialGradient(590, y0 + 30, 2, 590, y0 + 30, 38);
    cg.addColorStop(0, 'rgba(255,226,150,0.5)'); cg.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(590, y0 + 30, 38, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#c9973f';
    roundRect(ctx, 576, y0 + 34, 28, 34, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,160,0.6)'; ctx.lineWidth = 1.4;
    roundRect(ctx, 576, y0 + 34, 28, 34, 4); ctx.stroke();
    ctx.fillStyle = '#1c0f08';
    ctx.beginPath(); ctx.arc(590, y0 + 46, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(588, y0 + 46, 4, 10);
  }
}

function drawTelescope(ctx, p, state, t) {
  const px = 946, py = 382;
  contactShadow(ctx, px, 540, 110);
  // Tripod legs, mahogany with warm edge highlights.
  ctx.strokeStyle = '#4a2415'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px, py + 40); ctx.lineTo(px - 52, py + 158); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px, py + 40); ctx.lineTo(px + 52, py + 158); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px, py + 40); ctx.lineTo(px, py + 162); ctx.stroke();
  ctx.strokeStyle = 'rgba(242,184,87,0.3)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px - 2, py + 44); ctx.lineTo(px - 50, py + 156); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px + 2, py + 44); ctx.lineTo(px + 50, py + 156); ctx.stroke();
  // Brass yoke + tapered tube aimed up-left at the round window (-0.48 rad).
  ctx.fillStyle = '#c9973f';
  ctx.beginPath(); ctx.arc(px, py + 38, 12, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(px, py + 20); ctx.rotate(-0.48);
  const tube = ctx.createLinearGradient(-70, 0, 70, 0);
  tube.addColorStop(0, '#8a5f24'); tube.addColorStop(0.5, '#e8b64c'); tube.addColorStop(1, '#7a5426');
  ctx.fillStyle = tube;
  ctx.beginPath();
  ctx.moveTo(-72, -13); ctx.lineTo(66, -7); ctx.lineTo(66, 7); ctx.lineTo(-72, 13);
  ctx.closePath(); ctx.fill();
  // Collar rings.
  ctx.strokeStyle = '#f6cf6d'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-30, -13); ctx.lineTo(-30, 13); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, -10); ctx.lineTo(20, 10); ctx.stroke();
  // Objective lens glint at the sky end.
  ctx.fillStyle = '#2e5f7a';
  ctx.beginPath(); ctx.ellipse(-72, 0, 6, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(180,220,255,${0.5 + 0.3 * Math.sin(t * 2.2)})`;
  ctx.beginPath(); ctx.ellipse(-72, -3, 2.4, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Constellation overlay once chart + telescope align (shot 3's moment):
  // chart -> telescope -> nest reads as one causal chain.
  if (state.ringSpotted) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,236,170,0.9)'; ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(px - 60, py - 40);
    ctx.lineTo(760, 300); ctx.lineTo(NEST.x, NEST.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,240,190,0.95)';
    for (const [sx, sy] of [[px - 60, py - 40], [760, 300], [NEST.x, NEST.y]]) {
      ctx.beginPath(); ctx.arc(sx, sy, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

// ---- Layer 8: Aira ----------------------------------------------------------
// Big and readable: ~178px tall, terracotta cardigan over a cream tunic,
// teal trousers, scarf with a trailing ribbon, tousled hair with a warm rim
// light. She sways gently and breathes; she faces right, toward the light.
function drawAira(ctx, p, state, t) {
  const sway = 2.6 * Math.sin(1.85 * t);
  const breath = 1.6 * Math.sin(2.9 * t);
  const x = AIRA.x + sway;
  const ground = AIRA.y;
  const happy = state.gramophoneClean && !state.ringFound;
  contactShadow(ctx, x, ground + 4, 58);
  ctx.save();
  ctx.translate(x, ground);
  // Boots.
  ctx.fillStyle = '#3a2112';
  roundRect(ctx, -22, -26, 18, 26, 5); ctx.fill();
  roundRect(ctx, 4, -26, 18, 26, 5); ctx.fill();
  // Teal trousers, tapered.
  const pants = ctx.createLinearGradient(-20, -86, 20, -20);
  pants.addColorStop(0, '#2e6a72'); pants.addColorStop(1, '#13303a');
  ctx.fillStyle = pants;
  ctx.beginPath();
  ctx.moveTo(-19, -88); ctx.lineTo(19, -88); ctx.lineTo(15, -24); ctx.lineTo(3, -24);
  ctx.lineTo(0, -58); ctx.lineTo(-3, -24); ctx.lineTo(-15, -24); ctx.closePath(); ctx.fill();
  // Cream tunic + open terracotta cardigan, lit on the window-facing side.
  const tunic = ctx.createLinearGradient(-26, -150, 26, -80);
  tunic.addColorStop(0, '#f7e8c8'); tunic.addColorStop(1, '#d9b98a');
  ctx.fillStyle = tunic;
  ctx.beginPath();
  ctx.moveTo(-24, -152 + breath * 0.4); ctx.quadraticCurveTo(0, -160 + breath, 24, -152 + breath * 0.4);
  ctx.lineTo(27, -88); ctx.lineTo(-27, -88); ctx.closePath(); ctx.fill();
  const cardi = ctx.createLinearGradient(-30, -150, 30, -84);
  cardi.addColorStop(0, '#b45a34'); cardi.addColorStop(1, '#7a3b22');
  ctx.fillStyle = cardi;
  ctx.beginPath(); ctx.moveTo(-27, -152); ctx.lineTo(-12, -152); ctx.lineTo(-16, -88); ctx.lineTo(-30, -88); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(27, -152); ctx.lineTo(12, -152); ctx.lineTo(16, -88); ctx.lineTo(30, -88); ctx.closePath(); ctx.fill();
  // Arms thrown up in joy the moment the ring is found — the ending beat.
  // Driven only by the existing ringFound flag: no new state, no new path.
  if (state.ringFound) {
    const sleeve = ctx.createLinearGradient(-44, -192, 44, -140);
    sleeve.addColorStop(0, '#b45a34'); sleeve.addColorStop(1, '#7a3b22');
    ctx.strokeStyle = sleeve; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-24, -146); ctx.quadraticCurveTo(-38, -168, -44, -188); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, -146); ctx.quadraticCurveTo(38, -168, 44, -188); ctx.stroke();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath(); ctx.arc(-44, -192, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(44, -192, 6, 0, Math.PI * 2); ctx.fill();
  }
  // Diagonal satchel strap.
  ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-24, -150); ctx.lineTo(22, -96); ctx.stroke();
  // Scarf + trailing ribbon, fluttering.
  ctx.fillStyle = '#c94f43';
  ctx.beginPath();
  ctx.moveTo(-16, -156); ctx.quadraticCurveTo(0, -148, 16, -156);
  ctx.lineTo(12, -146); ctx.quadraticCurveTo(0, -140, -12, -146); ctx.closePath(); ctx.fill();
  const flutter = Math.sin(t * 2.4) * 5;
  ctx.beginPath();
  ctx.moveTo(-14, -150); ctx.quadraticCurveTo(-34, -146 + flutter, -46, -132 + flutter);
  ctx.lineTo(-38, -126 + flutter); ctx.quadraticCurveTo(-26, -138, -12, -142); ctx.closePath(); ctx.fill();
  // Head: warm shaded face, curious eyes angled toward the window.
  const face = ctx.createLinearGradient(-16, -196, 16, -158);
  face.addColorStop(0, '#f2c9a0'); face.addColorStop(1, '#d99a6a');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.ellipse(0, -172 + breath * 0.3, 17, 19, 0, 0, Math.PI * 2); ctx.fill();
  // Eyes looking right, toward the gramophone and the light.
  ctx.fillStyle = '#241812';
  ctx.beginPath(); ctx.ellipse(6, -174 + breath * 0.3, 2.2, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-5, -174 + breath * 0.3, 2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
  // Smile when the gramophone plays; a soft open-mouth wonder at the end.
  ctx.strokeStyle = '#8a4a30'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (state.ringFound) { ctx.arc(2, -162 + breath * 0.3, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); }
  else if (happy) { ctx.arc(2, -164 + breath * 0.3, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); }
  else { ctx.arc(2, -163 + breath * 0.3, 3, 0.2 * Math.PI, 0.8 * Math.PI); }
  ctx.stroke();
  // Tousled hair with a blended warm rim highlight on the light side.
  ctx.fillStyle = '#2a1a12';
  ctx.beginPath();
  ctx.moveTo(-18, -172);
  ctx.quadraticCurveTo(-20, -198, 0, -198); ctx.quadraticCurveTo(20, -198, 18, -172);
  ctx.quadraticCurveTo(14, -186, 8, -182); ctx.quadraticCurveTo(4, -192, 0, -184);
  ctx.quadraticCurveTo(-6, -192, -10, -183); ctx.quadraticCurveTo(-16, -186, -18, -172);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(242,184,87,0.52)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(6, -182, 15, -1.1, 0.9); ctx.stroke();
  ctx.restore();
}

// ---- Layer 9: volumetric window light ---------------------------------------
function drawGodRays(ctx, p, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  // Pass A: soft outer cone, blurred 18px.
  ctx.filter = 'blur(18px)';
  const cone = ctx.createLinearGradient(0, 182, 0, 585);
  cone.addColorStop(0, `rgba(255,220,140,${p.beam[0]})`);
  cone.addColorStop(0.55, `rgba(255,210,120,${p.beam[1]})`);
  cone.addColorStop(1, 'rgba(255,210,120,0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(562, 182); ctx.lineTo(718, 198); ctx.lineTo(860, 585); ctx.lineTo(295, 585);
  ctx.closePath(); ctx.fill();
  ctx.filter = 'none';
  // Pass B: three narrower sub-rays split by the muntins, gently shimmering.
  const shimmer = 0.92 + 0.08 * Math.sin(1.1 * t);
  const rays = [
    [600, 210, 700, 585, 0.18], [640, 210, 780, 585, 0.12], [580, 210, 620, 585, 0.08],
  ];
  for (const [x1, y1, x2, y2, a] of rays) {
    const rg = ctx.createLinearGradient(0, y1, 0, y2);
    rg.addColorStop(0, `rgba(255,224,150,${a * shimmer})`);
    rg.addColorStop(1, 'rgba(255,224,150,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(x1 - 14, y1); ctx.lineTo(x1 + 14, y1); ctx.lineTo(x2 + 46, y2); ctx.lineTo(x2 - 46, y2);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ---- Layer 10: floating dust motes ------------------------------------------
function drawMotes(ctx, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const m of MOTES) {
    const x = m.bx + Math.sin(t * m.sp + m.ph) * m.ampX;
    const y = m.by + Math.cos(t * m.sp * 0.8 + m.ph) * m.ampY;
    const g = ctx.createRadialGradient(x, y, 0, x, y, m.r * 2.8);
    g.addColorStop(0, `rgba(255,240,200,${m.a})`);
    g.addColorStop(0.35, `rgba(255,214,140,${m.a * 0.5})`);
    g.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, m.r * 2.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- Layer 11: hotspot pill labels -------------------------------------------
function drawLabels(ctx, state, hover) {
  ctx.save();
  ctx.font = '600 14px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const spots = [
    ['gramophone', HOTSPOTS.gramophone.x, 300],
    ['trunk', HOTSPOTS.trunk.x, 400],
    ['telescope', HOTSPOTS.telescope.x, 262],
  ];
  for (const [key, x, y] of spots) {
    const h = HOTSPOTS[key];
    const isHover = hover === key;
    let label = isHover ? h.hint : h.label;
    if (key === 'trunk' && state.trunkOpened) label = isHover ? h.hintOpen : h.labelOpen;
    const w = ctx.measureText(label).width + 26;
    ctx.globalAlpha = isHover ? 0.98 : 0.74;
    ctx.fillStyle = 'rgba(12,22,28,0.82)';
    roundRect(ctx, x - w / 2, y - 13, w, 26, 13); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,120,0.55)'; ctx.lineWidth = 1;
    roundRect(ctx, x - w / 2, y - 13, w, 26, 13); ctx.stroke();
    ctx.fillStyle = '#ffe9bd';
    ctx.fillText(label, x, y + 1);
  }
  ctx.restore();
}

// ---- Layer 12: vignette + linen tooth -----------------------------------------
function drawVignette(ctx, p) {
  const v = ctx.createRadialGradient(640, 310, 310, 640, 310, 760);
  v.addColorStop(0, 'rgba(10,8,6,0)');
  v.addColorStop(1, `rgba(10,8,6,${p.vignette})`);
  ctx.fillStyle = v; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Sparse linen strokes only — never per-pixel noise (it wrecks WebP/JPEG).
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,210,0.024)'; ctx.lineWidth = 1;
  const lr = mulberry32(99);
  for (let i = 0; i < 90; i++) {
    const y = lr() * CANVAS_H;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y + (lr() - 0.5) * 8); ctx.stroke();
  }
  ctx.restore();
}

// ---- Layer 13: HUD — dialogue + satchel ---------------------------------------
function drawItemIcon(ctx, id, x, y, used) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'duster') {
    // Feather duster: wooden handle + soft feather fan.
    ctx.strokeStyle = '#8a5f34'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, 14); ctx.lineTo(6, -6); ctx.stroke();
    ctx.fillStyle = '#e8d9b0';
    for (let i = -2; i <= 2; i++) {
      ctx.save(); ctx.rotate(i * 0.35);
      ctx.beginPath(); ctx.ellipse(12, -12, 12, 4.5, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (used) {
      // "Used" state: a small gold check, the duster stays in its slot.
      ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(10, 12); ctx.lineTo(15, 17); ctx.lineTo(23, 7); ctx.stroke();
    }
  } else if (id === 'photo') {
    ctx.fillStyle = '#f2e6c8';
    ctx.fillRect(-13, -15, 26, 30);
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 1.4; ctx.strokeRect(-13, -15, 26, 30);
    ctx.fillStyle = '#7a9a8a'; ctx.fillRect(-9, -11, 18, 12);
    ctx.fillStyle = '#3a5a4a';
    ctx.beginPath(); ctx.arc(0, -5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a4a3a';
    ctx.fillRect(-9, 4, 18, 2);
  } else if (id === 'key') {
    ctx.save(); ctx.rotate(-0.5);
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath(); ctx.arc(-7, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(0, -3, 18, 6);
    ctx.fillRect(13, 3, 4, 7); ctx.fillRect(18, 3, 4, 5);
    ctx.restore();
  } else if (id === 'chart') {
    ctx.fillStyle = '#1c2a44';
    ctx.fillRect(-13, -15, 26, 30);
    ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 1.2; ctx.strokeRect(-13, -15, 26, 30);
    ctx.strokeStyle = 'rgba(255,236,170,0.9)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(0, -8); ctx.lineTo(9, 2); ctx.stroke();
    ctx.fillStyle = '#ffe9bd';
    for (const [sx, sy] of [[-8, 8], [0, -8], [9, 2]]) {
      ctx.beginPath(); ctx.arc(sx, sy, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawHUD(ctx, p, state, hover) {
  // Dialogue card.
  ctx.fillStyle = p.hudFill;
  roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 10); ctx.fill();
  ctx.strokeStyle = p.hudBorder; ctx.lineWidth = 2;
  roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,120,0.22)'; ctx.lineWidth = 1;
  roundRect(ctx, DIALOGUE.x + 4, DIALOGUE.y + 4, DIALOGUE.w - 8, DIALOGUE.h - 8, 7); ctx.stroke();
  ctx.fillStyle = p.rim;
  ctx.font = '700 12px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const clock = state.ringFound ? 'Maghrib — dusk' : `${3 - state.duskLevel} steps to maghrib`;
  ctx.fillText(`AIRA  ·  ${clock}`, DIALOGUE.x + 18, DIALOGUE.y + 24);
  ctx.fillStyle = p.hudText;
  ctx.font = '21px Georgia, serif';
  wrapText(ctx, state.dialogue, DIALOGUE.x + 18, DIALOGUE.y + 52, DIALOGUE.w - 36, 26);
  // Satchel panel: 4 slots.
  ctx.fillStyle = p.hudFill;
  roundRect(ctx, SATCHEL.x, SATCHEL.y, SATCHEL.w, SATCHEL.h, 10); ctx.fill();
  ctx.strokeStyle = p.hudBorder; ctx.lineWidth = 2;
  roundRect(ctx, SATCHEL.x, SATCHEL.y, SATCHEL.w, SATCHEL.h, 10); ctx.stroke();
  ctx.fillStyle = p.rim;
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText('SATCHEL', SATCHEL.x + 16, SATCHEL.y + 24);
  const slotW = 84, slotH = 56, gap = 8;
  const sx0 = SATCHEL.x + 12, sy0 = SATCHEL.y + 32;
  const names = { duster: 'Duster', photo: 'Photo', key: 'Key', chart: 'Chart' };
  for (let i = 0; i < 4; i++) {
    const sx = sx0 + i * (slotW + gap), sy = sy0;
    const id = state.inventory[i];
    const selected = state.selected === id && id !== null;
    const g = ctx.createLinearGradient(sx, sy, sx, sy + slotH);
    g.addColorStop(0, 'rgba(255,220,150,0.14)'); g.addColorStop(1, 'rgba(10,18,22,0.35)');
    ctx.fillStyle = g;
    roundRect(ctx, sx, sy, slotW, slotH, 8); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd678' : 'rgba(255,214,120,0.4)';
    ctx.lineWidth = selected ? 2.5 : 1.4;
    roundRect(ctx, sx, sy, slotW, slotH, 8); ctx.stroke();
    if (id) {
      drawItemIcon(ctx, id, sx + 20, sy + 28, id === 'duster' && state.dusterUsed);
      ctx.fillStyle = p.hudText;
      ctx.font = '12px Georgia, serif'; ctx.textAlign = 'left';
      ctx.fillText(names[id], sx + 50, sy + 32);
      if (id === 'duster' && state.dusterUsed) {
        ctx.fillStyle = 'rgba(255,214,120,0.85)';
        ctx.font = '10px Georgia, serif';
        ctx.fillText('used', sx + 50, sy + 46);
      }
    } else {
      ctx.strokeStyle = 'rgba(255,214,120,0.18)'; ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 4]);
      roundRect(ctx, sx + 6, sy + 6, slotW - 12, slotH - 12, 6); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // Replay button on the ending card.
  if (state.ringFound) {
    const bx = CANVAS_W / 2 - 90, by = 330, bw = 180, bh = 44;
    ctx.fillStyle = 'rgba(12,22,28,0.88)';
    roundRect(ctx, bx, by, bw, bh, 10); ctx.fill();
    ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 2;
    roundRect(ctx, bx, by, bw, bh, 10); ctx.stroke();
    ctx.fillStyle = '#ffe9bd';
    ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('↻  Play again', CANVAS_W / 2, by + 29);
    ctx.textAlign = 'left';
  }
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy); line = w; yy += lineH;
    } else line = test;
  }
  ctx.fillText(line, x, yy);
}

// ---- Ending sparkle: the ring is the last point of light --------------------
function drawEndingSparkle(ctx, state, t) {
  if (!state.ringFound) return;
  const cx = NEST.x + 2, cy = NEST.y - 2;
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 90);
  g.addColorStop(0, 'rgba(255,240,190,0.85)');
  g.addColorStop(0.4, 'rgba(255,214,120,0.35)');
  g.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, 90, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(255,246,210,${0.6 + 0.4 * Math.sin(t * 4)})`;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3 + t * 0.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 14, cy + Math.sin(ang) * 14);
    ctx.lineTo(cx + Math.cos(ang) * 26, cy + Math.sin(ang) * 26);
    ctx.stroke();
  }
}

// ---- Main render ------------------------------------------------------------
export function render(ctx, state, ui, t) {
  // Ease the dusk toward its milestone target (frozen in shot mode).
  const target = state.duskLevel / 3;
  duskAnim += (target - duskAnim) * (ui.frozen ? 1 : 0.04);
  if (Math.abs(target - duskAnim) < 0.002) duskAnim = target;
  const p = pal(state);

  drawWall(ctx, p);
  drawFloor(ctx, p);
  drawWindow(ctx, p, state, t);
  drawClutter(ctx, p);
  drawBeams(ctx, p);
  drawHalos(ctx, state, ui.hover, t);
  drawGramophone(ctx, p, state, t);
  drawTrunk(ctx, p, state, t);
  drawTelescope(ctx, p, state, t);
  drawAira(ctx, p, state, t);
  drawGodRays(ctx, p, t);
  drawMotes(ctx, t);
  drawLabels(ctx, state, ui.hover);
  drawVignette(ctx, p);
  drawEndingSparkle(ctx, state, t);
  drawHUD(ctx, p, state, ui.hover);
}
