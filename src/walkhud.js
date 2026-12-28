// What is on the glass while you are ashore on foot: the daylight left, the bag, and the same buttons as in a dive.
import { clamp } from './util.js';
import { WALKING } from './walk.js';
import { DROWSY, DUSK } from './run.js';
import { gearslot } from './plain.js';
import { stacks } from './things.js';
import { drawPockets } from './bar.js';

const DO = { board: { text: 'Raft', icon: 'raft' }, take: { text: 'Hold' }, cut: { text: 'Chop', kind: 'timber' }, dig: { text: 'Dig' }, fill: { text: 'Fill', kind: 'water' }, look: { text: 'Look', icon: 'spyglass' }, learn: { text: 'Learn', icon: 'tree' }, open: { text: 'Open', icon: 'bar' }, locked: { text: 'Locked', icon: 'lock', off: true }, full: { text: 'Full', icon: 'bag', off: true } };
/** What the big button would do just now. */
export function walkAct(g) { const w = g.walk, n = w.work?.it || w.near, can = w.can(); if (!can) return { id: 'act', icon: 'take', idle: true }; return { id: 'act', kind: DO[can].icon ? undefined : n.kind, ...DO[can], ...(can === 'dig' && n.kind === 'rock' ? { text: 'Break' } : {}), ...(w.chop ? { hot: true } : {}), fill: w.chop ? w.chop.cut : w.work ? clamp(w.work.t / w.work.long, 0, 1) : 0 }; }

/** Daylight as a bar that runs out, with a mark for the way back. At night, a moon: the hours until you fall asleep. */
export function daylight(u, x, y, w, { left, full, way, night }) {
  if (u.day) return u.day(x, y, w, { left, full, way, night }); const c = u.ctx(), bx = x + 40, bw = w - 54, k = v => bx + bw * clamp(v / full, 0, 1), late = left < way; u.card(x, y, w, 40, false); u.icon(night ? 'star' : 'sun', x + 21, y + 20, 24, late ? 'bad' : night ? 'dim' : 'gold');
  c.fillStyle = '#060a1288'; c.beginPath(); c.roundRect(bx, y + 14, bw, 12, 4); c.fill(); c.fillStyle = night ? '#8fa3c4' : late ? '#ec8d74' : '#f2c46d'; c.beginPath(); c.roundRect(bx, y + 14, Math.max(2, k(left) - bx), 12, 4); c.fill(); if (!night && way > 2) { c.fillStyle = '#fff'; c.fillRect(k(way) - 1.5, y + 10, 3, 20); }
}

export function drawWalk(u, g, o) {
  const { W, H, tall, safe } = u, k = g.walk, out = [], x = safe.left, y = safe.top, w = tall ? W - safe.left - safe.right - 58 : Math.min(330, W * 0.36), day = g.daylight(), night = !day;
  daylight(u, x, y, w, night ? { left: Math.max(0, (DROWSY - g.hour) / WALKING), full: (DROWSY - DUSK) / WALKING, way: 0, night } : { left: day, full: 13 / WALKING, way: k.back() });
  const n = k.room, s = Math.min(40, (w + 58 - 14 - 5 * n) / (n + 1)), by = y + 50; out.push(...drawPockets(u, stacks(k.held), n, { x, y: by, w: n * (s + 5) - 5, down: o.down, quick: true, bag: o.bag })); if (k.bar) gearslot(u, { x: x + w + 58 - s, y: by, s, icon: 'bar', glass: true });
  if (!o.buttons) return out; if (!o.thumb) u.stick(safe.left + 74, H - safe.bottom - 84, 46);
  const a = walkAct(g), R = 41, mx = W - safe.right - R - 8, my = H - safe.bottom - R - 22; if (!a.idle) out.push({ id: a.id, x: mx - R - 6, y: my - R - 6, w: R * 2 + 12, h: R * 2 + 12, quick: true }); u.round({ x: mx, y: my, r: R, ...a, down: o.down === a.id });
  return out;
}
