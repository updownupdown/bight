// The island, in plain shapes: what isle.js and walk.js hold, drawn from the side. It reads the game and never changes it.
import { clamp, lerp, ramp } from './util.js';
import { THINGS } from './things.js';
import { skyAt } from './seaview.js';
import { chain, CLEAN, FAIR, REST, FALLS } from './chop.js';

const HILL = ['#7f9a92', '#5f7f78'], SOIL = '#3a4a42', DEEP = '#1f2b2a', TURF = '#6f8f63', SAND = '#cdb88c', STONE = '#8b8a80', DARK = '#23292c';
const mix = (a, b, t) => { const p = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), q = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], t))).join(',')})`; };

/** Draws one picture. v: the view, for its camera and what is in v.kit. */
export function drawIsle(v, c, g, ui, dt) {
  const w = g.walk; if (!w) return;
  /** You stand low in the picture on the way up, and higher when there is a drop below you. */
  const place = () => { v.close = (v.close ?? 0) + ((w.chop ? 1 : 0) - (v.close ?? 0)) * Math.min(1, dt * 4); const s = v.px = v.base * (v.tall ? 1 : 0.92) * (1 + 0.38 * v.close), I = g.isle, ahead = w.x + w.face * 1.4, drop = I.ground(ahead + w.face * 1.5) - w.y, want = (v.tall ? 0.6 : 0.64) - clamp(drop, -2, 3) * 0.03 - (w.climb ? w.vy * 0.03 : 0); v.zoom = 1; v.kit.camera(v.tall ? lerp(-0.7, ahead, ramp(w.x, 1.6, 7)) : Math.max(ahead, 2), w.y - 1, want, dt, 3.2); return s; };
  if (!v.ashore?.(c, g, ui, dt, place)) plainly(v, c, g, ui, dt, place); if (!ui.menu) marks(v, c, g, ui);
}
/** What the button would work on, and how far along it is. */
function marks(v, c, g, ui) {
  const { X, Y, circle } = v.kit, w = g.walk, s = v.px, n = w.work?.it || w.near; if (w.chop) chopping(v, c, g); else if (n && n.kind !== 'raft') { const q = THINGS[n.kind], up = n.kind === 'tree' ? 1 : n.left !== undefined ? (n.kind === 'look' || n.kind === 'tools' ? 0.6 : 0.1) : -0.2 + (q ? q.h / 2 : 0.3), nx = X(n.x), ny = Y(n.y - up), r = q ? Math.min(s, Math.max(q.w, q.h) * s * 0.62 + 5) : s * 0.72; c.strokeStyle = '#fff'; c.lineWidth = 2; c.globalAlpha = 0.85; c.beginPath(); c.arc(nx, ny, r, 0, 6.3); c.setLineDash([4, 5]); if (!w.work) c.stroke(); c.setLineDash([]); if (w.work) { c.lineWidth = 4; c.beginPath(); c.arc(nx, ny, r, -1.57, -1.57 + 6.283 * Math.min(1, w.work.t / w.work.long)); c.stroke(); } c.globalAlpha = 1; }
  if (ui.thumb) { const [ax, ay, bx, by] = ui.thumb; c.strokeStyle = '#ffffff40'; c.lineWidth = 2; c.beginPath(); c.arc(ax, ay, 52, 0, 6.3); c.stroke(); c.fillStyle = '#ffffff40'; circle(bx, by, 16); }
}
/** How high the axe is: it comes down at once, and goes up slowly. */
export const lifted = c => { const q = (REST - Math.max(0, c.rest)) / REST; return c.hits.length ? clamp((q - 0.3) / 0.7, 0, 1) : clamp(q, 0, 1); };
/** How far over a falling tree is, in radians, or null when it stands or lies. Counts on by itself. */
export function fallen(q, dt) { const f = q.falls; if (!f) return null; f.t = (f.t || 0) + dt; const k = (f.t - f.late) / FALLS; if (k > 1.12) { q.falls = null; return null; } return 1.48 * clamp(k, 0, 1) ** 2.6; }
/** The notch, the mark that sweeps past it, and which way the tree will go. */
function chopping(v, c, g) {
  const { X, Y } = v.kit, w = g.walk, q = w.chop, s = v.px, T = q.tree, way = q.way, x = X(T.x), y = Y(T.y - 1.02), half = Math.max(46, s * 0.8), side = x - way * s * 0.2;
  // Which way it goes, and what it takes along.
  const all = chain(T, way, g.isle.spots.filter(o => o.kind === 'tree')), tip = all.at(-1); c.strokeStyle = '#f2c46d'; c.fillStyle = '#f2c46d'; c.lineWidth = 2.6; c.globalAlpha = 0.75; c.setLineDash([3, 8]); c.lineCap = 'round'; const ax = x + way * s * 0.7, bx = X(tip.x + way * 2.5), ay = Y(T.y) - s * 0.12, by = Y(Math.min(T.y, tip.y)) - s * 0.12; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(bx + way * 11, by); c.lineTo(bx - way * 3, by - 8); c.lineTo(bx - way * 3, by + 8); c.fill(); for (const o of all.slice(1)) { c.lineWidth = 2; c.beginPath(); c.arc(X(o.x), Y(o.y - 1.02), s * 0.42, 0, 6.3); c.stroke(); } c.globalAlpha = 1;
  // Every cut stays in the wood. The clean ones make one notch.
  c.fillStyle = '#ecd3a4'; const bite = (yy, deep, tall) => { c.beginPath(); c.moveTo(side - way, yy - tall); c.lineTo(side + way * deep, yy); c.lineTo(side - way, yy + tall); c.fill(); }; if (q.cut > 0) bite(y, s * 0.36 * q.cut, s * (0.07 + 0.11 * q.cut)); for (const [at, how] of q.hits) if (how !== 'clean') bite(y + at * s * 0.4, s * (how === 'fair' ? 0.1 : 0.05), s * 0.03);
  // The sweep: gold is clean, pale is fair.
  const mx = x + way * (s * 0.24 + 22), bar = (r, col, m = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(mx - 8 - m, y - r - m, 16 + m * 2, r * 2 + m * 2, 4 + m); c.fill(); }; bar(half, '#f6eddc55', 4.5); bar(half, 'rgba(26,32,42,.9)'); bar(half * FAIR, '#8d8671'); bar(half * CLEAN, '#f2c46d'); const my = y + q.at * half; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(mx + way * 5, my); c.lineTo(mx + way * 23, my - 10); c.lineTo(mx + way * 23, my + 10); c.fill(); c.strokeStyle = '#141a22'; c.lineWidth = 1; c.stroke();
  if (q.last && q.rest > 0) { const k = 1 - q.rest / REST; c.strokeStyle = q.last === 'clean' ? '#f2c46d' : '#ffffff'; c.globalAlpha = (1 - k) * (q.last === 'glance' ? 0.4 : 0.95); c.lineWidth = 3; c.beginPath(); c.arc(side, y + q.hits.at(-1)[0] * s * 0.4, s * (0.12 + k * (q.last === 'clean' ? 0.55 : 0.25)), 0, 6.3); c.stroke(); c.globalAlpha = 1; }
}
/** The same in plain shapes, for a phone that can't do the full look. */
function plainly(v, c, g, ui, dt, place) {
  const k = v.kit, { X, Y, circle, line } = k, w = g.walk, I = g.isle, W = v.W, H = v.H; v.clock += dt; const t = v.clock, s = place(); k.use(c);
  const [x0, y0] = v.toWorld(0, 0), [x1, y1] = v.toWorld(W, H), lit = 1 - g.night, seen = (x, m = 2) => x > x0 - m && x < x1 + m, [high, low] = skyAt(g.hour), sea = Y(0), far = Y(0) * 0.35 + H * 0.36;
  // Sky, sun, and the hills behind.
  const wash = c.createLinearGradient(0, 0, 0, Math.max(H * 0.5, far)); wash.addColorStop(0, high); wash.addColorStop(1, low); c.fillStyle = wash; c.fillRect(0, 0, W, H);
  if (g.hour < 19.3 && !g.sky.rain) { const u = clamp((g.hour - 5.6) / 13.4, 0, 1); c.fillStyle = g.hour > 16.5 ? '#f3c08a' : '#f7eccb'; circle(W * lerp(0.1, 0.9, u), far - Math.sin(u * Math.PI) * Math.min(H * 0.42, far * 0.8), s * 0.62); }
  if (g.night > 0) { c.fillStyle = '#e8eef0'; for (let i = 0; i < 60; i++) { c.globalAlpha = g.night * (0.3 + 0.5 * ((i * 37) % 10) / 10); c.fillRect((i * 173.3) % W, (i * 97.7) % Math.max(60, far), 1.6, 1.6); } c.globalAlpha = 1; }
  for (const [n, slow, tall, dy] of [[0, 0.12, 1.5, 0], [1, 0.26, 1.1, 34]]) { c.fillStyle = mix(HILL[n], '#101822', g.night * 0.8 + 0.1); c.beginPath(); c.moveTo(0, H); for (let px = 0; px <= W + 12; px += 12) { const q = px + v.cam.x * s * slow; c.lineTo(px, far + dy - tall * (28 * Math.sin(q * 0.0062 + n * 2) + 14 * Math.sin(q * 0.017 + n) + 5 * Math.sin(q * 0.047))); } c.lineTo(W, H); c.fill(); }
  // The sea on both sides, and the raft waiting in it.
  if (sea < H) { const water = c.createLinearGradient(0, sea, 0, sea + 8 * s); water.addColorStop(0, mix('#3f7f82', '#122430', g.night)); water.addColorStop(1, '#0c222b'); c.fillStyle = water; c.fillRect(0, sea, W, H - sea); }
  if (seen(-3.5, 6)) { c.save(); c.translate(-3.9 * s, 0); k.raft(g, t, 0); c.restore(); }
  // Rooms: what lies behind you inside.
  const { ruin: R, cellar: L } = I; if (seen(R.x + R.w / 2, R.w)) {
    c.fillStyle = mix('#5c5f59', '#1c2226', 0.35 + g.night * 0.4); c.beginPath(); c.moveTo(X(R.x), Y(R.y)); c.lineTo(X(R.x), Y(R.y - 2.2)); c.lineTo(X(R.x + 1.1), Y(R.y - 2.9)); c.lineTo(X(R.x + 1.9), Y(R.y - 4.1)); c.lineTo(X(R.x + 3.2), Y(R.y - 4.6)); c.lineTo(X(R.x + 5.4), Y(R.y - R.h)); c.lineTo(X(R.x + R.w), Y(R.y - 4.9)); c.lineTo(X(R.x + R.w), Y(R.y)); c.fill();
    c.fillStyle = low; c.globalAlpha = 0.65; for (const [a, b, m, n] of [[1.5, 1.9, 0.8, 1.1], [5.1, 1.9, 0.8, 1.1], [5.3, 4.4, 0.7, 0.9]]) { c.beginPath(); c.roundRect(X(R.x + a), Y(R.y - b), m * s, n * s, [m * s / 2, m * s / 2, 0, 0]); c.fill(); } c.globalAlpha = 1;
    c.fillStyle = '#12181b'; c.fillRect(X(L.x - 0.3), Y(L.y - L.h) + 2, (L.w + 0.6) * s, L.h * s + 4);
  }
  // Trees stand behind you.
  for (const q of I.spots) if (q.kind === 'tree' && seen(q.x, 4)) tree(q);
  // The ground: earth, dark below, with turf or sand on it.
  const top = []; for (let x = Math.max(I.x0, Math.floor(x0 / I.step) * I.step - I.step); x <= x1 + I.step * 2 && x < I.x0 + (I.bed.length - 1) * I.step; x += I.step) top.push([X(x), Y(I.ground(x)), x]);
  if (top.length) {
    const earth = c.createLinearGradient(0, Y(w.y), 0, Y(w.y) + 9 * s); earth.addColorStop(0, mix(SOIL, '#10161a', g.night * 0.7)); earth.addColorStop(1, DEEP); c.fillStyle = earth; c.beginPath(); c.moveTo(top[0][0], H + 9); for (const [a, b] of top) c.lineTo(a, b); c.lineTo(top.at(-1)[0], H + 9); c.fill();
    c.lineWidth = s * 0.17; c.lineJoin = 'round'; for (const [name, on] of [[SAND, x => I.ground(x) > -1], [TURF, x => I.ground(x) <= -1 && !(x > R.x && x < R.x + R.w)]]) { c.strokeStyle = mix(name, '#1a2428', g.night * 0.75); c.beginPath(); let pen = false; for (const [a, b, x] of top) { if (!on(x)) { pen = false; continue; } if (pen) c.lineTo(a, b + s * 0.06); else c.moveTo(a, b + s * 0.06); pen = true; } c.stroke(); }
  }
  for (const f of I.floors) if (seen(f.x + f.w / 2, f.w)) { if (f.kind === 'hatch') { c.strokeStyle = '#a07a4c'; c.lineWidth = s * 0.07; for (let q = 0.08; q < f.w; q += 0.18) line(X(f.x + q), Y(f.y) + 1, X(f.x + q), Y(f.y + 0.2)); c.fillStyle = '#a07a4c'; c.fillRect(X(f.x), Y(f.y), f.w * s, s * 0.07); continue; } c.fillStyle = f.kind === 'boards' ? '#8a6a45' : STONE; c.fillRect(X(f.x), Y(f.y), f.w * s, s * (f.kind === 'boards' ? 0.16 : 0.3)); }
  for (const q of I.walls) { c.fillStyle = STONE; c.fillRect(X(q.x), Y(q.y), q.w * s, q.h * s); } if (seen(R.x + R.w)) { c.fillStyle = STONE; c.fillRect(X(R.x + R.w - 0.35), Y(R.y - 4.5), 0.35 * s, 2.3 * s); c.fillRect(X(R.x), Y(R.y - 2.2), 0.35 * s, 0.5 * s); }
  // Ways up.
  for (const q of I.climbs) if (seen(q.x)) {
    if (q.kind === 'ladder') { c.strokeStyle = '#a07a4c'; c.lineWidth = s * 0.07; for (const e of [-0.24, 0.24]) line(X(q.x + e), Y(q.top - 0.5), X(q.x + e), Y(q.foot)); for (let y = q.foot - 0.3; y > q.top - 0.3; y -= 0.38) line(X(q.x - 0.24), Y(y), X(q.x + 0.24), Y(y)); }
    else { c.lineCap = 'round'; for (const [e, m, hue] of [[-0.16, 1.3, '#4f7a4a'], [0.1, 0.4, '#6f9a58']]) { c.strokeStyle = mix(hue, '#16221c', g.night * 0.7); c.lineWidth = s * 0.08; c.beginPath(); for (let y = q.top - 0.15; y <= q.foot; y += 0.25) c.lineTo(X(q.x + e + Math.sin(y * 2.2 + m) * 0.09 + Math.sin(t + y) * 0.015), Y(y)); c.stroke(); c.fillStyle = c.strokeStyle; for (let y = q.top; y < q.foot; y += 0.42) { c.beginPath(); c.ellipse(X(q.x + e + (Math.round(y / 0.42) % 2 ? 0.16 : -0.16)), Y(y), s * 0.12, s * 0.07, y, 0, 6.3); c.fill(); } } }
  }
  // Small things growing.
  for (const p of I.plants) if (seen(p.x)) { const a = Math.sin(t * 1.1 + p.lean) * 0.07 * p.tall, x = X(p.x), y = Y(p.y) + 3, h = p.tall * s; c.strokeStyle = c.fillStyle = mix(p.kind === 'bush' ? '#4f7350' : p.kind === 'fern' ? '#5c8557' : '#86a56c', '#16221f', g.night * 0.75); c.lineWidth = 2; if (p.kind === 'bush') { circle(x - h * 0.3, y - h * 0.25, h * 0.34); circle(x + h * 0.25, y - h * 0.3, h * 0.4); } else { for (const q of [-0.35, -0.1, 0.18, 0.4]) { c.beginPath(); c.moveTo(x + q * 6, y); c.quadraticCurveTo(x + q * h * 0.5, y - h * 0.6, x + (q + a) * h, y - h * (p.kind === 'fern' ? 0.7 : 1 - Math.abs(q) * 0.6)); c.stroke(); } if (p.kind === 'flower') { c.fillStyle = '#e8d9a0'; circle(x + a * h, y - h, 3); } } }
  // What you can work at.
  for (const q of I.spots) if (seen(q.x)) {
    const x = X(q.x), y = Y(q.y); if (q.kind === 'clay' || q.kind === 'sand') { c.fillStyle = q.kind === 'clay' ? '#a5644a' : '#dcc795'; c.globalAlpha = q.left > 0 ? 1 : 0.35; c.beginPath(); c.ellipse(x, y + 2, s * 0.75, s * (q.left > 0 ? 0.24 : 0.1), 0, 0, 6.3); c.fill(); c.globalAlpha = 1; }
    if (q.kind === 'spring') { c.fillStyle = STONE; for (const [a, r] of [[-0.75, 0.24], [-0.4, 0.17], [0.7, 0.26], [0.36, 0.16]]) circle(x + a * s, y, r * s); c.fillStyle = '#8fd0d8'; c.beginPath(); c.ellipse(x, y - 1, s * 0.6, s * 0.13, 0, 0, 6.3); c.fill(); c.strokeStyle = '#dff4f5'; c.lineWidth = 1.5; const r = (t * 0.5) % 1; c.globalAlpha = 1 - r; c.beginPath(); c.ellipse(x, y - 1, s * 0.55 * r, s * 0.11 * r, 0, 0, 6.3); c.stroke(); c.globalAlpha = 1; }
    if (q.kind === 'look') { c.fillStyle = STONE; for (const [a, b, r] of [[-0.24, 0.12, 0.24], [0.22, 0.12, 0.22], [0, 0.42, 0.22], [0.02, 0.74, 0.15]]) circle(x + a * s, y - b * s, r * s); }
    if (q.kind === 'tools') { c.fillStyle = '#6d5236'; c.fillRect(x - s * 0.7, y - s * 0.72, s * 1.4, s * 0.1); c.fillRect(x - s * 0.6, y - s * 0.65, s * 0.09, s * 0.65); c.fillRect(x + s * 0.5, y - s * 0.65, s * 0.09, s * 0.65); if (q.left > 0) { c.strokeStyle = '#c4ccd0'; c.lineWidth = 3; line(x - s * 0.4, y - s * 0.78, x - s * 0.1, y - s * 0.95); line(x + s * 0.05, y - s * 0.78, x + s * 0.4, y - s * 0.78); line(x + s * 0.25, y - s * 0.76, x + s * 0.25, y - s * 0.98); } }
  }
  for (const it of I.things) if (seen(it.x) && !(it.wait > 0)) k.item(it.kind, X(it.x), Y(it.y + 0.2) - THINGS[it.kind].h * s / 2, s);
  for (const b of I.birds) if (seen(b.x)) { const x = X(b.x), y = Y(b.y), f = b.up > 0 ? Math.sin(t * 15 + b.x) : 0; c.fillStyle = c.strokeStyle = mix('#e6e8e2', '#48545c', g.night * 0.8); c.lineWidth = 2.5; if (b.up > 0) { c.beginPath(); c.moveTo(x - s * 0.36, y - f * s * 0.22); c.quadraticCurveTo(x, y + s * 0.05, x + s * 0.36, y - f * s * 0.22); c.stroke(); } else { c.beginPath(); c.ellipse(x, y - s * 0.2, s * 0.17, s * 0.1, 0.15 * b.side, 0, 6.3); c.fill(); circle(x + b.side * s * 0.15, y - s * 0.31, s * 0.065); c.lineWidth = 1.5; line(x, y - s * 0.12, x, y); } }
  walker();
  // Night, and the dark under the house. The jar lights a little around you.
  const inside = w.x > L.x && w.x < L.x + L.w && w.y > R.y + 0.8 ? ramp(w.y, R.y + 0.8, R.y + 2) : 0, dark = Math.max(g.night * 0.86, inside * 0.72); v.gloom = (v.gloom || 0) + (dark - (v.gloom || 0)) * Math.min(1, dt * 3); if (!inside && seen(L.x + L.w / 2, L.w)) { c.fillStyle = 'rgba(8,12,15,0.86)'; c.fillRect(X(L.x), Y(R.y) + s * 0.3, L.w * s, L.h * s); }
  if (v.gloom > 0.02) { const r = s * (3.2 + 1.4 * w.jar), px = X(w.x), py = Y(w.y - 0.8), q = c.createRadialGradient(px, py, r * 0.15, px, py, r); q.addColorStop(0, `rgba(6,10,16,${v.gloom * 0.12})`); q.addColorStop(0.6, `rgba(6,10,16,${v.gloom * 0.6})`); q.addColorStop(1, `rgba(6,10,16,${v.gloom})`); c.fillStyle = q; c.fillRect(0, 0, W, H); c.fillStyle = '#b9ffd9'; c.globalAlpha = Math.min(1, v.gloom * 1.4); circle(X(w.x + w.face * 0.28), Y(w.y - 0.72), 4); c.globalAlpha = 1; }

  function tree(q) {
    const x = X(q.x), y = Y(q.y) + 4, r = (q.id * 0.37) % 1, trunk = mix('#6b5540', '#1b1d20', g.night * 0.7), leaf = mix('#47694c', '#142019', g.night * 0.8), light = mix('#64885a', '#1a2a20', g.night * 0.8), sway = Math.sin(t * 0.7 + q.id) * 0.05, down = fallen(q, dt); if (down !== null) { c.save(); c.translate(x, y - s * 0.3); c.rotate(down * q.falls.way); c.translate(-x, -y + s * 0.3); crown(); c.restore(); c.globalAlpha = 1; } if (!(q.left > 0)) { c.fillStyle = trunk; c.fillRect(x - s * 0.2, y - s * 0.4, s * 0.4, s * 0.45); c.fillStyle = '#b79a6e'; c.beginPath(); c.ellipse(x, y - s * 0.4, s * 0.2, s * 0.07, 0, 0, 6.3); c.fill(); return; }
    crown();
    function crown() { if (down !== null) c.globalAlpha = Math.min(1, (1.55 - down) * 12 + 0.15); const shake = w.chop?.tree === q ? Math.exp(-(0.36 - Math.max(0, w.chop.rest)) * 9) * Math.sin(t * 40) * 0.05 : 0, tall = (3.6 + r) * s; c.strokeStyle = trunk; c.lineWidth = s * 0.34; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * (0.2 - r * 0.4), y - tall * 0.4, x + s * (sway + shake), y - tall * 0.75); c.stroke(); c.lineWidth = s * 0.14; line(x, y - tall * 0.45, x + s * 0.8, y - tall * 0.72);
    for (const [col, k2] of [[leaf, 1], [light, 0.66]]) { c.fillStyle = col; for (const [a, b, z] of [[-0.9, 0.78, 0.75], [0.85, 0.8, 0.72], [0, 1, 0.95], [-0.35, 0.72, 0.7], [0.4, 0.68, 0.6]]) circle(x + s * (a + sway * 2 + shake * 2 - (1 - k2) * 0.35), y - tall * b - (1 - k2) * s * 0.4, s * z * k2); } }
  }
  function walker() {
    const x = X(w.x), y = Y(w.y), f = w.face, go = w.climb ? 0 : clamp(Math.abs(w.vx) / 2.4, 0, 1), a = w.stride * 2.7, INK = '#e9e4d2', busy = w.work ? Math.sin(w.work.t * 13) : 0; c.save(); c.translate(x, y - (go ? Math.abs(Math.sin(a)) * s * 0.03 : 0)); c.scale(f, 1); c.strokeStyle = INK; c.fillStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round';
    const limb = (x2, y2, len, p, q, wide) => { c.lineWidth = s * wide; c.beginPath(); c.moveTo(x2, y2); const kx = x2 + Math.sin(p) * len, ky = y2 + Math.cos(p) * len; c.lineTo(kx, ky); c.lineTo(kx + Math.sin(q) * len, ky + Math.cos(q) * len); c.stroke(); };
    if (w.held.length) { const r = s * (0.17 + 0.022 * Math.min(8, w.held.length)); c.fillStyle = '#a98a5a'; c.beginPath(); c.ellipse(-s * 0.25, -s * 1.02, r, r * 1.2, 0.15, 0, 6.3); c.fill(); c.fillStyle = INK; }
    if (w.climb) { const b = Math.sin(a * 1.1); limb(-s * 0.06, -s * 0.74, s * 0.34, 0.9 + b * 0.35, -0.5, 0.13); limb(s * 0.06, -s * 0.74, s * 0.34, 0.9 - b * 0.35, -0.5, 0.13); limb(0, -s * 1.2, s * 0.28, 2.2 + b * 0.4, 2.6, 0.1); limb(0, -s * 1.2, s * 0.28, 2.2 - b * 0.4, 2.6, 0.1); }
    else { for (const e of [0, Math.PI]) { const p = Math.sin(a + e) * 0.55 * go, up = Math.max(0, Math.cos(a + e)) * 0.8 * go; limb(0, -s * 0.72, s * 0.35, w.hop ? 0.9 : p, w.hop ? -0.4 : p - up, 0.14); } const r = w.chop ? 1.1 + 1.5 * lifted(w.chop) : w.work ? 1.15 + busy * 0.45 : 0; for (const e of [0, Math.PI]) limb(0, -s * 1.2, s * 0.27, w.hop ? 2.2 : r || -Math.sin(a + e) * 0.5 * go, w.hop ? 2.4 : r ? r + 0.4 : -Math.sin(a + e) * 0.5 * go + 0.35 * go, 0.1); }
    c.lineWidth = s * 0.3; line(0, -s * 0.82, s * 0.02, -s * 1.14); circle(s * 0.05, -s * 1.46, s * 0.16); c.restore();
  }
}
