// The bar at the bottom of the deck: what you can open from the raft, always in the same place.
const ALL = { chest: ['Chest', 'chest'], build: ['Build', 'build'], tree: ['Tech tree', 'tree'], chart: ['Map', 'map'] };
/** How much of the bottom of the screen it takes. */
export const barHeight = u => (u.tall ? 72 : 58) + u.safe.bottom;
/** which: the ones to show. on: the one that is open. badges: how many things wait in each. */
export function drawBar(u, { which = Object.keys(ALL), on = null, badges = {}, down = null } = {}) {
  const h = u.tall ? 68 : 54, w = Math.min(u.W - u.safe.left - u.safe.right, which.length * (u.tall ? 100 : 118)), x = (u.W - w) / 2, y = u.H - u.safe.bottom - h, cell = w / which.length; u.panel(x, y, w, h, 18);
  return which.map((id, i) => { const b = { id, x: x + i * cell, y, w: cell, h }; u.tab({ ...b, text: ALL[id][0], icon: ALL[id][1], on: on === id, badge: badges[id], down: down === id }); return b; });
}
