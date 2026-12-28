// The parts of the screen that are always there, and the new ways to do things: sphere, meters, bag, actions, build tools and wheel.
// Everything draws through makeUI's kit `u`, and says what can be pressed. Nothing here knows the rules.
import { clamp, lerp } from './util.js';
import { GROUND, ICONS, ROUND, TONE } from './ui.js';
import { drawPockets } from './bar.js';
const TAU = Math.PI * 2, rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(v))},${a})`, mix3 = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
Object.assign(ICONS, {
  heart: ['!M12 20.5Q3 14 3 8.6Q3 4 7.4 4Q10.4 4 12 7Q13.6 4 16.6 4Q21 4 21 8.6Q21 14 12 20.5Z'], bowl: ['!M2.5 12Q8 5 14.5 9L19 5.5Q20.5 5 20.3 7Q19.6 12 20.3 17Q20.5 19 19 18.5L14.5 15Q8 19 2.5 12Z'], drop: ['!M12 2.5Q19 11 19 15Q19 21.5 12 21.5Q5 21.5 5 15Q5 11 12 2.5Z'],
  info: ['O12 12 9', 'M12 11L12 16.5', '!O12 7.6 1.2'], undo: ['M8 5L4 9.5L8 14', 'M4.5 9.5L14 9.5Q20 9.5 20 14.5Q20 19 14 19L9 19'], turn: ['M19 6L19 11L14 11', 'M18.6 10.6Q16.5 5 11.5 5Q5 5 5 12Q5 19 11.5 19Q16 19 18 15.5'], moon: ['!M15.5 3.5Q8 5 8 12Q8 19 15.5 20.5Q4 22 4 12Q4 2 15.5 3.5Z'], ashore: ['M3 19Q12 14 21 19', 'M12 16.5Q11 10 13 6', 'M13 6Q8 4 6 8', 'M13 6Q18 4 20 8', 'M13 6Q12 3 9 2.5'], act: ['O12 12 2.6', 'O12 4.4 1.7', 'O5.2 8.6 1.7', 'O18.8 8.6 1.7', 'O5.4 16.6 1.7', 'O18.6 16.6 1.7'],
});
const HEALTH = [226, 104, 91], FOOD = [226, 164, 92], WATER = [116, 176, 216];
/** The sky at any hour, right round the clock. */
const SKY = [[0, [32, 42, 80]], [4, [40, 48, 88]], [5.2, [104, 80, 116]], [6.2, [226, 150, 128]], [7.6, [164, 204, 200]], [12, [140, 198, 214]], [16, [172, 202, 186]], [17.6, [240, 178, 104]], [18.8, [206, 102, 88]], [19.9, [84, 74, 122]], [21.5, [40, 50, 92]], [24, [32, 42, 80]]];
export const skyAt = h => { h = ((h % 24) + 24) % 24; for (let i = 1; i < SKY.length; i++) if (h <= SKY[i][0]) return mix3(SKY[i - 1][1], SKY[i][1], (h - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0])); return SKY[0][1]; };
const sunDisc = (c, x, y, r) => { c.fillStyle = 'rgba(255,240,200,.35)'; c.beginPath(); c.arc(x, y, r * 1.6, 0, TAU); c.fill(); c.fillStyle = '#fff1c8'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }, moonDisc = (c, x, y, r) => { c.fillStyle = '#dfe7f4'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(120,134,172,.55)'; c.beginPath(); c.arc(x + r * 0.3, y - r * 0.2, r * 0.3, 0, TAU); c.arc(x - r * 0.3, y + r * 0.3, r * 0.22, 0, TAU); c.fill(); };

/** The day as a small sphere that turns. In the middle is now, at the right edge what is six hours off. dawn: 1 just as a day begins, falling to 0. */
export function globe(u, x, y, r, { hour, day, dawn = 0, paused = false }) {
  const c = u.ctx(), R = r - 4, P = (a, b) => [x + Math.sin(a) * Math.cos(b) * R, y + Math.sin(b) * R]; c.save(); c.fillStyle = GROUND.panel; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = GROUND.edge; c.lineWidth = 1.3; c.stroke(); c.save(); c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip(); c.translate(x, y); c.rotate(-0.22); c.translate(-x, -y);
  for (let i = 0; i < 30; i++) { const a0 = (i / 30 - 0.5) * Math.PI, a1 = ((i + 1.15) / 30 - 0.5) * Math.PI; c.fillStyle = rgb(skyAt(hour + (a0 + a1) / 2 / Math.PI * 12)); c.beginPath(); for (let j = 0; j <= 10; j++) c.lineTo(...P(a0, (j / 10 - 0.5) * Math.PI)); for (let j = 10; j >= 0; j--) c.lineTo(...P(a1, (j / 10 - 0.5) * Math.PI)); c.fill(); }
  const near = h => { const d = ((h - hour + 36) % 24) - 12; return Math.abs(d) < 6.6 ? d / 12 * Math.PI : null; }; c.fillStyle = '#f2f4fa'; for (const [h, b, s] of [[20.8, -0.5, 1], [21.6, 0.35, 0.8], [22.6, -0.15, 0.7], [23.2, 0.7, 0.9], [1.6, -0.6, 0.8], [2.2, 0.3, 1], [3.2, -0.2, 0.7], [3.8, 0.6, 0.8], [22, -0.85, 0.6]]) { const a = near(h); if (a == null || Math.abs(a) > 1.5) continue; const [p, q] = P(a, b); c.beginPath(); c.arc(p, q, s * r / 30 * Math.max(0.5, Math.cos(a)), 0, TAU); c.fill(); }
  for (const [h, f] of [[12, sunDisc], [0.4, moonDisc]]) { const a = near(h); if (a == null) continue; const [p, q] = P(a, -0.12); c.save(); c.translate(p, q); c.scale(Math.max(0.25, Math.cos(a)), 1); f(c, 0, 0, r * 0.22); c.restore(); } c.restore();
  const g = c.createRadialGradient(x - R * 0.3, y - R * 0.35, R * 0.2, x, y, R); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(0.55, 'rgba(10,14,24,0)'); g.addColorStop(1, 'rgba(10,14,24,.62)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
  c.fillStyle = TONE.gold; c.strokeStyle = GROUND.solid; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 5, y - r - 2); c.lineTo(x + 5, y - r - 2); c.lineTo(x, y - r + 6); c.closePath(); c.stroke(); c.fill();
  if (dawn > 0) { c.strokeStyle = TONE.gold; c.globalAlpha = Math.min(1, dawn * 2); c.lineWidth = 2.6; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, (1 - dawn) * 2.2)); c.stroke(); c.globalAlpha = 1; } c.restore();
}
const tone = (v, col) => (v < 0.15 ? [240, 110, 92] : v < 0.32 ? [242, 196, 109] : col);
/** One need as a bar: its picture and how much is left. */
export function bar(u, x, y, w, h, icon, v, col) { const c = u.ctx(), q = tone(v, col), k = h * 0.26, bx = x + h * 0.98, bw = w - h * 0.98 - 9; c.beginPath(); c.roundRect(x, y, w, h, ROUND.slot); c.fillStyle = GROUND.panel; c.fill(); c.strokeStyle = v < 0.15 ? rgb(q) : GROUND.line; c.lineWidth = v < 0.15 ? 1.8 : 1.3; c.stroke(); u.icon(icon, x + h * 0.54, y + h / 2, h * 0.6, rgb(q)); c.fillStyle = '#0d1219'; c.beginPath(); c.roundRect(bx, y + h / 2 - k / 2 - 1, bw, k + 2, 3); c.fill(); if (v > 0.01) { c.fillStyle = rgb(q); c.beginPath(); c.roundRect(bx + 1, y + h / 2 - k / 2, Math.max(4, (bw - 2) * clamp(v, 0, 1)), k, 2.4); c.fill(); } }
/** The top of the screen, the same everywhere: the time of day, what your body needs, your bag and what is in your hand.
 * o: { hour, day, dawn, health (left out while there is no such thing), food, water, tired, bag: stacks, room, id, quick, down, hold: { on, k, pick }, hand, strikes }. Says how far down it reaches, and what can be pressed. */
export const topWide = u => (u.tall ? u.W - u.safe.left - u.safe.right : Math.min(388, u.W - u.safe.left - u.safe.right));
export function topBar(u, o) {
  const c = u.ctx(), { safe } = u, x = safe.left, y = safe.top, w = topWide(u), menu = 44, gap = 6, r = 35, bx = x + r * 2 + 8, needs = [['heart', o.health, HEALTH], ['bowl', o.food, FOOD], ['drop', o.water, WATER]].filter(q => q[1] != null), mw = (w - r * 2 - 8 - menu - gap * needs.length) / needs.length, mx = x + w - menu, out = [];
  globe(u, x + r, y + r, r, o); needs.forEach(([i, v, col], k) => bar(u, bx + k * (mw + gap), y, mw, 28, i, v, col));
  u.button({ x: mx, y: y - 2, w: menu, h: 32, icon: 'pause', down: o.down === 'menu' }); out.push({ id: 'menu', x: mx - 4, y: y - 10, w: menu + 12, h: 43 });
  const by = y + 34, hs = 36, hx = x + w - hs, all = drawPockets(u, o.bag, o.room, { x: bx, y: by, w: hx - bx - 6, id: o.id, down: o.down, quick: o.quick, bag: o.hold, size: 36, per: 6 }); out.push(...all);
  u.gearslot({ x: hx, y: by, s: hs, icon: o.hand || 'hand', empty: !o.hand, down: o.down === 'wear:hand' }); if (o.strikes != null) for (let i = 0; i < o.strikes; i++) { c.fillStyle = TONE.gold; c.beginPath(); c.arc(hx + hs / 2 + (i - (o.strikes - 1) / 2) * 7, by + hs + 6, 2.2, 0, TAU); c.fill(); } if (!o.quick) out.push({ id: 'wear:hand', x: hx - 2, y: by, w: hs + 6, h: hs + 6 });
  if (o.tired > 0.02) { c.globalAlpha = Math.min(1, o.tired * 6); c.beginPath(); c.arc(x + r * 1.82, y + r * 1.78, 12, 0, TAU); c.fillStyle = GROUND.solid; c.fill(); c.strokeStyle = o.tired > 0.5 ? TONE.bad : TONE.gold; c.lineWidth = 1.6; c.stroke(); u.icon('moon', x + r * 1.82, y + r * 1.78, 14, o.tired > 0.5 ? 'bad' : 'gold'); c.globalAlpha = 1; }
  if (o.dawn > 0) { c.globalAlpha = Math.min(1, o.dawn * 1.6); u.pill(`Day ${o.day}`, x + r, y + r * 2 + 15, 'gold', 'center'); c.globalAlpha = 1; } return { out, low: y + 72 + (o.room > 6 ? 41 : 0) };
}
ICONS.pause ||= ['!M7 5L10 5L10 19L7 19Z', '!M14 5L17 5L17 19L14 19Z'];

/** The bar at the bottom, with one button in the middle for all you can do. */
export function lowBar(u, { on, open } = {}) {
  const { W, H, safe } = u, c = u.ctx(), h = 58, w = Math.min(W - safe.left - safe.right, 440), x = (W - w) / 2, y = H - safe.bottom - h, cell = (w - 76) / 4; u.panel(x, y, w, h); [['chest', 'Inventory', 'bag'], ['build', 'Build', 'build'], ['tree', 'Tech tree', 'tree'], ['chart', 'Map', 'map']].forEach(([id, t, i], k) => u.tab({ x: x + k * cell + (k > 1 ? 76 : 0), y, w: cell, h, text: t, icon: i, on: on === id }));
  const s = 66, bx = W / 2 - s / 2, by = y + h - s - 2; c.beginPath(); c.roundRect(bx, by, s, s, 12); c.fillStyle = open ? TONE.gold : '#465468'; c.fill(); c.strokeStyle = open ? '#fff3d8' : '#f6eddcb8'; c.lineWidth = 2; c.stroke(); u.icon(open ? 'close' : 'act', W / 2, by + s / 2 - (open ? 0 : 7), 32, open ? TONE.dark : TONE.ink); if (!open) u.text('Do', W / 2, by + s - 12, { size: 13.5, weight: 700, align: 'center' }); return { x: W / 2, y: by + s / 2, top: by };
}
/** The actions as a fan over your thumb: slide to one and let go. list: [{ icon, text, off, why }]. at: which one the thumb is on. */
export function fan(u, x, y, list, at) {
  const c = u.ctx(), n = list.length, R = 154, s = 60, spread = 134 * Math.PI / 180; const g = c.createRadialGradient(x, y, 40, x, y, R + 110); g.addColorStop(0, 'rgba(8,12,18,.80)'); g.addColorStop(0.68, 'rgba(8,12,18,.55)'); g.addColorStop(1, 'rgba(8,12,18,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R + 110, 0, TAU); c.fill();
  list.forEach((q, i) => { const a = Math.PI + (Math.PI - spread) / 2 + spread * i / (n - 1), px = x + Math.cos(a) * R * 1.08, py = y + Math.sin(a) * R, on = i === at; if (on) { c.strokeStyle = '#f2c46d80'; c.lineWidth = 3; c.setLineDash([3, 7]); c.beginPath(); c.moveTo(x + Math.cos(a) * 44, y + Math.sin(a) * 44); c.lineTo(px - Math.cos(a) * 38, py - Math.sin(a) * 38); c.stroke(); c.setLineDash([]); } const k = on ? s + 8 : s; c.beginPath(); c.roundRect(px - k / 2, py - k / 2, k, k, 10); c.fillStyle = on ? TONE.gold : 'rgba(44,54,68,.97)'; c.fill(); c.strokeStyle = on ? '#fff3d8' : GROUND.edge; c.lineWidth = 1.6; c.stroke(); c.globalAlpha = q.off ? 0.42 : 1; u.icon(q.icon, px, py - 9, 29, on ? TONE.dark : TONE.ink); u.text(q.text, px, py + k / 2 - 13, { size: 12.5, weight: 700, align: 'center', tone: on ? 'dark' : 'ink' }); c.globalAlpha = 1; if (q.why) u.text(q.why, px, py + k / 2 + 11, { size: 11.5, weight: 600, align: 'center', tone: 'dim' }); });
}
ICONS.bin = ['M5 7L19 7', 'M9 7L9.6 4.5L14.4 4.5L15 7', 'M7 7L8 20L16 20L17 7', 'M10.5 10.5L10.8 16.8', 'M13.5 10.5L13.2 16.8'];

// ---- the wheel. A band round it is the compass: your course is at the top, light where the wind drives you, dark where it is against you.
/** Where it stands: its middle is below the edge of the screen, so only the upper part shows. */
export const wheelAt = (W, H) => (H > W ? { x: W / 2, y: H + 58, R: 176 } : { x: W / 2, y: H + 34, R: 136 }); export const wheelHigh = (W, H) => (H > W ? 140 : 122);
/** What a thumb gets hold of there: 'sail' in the middle, 'rim' round it, or nothing. */
export function wheelPart(W, H, px, py) { const k = wheelAt(W, H), d = Math.hypot(px - k.x, py - k.y); return d > k.R + 24 ? null : Math.abs(px - k.x) < 66 && d < k.R - 58 ? 'sail' : 'rim'; }
/** o: { course, want, spin, wind: { to }, reach: how far off the wind it still drives you, marks: [{ at, icon }], held: 'rim' | 'sail', set: how well the sail stands, 0 to 1, raft(c, x, y) }. */
export function wheel(u, o) {
  const c = u.ctx(), { W, H } = u, { x, y, R } = wheelAt(W, H), r0 = R - 28, r1 = r0 - 5, r2 = r1 - 17, P = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }, arc = (r, a, b, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, (a - 90) * Math.PI / 180, (b - 90) * Math.PI / 180); c.stroke(); }, m = (R + r0) / 2, on = deg => ((deg - o.course + 540) % 360) - 180;
  const sh = c.createRadialGradient(x, y, R - 10, x, y, R + 60); sh.addColorStop(0, 'rgba(6,10,15,.62)'); sh.addColorStop(1, 'rgba(6,10,15,0)'); c.fillStyle = sh; c.beginPath(); c.arc(x, y, R + 60, 0, TAU); c.fill(); c.lineCap = 'butt';
  c.fillStyle = 'rgba(20,26,35,.92)'; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); const to = o.wind.to - o.course; arc(m, -180, 180, R - r0, '#1b212b'); arc(m, to - o.reach, to + o.reach, R - r0, '#6d6a55'); arc(m, to - o.reach * 0.55, to + o.reach * 0.55, R - r0, '#a08a56');
  for (const r of [R, r0]) { c.strokeStyle = GROUND.edge; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  for (let a = 0; a < 360; a += 15) { if (a % 45 === 0) continue; const [p, q] = P(a - o.course, R - 2), [s, t] = P(a - o.course, R - 9); c.strokeStyle = '#f6eddc70'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(p, q); c.lineTo(s, t); c.stroke(); }
  const put = (deg, r, f) => { const [p, q] = P(deg, r); if (q > H + 10) return; c.save(); c.translate(p, q); c.rotate(deg * Math.PI / 180); f(); c.restore(); }; ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].forEach((t, i) => put(on(i * 45), m, () => u.text(t, 0, 1, { size: t.length > 1 ? 13 : 17, weight: 700, align: 'center' })));
  // The wheel itself turns with your thumb, the way a wheel does: to the right for right.
  const lit = o.held === 'rim'; for (let i = 0; i < 10; i++) { const a = i * 36 + o.spin, [p, q] = P(a, 40), [s, t] = P(a, r2 + 4); c.lineCap = 'round'; c.strokeStyle = '#6b4a30'; c.lineWidth = 7; c.beginPath(); c.moveTo(p, q); c.lineTo(s, t); c.stroke(); } c.lineCap = 'butt';
  arc((r1 + r2) / 2, -180, 180, r1 - r2, lit ? '#c08a56' : '#96683f'); for (const r of [r1, r2]) { c.strokeStyle = '#2b1c12a0'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); } for (let i = 0; i < 10; i++) { const a = i * 36 + o.spin, [p, q] = P(a, (r1 + r2) / 2); if (q > H + 10) continue; c.fillStyle = i ? '#4a3020' : TONE.gold; c.beginPath(); c.arc(p, q, 3.4, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(20,26,35,.94)'; c.beginPath(); c.arc(x, y, R - 58, 0, TAU); c.fill(); c.strokeStyle = o.held === 'sail' ? TONE.gold : GROUND.line; c.lineWidth = 1.6; c.stroke();
  // Where you are heading for, while the raft still comes round, and what you have sighted.
  const w = on(o.want); if (Math.abs(w) > 1.5) { put(w, R + 6, () => { c.fillStyle = '#f6eddc'; c.beginPath(); c.moveTo(-6, -9); c.lineTo(6, -9); c.lineTo(0, 1); c.closePath(); c.fill(); }); } for (const k of o.marks || []) put(on(k.at), R + 24, () => { c.beginPath(); c.roundRect(-14, -14, 28, 28, 7); c.fillStyle = GROUND.panel; c.fill(); c.strokeStyle = GROUND.edge; c.lineWidth = 1.3; c.stroke(); u.icon(k.icon, 0, 0, 18, 'gold'); });
  c.fillStyle = TONE.gold; c.strokeStyle = GROUND.solid; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 10, y - R - 14); c.lineTo(x + 10, y - R - 14); c.lineTo(x, y - R + 5); c.closePath(); c.stroke(); c.fill();
  // The sail, seen from above, with your hand on it from side to side.
  const sy = Math.min(H - 27, y - R + 58 + 33); o.raft?.(c, x, sy); c.strokeStyle = o.set > 0.85 ? '#ffffff40' : '#ffffffd0'; c.lineWidth = 2.4; for (const q of [-1, 1]) { const X = x + q * 46; c.beginPath(); c.moveTo(X, sy - 7); c.lineTo(X + q * 7, sy); c.lineTo(X, sy + 7); c.stroke(); }
}
export const NEEDS = { HEALTH, FOOD, WATER }; export { lerp };
