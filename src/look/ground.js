// The sea bed, painted in square pieces as you come near them and kept while you stay.
// Rock takes the light at its lip and runs into black below, so a ledge is always the clearest thing in the picture.
import { trace } from './paint.js';
import { HALF } from '../site.js';
export const SIDE = 8;                              // metres to a piece
const PX = 52, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const ROCK = [[10, 12, 19], [20, 21, 33], [34, 33, 51], [50, 47, 71], [70, 63, 92], [92, 82, 112]], css = (c, a = 1) => `rgba(${c.map(v => v | 0)},${a})`;

export function makeGround(newCanvas, upload, free) {
  let site = null, line = null; const kept = new Map();
  const rough = x => 0.07 * Math.sin(x * 5.1) + 0.05 * Math.sin(x * 11.7 + 1.3) + 0.03 * Math.sin(x * 23.9);
  function start(s) {
    site = s; for (const k of kept.values()) if (k.tex) free(k.tex); kept.clear(); line = [];
    for (let x = -HALF - 1.9; x <= HALF + 1.9; x += 0.25) { const a = site.ground(x - 0.1), b = site.ground(x + 0.1), steep = Math.abs(b - a) / 0.2; line.push([x, site.ground(x) + (steep > 1.5 ? 0 : rough(x) * 0.8), steep]); if (steep > 1.5) line.at(-1)[0] += 0.12 * Math.sin(site.ground(x) * 2.3); }
  }
  const near = (x, y, a, b, w, h, m) => x + w > a - m && x < a + SIDE + m && y + h > b - m && y < b + SIDE + m;
  function paint(i, j) {
    const a = i * SIDE, b = j * SIDE, seg = line.filter(p => p[0] > a - 6 && p[0] < a + SIDE + 6), slabs = site.slabs.filter(s => near(s.x, s.y, a, b, s.w, s.h, 1.6)); if (!seg.length) return { none: 1 };
    const top = Math.min(...seg.filter(p => p[0] > a - 1 && p[0] < a + SIDE + 1).map(p => p[1]), 1e9); if (top > b + SIDE + 1.2 && !slabs.length) return { none: 1 };
    // Far inside the rock there is nothing but black.
    if (seg.every(p => p[1] < b - 5)) return { black: 1 };
    const cv = newCanvas(SIDE * PX, SIDE * PX), x = cv.getContext('2d'); x.scale(PX, PX); x.translate(-a, -b); x.lineCap = x.lineJoin = 'round';
    const body = [...seg, [seg.at(-1)[0], b + 90], [seg[0][0], b + 90]]; x.save(); trace(x, body, 1); x.fillStyle = css(ROCK[0]); x.fill(); x.clip();
    // Lighter towards the surface of the rock, whichever way that faces.
    for (let i = 0; i <= 16; i++) { const f = i / 16, q = f * 4.999, a = ROCK[Math.floor(q)], b = ROCK[Math.floor(q) + 1], k = q % 1; x.strokeStyle = css(a.map((u, j) => u + (b[j] - u) * k)); x.lineWidth = 0.55 + 7.5 * (1 - f) ** 1.5; trace(x, seg); x.stroke(); }
    // Broken planes, cut with a few straight strokes.
    for (const p of seg) { const n = Math.round(p[0] * 4), k = hash(n, 3); if (k < 0.42) continue; const y = p[1] + 0.25 + hash(n, 5) * 2.2, w = 0.4 + hash(n, 7) * 1.1, h = 0.3 + hash(n, 9) * 0.8, f = Math.max(0, 1 - (y - p[1]) / 2.6); x.fillStyle = css(k > 0.72 ? [104, 96, 130] : [12, 13, 24], 0.42 * f); x.beginPath(); x.moveTo(p[0], y); x.lineTo(p[0] + w, y - h * 0.35); x.lineTo(p[0] + w * 0.78, y + h * 0.65); x.lineTo(p[0] + w * 0.1, y + h); x.fill(); }
    x.restore(); for (let q = 1; q < seg.length; q++) lip(x, seg[q - 1], seg[q], Math.max(seg[q - 1][2], seg[q][2]) > 1.5);
    life(x, seg, a);
    for (const s of slabs) (s.rock ? shelf : beam)(x, s);
    return { tex: upload(cv) };
  }
  /** The lit edge of the rock: broad where you could stand, a thread where it is a wall. */
  function lip(x, p, q, wall) { x.strokeStyle = wall ? 'rgba(128,120,156,.7)' : 'rgb(206,198,194)'; x.lineWidth = wall ? 0.05 : 0.16; x.beginPath(); x.moveTo(p[0], p[1] + (wall ? 0 : 0.05)); x.lineTo(q[0], q[1] + (wall ? 0 : 0.05)); x.stroke(); }
  const tuft = (x, X, Y, h, n) => { const b = (hash(n, 21) - 0.5) * 0.5 * Math.abs(h), w = 0.035 + 0.04 * hash(n, 22), g = hash(n, 23); x.fillStyle = css(g < 0.45 ? [92, 116, 108] : g < 0.8 ? [66, 80, 104] : [150, 120, 138]); x.beginPath(); x.moveTo(X - w, Y); x.quadraticCurveTo(X - w + b * 0.3, Y - h * 0.5, X + b, Y - h); x.quadraticCurveTo(X + w + b * 0.4, Y - h * 0.5, X + w, Y); x.fill(); };
  /** Small life along the lip: tufts, and a crust that thins out into the dark. */
  function life(x, seg, a) {
    for (const p of seg) {
      const n = Math.round(p[0] * 4); if (p[2] > 1.5 || p[0] < a - 0.6 || p[0] > a + SIDE + 0.6) continue;
      if (hash(n, 11) < 0.34) tuft(x, p[0] + hash(n, 12) * 0.2, p[1] + 0.03, 0.12 + 0.3 * hash(n, 13), n);
      for (let c = 0; c < 5; c++) { const d = hash(n, 30 + c) ** 1.6 * 0.95, q = 0.03 + 0.05 * hash(n, 40 + c), f = 1 - d; x.fillStyle = css(hash(n, 50 + c) < 0.55 ? [128, 130, 124] : hash(n, 50 + c) < 0.8 ? [96, 108, 132] : [176, 142, 140], 0.62 * f); x.beginPath(); x.ellipse(p[0] + hash(n, 60 + c) * 0.25, p[1] + 0.12 + d, q * 1.3, q * 0.8, hash(n, 70 + c) * 3, 0, 6.3); x.fill(); }
    }
  }
  function shelf(x, s) {
    const n = Math.round(s.x * 10), p = [[s.x - 0.08, s.y], [s.x + s.w * 0.5, s.y - 0.03], [s.x + s.w + 0.08, s.y], [s.x + s.w + 0.02, s.y + 0.22], [s.x + s.w * 0.82, s.y + s.h * 0.72], [s.x + s.w * 0.55, s.y + s.h + 0.12], [s.x + s.w * 0.24, s.y + s.h * 0.8], [s.x + 0.02, s.y + 0.26]];
    trace(x, p, 1); x.fillStyle = css(ROCK[4]); x.fill(); x.save(); x.clip(); x.fillStyle = css(ROCK[1]); x.beginPath(); x.moveTo(s.x + s.w * 0.4, s.y + 0.1); x.lineTo(s.x + s.w + 0.2, s.y + 0.05); x.lineTo(s.x + s.w + 0.2, s.y + 2); x.lineTo(s.x + s.w * 0.2, s.y + 2); x.fill(); x.restore();
    for (let i = 0; i < 6; i++) tuft(x, s.x + (i + hash(n, i)) * s.w / 6, s.y + 0.02, 0.1 + 0.2 * hash(n, 80 + i), n + i); for (let i = 0; i < 7; i++) { const f = (i + hash(n, 90 + i)) / 7; tuft(x, s.x + f * s.w, s.y + 0.2 + s.h * 0.6 * Math.sin(f * 3.14), -(0.2 + 0.5 * hash(n, 95 + i)), n + 20 + i); }
    lip(x, [s.x - 0.05, s.y - 0.01], [s.x + s.w + 0.05, s.y - 0.01]);
  }
  /** Timbers and floors of what has sunk. */
  function beam(x, s) {
    const flat = s.w > s.h, n = Math.round(s.x * 10 + s.y * 7); x.fillStyle = 'rgb(104,84,92)'; x.beginPath(); x.moveTo(s.x, s.y); x.lineTo(s.x + s.w, s.y); x.lineTo(s.x + s.w, s.y + s.h); x.lineTo(s.x, s.y + s.h); x.fill(); x.fillStyle = 'rgb(58,48,68)'; if (flat) x.fillRect(s.x, s.y + s.h * 0.5, s.w, s.h * 0.5); else x.fillRect(s.x + s.w * 0.5, s.y, s.w * 0.5, s.h);
    x.strokeStyle = 'rgba(16,14,24,.6)'; x.lineWidth = 0.035; for (let q = 0.8; q < (flat ? s.w : s.h); q += 0.7 + hash(n, q * 10 | 0) * 0.7) { x.beginPath(); if (flat) { x.moveTo(s.x + q, s.y); x.lineTo(s.x + q + 0.04, s.y + s.h); } else { x.moveTo(s.x, s.y + q); x.lineTo(s.x + s.w, s.y + q + 0.05); } x.stroke(); }
    if (flat) { x.fillStyle = 'rgb(198,184,184)'; x.fillRect(s.x, s.y, s.w, 0.085); for (let q = 0; q < s.w; q += 0.42) { if (hash(n, q * 20 | 0) < 0.35) tuft(x, s.x + q, s.y + 0.02, 0.1 + 0.16 * hash(n, q * 30 | 0), n + (q * 40 | 0)); if (hash(n, q * 50 | 0) < 0.42) tuft(x, s.x + q, s.y + s.h - 0.02, -(0.15 + 0.4 * hash(n, q * 60 | 0)), n + (q * 70 | 0)); } }
    else { x.fillStyle = 'rgba(178,164,180,.8)'; x.fillRect(s.x, s.y, 0.05, s.h); }
  }
  return {
    get site() { return site; }, start, kept,
    /** Every piece the picture needs. `most` caps how many are painted now, so a fast fall never stutters. */
    pieces(x0, y0, x1, y1, most) { const out = []; for (let j = Math.floor(y0 / SIDE); j <= Math.floor(y1 / SIDE); j++) for (let i = Math.floor(x0 / SIDE); i <= Math.floor(x1 / SIDE); i++) { const k = i + ',' + j; let p = kept.get(k); if (!p) { if (most-- <= 0) continue; p = paint(i, j); kept.set(k, p); if (kept.size > 90) { const [old, q] = kept.entries().next().value; if (q.tex) free(q.tex); kept.delete(old); } } else { kept.delete(k); kept.set(k, p); } if (!p.none) out.push([i * SIDE, j * SIDE, p]); } return out; },
  };
}
