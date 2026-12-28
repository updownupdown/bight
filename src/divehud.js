// What is on the glass while you dive or sail: air, bag and action buttons. It draws and says what can be pressed; the game decides.
import { clamp } from './util.js';
import { THINGS } from './things.js';
import { depth, gearslot } from './plain.js';

/** What the big button would do just now: { id, text, icon | kind, off, fill }. */
export function mainAct(g) {
  const d = g.dive;
  if (d.aim) return { id: 'act', text: d.site.hunters.includes(d.aim) && d.harpoon ? 'Throw' : 'Strike', icon: d.harpoon ? 'harpoon' : 'spear', hot: true };
  if (d.near) { const it = d.near; if (it.kind === 'chest') return d.bar ? { id: 'act', text: 'Open', icon: 'bar', fill: d.work === it ? 1 - it.pin / THINGS.chest.pin : 0 } : { id: 'act', text: 'Locked', icon: 'lock', off: true }; if (d.held.length >= d.room) return { id: 'act', text: 'Full', icon: 'bag', off: true }; const pin = THINGS[it.kind].pin; return { id: 'act', text: d.site.fish.includes(it) ? 'Catch' : 'Take', kind: it.kind, fill: d.work === it && pin ? 1 - it.pin / pin : 0 }; }
  if (d.stone) return { id: 'rock', text: 'Drop', kind: 'rock' }; return { id: 'act', icon: 'take', idle: true };
}

/** The dive: gauge and bag at the top left, buttons at the bottom right. o: { buttons, thumb, down, t } */
export function drawDive(u, g, o) {
  const { W, H, tall, safe } = u, d = g.dive, c = u.ctx(), out = [], x = safe.left, y = safe.top, w = tall ? W - safe.left - safe.right - 58 : Math.min(330, W * 0.36);
  const left = Math.max(0, d.air), need = d.way; u.air(x, y, w, { left, full: d.breath, way: need, bell: d.inBell, hit: d.hits.at(-1) });
  // The bag. A tap on a thing lets go of that very thing.
  const n = d.room, gap = 5, s = Math.min(40, (w + 58 - 14 - gap * n) / (n + 1)), hx = x + w + 58 - s, by = tall ? y + 58 : y + 56, pull = d.pull() - (d.stone ? THINGS.stone.wet : 0);
  for (let i = 0; i < n; i++) { const it = d.held[i], b = { id: `bag${i}`, x: x + i * (s + gap), y: by, w: s, h: s, quick: true }; u.pocket(b.x, b.y, s, it?.kind, o.down === b.id); if (it) out.push(b); }
  // What is in your hand, with the strikes it has left.
  if (d.hand) { gearslot(u, { x: hx, y: by, s, icon: d.hand, glass: true, n: d.hand === 'bar' ? 0 : d.strikes }); if (d.hand !== 'bar') for (let i = 0; i < d.strikes; i++) { c.fillStyle = '#f2c46d'; c.beginPath(); c.arc(hx + s / 2 + (i - (d.strikes - 1) / 2) * 7, by + s + 6, 2.2, 0, 6.3); c.fill(); } }
  // How deep: a line down the edge, from the surface to the deepest there is.
  d.low ||= Math.max(...Array.from({ length: 25 }, (_, i) => d.site.ground((i - 12) * 2))); { const top = by + s + 26, end = tall ? H - safe.bottom - 250 : H - safe.bottom - 8; if (end - top > 60) depth(u, { x: x + 6, y: top, h: end - top, deep: d.y, bed: d.site.ground(d.x), low: d.low }); }
  // Which way the load takes you, and how hard.
  const way = Math.abs(pull) > 2 ? [pull > 0 ? 'sinks' : 'rises', pull > 4.5 ? 'bad' : 'gold'] : null; if (way) { const over = x + n * (s + gap) + 22 > hx; const ix = over ? hx + s / 2 : x + n * (s + gap) + 13, iy = over ? by + s + 24 : by + s / 2; c.beginPath(); c.roundRect(ix - 13, iy - 14, 26, 28, 5); c.fillStyle = 'rgba(26,32,42,.95)'; c.fill(); u.icon(way[0], ix, iy, 20, way[1]); }
  if (!o.buttons) return out;
  if (!o.thumb) u.stick(safe.left + (tall ? 74 : 124), H - safe.bottom - 84, 46);
  const a = mainAct(g), R = 41, mx = W - safe.right - R - 8, my = H - safe.bottom - R - 22; if (!a.idle) out.push({ id: a.id, x: mx - R - 6, y: my - R - 6, w: R * 2 + 12, h: R * 2 + 12, quick: true }); u.round({ x: mx, y: my, r: R, ...a, down: o.down === a.id });
  if (d.held.length) { const r = 29, b = { x: mx - R - r - 16, y: my + R - r }; u.round({ ...b, r, icon: 'letgo', text: 'Let go', down: o.down === 'letgo' }); out.push({ id: 'letgo', x: b.x - r - 4, y: b.y - r - 4, w: r * 2 + 8, h: r * 2 + 8, quick: true }); }
  if (d.stone && a.id !== 'rock') { const r = 29, b = { x: mx + R - r, y: my - R - r - 26 }; u.round({ ...b, r, kind: 'rock', text: 'Drop', down: o.down === 'rock' }); out.push({ id: 'rock', x: b.x - r - 4, y: b.y - r - 4, w: r * 2 + 8, h: r * 2 + 8, quick: true }); }
  return out;
}

/** Under sail: hook, line and anchor. lift: how much of the bottom is taken by the sail strip in the view from above. */
export function drawSail(u, g, o) {
  if (!o.buttons) return []; const { W, H, safe } = u, s = g.sail, out = [], R = 38, x = W - safe.right - R - 6, y = H - (o.lift || safe.bottom) - R - 26, put = (id, px, py, r, a) => { u.round({ x: px, y: py, r, ...a, down: o.down === id }); if (!a.off && !a.idle) out.push({ id, x: px - r - 5, y: py - r - 5, w: r * 2 + 10, h: r * 2 + 10, quick: true }); };
  const it = g.reach(), bite = g.line.bite > 0; put(bite ? 'line' : 'hook', x, y, R, bite ? { icon: 'handline', text: 'Pull', hot: true } : s.hook ? { kind: s.hook.it.kind, text: 'Hook', off: true } : it ? { kind: it.kind, text: 'Hook' } : { icon: 'hook', idle: true });
  const r = 28; put('anchor', x - R - r - 16, y + R - r, r, { icon: 'anchor', text: 'Anchor', hot: !!s.near }); if (!bite) put('line', x + R - r, y - R - r - 28, r, { icon: 'handline', text: 'Line', on: g.line.out }); return out;
}
