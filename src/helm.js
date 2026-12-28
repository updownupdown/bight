// The helm, as it would be made on a raft: a ship's wheel of old timber, with worn copper and rope.
// It is painted once, and only turned after that. Where it stands and what a thumb gets hold of is in hud.js (wheelAt, wheelPart).
import { TONE } from './ui.js';
import { wheelAt } from './hud.js';
const TAU = Math.PI * 2, N = 10, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(v))},${a})`, mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
const TAR = [58, 43, 38], TIMBER = [150, 98, 58], PALE = [214, 164, 104], DARK = [38, 25, 20], COPPER = [206, 128, 84];

/** A ring of boards: each cut along the bend, with its own tone, its grain and a dark joint. */
function ring(c, r0, r1, n, base, seed, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, b = (i + 1) / n * TAU, tone = mix(mix(base, DARK, 0.26 * hash(i, seed)), PALE, 0.16 * hash(i, seed + 1)); c.save(); c.beginPath(); c.arc(0, 0, r1, a, b); c.arc(0, 0, r0, b, a, true); c.closePath(); c.clip(); c.fillStyle = rgb(tone); c.fillRect(-r1, -r1, r1 * 2, r1 * 2);
    // The grain runs along the board, and drifts a little across it.
    const m = Math.round((r1 - r0) / 1.5), drift = (hash(i, seed + 2) - 0.5) * 5; for (let k = 0; k < m; k++) { const r = r0 + (k + hash(k, i + seed)) / m * (r1 - r0), h = hash(k * 3, i + seed + 4); c.strokeStyle = h > 0.6 ? rgb(PALE, 0.10 + 0.20 * (h - 0.6)) : rgb(DARK, 0.10 + 0.40 * (0.6 - h)); c.lineWidth = 0.5 + 0.9 * hash(k, i + 9); const p = a + (b - a) * (hash(k, i + 5) * 0.7 - 0.2), q = p + (b - a) * (0.3 + 0.9 * hash(k, i + 6)); c.beginPath(); for (let j = 0; j <= 8; j++) { const f = p + (q - p) * j / 8, R = r + drift * (j / 8 - 0.5) + Math.sin(j * 0.9 + k) * 0.5; c.lineTo(Math.cos(f) * R, Math.sin(f) * R); } c.stroke(); }
    if (hash(i, seed + 7) > 0.62) { const f = a + (b - a) * (0.25 + 0.5 * hash(i, seed + 8)), R = r0 + (r1 - r0) * (0.35 + 0.3 * hash(i, seed + 3)); c.save(); c.translate(Math.cos(f) * R, Math.sin(f) * R); c.rotate(f + Math.PI / 2); for (const [k, al] of [[1, 0.35], [0.62, 0.35], [0.3, 0.7]]) { c.strokeStyle = c.fillStyle = rgb(DARK, al); c.lineWidth = 0.9; c.beginPath(); c.ellipse(0, 0, 5.2 * k, 2.7 * k, 0, 0, TAU); k < 0.4 ? c.fill() : c.stroke(); } c.restore(); }
    c.restore(); c.strokeStyle = rgb([22, 14, 12], 0.85); c.lineWidth = 1.5; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke(); c.strokeStyle = rgb(PALE, 0.22); c.lineWidth = 0.8; c.beginPath(); c.moveTo(Math.cos(a + 1.4 / r1) * r0, Math.sin(a + 1.4 / r1) * r0); c.lineTo(Math.cos(a + 1.4 / r1) * r1, Math.sin(a + 1.4 / r1) * r1); c.stroke();
  }
  // Worn pale along the edges, where hands go.
  for (const [r, w, col] of [[r1 - 1.3, 2.4, rgb(PALE, o.worn ?? 0.45)], [r0 + 1.1, 1.8, rgb(PALE, (o.worn ?? 0.45) * 0.55)], [r1, 1.4, rgb([18, 12, 12], 0.9)], [r0, 1.4, rgb([18, 12, 12], 0.9)]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
}
const nail = (c, x, y, r) => { c.fillStyle = 'rgba(14,9,8,.6)'; c.beginPath(); c.arc(x + 0.4, y + 0.9, r + 0.6, 0, TAU); c.fill(); c.fillStyle = rgb(COPPER); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,226,184,.75)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.35, r * 0.38, 0, TAU); c.fill(); };
/** A turned spoke, from the hub up to the rim, standing upright. */
function spoke(c, r0, r1) {
  const L = r1 - r0, S = [[0, 5], [0.10, 5], [0.13, 6.6], [0.18, 6.6], [0.21, 4], [0.36, 5.4], [0.62, 6.6], [0.80, 4.6], [0.84, 6.8], [0.90, 6.8], [0.94, 5], [1, 5]], g = c.createLinearGradient(-7, 0, 7, 0); g.addColorStop(0, rgb(mix(TIMBER, DARK, 0.45))); g.addColorStop(0.36, rgb(mix(TIMBER, PALE, 0.42))); g.addColorStop(0.62, rgb(TIMBER)); g.addColorStop(1, rgb(mix(TIMBER, DARK, 0.62)));
  c.fillStyle = 'rgba(8,6,8,.45)'; c.fillRect(-4, -r1, 13, L); c.fillStyle = g; c.beginPath(); for (const [u, w] of S) c.lineTo(-w, -(r0 + L * u)); for (const [u, w] of S.slice().reverse()) c.lineTo(w, -(r0 + L * u)); c.closePath(); c.fill(); c.strokeStyle = 'rgba(20,12,10,.8)'; c.lineWidth = 1; c.stroke(); for (const u of [0.13, 0.18, 0.84, 0.90]) { c.strokeStyle = 'rgba(24,14,10,.55)'; c.beginPath(); c.moveTo(-6.4, -(r0 + L * u)); c.lineTo(6.4, -(r0 + L * u)); c.stroke(); }
}
/** A handle, outside the rim, worn where hands take hold of it. */
function grasp(c, r0, r1) {
  const L = r1 - r0, S = [[0, 4], [0.14, 4], [0.18, 6.2], [0.26, 6.2], [0.31, 4], [0.52, 6.4], [0.74, 6.6], [0.90, 5], [1, 2.4]], g = c.createLinearGradient(-7, 0, 7, 0); g.addColorStop(0, rgb(mix(TIMBER, DARK, 0.5))); g.addColorStop(0.36, rgb(mix(TIMBER, PALE, 0.62))); g.addColorStop(0.64, rgb(mix(TIMBER, PALE, 0.10))); g.addColorStop(1, rgb(mix(TIMBER, DARK, 0.62)));
  const way = c => { c.beginPath(); for (const [u, w] of S) c.lineTo(-w, -(r0 + L * u)); for (const [u, w] of S.slice().reverse()) c.lineTo(w, -(r0 + L * u)); c.closePath(); }; c.save(); c.translate(1.5, 1.8); way(c); c.fillStyle = 'rgba(8,6,8,.45)'; c.fill(); c.restore(); way(c); c.lineJoin = 'round'; c.strokeStyle = 'rgba(16,10,10,.95)'; c.lineWidth = 2; c.stroke(); c.fillStyle = g; c.fill(); for (const u of [0.18, 0.26]) { c.strokeStyle = 'rgba(24,14,10,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-6, -(r0 + L * u)); c.lineTo(6, -(r0 + L * u)); c.stroke(); }
}
/** Rope wound round the rim, across it. a: where. n: turns. */
const wound = (c, a, r0, r1, n) => { c.save(); c.rotate(a); const w = 3.4; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w; c.strokeStyle = 'rgba(34,22,16,.95)'; c.lineWidth = w + 0.9; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 0.8, -r0 + 1.5); c.lineTo(x + 0.8, -r1 - 1.5); c.stroke(); c.strokeStyle = i % 2 ? '#d9bd8c' : '#e8cf9f'; c.lineWidth = w - 0.6; c.beginPath(); c.moveTo(x - 0.8, -r0 + 1.5); c.lineTo(x + 0.8, -r1 - 1.5); c.stroke(); c.strokeStyle = 'rgba(112,80,50,.55)'; c.lineWidth = 0.7; for (let k = 0; k < 5; k++) { const y = -r0 - (r1 - r0) * (k + 0.5) / 5; c.beginPath(); c.moveTo(x - 1.2, y + 1.2); c.lineTo(x + 1.2, y - 1.2); c.stroke(); } } c.restore(); };

let made = null;
/** The ring and the wheel, painted for this size. */
function make(R) {
  const k = Math.min(globalThis.devicePixelRatio || 1, 3), key = R + '/' + k; if (made?.key === key) return made; const pic = (r, f) => { const e = document.createElement('canvas'); e.width = e.height = Math.ceil(r * 2 * k); const c = e.getContext('2d'); c.scale(k, k); c.translate(r, r); f(c); return { e, r }; };
  const at = dims(R);
  const helm = pic(R + 3, c => { for (let i = 0; i < N; i++) { c.save(); c.rotate(i / N * TAU); grasp(c, at.w1 - 3, R); c.restore(); } for (let i = 0; i < N; i++) { c.save(); c.rotate(i / N * TAU); spoke(c, 18, at.w0 + 3); c.restore(); } ring(c, at.w0, at.w1, N, TIMBER, 11);
    // Copper straps over the joints, and rope where it is held most. The one that is up when you go straight ahead has more of it.
    for (let i = 0; i < N; i++) { const a = i / N * TAU; c.save(); c.rotate(a - Math.PI / 2); c.rotate(Math.PI / 2); const w = 6.5; if (i % 2) { const g = c.createLinearGradient(0, -at.w1, 0, -at.w0); g.addColorStop(0, rgb(mix(COPPER, [255, 224, 180], 0.45))); g.addColorStop(0.5, rgb(COPPER)); g.addColorStop(1, rgb(mix(COPPER, DARK, 0.5))); c.fillStyle = g; c.strokeStyle = 'rgba(24,14,12,.9)'; c.lineWidth = 1; c.beginPath(); c.rect(-w, -at.w1 - 0.6, w * 2, at.w1 - at.w0 + 1.2); c.fill(); c.stroke(); c.fillStyle = 'rgba(88,150,132,.35)'; c.fillRect(-w + 1, -at.w0 - 4, w * 0.9, 3.4); nail(c, -3, -(at.w0 + at.w1) / 2, 1.5); nail(c, 3, -(at.w0 + at.w1) / 2, 1.5); } c.restore(); if (!(i % 2)) wound(c, a, at.w0, at.w1, i ? 4 : 9); }
    c.save(); ring(c, 0.5, 22, 1, TIMBER, 21); c.restore(); nail(c, 0, 0, 6); });
  // The board behind the sail in the middle.
  const plate = pic(at.p + 4, c => { c.save(); c.beginPath(); c.arc(0, 0, at.p, 0, TAU); c.clip(); for (let i = 0; i < 5; i++) { const h = at.p * 2 / 5, y = -at.p + i * h, tone = mix(TAR, TIMBER, 0.10 + 0.14 * hash(i, 5)); c.fillStyle = rgb(tone); c.fillRect(-at.p, y, at.p * 2, h - 1.2); for (let j = 0; j < 12; j++) { c.strokeStyle = hash(i, j) > 0.5 ? rgb(PALE, 0.07) : rgb(DARK, 0.3); c.lineWidth = 0.7; const q = y + h * hash(i + 3, j); c.beginPath(); c.moveTo(-at.p, q); c.quadraticCurveTo(0, q + (hash(j, i) - 0.5) * 5, at.p, q); c.stroke(); } } c.restore(); });
  return (made = { key, helm, plate });
}
/** The rim of the wheel, and the board in the middle. The handles stand out from the rim as far as R. */
const dims = R => ({ w1: R - 27, w0: R - 50, p: 41 });

/** o: { spin, held: 'rim' | 'sail', set: how well the sail stands, 0 to 1, up: false when it is rolled up, raft(c, x, y) }. */
export function wheel(u, o) {
  const c = u.ctx(), { W, H } = u, { x, y, R } = wheelAt(W, H), D = dims(R), P = make(R), sy = Math.min(H - 27, y - R + 91), show = (p, a, px = x, py = y) => { c.save(); c.translate(px, py); c.rotate(a * Math.PI / 180); c.drawImage(p.e, -p.r, -p.r, p.r * 2, p.r * 2); c.restore(); }, arc = (r, w, col, half = Math.PI) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, -Math.PI / 2 - half, -Math.PI / 2 + half); c.stroke(); };
  const sh = c.createRadialGradient(x, y, R - 40, x, y, R + 46); sh.addColorStop(0, 'rgba(6,10,15,.60)'); sh.addColorStop(1, 'rgba(6,10,15,0)'); c.fillStyle = sh; c.beginPath(); c.arc(x, y, R + 46, 0, TAU); c.fill(); c.fillStyle = 'rgba(12,14,20,.58)'; c.beginPath(); c.arc(x, y, D.w0 + 4, 0, TAU); c.fill(); c.lineCap = 'butt';
  // The wheel turns with your thumb, the way a wheel does: to the right for right. The light on it stays where it is.
  show(P.helm, o.spin); const g = c.createLinearGradient(0, y - R, 0, H); g.addColorStop(0, 'rgba(255,232,190,.20)'); g.addColorStop(0.45, 'rgba(255,232,190,0)'); g.addColorStop(1, 'rgba(8,8,14,.42)'); arc((D.w0 + D.w1) / 2, D.w1 - D.w0, g); if (o.held === 'rim') arc(D.w1 - 0.5, 2, '#f2c46dd0', 1.2);
  show(P.plate, 0, x, sy); c.strokeStyle = '#1a100c'; c.lineWidth = 6.4; c.beginPath(); c.arc(x, sy, D.p, 0, TAU); c.stroke(); c.strokeStyle = o.held === 'sail' ? TONE.gold : '#d9bd8c'; c.lineWidth = 4.2; c.beginPath(); c.arc(x, sy, D.p, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(96,66,42,.75)'; c.lineWidth = 1; for (let i = 0; i < 52; i++) { const a = i / 52 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * (D.p - 2), sy + Math.sin(a) * (D.p - 2)); c.lineTo(x + Math.cos(a + 0.05) * (D.p + 2), sy + Math.sin(a + 0.05) * (D.p + 2)); c.stroke(); }
  // The sail, seen from above, with your hand on it from side to side.
  o.raft?.(c, x, sy); if (o.up !== false) for (const [col, lw] of [['rgba(14,9,8,.8)', 5], [o.set > 0.85 ? '#ffffff60' : '#fffffff0', 2.4]]) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; for (const q of [-1, 1]) { const X = x + q * (D.p - 11); c.beginPath(); c.moveTo(X, sy - 6); c.lineTo(X + q * 6, sy); c.lineTo(X, sy + 6); c.stroke(); } }
}
