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
