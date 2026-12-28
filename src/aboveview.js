// The view from above. Open over the still raft it is your chart; under sail it runs, and you steer by it.
// v.paint does the drawing, in plain shapes. To give it another look, set v.paint to something else that takes the same.
import { FONT } from './type.js';
import { clamp, seeded } from './util.js';
import { above } from './above.js';
import { TRAITS } from './places.js';
import { PLACES, bearing, turn, METRES as M } from './sea.js';
const KIND = { cloud: '#e9ecdf', land: '#a9d3a0', birds: '#e3b9a0', pale: '#8fe0cf', glow: '#8cffcd', surf: '#cfd9e6', squall: '#9fb0ba' }, SAY = { cloud: 'cloud', land: 'land', birds: 'birds', pale: 'pale water', glow: 'glow', surf: 'surf', squall: 'squall' }, SPOT = { island: '#a9d3a0', shoal: '#8fe0cf', wreck: '#d39a63', town: '#c7b3e6' }, LONG = { land: 160, pale: 240, birds: 400, cloud: 520, glow: 400, surf: 240, squall: 300 };
const rad = a => a * Math.PI / 180;

export function makeAboveView() {
  const v = { safe: { top: 12, right: 12, bottom: 14, left: 12 }, open: false, live: false, W: 412, H: 915, s: 2, x: 0, y: 0, clock: 0, data: null, paint: null }, touch = new Map(); let g = null, own = 0, pinch = 0, steer = null, set = null;
  v.resize = (W, H) => { v.W = W; v.H = H; touch.clear(); steer = set = null; if (g && v.open && !v.live) fit(); };
  /** Metres to the screen and back. */
  v.at = (x, y) => [v.W / 2 + (x - v.x) * v.s, v.H * 0.46 - (y - v.y) * v.s]; v.back = (px, py) => [v.x + (px - v.W / 2) / v.s, v.y - (py - v.H * 0.46) / v.s];
  const fit = () => { const x = g.x * M, y = g.y * M, xs = [x - 220, x + 220], ys = [y - 260, y + 260]; for (const [a, b] of g.track.slice(-6)) { xs.push(a * M); ys.push(b * M); } const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys); v.x = (Math.max(...xs) + Math.min(...xs)) / 2; v.y = (Math.max(...ys) + Math.min(...ys)) / 2; v.s = clamp(Math.min(v.W / w, (v.H - 120) / h), 0.18, 1.6); };
  v.start = (run, live = false) => { g = run; v.open = true; v.live = live; touch.clear(); steer = set = null; if (live) { v.s = own || (v.H > v.W ? 2.6 : 2.2); v.x = g.x * M; v.y = g.y * M; } else fit(); }; v.stop = () => { v.open = false; touch.clear(); steer = set = null; };
  /** Under sail the bottom of the screen is for the sail, and all the rest for steering. */
  v.strip = () => (v.H > v.W ? 132 : 104); const low = y => v.live && y > v.H - v.strip();
  v.anchorAt = () => (v.H > v.W ? [v.W - 58, v.H - v.strip() - 44] : [v.W - v.safe.right - 40, v.H - v.strip() - 34]);
  v.down = (id, x, y) => { touch.set(id, { x, y, x0: x, y0: y, far: 0, low: low(y) }); if (v.live && low(y) && !set) set = { id, x, from: g.trim || 0 }; const open = [...touch].filter(([, t]) => !t.low); if (open.length === 2) pinch = 0; else if (v.live && open.length === 1 && !low(y)) steer = id; };
  v.move = (id, x, y) => {
    const t = touch.get(id); if (!t) return; const dx = x - t.x, dy = y - t.y; t.x = x; t.y = y; t.far = Math.max(t.far, Math.hypot(x - t.x0, y - t.y0)); const open = [...touch.values()].filter(q => !q.low);
    // Two thumbs zoom, but only once the second one slides: a tap while you steer is still a tap.
    if (open.length === 2) { const q = Math.hypot(open[0].x - open[1].x, open[0].y - open[1].y); if (pinch) zoom(q / pinch); if (pinch || (steer == null ? open.some(o => o.far > 9) : [...touch].some(([i, o]) => i !== steer && !o.low && o.far > 9))) { pinch = Math.max(20, q); if (steer != null) { touch.get(steer).far = 99; steer = null; } } return; }
    if (!v.live && t.far > 9) { v.x -= dx / v.s; v.y += dy / v.s; }
  };
  const zoom = k => { v.s = clamp(v.s * k, v.live ? 0.8 : 0.18, 7); if (v.live) own = v.s; }; v.zoom = zoom;
  /** Lifting a thumb. Says 'close', 'raft', 'anchor' or 'tap' when it was a tap on something. */
  v.up = (id, x, y, lost) => {
    const t = touch.get(id); touch.delete(id); if (steer === id) steer = null; if (set?.id === id) set = null; if (!t || lost || t.far > 9 || t.low) return null; const [rx, ry] = v.at(g.x * M, g.y * M);
    if (v.live) { const [ax, ay] = v.anchorAt(); if (!v.hands && Math.hypot(x - ax, y - ay) < 46) return 'anchor'; return Math.hypot(x - rx, y - ry) < 52 ? 'raft' : 'tap'; }
    if (x > v.W - v.safe.right - 60 && y < v.safe.top + 50) return 'close'; if (y < v.safe.top + 48) return null; if (Math.hypot(x - rx, y - ry) > 14) { const [mx, my] = v.back(x, y); g.look = bearing(mx - g.x * M, my - g.y * M); } return 'tap';
  };
  /** What the thumbs ask of the raft: where to point, and how to set the sail. */
  v.ask = ask => { const t = steer != null && touch.get(steer); if (t) { const [rx, ry] = v.at(g.x * M, g.y * M), [ax, ay] = v.anchorAt(); if (Math.hypot(t.x - rx, t.y - ry) > 34 && Math.hypot(t.x - ax, t.y - ay) > 46) ask.want = bearing(t.x - rx, ry - t.y); } if (set) { const q = touch.get(set.id); if (q) g.trim = ask.trim = clamp(set.from + (q.x - set.x) / 90, -1, 1); } return ask; };
  v.pointing = () => { const t = steer != null && touch.get(steer); return t ? [t.x, t.y] : null; };

  v.draw = (c, dt) => {
    v.clock += dt; const A = v.data = above(g), a = rad(A.raft.heading);
    if (v.live) { const lead = 26 / v.s * (v.H > v.W ? 1 : 1.6), k = 1 - Math.exp(-dt * 3); v.x += (A.raft.x + Math.sin(a) * lead - v.x) * k; v.y += (A.raft.y + Math.cos(a) * lead - v.y) * k; }
    if (v.paint?.(c, A, v)) over(c, A, v); else plain(c, A, v); words(c, v, A);
  };
  return v;
}

const say = (c, t, x, y, size, color, weight = 500, align = 'left') => { c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(t, x, y); }, dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 6.3); c.fill(); }, line = (c, x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
const mix = (a, b, t) => a.map((q, i) => Math.round(q + (b[i] - q) * t)), rgb = (q, a = 1) => `rgba(${q.join(',')},${a})`;

/** On the painted sea: the raft, and rings round what the hook can reach. */
function over(c, A, v) {
  const [rx, ry] = v.at(A.raft.x, A.raft.y), n = A.night; for (const d of A.drift) { const [x, y] = v.at(d.x, d.y); if (Math.hypot(d.x - A.raft.x, d.y - A.raft.y) < A.raft.reach) { c.strokeStyle = '#ffffffb0'; c.lineWidth = 1.5; c.setLineDash([4, 5]); c.beginPath(); c.arc(x, y, Math.max(13, 1.8 * v.s), 0, 6.3); c.stroke(); c.setLineDash([]); } if (A.hook?.it === d.it) { c.strokeStyle = '#d9c79c'; c.lineWidth = 1.5; line(c, rx, ry, x, y); } }
  raftAbove(c, A.raft, rx, ry, v.s, v.clock, A.wind, [1 - 0.28 * n, 1 - 0.42 * n, 1 - 0.52 * n]);
}
/** The sea and all that is on it, to scale. */
function plain(c, A, v) {
  const { W, H, s, clock } = v, n = A.night, sea = mix([38, 92, 98], [9, 22, 32], n), haze = mix(A.rain ? [112, 128, 130] : [150, 176, 172], [22, 34, 46], n), [rx, ry] = v.at(A.raft.x, A.raft.y); c.fillStyle = rgb(sea); c.fillRect(0, 0, W, H);
  // Places: their true size, a little uneven, no two alike.
  const shape = (p, k, wob) => { const r = seeded(p.seed + 5), q = Array.from({ length: 5 }, () => r.range(-1, 1)), [x, y] = v.at(p.x, p.y); c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, m = p.r * k * s * (1 + wob * (q[0] * Math.sin(a * 2 + q[1] * 3) + q[2] * 0.6 * Math.sin(a * 3 + q[3] * 3))); c.lineTo(x + Math.cos(a) * m, y + Math.sin(a) * m); } c.closePath(); c.fill(); return [x, y]; };
  for (const p of A.places) {
    const dim = q => mix(q, mix([10, 20, 28], q, 0.25), n);
    if (p.kind === 'shoal' || p.kind === 'island') { c.fillStyle = n > 0.5 && p.kind === 'shoal' ? `rgba(120,255,205,${0.1 + 0.05 * Math.sin(clock * 1.7)})` : rgb(dim([120, 190, 176]), 0.3); shape(p, p.kind === 'island' ? 1.5 : 1.1, 0.16); shape(p, p.kind === 'island' ? 1.25 : 0.7, 0.16); }
    if (p.kind === 'island') { const [a, b, k] = { rocky: [[120, 128, 130], [96, 104, 108], [140, 148, 148]], clay: [[196, 148, 120], [158, 104, 82], [128, 82, 68]], sandy: [[226, 208, 156], [214, 194, 140], [200, 180, 128]] }[p.trait] || [[217, 197, 143], [100, 128, 111], [76, 104, 92]]; c.fillStyle = rgb(dim(a)); shape(p, 1, 0.14); c.fillStyle = rgb(dim(b)); shape(p, p.trait === 'sandy' ? 0.6 : 0.8, 0.16); c.fillStyle = rgb(dim(k)); shape(p, p.trait === 'sandy' ? 0.3 : 0.42, 0.2); }
    if (p.kind === 'wreck') { const [x, y] = v.at(p.x, p.y); c.save(); c.translate(x, y); c.rotate(p.seed % 6); c.globalAlpha = 0.5; c.fillStyle = rgb(dim([24, 48, 54])); c.beginPath(); c.ellipse(0, 0, p.r * s, p.r * 0.26 * s, 0, 0, 6.3); c.fill(); c.globalAlpha = 0.75; c.strokeStyle = '#b08a5c'; c.lineWidth = Math.max(1, 0.7 * s); line(c, -p.r * 0.2 * s, 0, p.r * 0.35 * s, -p.r * 0.3 * s); c.restore(); }
    if (p.kind === 'town') { const r = seeded(p.seed + 9), [x, y] = v.at(p.x, p.y); c.globalAlpha = 0.5; for (let i = 0; i < 9; i++) { const a = r.range(-1, 1) * p.r * 0.8 * s, b = r.range(-1, 1) * p.r * 0.7 * s, z = r.range(6, 10) * s; c.fillStyle = rgb(dim([150, 118, 108])); c.fillRect(x + a - z / 2, y + b - z * 0.35, z, z * 0.35); c.fillStyle = rgb(dim([112, 88, 88])); c.fillRect(x + a - z / 2, y + b, z, z * 0.35); } c.globalAlpha = 1; }
  }
  // Wind on the water: longer and brighter where it blows harder. This is what to steer by.
  const step = 24, off = [((v.x % step) + step) % step, ((v.y % step) + step) % step]; c.lineCap = 'round'; c.strokeStyle = n > 0.5 ? '#7d97a3' : '#dcebe4';
  for (let mx = v.x - off[0] - W / 2 / s - step; mx < v.x + W / 2 / s + step; mx += step) for (let my = v.y - off[1] - H * 0.56 / s - step; my < v.y + H * 0.5 / s + step; my += step) {
    const i = Math.round(mx / step), j = Math.round(my / step), q = Math.abs(Math.sin(i * 12.99 + j * 78.23) * 43758.5) % 1, w = A.windAt(mx, my), a = rad(w.to), p = (clock * 0.22 * w.force + q) % 1, d = (p - 0.5) * step * 1.1, [x, y] = v.at(mx + (q - 0.5) * step * 0.8 + Math.sin(a) * d, my + ((q * 7) % 1 - 0.5) * step * 0.8 + Math.cos(a) * d), len = (2 + 9 * Math.max(0, w.force - 0.45)) * s; c.globalAlpha = Math.sin(p * Math.PI) * clamp(0.12 + 0.55 * (w.force - 0.5), 0.1, 0.65); c.lineWidth = Math.max(1, 0.5 * s * w.force); line(c, x, y, x - Math.sin(a) * len, y + Math.cos(a) * len);
  } c.globalAlpha = 1;
  // What drifts, the wake, and the raft: all to scale.
  for (const d of A.drift) { const [x, y] = v.at(d.x, d.y); c.fillStyle = '#e8d9a8'; dot(c, x, y, Math.max(2.4, 0.7 * s)); if (Math.hypot(d.x - A.raft.x, d.y - A.raft.y) < A.raft.reach) { c.strokeStyle = '#ffffffb0'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, Math.max(7, 1.6 * s), 0, 6.3); c.stroke(); } if (A.hook?.it === d.it) { c.strokeStyle = '#d9c79c'; c.lineWidth = 1.5; line(c, rx, ry, x, y); } }
  raftAbove(c, A.raft, rx, ry, s, clock, A.wind);
  if (n > 0.3) { const q = c.createRadialGradient(rx, ry, 0, rx, ry, 26 * s); q.addColorStop(0, `rgba(170,240,215,${0.2 * n})`); q.addColorStop(1, 'rgba(170,240,215,0)'); c.fillStyle = q; dot(c, rx, ry, 26 * s); }
  // Haze, past what you can make out. Clouds and birds stand above it.
  const q = c.createRadialGradient(rx, ry, A.sight * 0.72 * s, rx, ry, A.far * s); q.addColorStop(0, rgb(haze, 0)); q.addColorStop(0.55, rgb(haze, 0.6)); q.addColorStop(1, rgb(haze, 0.94)); c.fillStyle = q; c.fillRect(0, 0, W, H);
  for (const k of A.clouds) { const [x, y] = v.at(k.x, k.y); if (x < -90 * s || x > W + 90 * s || y < -90 * s || y > H + 90 * s) continue; const near = clamp(Math.hypot(k.x - A.raft.x, k.y - A.raft.y) / 110, 0.25, 1); c.globalAlpha = (k.squall ? 0.8 : 0.5) * near; c.fillStyle = k.squall ? '#2c3a42' : '#f1f3ea'; for (const [a, b, z] of k.still ? [[-0.4, 0.1, 0.45], [0, -0.2, 0.55], [0.4, 0.1, 0.45], [0.05, 0.25, 0.45]] : [[-0.6, 0.1, 0.3], [-0.1, -0.05, 0.4], [0.45, 0.08, 0.28]]) dot(c, x + a * k.r * s, y + b * k.r * s, z * k.r * s); } c.globalAlpha = 1;
  c.strokeStyle = n > 0.5 ? '#9fb0b6' : '#24383d'; c.lineWidth = 1.7; for (const b of A.birds) { const a = (b.seed % 360) * Math.PI / 180, p = (clock * 0.07 + b.seed * 0.37) % 1, u = b.way === 'from' ? p : 1 - p; c.globalAlpha = Math.min(1, u * 8, (1 - u) * 8); for (let i = 0; i < 5; i++) { const m = u * b.reach * 0.8 - Math.abs(i - 2) * 5, [x, y] = v.at(b.x + Math.sin(a) * m + Math.cos(a) * (i - 2) * 6, b.y + Math.cos(a) * m - Math.sin(a) * (i - 2) * 6), f = 2.5 + 1.5 * Math.sin(clock * 9 + i); c.beginPath(); c.moveTo(x - 5, y - f); c.lineTo(x, y); c.lineTo(x + 5, y - f); c.stroke(); } } c.globalAlpha = 1;
}
/** The raft from above, in flat planes with the light from the upper left. Shared with the sail you set at the bottom of the screen. */
export function raftAbove(c, r, x, y, s, clock, wind, tint = null) {
  const T = (q, k = 1) => { const [a, b, d] = tint ? q.map((v, i) => v * tint[i]) : q; return `rgb(${Math.min(255, a * k) | 0},${Math.min(255, b * k) | 0},${Math.min(255, d * k) | 0})`; }, WOOD = [150, 108, 86], DECK = [186, 140, 108], CLOTH = [244, 224, 196], INK = '#090b11';
  c.save(); c.translate(x, y); c.rotate(rad(r.heading)); const L = r.length * s, B = r.beam * s, logs = Math.max(4, Math.round(r.length / 0.8)), step = L / logs; c.lineCap = c.lineJoin = 'round';
  c.save(); c.rotate(-rad(r.heading)); c.translate(0.5 * s, 0.7 * s); c.rotate(rad(r.heading)); c.globalAlpha = 0.4; c.fillStyle = INK; c.beginPath(); c.roundRect(-B / 2 - 0.2 * s, -L / 2 - 0.1 * s, B + 0.4 * s, L + 0.2 * s, 0.4 * s); c.fill(); c.restore();
  if (r.outrigger) { c.strokeStyle = T(WOOD, 0.8); c.lineWidth = Math.max(1, 0.24 * s); line(c, 0, -L * 0.22, B * 1.15, -L * 0.22); line(c, 0, L * 0.22, B * 1.15, L * 0.22); c.fillStyle = T(WOOD); c.beginPath(); c.roundRect(B * 1.05, -L * 0.36, 0.8 * s, L * 0.72, 0.4 * s); c.fill(); c.fillStyle = T([92, 70, 84]); c.fillRect(B * 1.05 + 0.45 * s, -L * 0.34, 0.3 * s, L * 0.68); }
  // Logs lie across, boards along the middle.
  for (let i = 0; i < logs; i++) { const o = ((i * 7) % 5 - 2) * 0.05 * s, y0 = -L / 2 + i * step; c.fillStyle = T([112, 82, 76]); c.beginPath(); c.roundRect(-B / 2 + o, y0, B, step * 0.94, step * 0.4); c.fill(); c.fillStyle = T(WOOD); c.fillRect(-B / 2 + o + step * 0.2, y0 + step * 0.06, B - step * 0.4, step * 0.42); }
  if (s > 1.4) { const n = 4, bw = B * 0.68 / n; for (let i = 0; i < n; i++) { const o = ((i * 3) % 4 - 1.5) * 0.12 * s; c.fillStyle = T(DECK, 0.86 + 0.08 * ((i * 5) % 3)); c.fillRect(-B * 0.34 + i * bw + 0.02 * s, -L / 2 + 0.25 * s + o, bw - Math.max(0.5, 0.06 * s), L - 0.5 * s); } }
  // What lies on deck, by its colour, and you among it.
  if (r.cargo && s > 1.8) for (const [i, a] of r.cargo.entries()) { const k = TINT[a.kind] || [170, 150, 140], w = Math.max(0.5, a.w * 0.8) * s, h = Math.min(B * 0.4, 0.62 * s * Math.min(2, 1 + a.n * 0.15)), px = (i % 2 ? 1 : -1) * B * 0.2, py = -clamp(a.x, -r.length / 2 + 0.5, r.length / 2 - 0.5) * s; c.fillStyle = T(k); c.beginPath(); c.roundRect(px - h / 2, py - w / 2, h, w, 0.16 * s); c.fill(); c.fillStyle = T(k, 0.6); c.fillRect(px + h * 0.1, py - w / 2 + 0.06 * s, h * 0.38, w - 0.12 * s); }
  if (r.cargo && s > 1.8) { const py = -(r.body || 0) * s + 0.9 * s; c.fillStyle = T([62, 78, 104]); dot(c, 0, py, 0.42 * s); c.fillStyle = T([222, 184, 122]); dot(c, 0, py, 0.27 * s); c.strokeStyle = T([212, 62, 54]); c.lineWidth = 0.2 * s; line(c, 0.2 * s, py + 0.2 * s, 0.75 * s, py + 0.5 * s); }
  const mast = (m, k) => { c.save(); c.translate(0, m); const a = r.trim * 1.15, w = 1.9 * k * s, belly = r.sailing ? (0.25 + r.set * 1.35) * k * s : 0; c.rotate(a); if (r.sailing) { c.fillStyle = T(CLOTH, r.set > 0.72 ? 1 : 0.86); c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, -belly * 1.9, w, 0); c.closePath(); c.fill(); c.fillStyle = T([150, 136, 148], r.set > 0.72 ? 1 : 0.86); c.beginPath(); c.moveTo(w * 0.12, 0); c.lineTo(w * 0.3, -belly * 0.86); c.quadraticCurveTo(w * 0.72, -belly * 0.55, w, 0); c.closePath(); c.fill(); } c.strokeStyle = T(WOOD, 0.75); c.lineWidth = Math.max(1, 0.22 * s); line(c, -w * 1.05, 0, w * 1.05, 0); c.restore(); }; mast(0, 1); if (r.sails > 1) mast(L * 0.3, 0.74);
  const a = rad(turn(wind.to - r.heading)); c.strokeStyle = T([232, 72, 62], 1.1); c.lineWidth = Math.max(1.4, 0.24 * s); c.beginPath(); for (let i = 0; i <= 8; i++) { const m = i / 8 * 3.4 * s, w = Math.sin(clock * 8 - i) * 0.14 * s * i / 3; c.lineTo(Math.sin(a) * m + Math.cos(a) * w, -Math.cos(a) * m + Math.sin(a) * w); } c.stroke(); c.restore();
}
const TINT = { timber: [186, 154, 122], barrel: [122, 80, 78], copper: [196, 112, 78], iron: [150, 84, 66], float: [150, 200, 194], bundle: [150, 186, 198], plastic: [150, 186, 198], cord: [168, 172, 104], cloth: [206, 186, 170], water: [92, 158, 204], fish: [186, 196, 204], meal: [206, 134, 74], mussels: [84, 92, 148], clay: [176, 104, 82], sand: [220, 194, 142], rock: [142, 138, 156], hearth: [255, 156, 66], still: [196, 112, 78] };

/** What you marked yourself, the words, and under sail the sail to set. */
function words(c, v, A) {
  const { W, H, s } = v, [rx, ry] = v.at(A.raft.x, A.raft.y), ink = '#eef5ef';
  if (!v.live) { c.strokeStyle = '#f0ddb0'; c.setLineDash([3, 5]); c.lineWidth = 1.8; c.beginPath(); for (const [x, y] of A.track) c.lineTo(...v.at(x, y)); c.stroke(); c.setLineDash([]); }
  // Each sighting is a line from where you were. Where two cross, there is probably something.
  for (const n of A.notes) { if (v.live && n.age > 1) continue; const a = rad(n.bearing), len = LONG[n.kind], [x0, y0] = v.at(n.x, n.y), [x1, y1] = v.at(n.x + Math.sin(a) * len, n.y + Math.cos(a) * len); c.strokeStyle = KIND[n.kind]; c.globalAlpha = Math.max(0.25, 0.85 - n.age * 0.16) * (v.live ? 0.5 : 1); c.lineWidth = 2; line(c, x0, y0, x1, y1); if (!v.live) say(c, SAY[n.kind], x1 + Math.sin(a) * 10, y1 - Math.cos(a) * 10, 12.5, KIND[n.kind], 600, Math.sin(a) > 0.35 ? 'left' : Math.sin(a) < -0.35 ? 'right' : 'center'); } c.globalAlpha = 1;
  if (!v.live) for (const p of A.seen) { const [x, y] = v.at(p.x, p.y); c.strokeStyle = SPOT[p.kind]; c.lineWidth = 2; c.beginPath(); c.arc(x, y, Math.max(6, p.r * s), 0, 6.3); c.stroke(); const w = (p.trait ? TRAITS[p.trait].name : PLACES[p.kind]) + (p.locked ? ' · locked chest' : ''); c.fillStyle = '#04090c90'; c.font = `600 13.5px ${FONT}`; const tw = c.measureText(w).width, tx = x + Math.max(6, p.r * s) + 6; c.beginPath(); c.roundRect(tx - 4, y - 11, tw + 8, 22, 8); c.fill(); say(c, w, tx, y, 13.5, SPOT[p.kind], 600); }
  if (A.raft.length * s < 14) { c.strokeStyle = '#ffffffb0'; c.lineWidth = 1.6; c.beginPath(); c.arc(rx, ry, 13, 0, 6.3); c.stroke(); }   // too small to find by itself
  // The way you mean to go.
  const a = rad(A.raft.want), p0 = Math.max(24, A.raft.length * 0.7 * s + 8); c.strokeStyle = '#ffffffc0'; c.lineWidth = 2; c.setLineDash([2, 7]); line(c, rx + Math.sin(a) * p0, ry - Math.cos(a) * p0, rx + Math.sin(a) * (p0 + 44), ry - Math.cos(a) * (p0 + 44)); c.setLineDash([]); c.save(); c.translate(rx + Math.sin(a) * (p0 + 52), ry - Math.cos(a) * (p0 + 52)); c.rotate(a); c.beginPath(); c.moveTo(-6, 6); c.lineTo(0, -2); c.lineTo(6, 6); c.stroke(); c.restore();
  if (v.live && v.bite) { c.strokeStyle = '#ffd27a'; c.lineWidth = 3; c.beginPath(); c.arc(rx, ry, 26 + 4 * Math.sin(v.clock * 10), 0, 6.3); c.stroke(); say(c, 'A bite. Tap the raft!', rx, ry + 46, 15, '#ffe2a6', 700, 'center'); }
  if (v.live && v.menu) return; const top = v.safe.top, N = [W - v.safe.right - 22, top + (v.live && v.H > v.W ? 142 : 74)]; say(c, 'N', N[0], N[1] - 14, 15, ink, 700, 'center'); c.strokeStyle = ink; c.lineWidth = 2; line(c, N[0], N[1] + 20, N[0], N[1]); line(c, N[0] - 5, N[1] + 6, N[0], N[1] - 1); line(c, N[0] + 5, N[1] + 6, N[0], N[1] - 1);
  if (!v.live) {
    const cx = W - v.safe.right - 24, cy = top + 22; { const g = c.createLinearGradient(0, 0, 0, top + 74); g.addColorStop(0, 'rgba(18,24,38,.94)'); g.addColorStop(0.55, 'rgba(18,24,38,.72)'); g.addColorStop(1, 'rgba(18,24,38,0)'); c.fillStyle = g; c.fillRect(0, 0, W, top + 74); } say(c, 'Map', v.safe.left + 6, cy, 21, '#f3ead8', 600); c.strokeStyle = '#f3ead8'; c.lineWidth = 2.6; c.lineCap = 'round'; line(c, cx - 8, cy - 8, cx + 8, cy + 8); line(c, cx + 8, cy - 8, cx - 8, cy + 8);
    const w = A.wind, wa = rad(w.to); const glass = (x, y, w2, h2) => { c.beginPath(); c.roundRect(x, y, w2, h2, 14); c.fillStyle = 'rgba(18,24,38,.74)'; c.fill(); c.strokeStyle = '#f3ead84d'; c.lineWidth = 1.4; c.stroke(); }; glass(v.safe.left, H - 86, 126, 72); c.strokeStyle = '#e2685b'; c.lineWidth = 3; c.save(); c.translate(v.safe.left + 30, H - 50); c.rotate(wa); line(c, 0, 18, 0, -18); c.beginPath(); c.moveTo(-6, -10); c.lineTo(0, -19); c.lineTo(6, -10); c.stroke(); c.restore(); say(c, 'Wind', v.safe.left + 60, H - 59, 13, '#e6efe9', 600); say(c, w.force > 1 ? 'strong' : w.force > 0.8 ? 'steady' : 'light', v.safe.left + 60, H - 42, 12.5, '#b3c4bd');
    glass(W - v.safe.right - 172, H - 48, 172, 34); say(c, 'Tap to turn that way', W - v.safe.right - 10, H - 31, 13.5, '#dbe6df', 500, 'right'); return;
  }
  // The sail to set, drawn large, with the wind going through it.
  const y = H - v.strip(), mid = W / 2, k = v.H > v.W ? 13 : 10, g = c.createLinearGradient(0, y - 40, 0, H); g.addColorStop(0, '#04090c00'); g.addColorStop(0.45, '#04090cb0'); g.addColorStop(1, '#04090ce0'); c.fillStyle = g; c.fillRect(0, y - 40, W, v.strip() + 40);
  raftAbove(c, { ...A.raft, heading: 0, length: 5.4, beam: 3.2, speed: 0, outrigger: false, sails: 1, cargo: null }, mid, H - v.strip() / 2 - 4, k, v.clock, { to: turn(A.wind.to - A.raft.heading) });
  c.strokeStyle = '#ffffff70'; c.lineWidth = 2; for (const q of [-1, 1]) { const x = mid + q * 84, yy = H - v.strip() / 2 - 4; c.beginPath(); c.moveTo(x, yy - 8); c.lineTo(x + q * 8, yy); c.lineTo(x, yy + 8); c.stroke(); } say(c, A.raft.set > 0.85 ? 'The sail draws well' : 'Slide to set the sail', mid, H - 13, 13, '#c9d8d0', 500, 'center');
  if (v.hands) return; const [ax, ay] = v.anchorAt(), call = A.places.some(p => p.call); c.strokeStyle = c.fillStyle = call ? '#fff' : '#ffffff90'; c.lineWidth = 2.4; c.beginPath(); c.arc(ax, ay - 15, 4, 0, 6.3); c.moveTo(ax, ay - 11); c.lineTo(ax, ay + 12); c.moveTo(ax - 12, ay + 2); c.quadraticCurveTo(ax - 10, ay + 13, ax, ay + 13); c.quadraticCurveTo(ax + 10, ay + 13, ax + 12, ay + 2); c.moveTo(ax - 6, ay - 5); c.lineTo(ax + 6, ay - 5); c.stroke(); if (call) { c.lineWidth = 2; c.beginPath(); c.arc(ax, ay, 27 + 2 * Math.sin(v.clock * 4), 0, 6.3); c.stroke(); } say(c, 'Drop anchor', ax, ay + 32, 12.5, c.fillStyle, 600, 'center');
}
