// The bar at the bottom, always in the same place: what you can open. Above it, while you look into the bag, what you wear.
import { gearslot } from './plain.js';
import { THINGS } from './things.js';
import { TONE } from './ui.js';
export const TABS = { chest: ['Inventory', 'bag'], build: ['Build', 'build'], tree: ['Tech tree', 'tree'], chart: ['Map', 'map'] };
const STRIP = 46, MID = 78;
const tabs = u => (u.tall ? 62 : 50);
/** How much of the bottom of the screen the bar takes, and with the row of gear above it. */
export const barHeight = u => tabs(u) + 4 + u.safe.bottom, gearHeight = u => barHeight(u) + STRIP;
/** which: the ones to show. on: the one that is open. badges: how many things wait in each. */
export function drawBar(u, { which = Object.keys(TABS), on = null, badges = {}, down = null, full = u.W, mid = null } = {}) {
  const gap = mid ? MID : 0, h = tabs(u), c = u.ctx(), w = Math.min(full - u.safe.left - u.safe.right, which.length * (u.tall ? 100 : 112) + gap), x = u.tall ? (full - w) / 2 : u.safe.left, y = u.H - u.safe.bottom - h, cell = (w - gap) / which.length, left = Math.ceil(which.length / 2); u.panel(x, y, w, h);
  const out = which.map((id, i) => { const b = { id, x: x + i * cell + (i >= left ? gap : 0), y, w: cell, h }; u.tab({ ...b, text: TABS[id][0], icon: TABS[id][1], on: on === id, badge: badges[id], down: down === id }); return b; });
  // In the middle, larger than the rest: all you can do. Its slices stand round it.
  if (mid) { const s = u.tall ? 68 : 60, bx = x + left * cell + gap / 2, by = y + h - s / 2 - 3; c.beginPath(); c.roundRect(bx - s / 2, by - s / 2, s, s, 12); c.fillStyle = mid.open ? TONE.gold : mid.down ? '#56667d' : '#465468'; c.fill(); c.strokeStyle = mid.open ? '#fff3d8' : '#f6eddcb8'; c.lineWidth = 2; c.stroke(); u.icon(mid.open ? 'close' : 'act', bx, by - (mid.open ? 0 : 7), 31, mid.open ? TONE.dark : TONE.ink); if (!mid.open) u.text('Do', bx, by + s / 2 - 13, { size: 13.5, weight: 700, align: 'center' }); out.push({ id: 'do', x: bx - s / 2 - 5, y: by - s / 2 - 6, w: s + 10, h: s + 12 }); }
  return out;
}
/** Where the slices stand: round the button in the middle of the bar, as large as the screen allows. */
export const fanAt = b => u => { const x = b.x + b.w / 2, y = b.y + 2; return { x, y, r: 50, R: Math.min(186, u.W / 2 - 14, x - u.safe.left - 2, y - (u.top ?? u.safe.top + 82) - 34) }; };
const EMPTY = { hand: 'spear', face: 'goggles', feet: 'fins', belt: 'rock' };
/** Hand, face, feet and belt: always the same four, just above the bar. A tap shows it in the inventory. */
export function drawGear(u, g, { down = null, on = null, full = u.W } = {}) {
  const s = 36, gap = 5, w = 4 * s + 3 * gap, x = u.tall ? full - u.safe.right - w - 6 : u.safe.left + 6, y = u.H - gearHeight(u) + 4;
  return ['hand', 'face', 'feet', 'belt'].map((slot, i) => { const can = g.fits(slot), id = g.gear[slot], show = id || EMPTY[slot], b = { id: `wear:${slot}`, x: x + i * (s + gap), y, w: s, h: s }; gearslot(u, { x: b.x, y, s, icon: show === 'rock' ? null : show, kind: show === 'rock' ? 'rock' : null, empty: !id, off: !can.length, on: on === slot, down: down === b.id }); return b; });
}
/** The bag as a row of places. o: { x, y, w, id, down, quick, bag: { on, k, pick }, size, per: how many in a row }. Holding on to one fills a ring, and then it is let go. pick: the one whose name is shown. Hands back the full ones. */
export function drawPockets(u, all, n, { x, y, w, id = 'bag', down = null, quick = false, bag = {}, size = 40, per = n }) {
  const gap = 5, s = Math.min(size, (w - gap * (per - 1)) / per), at = i => [x + (i % per) * (s + gap), y + Math.floor(i / per) * (s + gap)], c = u.ctx(), out = [];
  for (let i = 0; i < n; i++) { const it = all[i], b = { id: `${id}${i}`, x: at(i)[0], y: at(i)[1], w: s, h: s, quick }; u.pocket(b.x, b.y, s, it?.kind, down === b.id || bag.pick === i, it?.items.length); if (!it) continue; out.push(b); if (bag.on === i && bag.k > 0.15) { c.strokeStyle = '#ec8d74'; c.lineWidth = 4; c.beginPath(); c.arc(b.x + s / 2, b.y + s / 2, s * 0.5, -1.57, -1.57 + 6.283 * Math.min(1, bag.k)); c.stroke(); } }
  // The name of one you touched, on the row itself, next to its picture.
  const p = all[bag.pick]; if (p) { const name = THINGS[p.kind].name, tw = u.wide(name, 14.5, 600) + 20, [px, py] = at(bag.pick), end = x + Math.min(per, n) * (s + gap) - gap, right = px + s + 3 + tw <= Math.max(end, x + w), tx = right ? px + s + 3 : px - 3 - tw; c.fillStyle = '#f2c46d'; c.beginPath(); c.roundRect(tx, py, tw, s, 7); c.fill(); u.text(name, tx + tw / 2, py + s / 2 + 1, { size: 14.5, weight: 600, align: 'center', tone: 'dark' }); }
  return Object.assign(out, { size: s, end: x + n * (s + gap) });
}
