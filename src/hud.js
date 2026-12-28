// The parts of the screen that are always there, and the new ways to do things: the needs, the day, the bag, air, actions and the wheel.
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

/** The day as a small window on the sky, with the sun or the moon on its way over the sea. dawn: 1 just as a day begins, falling to 0. */
export function sill(u, x, y, w, h, { hour, day: n, dawn = 0 }) {
  const c = u.ctx(), sky = skyAt(hour), low = skyAt(hour + (hour % 24 < 12 ? -0.9 : 0.9)), H = hour % 24, day = H > 5.6 && H < 19, f = day ? (H - 5.6) / 13.4 : ((H + 24 - 19) % 24) / 10.6, sea = y + h * 0.74, dark = clamp(day ? Math.max((H - 18.2) / 0.8, (6.4 - H) / 0.8) : 1, 0, 1); c.save(); c.beginPath(); c.roundRect(x, y, w, h, ROUND.button); c.fillStyle = GROUND.solid; c.fill(); c.strokeStyle = dawn > 0 ? TONE.gold : GROUND.edge; c.lineWidth = 1.3; c.stroke(); c.beginPath(); c.roundRect(x + 3, y + 3, w - 6, h - 6, 5); c.clip();
  const g = c.createLinearGradient(0, y, 0, sea); g.addColorStop(0, rgb(mix3(sky, [40, 60, 100], 0.25))); g.addColorStop(1, rgb(mix3(sky, low, 0.6))); c.fillStyle = g; c.fillRect(x, y, w, h);
  if (dark > 0) { c.globalAlpha = dark; c.fillStyle = '#e9edf6'; for (const [a, b] of [[0.2, 0.24], [0.36, 0.46], [0.6, 0.2], [0.8, 0.4], [0.9, 0.2], [0.12, 0.54]]) c.fillRect(x + w * a, y + h * b, 1.4, 1.4); c.globalAlpha = 1; }
  // They rise out of the sea and sink back into it, so one gives way to the other without a jump.
  const px = x + 9 + (w - 18) * f, py = sea + 7 - Math.min(1, Math.sin(f * Math.PI) * 1.25) * h * 0.66; (day ? sunDisc : moonDisc)(c, px, py, 5);
  c.fillStyle = rgb(mix3(sky, [16, 44, 58], 0.72)); c.fillRect(x, sea, w, h); if (py < sea) { c.fillStyle = rgb(mix3(sky, [255, 244, 214], 0.5), 0.7); for (let i = 0; i < 2; i++) c.fillRect(px - 5 + i * 1.5, sea + 2 + i * 2.6, 10 - i * 3, 1.2); }
  if (dawn > 0) { c.globalAlpha = Math.min(1, dawn * 1.6); c.fillStyle = 'rgba(16,22,32,.55)'; c.fillRect(x, y, w, h); u.text(`Day ${n}`, x + w / 2, y + h / 2 + 1, { size: 14, weight: 700, tone: 'gold', align: 'center' }); } c.restore();
}
const tone = (v, col) => (v < 0.15 ? [240, 110, 92] : v < 0.32 ? [242, 196, 109] : col);
/** One need, lying down: its picture, and next to it how much is left. lost: how much has just gone, 0 to 1, in red. */
export function bar(u, x, y, w, icon, v, col, lost = 0) {
  const c = u.ctx(), q = tone(v, col), h = 13, bx = x + 22, bw = w - 22, by = y - h / 2, k = a => (bw - 4) * clamp(a, 0, 1); u.icon(icon, x + 9, y + 1.2, 20, 'rgba(12,17,25,.8)'); u.icon(icon, x + 9, y, 18, rgb(q));
  c.beginPath(); c.roundRect(bx, by, bw, h, 4); c.fillStyle = 'rgba(16,21,30,.82)'; c.fill(); c.strokeStyle = v < 0.15 || lost > 0 ? rgb([240, 110, 92]) : 'rgba(246,237,220,.20)'; c.lineWidth = v < 0.15 || lost > 0 ? 1.8 : 1; c.stroke();
  if (lost > 0) { c.fillStyle = '#f6eddc'; c.beginPath(); c.roundRect(bx + 2, by + 2, Math.max(3, k(v + lost)), h - 4, 2.5); c.fill(); } if (v > 0.01) { c.fillStyle = rgb(q); c.beginPath(); c.roundRect(bx + 2, by + 2, Math.max(3, k(v)), h - 4, 2.5); c.fill(); }
}
/** Air on a dive, on one line: how much is left, the gold end of it being what the way up takes, and the seconds. hit: { by, n, t }, what has just taken some. */
export function airLine(u, x, y, w, { left, full, way = 0, bell, hit }) {
  const c = u.ctx(), spare = left - way, key = bell ? 'good' : spare < 1 ? 'bad' : spare < 9 ? 'gold' : 'ink', h = 13, bx = x + 22, bw = w - 22 - 40, by = y - h / 2, k = v => (bw - 4) * clamp(v / full, 0, 1), col = bell ? TONE.good : spare < 1 ? TONE.bad : TONE.air;
  u.icon(bell ? 'bell' : 'air', x + 9, y + 1.2, 20, 'rgba(12,17,25,.8)'); u.icon(bell ? 'bell' : 'air', x + 9, y, 18, col); c.beginPath(); c.roundRect(bx, by, bw, h, 4); c.fillStyle = 'rgba(16,21,30,.82)'; c.fill(); c.strokeStyle = key === 'bad' || hit ? TONE.bad : 'rgba(246,237,220,.20)'; c.lineWidth = key === 'bad' || hit ? 1.8 : 1; c.stroke();
  c.save(); c.beginPath(); c.roundRect(bx + 2, by + 2, bw - 4, h - 4, 2.5); c.clip(); c.fillStyle = col; c.fillRect(bx + 2, by, k(left), h); if (!bell && way > 0.5) { c.fillStyle = spare < 1 ? TONE.bad : TONE.gold; c.fillRect(bx + 2, by, Math.min(k(left), k(way)), h); } if (hit) { c.globalAlpha = clamp(3 - hit.t, 0, 1); c.fillStyle = TONE.bad; c.fillRect(bx + 2 + k(left), by, k(hit.n), h); c.globalAlpha = 1; } c.restore();
  c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(12,17,25,.75)'; u.text(`${Math.ceil(left)} s`, x + w, y + 1, { size: 14, weight: 700, align: 'right', tone: 'dark' }); c.strokeText(`${Math.ceil(left)} s`, x + w, y + 1); u.text(`${Math.ceil(left)} s`, x + w, y + 1, { size: 14, weight: 700, align: 'right', tone: key }); if (hit) { c.globalAlpha = clamp(3 - hit.t, 0, 1); u.pill(hit.by, clamp(bx + k(left) - 8, bx, bx + bw - 90), y + 22, 'bad'); c.globalAlpha = 1; }
}
/** The top of the screen, the same everywhere: what your body needs, the time of day, your bag and what is in your hand.
 * o: { hour, day, dawn, health, lost, food, water, tired, bag: stacks, room, id, quick, down, hold: { on, k, pick }, hand, strikes }. Says how far down it reaches, and what can be pressed. */
export const topWide = u => (u.tall ? u.W - u.safe.left - u.safe.right : Math.min(388, u.W - u.safe.left - u.safe.right));
export function topBar(u, o) {
  const c = u.ctx(), { safe } = u, x = safe.left, y = safe.top, w = topWide(u), menu = 42, win = 62, gap = 10, needs = [['heart', o.health, HEALTH, o.lost], ['bowl', o.food, FOOD], ['drop', o.water, WATER]].filter(q => q[1] != null), mx = x + w - menu, sx = mx - 6 - win, mw = (sx - x - gap * needs.length) / needs.length, out = [], hs = 36, by = y + 41;
  needs.forEach(([i, v, col, lost], k) => bar(u, x + k * (mw + gap), y + 17, mw, i, v, col, lost)); sill(u, sx, y, win, 34, o); u.button({ x: mx, y, w: menu, h: 34, icon: 'pause', down: o.down === 'menu' }); out.push({ id: 'menu', x: mx - 4, y: y - 10, w: menu + 12, h: 48 });
  if (o.tired > 0.02) { const tx = sx + 1, ty = y + 33; c.globalAlpha = Math.min(1, o.tired * 6); c.beginPath(); c.arc(tx, ty, 10, 0, TAU); c.fillStyle = GROUND.solid; c.fill(); c.strokeStyle = o.tired > 0.5 ? TONE.bad : TONE.gold; c.lineWidth = 1.6; c.stroke(); u.icon('moon', tx, ty, 12, o.tired > 0.5 ? 'bad' : 'gold'); c.globalAlpha = 1; }
  // All of the bag on one row where the places stay large enough for a thumb, or else on two.
  const hx = x + w - hs, room = hx - x - 6, per = (room - 5 * (o.room - 1)) / o.room >= 32 ? o.room : 6; out.push(...drawPockets(u, o.bag, o.room, { x, y: by, w: room, id: o.id, down: o.down, quick: o.quick, bag: o.hold, size: 38, per }));
  u.gearslot({ x: hx, y: by, s: hs, icon: o.hand || 'hand', empty: !o.hand, down: o.down === 'wear:hand' }); if (o.strikes != null) for (let i = 0; i < o.strikes; i++) { c.fillStyle = TONE.gold; c.beginPath(); c.arc(hx + hs / 2 + (i - (o.strikes - 1) / 2) * 7, by + hs - 5, 2.2, 0, TAU); c.fill(); } if (!o.quick) out.push({ id: 'wear:hand', x: hx - 2, y: by, w: hs + 6, h: hs + 6 });
  return { out, low: by + 38 + (o.room > per ? 43 : 0) };
}
ICONS.pause ||= ['!M7 5L10 5L10 19L7 19Z', '!M14 5L17 5L17 19L14 19Z'];

/** The actions as a half circle over the button in the middle of the bar, cut into equal slices. k: { x, y, R, r }, its middle, how far it reaches and where it starts. list: [{ icon, text, note, off }]. at: the slice your thumb is on, whose note stands on top. */
export const fanPart = (k, n, px, py) => { const dx = px - k.x, dy = py - k.y, d = Math.hypot(dx, dy); if (d < k.r - 14 || d > k.R + 70 || dy > 26) return null; return clamp(Math.floor((Math.atan2(Math.min(dy, -0.001), dx) + Math.PI) / Math.PI * n), 0, n - 1); };
export function fan(u, k, list, at) {
  const c = u.ctx(), n = list.length, one = Math.PI / n, slice = (i, r, R, gap) => { const a = Math.PI + one * i, b = a + one, p = gap / 2; c.beginPath(); c.arc(k.x, k.y, R, a + p / R, b - p / R); c.arc(k.x, k.y, r, b - p / r, a + p / r, true); c.closePath(); };
  const sh = c.createRadialGradient(k.x, k.y, k.R * 0.7, k.x, k.y, k.R + 50); sh.addColorStop(0, 'rgba(6,10,15,.55)'); sh.addColorStop(1, 'rgba(6,10,15,0)'); c.fillStyle = sh; c.beginPath(); c.arc(k.x, k.y, k.R + 50, Math.PI, TAU); c.fill();
  list.forEach((q, i) => {
    const on = i === at, a = Math.PI + one * (i + 0.5), R = k.R + (on ? 9 : 0), m = (k.r + k.R) / 2 + (on ? 17 : 13), px = k.x + Math.cos(a) * m, py = k.y + Math.sin(a) * m, ink = q.off ? (on ? 'ink' : 'dim') : on ? 'dark' : 'ink'; slice(i, k.r, R, 4); c.fillStyle = on ? (q.off ? '#3a4453' : TONE.gold) : 'rgba(26,33,44,.96)'; c.fill(); c.strokeStyle = on ? (q.off ? GROUND.edge : '#fff3d8') : GROUND.edge; c.lineWidth = on ? 2 : 1.3; c.stroke();
    c.globalAlpha = q.off ? 0.5 : 1; u.icon(q.icon, px, py - 8, 27, ink === 'dark' ? TONE.dark : TONE.ink); u.text(q.text, px, py + 15, { size: 12.5, weight: 700, align: 'center', tone: ink }); c.globalAlpha = 1;
  });
  const q = list[at]; if (q?.note) u.pill(q.note, k.x, k.y - k.R - 28, q.off ? 'bad' : 'gold', 'center');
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
