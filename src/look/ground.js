// The sea bed, painted in square pieces as you come near them and kept while you stay.
// Rock takes the light at its lip and runs into black below, so a ledge is always the clearest thing in the picture.
import { trace } from './paint.js';
import { HALF } from '../site.js';
export const SIDE = 8;                              // metres to a piece
const PX = 52, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const ROCK = [[12, 14, 22], [25, 26, 40], [40, 39, 60], [50, 47, 71], [70, 63, 92], [92, 82, 112]], css = (c, a = 1) => `rgba(${c.map(v => v | 0)},${a})`;

const SANDS = { pale: [[84, 74, 86], [148, 130, 122], [206, 186, 160]], red: [[74, 48, 60], [136, 82, 78], [198, 130, 106]], grey: [[56, 56, 74], [98, 98, 114], [160, 158, 164]] };
/** How much sand lies about, and of which colour, by what the place is known for. */
const BEDS = { green: [0.6, 'pale'], sandy: [1, 'pale'], flats: [0.85, 'red'], clay: [0.7, 'red'], rocky: [0.15, 'grey'], mussel: [0.35, 'grey'], reef: [0.45, 'pale'], coaster: [0.45, 'pale'], fishing: [0.5, 'pale'], steamer: [0.3, 'grey'], houses: [0.4, 'pale'], workshop: [0.4, 'grey'], chapel: [0.3, 'grey'] };
export function makeGround(newCanvas, upload, free) {
  let site = null, line = null, sandy = 0.4, SAND = SANDS.pale; const kept = new Map();
  const rough = x => 0.07 * Math.sin(x * 5.1) + 0.05 * Math.sin(x * 11.7 + 1.3) + 0.03 * Math.sin(x * 23.9);
  function start(s) {
    site = s; { const b = BEDS[s.trait] || [0.4, 'pale']; sandy = b[0]; SAND = SANDS[b[1]]; } for (const k of kept.values()) if (k.tex) free(k.tex); kept.clear(); line = [];
    // Past the edge of the place, where nobody can swim, the land goes on the way it was going.
    const E = HALF + 1.5, over = x => { const d = Math.abs(x) - E; if (d <= 0) return site.ground(x); const y = site.ground(Math.sign(x) * E), up = Math.sign(x) * site.side < 0 && site.kind === 'island'; return y + (up ? -2.4 * (1 - Math.exp(-d / 6)) : 2.2 * (1 - Math.exp(-d / 9))) + 0.5 * Math.sin(d * 0.5) * Math.min(1, d / 3); };
    for (let x = -E - 26; x <= E + 26; x += 0.25) { const a = over(x - 0.1), b = over(x + 0.1), steep = Math.abs(b - a) / 0.2; line.push([x, over(x) + rough(x) * (steep > 1 ? 1.5 : 0.8), steep]); }
  }
  const near = (x, y, a, b, w, h, m) => x + w > a - m && x < a + SIDE + m && y + h > b - m && y < b + SIDE + m;
  function paint(i, j) {
    const a = i * SIDE, b = j * SIDE, seg = line.filter(p => p[0] > a - 6 && p[0] < a + SIDE + 6), slabs = site.slabs.filter(s => near(s.x, s.y, a, b, s.w, s.h, 1.6)); if (!seg.length) return { none: 1 };
    const top = Math.min(...seg.filter(p => p[0] > a - 1 && p[0] < a + SIDE + 1).map(p => p[1]), 1e9); if (top > b + SIDE + 1.2 && !slabs.length) return { none: 1 };
    // Far inside the rock there is nothing but black.
    if (seg.every(p => p[1] < b - 9.5)) return { black: 1 };
    const cv = newCanvas(SIDE * PX, SIDE * PX), x = cv.getContext('2d'); x.scale(PX, PX); x.translate(-a, -b); x.lineCap = x.lineJoin = 'round';
    const body = [...seg, [seg.at(-1)[0], b + 90], [seg[0][0], b + 90]]; x.save(); trace(x, body, 1); x.fillStyle = css(ROCK[0]); x.fill(); x.clip();
    // Lighter towards the surface of the rock, whichever way that faces.
    for (let i = 0; i <= 16; i++) { const f = i / 16, q = f * 4.999, a = ROCK[Math.floor(q)], b = ROCK[Math.floor(q) + 1], k = q % 1; x.strokeStyle = css(a.map((u, j) => u + (b[j] - u) * k)); x.lineWidth = 0.55 + 10 * (1 - f) ** 1.5; trace(x, seg); x.stroke(); }
    // Older beds show in the rock, one under another, and stones are caught in it.
    for (let q = 0; q < 7; q++) { const d = 1.5 + q * 1.35 + 0.3 * hash(q, 2), f = 1 - q / 8; trace(x, seg.map(p => [p[0], p[1] + d + 0.35 * Math.sin(p[0] * 0.42 + q * 1.7) + 0.12 * Math.sin(p[0] * 1.9 + q)])); x.strokeStyle = css(q % 2 ? [74, 68, 98] : [54, 58, 84], 0.62 * f); x.lineWidth = 0.10 + 0.34 * hash(q, 4); x.stroke(); x.strokeStyle = css([5, 6, 12], 0.5 * f); x.lineWidth = 0.05; x.stroke(); }
    for (const p of seg) { const n = Math.round(p[0] * 4), k = hash(n, 131); if (k > 0.16) continue; const d = 1.2 + hash(n, 132) * 6.5, r = 0.14 + 0.42 * hash(n, 133), f = Math.max(0, 1 - d / 8.5); pebble(x, p[0], p[1] + d, r, f * 0.95, n); }
    // Broken planes, cut with a few straight strokes.
    for (const p of seg) { const n = Math.round(p[0] * 4), k = hash(n, 3); if (k < 0.42) continue; const y = p[1] + 0.25 + hash(n, 5) * 2.2, w = 0.4 + hash(n, 7) * 1.1, h = 0.3 + hash(n, 9) * 0.8, f = Math.max(0, 1 - (y - p[1]) / 2.6); x.fillStyle = css(k > 0.72 ? [104, 96, 130] : [12, 13, 24], 0.42 * f); x.beginPath(); x.moveTo(p[0], y); x.lineTo(p[0] + w, y - h * 0.35); x.lineTo(p[0] + w * 0.78, y + h * 0.65); x.lineTo(p[0] + w * 0.1, y + h); x.fill(); }
    drift(x, seg); x.restore(); stones(x, seg, a); for (let q = 1; q < seg.length; q++) lip(x, seg[q - 1], seg[q], Math.max(seg[q - 1][2], seg[q][2]));
    life(x, seg, a);
    for (const s of slabs) (s.rock ? shelf : s.h > s.w && home(s) ? wall : beam)(x, s);
    return { tex: upload(cv) };
  }
  /** The lit edge of the bed: broad where it lies flat, a thread where it is steep. */
  function lip(x, p, q, steep) { const f = Math.max(0, 1 - steep / 2.2), s = sandAt(p); x.strokeStyle = css([128 + 78 * f, 120 + 76 * f, 152 + 34 * f].map((v, i) => v + (SAND[2][i] * 1.08 - v) * s), 0.7 + 0.3 * f); x.lineWidth = 0.05 + 0.10 * f; x.beginPath(); x.moveTo(p[0], p[1] + 0.05 * f); x.lineTo(q[0], q[1] + 0.05 * f); x.stroke(); }
  /** 0 bare rock, 1 deep sand. It gathers where the bed is flat, and most of all in the shallows. */
  const sandAt = p => Math.max(0, Math.min(1, (0.5 + 0.5 * Math.sin(p[0] * 0.55 + site.seed) + 0.25 * Math.sin(p[0] * 1.7)) * 1.4 * sandy + Math.max(0, 1 - p[1] / 7) * 0.8 - p[2] * 0.62));
  function drift(x, seg) {
    const at = seg.map(p => [p[0], p[1], sandAt(p) * (0.55 + 0.35 * hash(Math.round(p[0]), 9))]); for (let i = 1; i < at.length - 1; i++) at[i][2] = (at[i - 1][2] + at[i][2] + at[i + 1][2]) / 3;
    for (const [k, c, al] of [[1, SAND[0], 0.95], [0.62, SAND[1], 1], [0.2, SAND[2], 0.85]]) { trace(x, [...at, ...at.slice().reverse().map(p => [p[0], p[1] + p[2] * k])], 1); x.fillStyle = css(c, al); x.fill(); }
    // Ripples.
    x.strokeStyle = css(SAND[0], 0.55); x.lineWidth = 0.035; for (const p of at) { const n = Math.round(p[0] * 4); if (p[2] < 0.3 || n % 3) continue; x.beginPath(); x.moveTo(p[0] - 0.3, p[1] + p[2] * 0.36); x.quadraticCurveTo(p[0], p[1] + p[2] * 0.36 + 0.07 * (hash(n, 3) - 0.3), p[0] + 0.32, p[1] + p[2] * 0.38); x.stroke(); }
  }
  /** One stone: a flat light plane and a dark one. */
  function pebble(x, X, Y, r, f, n) { const k = i => 0.82 + 0.3 * hash(n, 140 + i), p = [[-1, 0.35], [-0.78, -0.35], [-0.2, -0.72], [0.5, -0.6], [0.95, -0.05], [0.8, 0.45], [0, 0.6]].map(([u, v], i) => [X + u * r * k(i), Y + v * r * k(i + 7)]); trace(x, p, 1); x.fillStyle = css(ROCK[4], f); x.fill(); x.beginPath(); x.moveTo(...p[2]); x.lineTo(...p[3]); x.lineTo(...p[4]); x.lineTo(...p[5]); x.lineTo(...p[6]); x.lineTo(X - r * 0.15, Y + r * 0.1); x.fillStyle = css(ROCK[2], f); x.fill(); x.strokeStyle = css([168, 160, 178], f * 0.75); x.lineWidth = Math.min(0.05, r * 0.12); x.beginPath(); x.moveTo(...p[1]); x.lineTo(...p[2]); x.lineTo(...p[3]); x.stroke(); }
  /** Boulders sunk in the bed, alone or a few together. They are only to look at, so they stay low. */
  function stones(x, seg, a) { for (const p of seg) { const n = Math.round(p[0] * 4), k = hash(n, 171); if (k > 0.15 || p[2] > 1.1 || p[0] < a - 1.2 || p[0] > a + SIDE + 1.2) continue; const r = 0.16 + 0.42 * hash(n, 172) ** 2; pebble(x, p[0], p[1] - r * 0.12, r, 1, n); if (k < 0.07) pebble(x, p[0] + r * 1.3, p[1] + 0.02, r * 0.55, 1, n + 1); } }
  const tuft = (x, X, Y, h, n) => { const b = (hash(n, 21) - 0.5) * 0.5 * Math.abs(h), w = 0.035 + 0.04 * hash(n, 22), g = hash(n, 23); x.fillStyle = css(g < 0.45 ? [92, 116, 108] : g < 0.8 ? [66, 80, 104] : [150, 120, 138]); x.beginPath(); x.moveTo(X - w, Y); x.quadraticCurveTo(X - w + b * 0.3, Y - h * 0.5, X + b, Y - h); x.quadraticCurveTo(X + w + b * 0.4, Y - h * 0.5, X + w, Y); x.fill(); };
  /** Small life along the lip: tufts, and a crust that thins out into the dark. */
  function life(x, seg, a) {
    for (const p of seg) {
      const n = Math.round(p[0] * 4); if (p[2] > 1.7 || p[0] < a - 0.6 || p[0] > a + SIDE + 0.6) continue;
      if (hash(n, 11) < 0.34) tuft(x, p[0] + hash(n, 12) * 0.2, p[1] + 0.03, 0.12 + 0.3 * hash(n, 13), n);
      if (site.trait === 'reef' ? hash(n, 201) < 0.30 : hash(n, 201) < 0.045) coral(x, p[0], p[1] + 0.05, 0.35 + 0.65 * hash(n, 202), n); else if (hash(n, 203) < (site.trait === 'mussel' ? 0.4 : 0.05)) bed(x, p[0], p[1] + 0.04, n);
      for (let c = 0; c < 5; c++) { const d = hash(n, 30 + c) ** 1.6 * 0.95, q = 0.03 + 0.05 * hash(n, 40 + c), f = 1 - d; x.fillStyle = css(hash(n, 50 + c) < 0.55 ? [128, 130, 124] : hash(n, 50 + c) < 0.8 ? [96, 108, 132] : [176, 142, 140], 0.62 * f); x.beginPath(); x.ellipse(p[0] + hash(n, 60 + c) * 0.25, p[1] + 0.12 + d, q * 1.3, q * 0.8, hash(n, 70 + c) * 3, 0, 6.3); x.fill(); }
    }
  }
  /** Coral: a fan, a branching one, or a few tubes. */
  function coral(x, X, Y, h, n) {
    const c = [[168, 92, 96], [190, 134, 92], [120, 96, 142], [176, 118, 128]][n % 4 < 0 ? 0 : n % 4], k = Math.floor(hash(n, 204) * 3); x.strokeStyle = x.fillStyle = css(c);
    const twig = (u, v, a, l, w, d) => { const u2 = u + Math.sin(a) * l, v2 = v - Math.cos(a) * l; x.lineWidth = w; x.beginPath(); x.moveTo(u, v); x.lineTo(u2, v2); x.stroke(); if (d) for (const q of [-1, 1]) twig(u2, v2, a + q * (0.34 + 0.3 * hash(n, d * 5 + q)), l * 0.72, w * 0.72, d - 1); };
    if (k === 0) for (const q of [-0.5, 0, 0.5]) twig(X, Y, q, h * 0.34, 0.06, 2); else if (k === 1) for (let i = 0; i < 4; i++) { const u = X + (i - 1.5) * 0.12, t = h * (0.4 + 0.5 * hash(n, 210 + i)); x.lineWidth = 0.1; x.strokeStyle = css(c); x.beginPath(); x.moveTo(u, Y); x.lineTo(u + (i - 1.5) * 0.07, Y - t); x.stroke(); x.fillStyle = css(c.map(v => v * 0.35)); x.beginPath(); x.ellipse(u + (i - 1.5) * 0.07, Y - t, 0.045, 0.028, 0, 0, 6.3); x.fill(); }
    else { x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X - h * 0.7, Y - h * 0.5, X - h * 0.35, Y - h * 0.9); x.quadraticCurveTo(X, Y - h * 1.1, X + h * 0.4, Y - h * 0.85); x.quadraticCurveTo(X + h * 0.7, Y - h * 0.4, X, Y); x.globalAlpha = 0.8; x.fill(); x.globalAlpha = 1; x.strokeStyle = css(c.map(v => v * 0.6)); x.lineWidth = 0.025; for (const q of [-0.4, -0.15, 0.1, 0.35]) { x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + q * h * 0.7, Y - h * 0.5, X + q * h, Y - h * 0.88); x.stroke(); } }
  }
  /** A clutch of dark shells. */
  function bed(x, X, Y, n) { for (let i = 0; i < 7; i++) { const u = X + (hash(n, 220 + i) - 0.5) * 0.6, a = hash(n, 230 + i) * 1.6 - 0.8; x.save(); x.translate(u, Y - 0.05 * hash(n, 240 + i)); x.rotate(a); x.fillStyle = css(i % 2 ? [52, 56, 92] : [70, 78, 122]); x.beginPath(); x.ellipse(0, -0.06, 0.045, 0.1, 0, 0, 6.3); x.fill(); x.restore(); } }
  function shelf(x, s) {
    const n = Math.round(s.x * 10), p = [[s.x - 0.08, s.y], [s.x + s.w * 0.5, s.y - 0.03], [s.x + s.w + 0.08, s.y], [s.x + s.w + 0.02, s.y + 0.22], [s.x + s.w * 0.82, s.y + s.h * 0.72], [s.x + s.w * 0.55, s.y + s.h + 0.12], [s.x + s.w * 0.24, s.y + s.h * 0.8], [s.x + 0.02, s.y + 0.26]];
    trace(x, p, 1); x.fillStyle = css(ROCK[4]); x.fill(); x.save(); x.clip(); x.fillStyle = css(ROCK[1]); x.beginPath(); x.moveTo(s.x + s.w * 0.4, s.y + 0.1); x.lineTo(s.x + s.w + 0.2, s.y + 0.05); x.lineTo(s.x + s.w + 0.2, s.y + 2); x.lineTo(s.x + s.w * 0.2, s.y + 2); x.fill(); x.restore();
    for (let i = 0; i < 6; i++) tuft(x, s.x + (i + hash(n, i)) * s.w / 6, s.y + 0.02, 0.1 + 0.2 * hash(n, 80 + i), n + i); for (let i = 0; i < 7; i++) { const f = (i + hash(n, 90 + i)) / 7; tuft(x, s.x + f * s.w, s.y + 0.2 + s.h * 0.6 * Math.sin(f * 3.14), -(0.2 + 0.5 * hash(n, 95 + i)), n + 20 + i); }
    lip(x, [s.x - 0.05, s.y - 0.01], [s.x + s.w + 0.05, s.y - 0.01]);
  }
  const home = s => site.built.some(b => b.kind === 'house' && b.slabs.includes(s));
  /** A house wall: courses of cut stone, with growth in the joints. */
  function wall(x, s) {
    const w = s.w + 0.16, X = s.x - 0.08, n = Math.round(s.x * 13); x.fillStyle = 'rgb(46,42,60)'; x.fillRect(X, s.y, w, s.h); for (let y = s.y, i = 0; y < s.y + s.h - 0.02; i++) { const h = Math.min(0.2 + 0.12 * hash(n, i), s.y + s.h - y), cut = i % 2 ? w * (0.35 + 0.3 * hash(n, i + 50)) : w, q = 0.72 + 0.4 * hash(n, i + 90); for (const [a, b, k] of [[X, cut, q], [X + cut, w - cut, q * 0.82]]) if (b > 0.05) { x.fillStyle = css([132 * k, 124 * k, 138 * k]); x.fillRect(a + 0.012, y + 0.012, b - 0.024, h - 0.024); x.fillStyle = css([178 * k, 170 * k, 176 * k]); x.fillRect(a + 0.012, y + 0.012, b - 0.024, 0.03); } y += h; }
    x.fillStyle = 'rgba(16,14,26,.36)'; x.fillRect(X + w * 0.62, s.y, w * 0.38, s.h); for (let q = 0; q < s.h; q += 0.5) if (hash(n, q * 20 | 0) < 0.3) tuft(x, X + (hash(n, q * 30 | 0) < 0.5 ? 0 : w), s.y + q, 0.14 + 0.16 * hash(n, q * 40 | 0), n + (q * 50 | 0));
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
    pieces(x0, y0, x1, y1, most) { const out = []; for (let j = Math.floor(y0 / SIDE); j <= Math.floor(y1 / SIDE); j++) for (let i = Math.floor(x0 / SIDE); i <= Math.floor(x1 / SIDE); i++) { const k = i + ',' + j; let p = kept.get(k); if (!p) { if (most-- <= 0) continue; p = paint(i, j); kept.set(k, p); if (kept.size > 60) { const [old, q] = kept.entries().next().value; if (q.tex) free(q.tex); kept.delete(old); } } else { kept.delete(k); kept.set(k, p); } if (!p.none) out.push([i * SIDE, j * SIDE, p]); } return out; },
    /** Paints one piece that isn't needed yet, the nearest to (x, y) in the box, so that none has to be painted in a hurry. Says whether it did. */
    ahead(x0, y0, x1, y1, x, y) { let best = null, far = 1e9; for (let j = Math.floor(y0 / SIDE); j <= Math.floor(y1 / SIDE); j++) for (let i = Math.floor(x0 / SIDE); i <= Math.floor(x1 / SIDE); i++) { const d = Math.hypot((i + 0.5) * SIDE - x, (j + 0.5) * SIDE - y); if (d < far && !kept.has(i + ',' + j)) { far = d; best = [i, j]; } } if (!best) return false; kept.set(best.join(), paint(...best)); return true; },
  };
}
