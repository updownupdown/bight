// What is on the glass while you dive or sail: air, bag and action buttons. It draws and says what can be pressed; the game decides.
import { clamp } from './util.js';
import { THINGS, hasRoom } from './things.js';
import { depth } from './plain.js';
import { airLine, topWide } from './hud.js';
import { spearAct } from './spearview.js';

/** What the big button would do just now: { id, text, icon | kind, off, fill }. */
export function mainAct(g) {
  const d = g.dive;
  if (d.near) { const it = d.near; if (it.kind === 'chest') return d.bar ? { id: 'act', text: 'Open', icon: 'bar', fill: d.work === it ? d.done01() : 0 } : { id: 'act', text: 'Locked', icon: 'lock', off: true }; if (!hasRoom(d.held, it.kind, d.room)) return { id: 'act', text: 'Full', icon: 'bag', off: true }; return { id: 'act', text: d.site.fish.includes(it) ? 'Catch' : 'Hold', kind: it.kind, fill: d.work === it ? d.done01() : 0 }; }
  if (d.stone) return { id: 'rock', text: 'Drop', kind: 'rock' }; return { id: 'act', icon: 'take', idle: true };
}

/** The dive: the gauge right under the top bar, buttons at the bottom right. o: { buttons, thumb, home: whether the stick has a place of its own, down, t } */
export function drawDive(u, g, o) {
  const { W, H, tall, safe } = u, d = g.dive, c = u.ctx(), out = [], x = safe.left, y = u.top, w = topWide(u);
  const left = Math.max(0, d.air), need = d.way; airLine(u, x, y + 15, w, { left, full: d.breath, way: need, bell: d.inBell, hit: d.hits.at(-1) });
  const pull = d.pull() - (d.stone ? THINGS.stone.wet : 0), by = y + 30;
  // How deep: a line down the edge, from the surface to the deepest there is.
  d.low ||= Math.max(...Array.from({ length: 25 }, (_, i) => d.site.ground((i - 12) * 2))); { const top = by + 22, end = tall ? H - safe.bottom - 250 : H - safe.bottom - 8; if (end - top > 60) depth(u, { x: x + 6, y: top, h: end - top, deep: d.y, bed: d.site.ground(d.x), low: d.low }); }
  // Which way the load takes you, and how hard.
  const way = Math.abs(pull) > 2 ? [pull > 0 ? 'sinks' : 'rises', pull > 4.5 ? 'bad' : 'gold'] : null; if (way) { const ix = x + w - 13, iy = by + 24; c.beginPath(); c.roundRect(ix - 13, iy - 14, 26, 28, 5); c.fillStyle = 'rgba(26,32,42,.95)'; c.fill(); u.icon(way[0], ix, iy, 20, way[1]); }
  // Dev mode, with a spear: slower time and endless air, in the middle of a dive.
  if (o.dev && d.sp) { const all = [['slow', o.dev.slow ? 'Slow' : 'Full speed', 76], ['air', o.dev.air ? 'Endless air' : 'Real air', 80]]; let x0 = safe.left + 66; for (const [id, text, w0] of all) { const b = { x: x0, y: H - safe.bottom - 34, w: w0, h: 34 }; u.button({ ...b, text, down: o.down === id }); out.push({ id, ...b, quick: true }); x0 += w0 + 4; } }
  const R0 = 41, sx = W - safe.right - R0 - 8, put = () => { if (!d.sp || d.stone) return; const s = spearAct(d), y0 = H - safe.bottom - R0 - 22 - (tall ? 118 : 116); u.round({ x: sx, y: y0, r: 39, ...s, down: o.spear }); out.push({ id: 'spear', x: sx - 46, y: y0 - 46, w: 92, h: 92, quick: true }); };
  put();
  // A jar of silt, if there is one in the bag.
  const jars = d.held.filter(h => h.kind === 'siltjar').length; if (jars) { const r = 29, b = { x: d.sp && !d.stone ? sx - 39 - r - 16 : sx + R0 - r, y: H - safe.bottom - R0 - 22 - (tall ? 118 : 116) + 10 }; u.round({ ...b, r, kind: 'siltjar', text: 'Silt', down: o.down === 'silt' }); out.push({ id: 'silt', x: b.x - r - 4, y: b.y - r - 4, w: r * 2 + 8, h: r * 2 + 8, quick: true }); if (jars > 1) u.badge(jars, b.x + r - 6, b.y - r + 6); }
  if (!o.buttons) return out;
  if (!o.thumb && !o.home) u.stick(safe.left + (tall ? 74 : 124), H - safe.bottom - 84, 46);
  const a = mainAct(g), R = 41, mx = W - safe.right - R - 8, my = H - safe.bottom - R - 22; if (!a.idle) out.push({ id: a.id, x: mx - R - 6, y: my - R - 6, w: R * 2 + 12, h: R * 2 + 12, quick: true }); u.round({ x: mx, y: my, r: R, ...a, down: o.down === a.id });
  if (d.held.length) { const r = 29, b = { x: mx - R - r - 16, y: my + R - r }; u.round({ ...b, r, icon: 'letgo', text: 'Let go', down: o.down === 'letgo' }); out.push({ id: 'letgo', x: b.x - r - 4, y: b.y - r - 4, w: r * 2 + 8, h: r * 2 + 8, quick: true }); }
  if (d.stone && a.id !== 'rock') { const r = 29, b = { x: mx + R - r, y: my - R - r - 26 }; u.round({ ...b, r, kind: 'rock', text: 'Drop', down: o.down === 'rock' }); out.push({ id: 'rock', x: b.x - r - 4, y: b.y - r - 4, w: r * 2 + 8, h: r * 2 + 8, quick: true }); }
  return out;
}

/** Under sail: the anchor on the left and the hook on the right, clear of the wheel between them. lift: how much of the bottom the wheel takes from them. */
export function drawSail(u, g, o) {
  const { W, H, safe } = u, s = g.sail, out = [], R = 38, x = W - safe.right - R - 6, y = H - (o.lift || safe.bottom) - R - 26, put = (id, px, py, r, a) => { u.round({ x: px, y: py, r, ...a, down: o.down === id }); if (!a.off && !a.idle) out.push({ id, x: px - r - 5, y: py - r - 5, w: r * 2 + 10, h: r * 2 + 10, quick: true }); };
  const it = g.reach(); if (o.buttons) put('hook', x, y, R, s.hook ? { kind: s.hook.it.kind, text: 'Hook', off: true } : it ? { kind: it.kind, text: 'Hook' } : { icon: 'hook', idle: true });
  const r = 28; put('anchor', safe.left + r + 6, y + R - r, r, { icon: 'anchor', text: 'Anchor', hot: !!s.near }); return out;
}
