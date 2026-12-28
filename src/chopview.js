// When to let go of the axe, shown where it bites: a ring closes in on a circle as the axe goes up. Let go as the two meet, and it bites deeper. The rules are in chop.js.
import { GOLD } from './chop.js';
const TAU = 6.2832, PALE = '#f6eddc', LIT = '#f2c46d', BEST = (GOLD[0] + GOLD[1]) / 2;
/** x, y: where the axe bites, on the glass. r: how large the circle is. */
export function swingRing(c, x, y, r, q) {
  const arc = (r, w, col, al = 1) => { c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }, gold = q.gold, up = q.phase === 'lift' && q.up > 0.02;
  if (gold) { c.globalAlpha = 0.34; c.fillStyle = LIT; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } arc(r, 8, '#0c1119', 0.5); arc(r, gold ? 7 : 4, LIT, gold ? 1 : 0.8);
  if (up) { const k = Math.max(0.55, 1 + 1.35 * (BEST - q.up) / BEST); arc(r * k, 6, '#0c1119', 0.4); arc(r * k, gold ? 5 : 3.5, gold ? '#fff7e2' : PALE); }
  if (q.last && q.struck < 0.4) { const s = q.struck / 0.4, deep = q.last === 'deep'; arc(r + s * (deep ? 46 : 12), deep ? 7 * (1 - s) + 1 : 2, deep ? LIT : PALE, 1 - s); if (deep) for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3, d = r + 6 + s * 40; c.lineWidth = 3; c.beginPath(); c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); c.lineTo(x + Math.cos(a) * (d + 12 * (1 - s)), y + Math.sin(a) * (d + 12 * (1 - s))); c.stroke(); } } c.globalAlpha = 1;
}
