// Plain versions of things on the glass, used until ui.js has its own (u.depth, u.gearslot).
const TONE = { ink: '#f3ead8', dim: '#9fa8b4', gold: '#f2c46d' };
/** How deep you are: a thin line down the edge. low: the deepest there is here, bed: how deep it is right below you. */
export function depth(u, o) {
  if (u.depth) return u.depth(o); const { x, y, h, deep, bed, low } = o, c = u.ctx(), k = m => y + h * Math.max(0, Math.min(1, m / low));
  c.globalAlpha = 0.5; c.strokeStyle = TONE.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, k(bed)); for (let m = 0; m <= low; m += 5) { c.moveTo(x, k(m)); c.lineTo(x + (m % 10 ? 4 : 7), k(m)); } c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(x - 4, k(bed)); c.lineTo(x + 10, k(bed)); c.stroke();
  c.globalAlpha = 0.9; c.fillStyle = TONE.ink; c.beginPath(); c.moveTo(x + 2, k(deep)); c.lineTo(x + 10, k(deep) - 5); c.lineTo(x + 10, k(deep) + 5); c.fill(); u.text(`${Math.round(deep)} m`, x + 15, k(deep) + 1, { size: 13, weight: 600 }); c.globalAlpha = 1;
}
/** One place for gear. icon: what goes there. empty: nothing there yet. swap: a tap changes it for another. n: strikes left. */
export function gearslot(u, o) {
  if (u.gearslot) return u.gearslot(o); const { x, y, s, icon, kind, empty, on, down, swap, off } = o, c = u.ctx(); u.card(x, y, s, s, on || down); c.globalAlpha = empty ? (off ? 0.16 : 0.34) : 1; if (kind) u.find(kind, x + s / 2, y + s / 2, s * 0.6); else u.icon(icon, x + s / 2, y + s / 2, s * 0.56, empty ? 'dim' : 'ink'); c.globalAlpha = 1; if (swap) u.icon('swap', x + s - 10, y + 10, 14, 'gold');
}
const STAGES = [[5, 7, 'dawn'], [7, 17, 'day'], [17, 19.6, 'dusk'], [19.6, 29, 'night']], HUE = { dawn: '#e0a58c', day: '#8fbfc4', dusk: '#d98a5c', night: '#34415a' };
/** The day as its stages, with a mark for now. paused: time stands still, and it says so. */
export function hours(u, x, y, w, h, { hour, paused }) {
  if (u.hours) return u.hours(x, y, w, h, { hour, paused, night: hour > 19.6 || hour < 5 }); const c = u.ctx(), say = paused ? 66 : 0, bw = w - say, t = hour < 5 ? hour + 24 : hour, k = v => x + bw * Math.max(0, Math.min(1, (v - 5) / 24)), top = y + h / 2 - 3; c.globalAlpha = paused ? 0.55 : 1;
  for (const [a, b, id] of STAGES) { c.fillStyle = HUE[id]; c.beginPath(); c.roundRect(k(a) + (a > 5 ? 1 : 0), top, k(b) - k(a) - 2, 6, 2); c.fill(); } c.globalAlpha = 1;
  const at = k(t), night = t > 19.6; c.fillStyle = '#1a202a'; c.beginPath(); c.arc(at, y + h / 2, 7.5, 0, 6.3); c.fill(); c.fillStyle = night ? '#cfdcf0' : TONE.gold; c.beginPath(); c.arc(at, y + h / 2, 5.2, 0, 6.3); c.fill(); if (night) { c.fillStyle = '#1a202a'; c.beginPath(); c.arc(at + 2.4, y + h / 2 - 1.4, 4, 0, 6.3); c.fill(); }
  if (paused) { u.icon('pause', x + w - 52, y + h / 2, 13, 'gold'); u.text('Paused', x + w, y + h / 2 + 1, { size: 12, weight: 700, tone: 'gold', align: 'right' }); }
}
/** The name, over a line of water. */
export function logo(u, x, y, w) {
  if (u.logo) return u.logo(x, y, w); const c = u.ctx(), size = w * 0.3; u.text('Bight', x, y, { size, weight: 700, align: 'center' }); const r = u.wide('Bight', size, 700) * 0.62; c.strokeStyle = TONE.gold; c.lineWidth = Math.max(2, size * 0.045); c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i <= 40; i++) { const q = i / 40, px = x - r + 2 * r * q, py = y + size * 0.62 + Math.sin(q * 15.7) * size * 0.05 * Math.sin(q * 3.1416); if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
}
/** North, the way a map shows it. turn: degrees. */
export function north(u, x, y, r, turn = 0) {
  if (u.north) return u.north(x, y, r, turn); const c = u.ctx(); c.save(); c.translate(x, y); c.rotate(turn * Math.PI / 180); for (const [side, col] of [[-1, TONE.ink], [1, '#8c96a3']]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, -r); c.lineTo(side * r * 0.42, r * 0.62); c.lineTo(0, r * 0.3); c.closePath(); c.fill(); } c.strokeStyle = '#141a22'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.42, r * 0.62); c.lineTo(0, r * 0.3); c.lineTo(-r * 0.42, r * 0.62); c.closePath(); c.stroke(); c.restore(); const a = turn * Math.PI / 180; u.text('N', x + Math.sin(a) * (r + 9), y - Math.cos(a) * (r + 9) + 1, { size: 14, weight: 700, align: 'center' });
}
/** Which way it blows, and how hard. turn: which way up the picture is. */
export function windrose(u, x, y, w, { to, force, turn = 0 }) {
  if (u.windrose) return u.windrose(x, y, w, { to, force, turn }); const c = u.ctx(), h = 40; u.panel(x - w / 2, y, w, h); c.save(); c.translate(x - w / 2 + 24, y + h / 2); c.rotate((to - turn) * Math.PI / 180); c.strokeStyle = '#e2685b'; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -11); c.moveTo(-5.5, -5); c.lineTo(0, -12); c.lineTo(5.5, -5); c.stroke(); c.restore(); u.text('Wind', x - w / 2 + 46, y + 13, { size: 12, weight: 600 }); const bars = force > 1 ? 3 : force > 0.8 ? 2 : 1; for (let i = 0; i < 3; i++) { c.fillStyle = i < bars ? TONE.gold : '#ffffff26'; c.fillRect(x - w / 2 + 47 + i * 13, y + 25, 10, 5); }
}
