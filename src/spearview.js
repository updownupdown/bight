// Spearing on the glass: where it would go, how far the arm is back, and how the cord holds. The solid look draws the spear itself.
import { clamp } from './util.js';
import { sortOf, SORTS } from './life.js';
import { FREE, FULL } from './spearhand.js';
const GOLD = '#f2c46d', PALE = '#f6eddc', RED = '#ff7a5c', TAU = Math.PI * 2;

/** What the spear button says just now. */
export function spearAct(d) {
  const s = d.sp, f = s.fight, icon = s.arm === 'harpoon' ? 'harpoon' : 'spear'; if (f) return d.sp.prey?.spent ? { id: 'spear', text: 'Yours', icon, fill: 1 } : f.run > 0 ? { id: 'spear', text: 'Ease', icon, hot: f.strain > 0.35, fill: f.strain } : { id: 'spear', text: 'Pull', icon, on: true, fill: 0 };
  if (s.stage === 'aim') return { id: 'spear', text: s.way === 'lunge' ? 'Let go' : s.off ? 'Not now' : 'Let go', icon, on: s.ripe > 0, fill: s.k }; const busy = s.stage !== 'ready'; return { id: 'spear', text: s.way === 'lunge' ? 'Lunge' : 'Spear', icon, idle: busy, live: true };
}
/** o: { X, Y: metres to the glass, px: glass to the metre, t, hand } */
export function drawSpear(u, d, o) {
  const s = d.sp, c = u.ctx(), { X, Y, px, t } = o, line = (a, b, e, f) => { c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); }, ring = (x, y, r, col, w = 2, a0 = 0, a1 = TAU) => { c.strokeStyle = '#0c111970'; c.lineWidth = w + 2; c.beginPath(); c.arc(x, y, Math.max(1, r), a0, a1); c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, Math.max(1, r), a0, a1); c.stroke(); };
  c.save(); c.lineCap = 'round'; const x = X(d.x), y = Y(d.y), big = q => (d.site.hunters.includes(q) ? SORTS.hunter : sortOf(q)).r * px * 1.15 + 6;
  if (s.stage === 'aim' && !s.off) {
    const col = s.ripe > 0 ? GOLD : PALE, [dx, dy] = s.dir, R = (s.way === 'lunge' ? s.lungeLength() : s.reach() + 0.5) * px;
    if (s.way === 'lunge') { const n = 3; c.lineWidth = 3; for (let i = 1; i <= n; i++) { const q = R * (0.45 + 0.55 * i / n), w = 9 + 3 * i; c.globalAlpha = (0.35 + 0.2 * i) * (0.5 + 0.5 * s.k); c.strokeStyle = col; c.beginPath(); c.moveTo(x + dx * (q - w) - dy * w, y + dy * (q - w) + dx * w); c.lineTo(x + dx * q, y + dy * q); c.lineTo(x + dx * (q - w) + dy * w, y + dy * (q - w) - dx * w); c.stroke(); } c.globalAlpha = 1; }
    else { const n = Math.floor(R / 13); c.fillStyle = col; for (let i = 3; i <= n; i++) { c.globalAlpha = 0.85 * (1 - 0.6 * i / n); c.beginPath(); c.arc(x + dx * i * 13, y + dy * i * 13, i === n ? 3.4 : 2.1, 0, TAU); c.fill(); } c.globalAlpha = 1; }
    // What it would hit if you let go now.
    if (s.will) ring(X(s.will.x), Y(s.will.y), big(s.will), GOLD, 2.5);
    if (s.way === 'touch' && s.at) { const ax = X(s.at[0]), ay = Y(s.at[1]), r = 58 - 24 * s.k + (s.ripe > 0 ? 6 * Math.sin(t * 40) * 0.3 : 0); ring(ax, ay, r, col, s.ripe > 0 ? 4 : 2.5); c.globalAlpha = 0.7; ring(ax, ay, 3, col, 2); c.globalAlpha = 1; }
    if (s.slow) { c.globalAlpha = 0.8; ring(x, y, 30, '#a8ecf0', 2.5, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(s.focus / 1.5, 0, 1)); c.globalAlpha = 1; }
  }
  // How much fight is left in it, and when to pull.
  const f = s.fight, q = s.prey; if (f && q && !q.spent) { const qx = X(q.x), qy = Y(q.y), r = big(q) + 5, left = clamp(q.vigor / f.full, 0, 1); c.globalAlpha = 0.35; ring(qx, qy, r, PALE, 3); c.globalAlpha = 1; ring(qx, qy, r, f.run > 0 ? (f.strain > 0.35 ? RED : PALE) : GOLD, 3.5, -Math.PI / 2, -Math.PI / 2 + TAU * left); if (f.sweet > 0) { c.globalAlpha = f.sweet / 0.34; ring(qx, qy, r + 14 * f.sweet / 0.34 + 2, GOLD, 3); c.globalAlpha = 1; } }
  if (f && q && !q.spent && s.way === 'touch') u.text(f.run > 0 ? 'Ease' : 'Hold', X(q.x), Y(q.y) - big(q) - 18, { size: 15, weight: 700, align: 'center', tone: f.run > 0 ? 'bad' : 'gold' });
  const n = s.note; if (n) { const k = n.t / 1.1, nx = X(n.x), ny = Y(n.y), good = ['clean', 'sweet', 'got'].includes(n.type); c.globalAlpha = Math.max(0, 1 - k * 1.5); if (['clean', 'hit', 'sweet', 'got'].includes(n.type)) { ring(nx, ny, 10 + 46 * Math.sqrt(k), good ? GOLD : PALE, good ? 3.5 : 2); if (n.type === 'clean') for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, r0 = 16 + 40 * k; c.strokeStyle = GOLD; c.lineWidth = 3; line(nx + Math.cos(a) * r0, ny + Math.sin(a) * r0, nx + Math.cos(a) * (r0 + 12 * (1 - k)), ny + Math.sin(a) * (r0 + 12 * (1 - k))); } } else if (n.type === 'glance' || n.type === 'stuck') for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.5, r0 = 5 + 34 * k; c.strokeStyle = n.type === 'glance' ? RED : PALE; c.lineWidth = 2.5; line(nx + Math.cos(a) * r0, ny + Math.sin(a) * r0, nx + Math.cos(a) * (r0 + 8), ny + Math.sin(a) * (r0 + 8)); } c.globalAlpha = 1; }
  c.restore();
}
/** Something out of sight is about to strike: an arrow at the edge, on its side. o: { X, Y, W, H, top, t } */
export function drawWarnings(u, d, o) {
  const c = u.ctx(), { X, Y, W, H } = o; for (const q of [...d.site.hunters, ...d.site.fish]) { const w = q.dash > 0 && q.prey === d ? 1 : q.prey && q.prey !== d ? 0 : q.warn || 0; if (w < 0.1 || q.held) continue; const x = X(q.x), y = Y(q.y); if (x > 8 && x < W - 8 && y > o.top && y < H - 8) continue; const cx = clamp(x, 26, W - 26), cy = clamp(y, o.top + 26, H - 40), a = Math.atan2(y - cy, x - cx), r = 13 + 3 * Math.sin(o.t * 22); c.save(); c.translate(cx, cy); c.rotate(a); c.globalAlpha = 0.5 + 0.5 * w; c.fillStyle = RED; c.strokeStyle = '#0c1119'; c.lineWidth = 2; c.beginPath(); c.moveTo(r, 0); c.lineTo(-r * 0.7, -r * 0.8); c.lineTo(-r * 0.3, 0); c.lineTo(-r * 0.7, r * 0.8); c.closePath(); c.stroke(); c.fill(); c.restore(); }
}
/** The knob under the thumb that pulls. */
export function drawKnob(u, hand) { const f = hand.finger; if (f?.kind !== 'pull') return; const c = u.ctx(); c.strokeStyle = '#f6eddc70'; c.lineWidth = 2; c.beginPath(); c.arc(f.x0, f.y0, FULL, 0, TAU); c.stroke(); c.setLineDash([3, 5]); c.beginPath(); c.arc(f.x0, f.y0, FREE, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = '#f6eddc60'; c.beginPath(); c.arc(f.x, f.y, 17, 0, TAU); c.fill(); }
