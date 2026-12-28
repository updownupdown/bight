// The swing of the axe, as a ring by the notch: it fills as the axe goes up, and lights up when letting go bites deeper. The rules are in chop.js.
import { GOLD, TOP } from './chop.js';
const TAU = 6.2832, PALE = '#f6eddc', LIT = '#f2c46d';
/** x, y: where the axe bites, on the glass. r: how large the ring is. */
export function swingRing(c, x, y, r, q) {
  const from = -1.57, at = k => from + TAU * k, k = Math.min(1, q.up / TOP), gold = q.gold, arc = (a, b, w, col, al = 1) => { c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); }; c.lineCap = 'butt';
  arc(0, TAU, 9, '#0c1119', 0.5); arc(at(GOLD[0] / TOP), at(GOLD[1] / TOP), gold ? 10 : 6, LIT, gold ? 1 : 0.75); if (q.phase === 'lift' && k > 0.02) { arc(from, at(k), 4, PALE); c.globalAlpha = 1; c.fillStyle = gold ? LIT : PALE; c.beginPath(); c.arc(x + Math.cos(at(k)) * r, y + Math.sin(at(k)) * r, gold ? 7 : 5, 0, TAU); c.fill(); }
  if (q.last && q.struck < 0.35) { const s = q.struck / 0.35, deep = q.last === 'deep'; c.globalAlpha = 1 - s; c.strokeStyle = deep ? LIT : PALE; c.lineWidth = deep ? 5 : 2; c.beginPath(); c.arc(x, y, r + s * (deep ? 34 : 14), 0, TAU); c.stroke(); } c.globalAlpha = 1;
}
