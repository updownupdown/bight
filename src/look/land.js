// The ground of an island you walk on, painted once in pieces of eight metres: earth and rock running into black, with turf or sand on it, and what people built.
// Two sheets of pieces: what stands behind you (the back of the house, its cellar) and what is in front (the ground, floors, walls, ladders).
import { trace } from './paint.js';

export const SIDE = 8;
const PX = 52, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, css = (c, a = 1) => `rgba(${c.map(v => Math.max(0, Math.min(255, v)) | 0)},${a})`, mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f), cl = v => Math.max(0, Math.min(1, v));
const EARTH = [[10, 12, 18], [18, 19, 26], [30, 27, 35], [46, 39, 46], [66, 53, 55]], ROCK = [[50, 47, 60], [84, 79, 94], [124, 117, 126], [168, 160, 160]], TURF = [[44, 62, 56], [74, 100, 76], [112, 136, 92], [158, 172, 116]], SAND = [[104, 86, 82], [172, 146, 118], [218, 194, 150]];

export function makeLand(newCanvas, upload, free) {
  let isle = null, line = null; const kept = new Map();
  /** x, y, how steep, how sandy, how grassy. */
  function start(I) {
    isle = I; for (const p of kept.values()) if (p.tex) free(p.tex); kept.clear(); const R = I.ruin, n = I.bed.length, away = (i, d) => line.push([I.x0 + i * I.step, I.bed[i < 0 ? 0 : n - 1] + d * 0.16 + 0.1 * Math.sin(d * 0.8), 0.2, 0.8, 0, false]); line = []; for (let i = -96; i < 0; i++) away(i, -i * I.step);
    for (let i = 0; i < I.bed.length; i++) { const x = I.x0 + i * I.step, y = I.bed[i], a = I.bed[Math.max(0, i - 1)], b = I.bed[Math.min(I.bed.length - 1, i + 1)], steep = Math.abs(b - a) / (2 * I.step), sand = cl((y + 1.25) / 0.5), inside = x > R.x - 0.05 && x < R.x + R.w + 0.05; line.push([x, y, steep, inside ? 0 : sand * cl(1.6 - steep), inside ? 0 : (1 - sand) * cl((2.1 - steep) / 0.9), inside]); }
    for (let i = n; i < n + 96; i++) away(i, (i - n + 1) * I.step);
  }
  const near = (x, y, w, h, a, b, m = 0.6) => x + w > a - m && x < a + SIDE + m && y + h > b - m && y < b + SIDE + m;
  function sheet(i, j) { const cv = newCanvas(SIDE * PX, SIDE * PX), x = cv.getContext('2d'); x.scale(PX, PX); x.translate(-i * SIDE, -j * SIDE); x.lineCap = x.lineJoin = 'round'; return [cv, x]; }

  // ---------------------------------------------------------------- the ground
  function front(i, j) {
    const a = i * SIDE, b = j * SIDE, seg = line.filter(p => p[0] > a - 5 && p[0] < a + SIDE + 5), I = isle, R = I.ruin, L = I.cellar; if (seg.length < 2) return { none: 1 };
    const top = Math.min(...seg.filter(p => p[0] > a - 1 && p[0] < a + SIDE + 1).map(p => p[1]), 1e9), built = near(R.x, R.y - R.h, R.w, R.h + L.h + 0.6, a, b); if (top > b + SIDE + 0.8 && !built) return { none: 1 };
    if (!built && seg.every(p => p[1] < b - 7)) return { black: 1 };
    const [cv, x] = sheet(i, j), body = [...seg, [seg.at(-1)[0], b + 60], [seg[0][0], b + 60]]; x.save(); trace(x, body, 1); x.fillStyle = css(EARTH[0]); x.fill(); x.clip();
    // Lighter towards the open air, whichever way that is.
    for (let q = 0; q <= 14; q++) { const f = q / 14, k = f * 3.999, n = Math.floor(k); x.strokeStyle = css(mix(EARTH[n], EARTH[n + 1], k - n)); x.lineWidth = 0.5 + 8.4 * (1 - f) ** 1.5; trace(x, seg); x.stroke(); }
    for (let q = 0; q < 5; q++) { const f = 1 - q / 6; trace(x, seg.map(p => [p[0], p[1] + 0.9 + q * 0.95 + 0.24 * Math.sin(p[0] * 0.5 + q * 1.9) + 0.08 * Math.sin(p[0] * 2.3 + q)])); x.strokeStyle = css(q % 2 ? [72, 60, 66] : [40, 38, 50], 0.5 * f); x.lineWidth = 0.08 + 0.22 * hash(q, 4); x.stroke(); }
    for (const p of seg) { const n = Math.round(p[0] * 4), k = hash(n, 131); if (k > 0.24 || p[5]) continue; const d = 0.6 + hash(n, 132) * 4, r = 0.09 + 0.26 * hash(n, 133); stone(x, p[0], p[1] + d, r, cl(1 - d / 5) * 0.9, n); }
    roots(x, seg); x.restore(); face(x, seg, a);
    sandy(x, seg); turf(x, seg); if (built) house(x); return { tex: upload(cv) };
  }
  /** One stone: a light plane and a dark one. */
  function stone(x, X, Y, r, f, n) { const k = i => 0.82 + 0.3 * hash(n, 140 + i), p = [[-1, 0.35], [-0.78, -0.35], [-0.2, -0.72], [0.5, -0.6], [0.95, -0.05], [0.8, 0.45], [0, 0.6]].map(([u, v], i) => [X + u * r * k(i), Y + v * r * k(i + 7)]); trace(x, p, 1); x.fillStyle = css(ROCK[1], f); x.fill(); trace(x, [p[2], p[3], p[4], p[5], p[6], [X - r * 0.15, Y + r * 0.1]], 1); x.fillStyle = css(ROCK[0], f); x.fill(); x.strokeStyle = css(ROCK[2], f * 0.8); x.lineWidth = Math.min(0.045, r * 0.14); trace(x, [p[1], p[2], p[3]]); x.stroke(); }
  /** Bare rock where it stands steep: broken lumps, the outer ones in the light, the inner ones lost in the hill. */
  function face(x, seg, a) {
    for (let i = 1; i < seg.length; i++) { const p = seg[i - 1], q = seg[i], len = Math.abs(q[1] - p[1]); if (Math.max(p[2], q[2]) < 1.3 || p[5] || q[5] || len < 0.35) continue; const up = q[1] < p[1] ? 1 : -1, hi = up > 0 ? q : p, lo = up > 0 ? p : q, n0 = Math.round(p[0] * 4), many = Math.round(len * 13);
      for (let e = 0; e < many; e++) { const n = n0 * 7 + e * 3, d = (1 - (e + 0.5) / many) ** 1.35 * 2.5, f = (e * 0.618 + hash(n, 1) * 0.2) % 1, r = (0.2 + 0.46 * hash(n, 2) ** 1.4) * (d < 0.4 ? 0.9 : 1.1), X = hi[0] + (lo[0] - hi[0]) * f + up * (d + r * 0.45), Y = Math.max(hi[1] + r * 0.62, hi[1] + len * f); if (X < a - 1.2 || X > a + SIDE + 1.2) continue; stone(x, X, Y, r, cl(1.15 - d * 0.42), n); if (hash(n, 5) < 0.16 && d < 0.7) { x.fillStyle = css(TURF[1], 0.75); x.beginPath(); x.ellipse(X - r * 0.1, Y - r * 0.62, r * 0.5, 0.045, 0.05, 0, 6.3); x.fill(); } }
    }
  }
  function roots(x, seg) { for (const p of seg) { const n = Math.round(p[0] * 4); if (p[4] < 0.9 || hash(n, 61) > 0.2) continue; x.strokeStyle = css([98, 78, 74], 0.55); x.lineWidth = 0.035; const l = 0.4 + 0.8 * hash(n, 62), w = (hash(n, 63) - 0.5) * 0.9; x.beginPath(); x.moveTo(p[0], p[1] + 0.1); x.quadraticCurveTo(p[0] + w * 0.2, p[1] + l * 0.6, p[0] + w, p[1] + l); x.stroke(); } }
  function sandy(x, seg) {
    const at = seg.map(p => [p[0], p[1], p[3] * (0.42 + 0.22 * hash(Math.round(p[0]), 9))]); for (const [k, c, al] of [[1, SAND[0], 0.95], [0.6, SAND[1], 1], [0.22, SAND[2], 1]]) { const on = at.filter(p => p[2] > 0.02); if (on.length < 2) return; let run = []; const lay = () => { if (run.length > 1) { trace(x, [...run, ...run.slice().reverse().map(p => [p[0], p[1] + p[2] * k])], 1); x.fillStyle = css(c, al); x.fill(); } run = []; }; for (const p of at) { if (p[2] > 0.02) run.push(p); else lay(); } lay(); }
    { const wet = at.filter(p => p[2] > 0.02 && p[1] > -0.4), run = [[], []]; for (const p of wet) run[p[0] < isle.end / 2 ? 0 : 1].push(p); for (const r of run) if (r.length > 1) for (const [k, u] of [[0.4, 0], [0.4, 0.22]]) { const z = r.filter(p => p[1] > -0.4 + u); if (z.length > 1) { trace(x, [...z, ...z.slice().reverse().map(p => [p[0], p[1] + p[2] * k])], 1); x.fillStyle = css([92, 78, 82], 0.34); x.fill(); } } }
    // Wet and dark where the sea reaches, then ripples, shells and a few stones higher up.
    for (const p of at) { const n = Math.round(p[0] * 4), h = hash(n, 77); if (p[2] < 0.15) continue; if (n % 3 === 0) { x.strokeStyle = css(SAND[0], 0.5); x.lineWidth = 0.03; x.beginPath(); x.moveTo(p[0] - 0.3, p[1] + 0.13 + 0.12 * h); x.quadraticCurveTo(p[0], p[1] + 0.17 + 0.12 * h, p[0] + 0.32, p[1] + 0.12 + 0.12 * h); x.stroke(); } if (h < 0.08) stone(x, p[0], p[1] - 0.02, 0.07 + 0.12 * hash(n, 78), 1, n); else if (h > 0.9) { x.fillStyle = css([240, 226, 208]); x.beginPath(); x.ellipse(p[0], p[1] - 0.01, 0.05, 0.03, h * 9, 0, 6.3); x.fill(); } }
    x.lineWidth = 0.05; for (let i = 1; i < seg.length; i++) if (seg[i][3] > 0.2 && seg[i - 1][3] > 0.2) { x.strokeStyle = css([240, 220, 180], 0.8 * Math.min(seg[i][3], seg[i - 1][3])); trace(x, [[seg[i - 1][0], seg[i - 1][1] + 0.02], [seg[i][0], seg[i][1] + 0.02]]); x.stroke(); }
  }
  /** Turf: a thick mat with a ragged lower edge, and short grass standing on it. */
  function turf(x, seg) {
    let run = []; const deep = (p, k) => (0.20 + 0.16 * hash(Math.round(p[0] * 4), 41) + 0.10 * Math.sin(p[0] * 2.7)) * k * Math.sqrt(p[4]), lay = () => { if (run.length > 1) { for (const [k, c] of [[1.15, TURF[0]], [0.68, TURF[1]], [0.3, TURF[2]]]) { trace(x, [...run.map(p => [p[0], p[1] - 0.02]), ...run.slice().reverse().map(p => [p[0], p[1] + deep(p, k)])], 1); x.fillStyle = css(c); x.fill(); } } run = []; };
    for (const p of seg) { if (p[4] > 0.05) run.push(p); else lay(); } lay();
    for (let i = 1; i < seg.length; i++) { const p = seg[i - 1], q = seg[i]; if (p[4] < 0.05 || q[4] < 0.05) continue; const n = Math.round(p[0] * 4); for (let e = 0; e < 5; e++) { const f = (e + hash(n, e + 90)) / 5, X = p[0] + (q[0] - p[0]) * f, Y = p[1] + (q[1] - p[1]) * f, h = (0.06 + 0.13 * hash(n, e + 100) ** 1.6) * p[4]; tuft(x, X, Y + 0.03, h, n * 7 + e, TURF[hash(n, e + 110) < 0.4 ? 3 : hash(n, e + 110) < 0.75 ? 2 : 1]); if (e < 2) tuft(x, X, Y + deep(p, 0.9), -(0.08 + 0.2 * hash(n, e + 120)), n * 9 + e, TURF[0]); } }
    x.lineWidth = 0.045; for (let i = 1; i < seg.length; i++) { const f = Math.min(seg[i][4], seg[i - 1][4]); if (f < 0.1) continue; x.strokeStyle = css([186, 196, 132], 0.75 * f); trace(x, [[seg[i - 1][0], seg[i - 1][1] + 0.01], [seg[i][0], seg[i][1] + 0.01]]); x.stroke(); }
  }
  function tuft(x, X, Y, h, n, c) { const b = (hash(n, 21) - 0.5) * 0.7 * Math.abs(h), w = 0.018 + 0.014 * hash(n, 22); x.fillStyle = css(c); x.beginPath(); x.moveTo(X - w, Y); x.quadraticCurveTo(X - w + b * 0.3, Y - h * 0.5, X + b, Y - h); x.quadraticCurveTo(X + w + b * 0.4, Y - h * 0.5, X + w, Y); x.fill(); }

  // ---------------------------------------------------------------- the house
  /** Courses of cut stone in a box. dim: how far back it stands. */
  function courses(x, X, Y, w, h, n, dim = 1, big = 0.34) { x.fillStyle = css([44 * dim, 40 * dim, 52 * dim]); x.fillRect(X, Y, w, h); for (let y = Y, i = 0; y < Y + h - 0.02; i++) { const ch = Math.min(big * (0.8 + 0.4 * hash(n, i)), Y + h - y); for (let u = -hash(n, i + 40) * 0.5, c = 0; u < w; c++) { const cw = big * (1.1 + 1.1 * hash(n + c * 5, i + 7)), a = Math.max(0, u), b = Math.min(w, u + cw), q = (0.8 + 0.28 * hash(n + c, i + 60)) * dim; if (b - a > 0.05) { x.fillStyle = css([140 * q, 130 * q, 138 * q]); x.fillRect(X + a + 0.012, y + 0.012, b - a - 0.024, ch - 0.024); x.fillStyle = css([190 * q, 180 * q, 176 * q], 0.8); x.fillRect(X + a + 0.012, y + 0.012, b - a - 0.024, 0.026); } u += cw; } y += ch; } }
  const outline = R => [[R.x, R.y], [R.x, R.y - 2.25], [R.x + 0.5, R.y - 2.4], [R.x + 0.7, R.y - 2.95], [R.x + 1.2, R.y - 3.0], [R.x + 1.5, R.y - 3.7], [R.x + 2.0, R.y - 4.1], [R.x + 3.2, R.y - 4.7], [R.x + 5.2, R.y - R.h], [R.x + 5.6, R.y - R.h + 0.05], [R.x + R.w, R.y - 4.85], [R.x + R.w, R.y]], HOLES = [[1.5, 1.95, 0.8, 1.15], [5.1, 1.95, 0.8, 1.15], [5.35, 4.5, 0.75, 0.95]];
  const arch = (x, X, Y, w, h) => { x.beginPath(); x.moveTo(X, Y + h); x.lineTo(X, Y + w * 0.42); x.quadraticCurveTo(X, Y, X + w / 2, Y); x.quadraticCurveTo(X + w, Y, X + w, Y + w * 0.42); x.lineTo(X + w, Y + h); x.closePath(); };
  function back(i, j) {
    const a = i * SIDE, b = j * SIDE, R = isle.ruin, L = isle.cellar; if (!near(R.x, R.y - R.h - 0.6, R.w, R.h + L.h + 1, a, b)) return { none: 1 }; const [cv, x] = sheet(i, j), n = 7, P = outline(R);
    x.save(); trace(x, P, 1); x.clip(); courses(x, R.x, R.y - R.h, R.w, R.h, n, 0.92, 0.36);
    // Old plaster, still up in places. Darker towards the floor and the corners.
    for (const [u, v, w, h] of [[2.6, 2.6, 2.2, 1.5], [6.2, 2.4, 1.7, 1.2], [3.2, 4.4, 1.8, 1.3], [6.5, 4.4, 1.6, 1.2]]) { const p = []; for (let q = 0; q < 14; q++) { const e = q / 14 * 6.283, k = 0.8 + 0.4 * hash(q, u * 10); p.push([R.x + u + w / 2 + Math.cos(e) * w * 0.55 * k, R.y - v + h / 2 + Math.sin(e) * h * 0.55 * k]); } trace(x, p, 1); x.fillStyle = css([172, 150, 138], 0.6); x.fill(); x.strokeStyle = css([40, 34, 46], 0.5); x.lineWidth = 0.03; x.stroke(); }
    const g = x.createLinearGradient(0, R.y - 3.4, 0, R.y); g.addColorStop(0, css(EARTH[1], 0)); g.addColorStop(1, css(EARTH[1], 0.62)); x.fillStyle = g; x.fillRect(R.x, R.y - 3, R.w, 3); for (const [p, q] of [[R.x, R.x + 1.6], [R.x + R.w, R.x + R.w - 2]]) { const e = x.createLinearGradient(p, 0, q, 0); e.addColorStop(0, css(EARTH[1], 0.5)); e.addColorStop(1, css(EARTH[1], 0)); x.fillStyle = e; x.fillRect(R.x, R.y - R.h, R.w, R.h); } x.restore();
    for (const [u, v, w, h] of HOLES) { const X = R.x + u, Y = R.y - v; arch(x, X - 0.13, Y - 0.13, w + 0.26, h + 0.2); x.fillStyle = css([150, 138, 138]); x.fill(); arch(x, X - 0.02, Y - 0.02, w + 0.04, h + 0.02); x.fillStyle = css([52, 46, 58]); x.fill(); x.save(); x.globalCompositeOperation = 'destination-out'; arch(x, X + 0.05, Y, w - 0.05, h - 0.05); x.fillStyle = '#000'; x.fill(); x.restore(); }
    // The light along what is left of the wall, and what has settled there.
    x.strokeStyle = css([198, 184, 172], 0.85); x.lineWidth = 0.06; trace(x, P.slice(1, -1)); x.stroke(); for (let q = 1; q < P.length - 2; q++) for (let e = 0; e < 5; e++) { const f = (e + hash(q, e)) / 5; tuft(x, P[q][0] + (P[q + 1][0] - P[q][0]) * f, P[q][1] + (P[q + 1][1] - P[q][1]) * f + 0.03, 0.1 + 0.2 * hash(q, e + 9), q * 20 + e, TURF[1 + (e % 3)]); }
    // What is left of the roof, and the beam that held the upper floor.
    for (const [p, q, w] of [[[R.x + 5.2, R.y - R.h + 0.02], [R.x + R.w + 0.35, R.y - 4.72], 0.16], [[R.x + 5.5, R.y - R.h - 0.06], [R.x + 3.5, R.y - 4.75], 0.13]]) { x.strokeStyle = css([72, 56, 60]); x.lineWidth = w; trace(x, [p, q]); x.stroke(); x.strokeStyle = css([134, 106, 94]); x.lineWidth = w * 0.35; trace(x, [[p[0], p[1] - w * 0.25], [q[0], q[1] - w * 0.25]]); x.stroke(); } x.fillStyle = css([60, 48, 54]); for (const u of [3.5, 5, 6.5, 7.8]) x.fillRect(R.x + u, R.y - 2.76, 0.16, 0.2);
    // The cellar: the same stone, older, with an arch let into it.
    x.save(); x.beginPath(); x.rect(L.x - 0.2, R.y + 0.05, L.w + 0.4, L.h + 0.2); x.clip(); courses(x, L.x - 0.2, R.y, L.w + 0.4, L.h + 0.2, 31, 0.7, 0.42); arch(x, L.x + L.w * 0.36, L.y - 2.0, 1.5, 2.1); x.fillStyle = css([112, 102, 108]); x.fill(); arch(x, L.x + L.w * 0.36 + 0.16, L.y - 1.84, 1.18, 2.0); x.fillStyle = css([18, 17, 24]); x.fill(); const e = x.createLinearGradient(0, R.y, 0, L.y); e.addColorStop(0, css(EARTH[0], 0.7)); e.addColorStop(0.4, css(EARTH[0], 0.1)); e.addColorStop(1, css(EARTH[0], 0.45)); x.fillStyle = e; x.fillRect(L.x - 0.2, R.y, L.w + 0.4, L.h + 0.3); x.restore();
    return { tex: upload(cv) };
  }
  function house(x) {
    const I = isle, R = I.ruin, L = I.cellar; courses(x, L.x - 0.32, R.y + 0.05, 0.34, L.h + 0.05, 51); courses(x, L.x + L.w - 0.02, R.y + 0.05, 0.34, L.h + 0.05, 57); courses(x, L.x - 0.32, L.y - 0.01, L.w + 0.64, 0.3, 53, 0.9, 0.3); courses(x, R.x - 0.1, R.y, L.x - R.x - 0.1, 0.32, 55, 1, 0.32); courses(x, L.x + L.w + 0.2, R.y, R.x + R.w - L.x - L.w - 0.1, 0.32, 56, 1, 0.32);
    for (const f of I.floors) if (f.kind === 'stone') { courses(x, f.x, f.y, f.w, 0.3, Math.round(f.x * 3), 1.05, 0.3); x.fillStyle = css([206, 194, 184]); x.fillRect(f.x, f.y, f.w, 0.045); } else if (f.kind === 'boards') boards(x, f); else hatch(x, f);
    // The walls you see cut through: the low one you step over on the left, and the high one on the right.
    for (const q of I.walls) courses(x, q.x, q.y, q.w, q.h, 71); const X = R.x + R.w - 0.35; courses(x, X, R.y - 4.8, 0.35, 0.35, 73); courses(x, X, R.y - 2.76, 0.35, 0.5, 74); courses(x, R.x, R.y - 2.3, 0.35, 0.62, 72);
    for (const [u, v, w] of [[R.x, R.y - 2.3, 0.35], [X, R.y - 4.8, 0.35]]) for (let e = 0; e < 5; e++) tuft(x, u + w * (e + 0.5) / 5, v + 0.02, 0.1 + 0.16 * hash(e, u), e + 300, TURF[1 + e % 3]);
    for (let e = 0; e < 12; e++) { const u = R.x + 0.4 + hash(e, 400) * 2; tuft(x, u, R.y + 0.02, 0.07 + 0.1 * hash(e, 401), e + 500, TURF[1 + e % 2]); }
    for (const c of I.climbs) if (c.kind === 'ladder') ladder(x, c);
  }
  function boards(x, f) { x.fillStyle = css([66, 50, 54]); x.fillRect(f.x, f.y + 0.08, f.w, 0.1); for (let u = 0, i = 0; u < f.w; i++) { const w = Math.min(f.w - u, 0.7 + 0.6 * hash(i, 600)), k = 0.86 + 0.26 * hash(i, 601); x.fillStyle = css([164 * k, 122 * k, 96 * k]); x.fillRect(f.x + u, f.y, w - 0.02, 0.11); x.fillStyle = css([220 * k, 178 * k, 138 * k]); x.fillRect(f.x + u, f.y, w - 0.02, 0.03); u += w; } x.fillStyle = css([92, 70, 68]); for (let u = 0.4; u < f.w; u += 1.4) x.fillRect(f.x + u, f.y + 0.13, 0.14, 0.14); }
  function hatch(x, f) { x.strokeStyle = css([150, 112, 90]); x.lineWidth = 0.055; for (let u = 0.09; u < f.w; u += 0.18) { x.beginPath(); x.moveTo(f.x + u, f.y + 0.02); x.lineTo(f.x + u, f.y + 0.19); x.stroke(); } x.fillStyle = css([176, 134, 104]); x.fillRect(f.x, f.y, f.w, 0.07); x.fillStyle = css([226, 184, 142]); x.fillRect(f.x, f.y, f.w, 0.025); }
  function ladder(x, c) { const top = c.top - 0.55; x.lineCap = 'round'; for (let y = c.foot - 0.28; y > top + 0.12; y -= 0.36) { x.strokeStyle = css([92, 68, 66]); x.lineWidth = 0.085; x.beginPath(); x.moveTo(c.x - 0.25, y + 0.015); x.lineTo(c.x + 0.25, y); x.stroke(); x.strokeStyle = css([196, 152, 116]); x.lineWidth = 0.035; x.beginPath(); x.moveTo(c.x - 0.25, y - 0.01); x.lineTo(c.x + 0.25, y - 0.025); x.stroke(); } for (const e of [-0.26, 0.26]) { x.strokeStyle = css([104, 76, 70]); x.lineWidth = 0.1; x.beginPath(); x.moveTo(c.x + e, top); x.lineTo(c.x + e * 1.08, c.foot); x.stroke(); x.strokeStyle = css([206, 160, 122]); x.lineWidth = 0.035; x.beginPath(); x.moveTo(c.x + e - 0.03, top); x.lineTo(c.x + e * 1.08 - 0.03, c.foot); x.stroke(); } }

  const keep = (k, paint) => { let p = kept.get(k); if (p) { kept.delete(k); kept.set(k, p); return p; } p = paint(); kept.set(k, p); if (kept.size > 48) { const [old, q] = kept.entries().next().value; if (q.tex) free(q.tex); kept.delete(old); } return p; };
  return {
    get isle() { return isle; }, start, kept,
    /** Every piece of one sheet that the picture needs. `most` caps how many are painted now. */
    pieces(which, x0, y0, x1, y1, most) { const out = []; for (let j = Math.floor(y0 / SIDE); j <= Math.floor(y1 / SIDE); j++) for (let i = Math.floor(x0 / SIDE); i <= Math.floor(x1 / SIDE); i++) { const k = which + i + ',' + j; if (!kept.has(k) && most-- <= 0) continue; const p = keep(k, () => (which === 'b' ? back : front)(i, j)); if (!p.none) out.push([i * SIDE, j * SIDE, p]); } return out; },
    /** Paints one piece that will be needed soon, so that none has to be painted in a hurry. */
    ahead(x0, y0, x1, y1, x, y) { let best = null, far = 1e9; for (const w of ['f', 'b']) for (let j = Math.floor(y0 / SIDE); j <= Math.floor(y1 / SIDE); j++) for (let i = Math.floor(x0 / SIDE); i <= Math.floor(x1 / SIDE); i++) { const d = Math.hypot((i + 0.5) * SIDE - x, (j + 0.5) * SIDE - y); if (d < far && !kept.has(w + i + ',' + j)) { far = d; best = [w, i, j]; } } if (!best) return false; const [w, i, j] = best; keep(w + i + ',' + j, () => (w === 'b' ? back : front)(i, j)); return true; },
  };
}
