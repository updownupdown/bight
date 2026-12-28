// The bar at the bottom, always in the same place: what you can open, with the time of day along its top. Above it, what you wear.
import { gearslot, hours } from './plain.js';
import { THINGS } from './things.js';
export const TABS = { chest: ['Inventory', 'bag'], build: ['Build', 'build'], tree: ['Tech tree', 'tree'], chart: ['Map', 'map'] };
const DAY = 20, STRIP = 46;
const tabs = u => (u.tall ? 62 : 50);
/** How much of the bottom of the screen the bar takes, and with the row of gear above it. */
export const barHeight = u => tabs(u) + DAY + 4 + u.safe.bottom, gearHeight = u => barHeight(u) + STRIP;
/** which: the ones to show. on: the one that is open. badges: how many things wait in each. day: { hour, paused }. */
export function drawBar(u, { which = Object.keys(TABS), on = null, badges = {}, down = null, day = null, full = u.W } = {}) {
  const h = tabs(u), c = u.ctx(), w = Math.min(full - u.safe.left - u.safe.right, which.length * (u.tall ? 100 : 112)), x = u.tall ? (full - w) / 2 : u.safe.left, y = u.H - u.safe.bottom - h, cell = w / which.length; u.panel(x, y - DAY, w, h + DAY);
  if (day) hours(u, x + 8, y - DAY + 6, w - 16, 12, day); c.fillStyle = '#ffffff12'; c.fillRect(x + 8, y + 1, w - 16, 1);
  return which.map((id, i) => { const b = { id, x: x + i * cell, y, w: cell, h }; u.tab({ ...b, text: TABS[id][0], icon: TABS[id][1], on: on === id, badge: badges[id], down: down === id }); return b; });
}
const EMPTY = { hand: 'spear', face: 'goggles', feet: 'fins', belt: 'rock' };
/** Hand, face, feet and belt: always the same four, just above the bar. A tap shows it in the inventory. */
export function drawGear(u, g, { down = null, on = null, full = u.W } = {}) {
  const s = 36, gap = 5, w = 4 * s + 3 * gap, x = u.tall ? full - u.safe.right - w - 6 : u.safe.left + 6, y = u.H - gearHeight(u) + 4;
  return ['hand', 'face', 'feet', 'belt'].map((slot, i) => { const can = g.fits(slot), id = g.gear[slot], show = id || EMPTY[slot], b = { id: `wear:${slot}`, x: x + i * (s + gap), y, w: s, h: s }; gearslot(u, { x: b.x, y, s, icon: show === 'rock' ? null : show, kind: show === 'rock' ? 'rock' : null, empty: !id, off: !can.length, on: on === slot, down: down === b.id }); return b; });
}
/** The bag as a row of places. o: { x, y, w, id, down, quick, bag: { on, k, pick } }. Holding on to one fills a ring, and then it is let go. pick: the one whose name is shown. Hands back the full ones. */
export function drawPockets(u, all, n, { x, y, w, id = 'bag', down = null, quick = false, bag = {} }) {
  const gap = 5, s = Math.min(40, (w - gap * (n - 1)) / n), c = u.ctx(), out = [];
  for (let i = 0; i < n; i++) { const it = all[i], b = { id: `${id}${i}`, x: x + i * (s + gap), y, w: s, h: s, quick }; u.pocket(b.x, y, s, it?.kind, down === b.id || bag.pick === i, it?.items.length); if (!it) continue; out.push(b); if (bag.on === i && bag.k > 0.15) { c.strokeStyle = '#ec8d74'; c.lineWidth = 4; c.beginPath(); c.arc(b.x + s / 2, y + s / 2, s * 0.5, -1.57, -1.57 + 6.283 * Math.min(1, bag.k)); c.stroke(); } }
  const p = all[bag.pick]; if (p) { const name = THINGS[p.kind].name, tw = u.wide(name, 14, 600) + 18, tx = Math.min(x + bag.pick * (s + gap), x + Math.max(w, n * (s + gap)) - tw); c.fillStyle = '#f2c46d'; c.beginPath(); c.roundRect(tx, y + s + 5, tw, 24, 6); c.fill(); u.text(name, tx + tw / 2, y + s + 18, { size: 14, weight: 600, align: 'center', tone: 'dark' }); }
  return Object.assign(out, { size: s, end: x + n * (s + gap) });
}
