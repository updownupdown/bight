// Spearing on the glass: where it would go, how far the arm is back, and how the cord holds. The solid look draws the spear itself.
import { clamp } from './util.js';
import { sortOf, SORTS } from './life.js';
import { FREE, FULL } from './spearhand.js';
const GOLD = '#f2c46d', PALE = '#f6eddc', RED = '#ff7a5c', TAU = Math.PI * 2;

/** What the spear button says just now. */
export function spearAct(d) {
  const s = d.sp, f = s.fight, icon = { harpoon: 'harpoon', fork: 'fork', airgun: 'airgun' }[s.arm] || 'spear'; if (f) return d.sp.prey?.spent ? { id: 'spear', text: 'Yours', icon, fill: 1 } : f.run > 0 ? { id: 'spear', text: 'Ease', icon, hot: f.strain > 0.35, fill: f.strain } : { id: 'spear', text: 'Pull', icon, on: true, fill: 0 };
  if (s.stage === 'aim') return { id: 'spear', text: s.off ? 'Not now' : s.A.breath ? (d.air < s.cost() + 2 ? 'No air' : `Air −${Math.round(s.cost())} s`) : 'Let go', icon, on: s.ripe > 0, fill: s.k }; const busy = s.stage !== 'ready'; return { id: 'spear', text: { fork: 'Fork', airgun: 'Shoot' }[s.arm] || 'Spear', icon, idle: busy, live: true };
}
/** o: { X, Y: metres to the glass, px: glass to the metre, t, hand } */
export function drawSpear(u, d, o) {
  const s = d.sp, c = u.ctx(), { X, Y, px, t } = o, line = (a, b, e, f) => { c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); }, ring = (x, y, r, col, w = 2, a0 = 0, a1 = TAU) => { c.strokeStyle = '#0c111970'; c.lineWidth = w + 2; c.beginPath(); c.arc(x, y, Math.max(1, r), a0, a1); c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, Math.max(1, r), a0, a1); c.stroke(); };
  c.save(); c.lineCap = 'round'; const x = X(d.x), y = Y(d.y), big = q => (d.site.jellies.includes(q) ? 0.5 : (d.site.hunters.includes(q) ? SORTS.hunter : sortOf(q)).r * 1.15) * px + 6;
  if (s.stage === 'aim' && !s.off) {
    const col = s.ripe > 0 ? GOLD : PALE, [dx, dy] = s.dir, R = (s.reach() + 0.5) * px;
    // A fork shows how wide it is: a line of dots for each prong.
    { const n = Math.floor(R / 13), side = (s.A.wide || 0) * px; c.fillStyle = col; for (const w of side ? [-side, 0, side] : [0]) for (let i = 3; i <= n; i++) { c.globalAlpha = 0.85 * (1 - 0.6 * i / n); c.beginPath(); c.arc(x + dx * i * 13 - dy * w, y + dy * i * 13 + dx * w, i === n ? 3.4 : side ? 1.7 : 2.1, 0, TAU); c.fill(); } c.globalAlpha = 1; }
    // What it would hit if you let go now.
    for (const q of s.wills.length ? s.wills : s.will ? [s.will] : []) ring(X(q.x), Y(q.y), big(q), s.A.many && !s.wills.length && !d.site.jellies.includes(q) ? RED : GOLD, 2.5);
    if (s.slow) { c.globalAlpha = 0.8; ring(x, y, 30, '#a8ecf0', 2.5, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(s.focus / 1.5, 0, 1)); c.globalAlpha = 1; }
  }
  // How much fight is left in it, and when to pull.
  const f = s.fight, q = s.prey; if (f && q && !q.spent) { const qx = X(q.x), qy = Y(q.y), r = big(q) + 5, left = clamp(q.vigor / f.full, 0, 1); c.globalAlpha = 0.35; ring(qx, qy, r, PALE, 3); c.globalAlpha = 1; ring(qx, qy, r, f.run > 0 ? (f.strain > 0.35 ? RED : PALE) : GOLD, 3.5, -Math.PI / 2, -Math.PI / 2 + TAU * left); if (f.sweet > 0) { c.globalAlpha = f.sweet / 0.34; ring(qx, qy, r + 14 * f.sweet / 0.34 + 2, GOLD, 3); c.globalAlpha = 1; } }
  // What pulls at the float: how much it has left, and where it is when it is out of sight.
  if (s.buoy) { const { q: p, full } = s.buoy, bx = X(p.x), by = Y(p.y), left = clamp(p.vigor / full, 0, 1), r = big(p) + 5, off = bx < 14 || bx > o.W - 14 || by < o.top || by > o.H - 60, mx = clamp(bx, 30, o.W - 30), my = clamp(by, o.top + 34, o.H - 90), col = p.spent ? GOLD : PALE; if (!off) { c.globalAlpha = 0.35; ring(bx, by, r, PALE, 3); c.globalAlpha = 1; ring(bx, by, p.spent ? r + 3 * Math.sin(t * 5) : r, col, 3, -Math.PI / 2, -Math.PI / 2 + TAU * (p.spent ? 1 : left)); } else { c.fillStyle = '#1a202aee'; c.beginPath(); c.arc(mx, my, 19, 0, TAU); c.fill(); u.icon('lineharp', mx, my, 20, p.spent ? 'gold' : 'ink'); ring(mx, my, 19, col, 3, -Math.PI / 2, -Math.PI / 2 + TAU * (p.spent ? 1 : left)); const a = Math.atan2(by - my, bx - mx); c.fillStyle = col; c.beginPath(); c.moveTo(mx + Math.cos(a) * 30, my + Math.sin(a) * 30); c.lineTo(mx + Math.cos(a + 0.35) * 23, my + Math.sin(a + 0.35) * 23); c.lineTo(mx + Math.cos(a - 0.35) * 23, my + Math.sin(a - 0.35) * 23); c.fill(); } }
  const n = s.note; if (n) { const k = n.t / 1.1, nx = X(n.x), ny = Y(n.y), good = ['clean', 'sweet', 'got'].includes(n.type); c.globalAlpha = Math.max(0, 1 - k * 1.5); if (['clean', 'hit', 'sweet', 'got'].includes(n.type)) { ring(nx, ny, 10 + 46 * Math.sqrt(k), good ? GOLD : PALE, good ? 3.5 : 2); if (n.type === 'clean') for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, r0 = 16 + 40 * k; c.strokeStyle = GOLD; c.lineWidth = 3; line(nx + Math.cos(a) * r0, ny + Math.sin(a) * r0, nx + Math.cos(a) * (r0 + 12 * (1 - k)), ny + Math.sin(a) * (r0 + 12 * (1 - k))); } } else if (n.type === 'glance' || n.type === 'stuck') for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.5, r0 = 5 + 34 * k; c.strokeStyle = n.type === 'glance' ? RED : PALE; c.lineWidth = 2.5; line(nx + Math.cos(a) * r0, ny + Math.sin(a) * r0, nx + Math.cos(a) * (r0 + 8), ny + Math.sin(a) * (r0 + 8)); } c.globalAlpha = 1; }
  c.restore();
}
/** Something out of sight is about to strike: an arrow at the edge, on its side. o: { X, Y, W, H, top, t } */
export function drawWarnings(u, d, o) {
  const c = u.ctx(), { X, Y, W, H } = o; for (const q of [...d.site.hunters, ...d.site.fish]) { const w = q.dash > 0 && q.prey === d ? 1 : q.prey && q.prey !== d ? 0 : q.warn || 0; if (w < 0.1 || q.held) continue; const x = X(q.x), y = Y(q.y); if (x > 8 && x < W - 8 && y > o.top && y < H - 8) continue; const cx = clamp(x, 26, W - 26), cy = clamp(y, o.top + 26, H - 40), a = Math.atan2(y - cy, x - cx), r = 13 + 3 * Math.sin(o.t * 22); c.save(); c.translate(cx, cy); c.rotate(a); c.globalAlpha = 0.5 + 0.5 * w; c.fillStyle = RED; c.strokeStyle = '#0c1119'; c.lineWidth = 2; c.beginPath(); c.moveTo(r, 0); c.lineTo(-r * 0.7, -r * 0.8); c.lineTo(-r * 0.3, 0); c.lineTo(-r * 0.7, r * 0.8); c.closePath(); c.stroke(); c.fill(); c.restore(); }
}
/** The knob under the thumb that pulls. */
export function drawKnob(u, hand) { const f = hand.finger; if (!f) return; const c = u.ctx(); c.strokeStyle = '#f6eddc70'; c.lineWidth = 2; c.beginPath(); c.arc(f.x0, f.y0, FULL, 0, TAU); c.stroke(); c.setLineDash([3, 5]); c.beginPath(); c.arc(f.x0, f.y0, FREE, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = '#f6eddc60'; c.beginPath(); c.arc(f.x, f.y, 17, 0, TAU); c.fill(); }
/** A cloud of silt, in soft puffs that spread, hang, and settle. It is thickest in the middle, and you see a little through it. */
export function drawSilt(u, d, o) {
  const c = u.ctx(), { X, Y, px, t } = o, dark = 1 - 0.55 * (d.night || 0) - Math.min(0.25, d.y * 0.01);
  for (const q of d.site.clouds || []) { const a = Math.min(1, q.t * 5) * clamp((12 - q.t) / 3, 0, 1), col = [138, 112, 84].map(v => Math.round(v * dark)).join(); for (let i = 0; i < 11; i++) { const w = i * 2.4 + 0.12 * t * (i % 2 ? 1 : -1), k = i ? 0.25 + 0.55 * ((i * 0.618) % 1) : 0, x = X(q.x + Math.cos(w) * q.r * k), y = Y(q.y + Math.sin(w) * q.r * k * 0.8), r = Math.max(2, q.r * (0.62 - 0.02 * i) * px), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${0.42 * a})`); g.addColorStop(0.55, `rgba(${col},${0.24 * a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } }
}
