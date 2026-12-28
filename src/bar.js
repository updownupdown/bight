// The bar at the bottom, always in the same place: what you can open, with the time of day along its top. Above it, what you wear.
import { gearslot, hours } from './plain.js';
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
/** Hand, face, feet and belt: always the same four, just above the bar. A tap changes what is there. */
export function drawGear(u, g, { down = null, full = u.W } = {}) {
  const s = 36, gap = 5, w = 4 * s + 3 * gap, x = u.tall ? full - u.safe.right - w - 6 : u.safe.left + 6, y = u.H - gearHeight(u) + 4;
  return ['hand', 'face', 'feet', 'belt'].map((slot, i) => { const can = g.fits(slot), id = g.gear[slot], show = id || can[0] || EMPTY[slot], b = { id: `wear:${slot}`, x: x + i * (s + gap), y, w: s, h: s }; gearslot(u, { x: b.x, y, s, icon: show === 'rock' ? null : show, kind: show === 'rock' ? 'rock' : null, empty: !id, off: !can.length, swap: can.length > 1, down: down === b.id }); return b; });
}
