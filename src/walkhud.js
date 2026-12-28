// What is on the glass while you are ashore on foot: the same buttons as in a dive.
import { clamp } from './util.js';

const DO = { board: { text: 'Raft', icon: 'raft' }, take: { text: 'Hold' }, cut: { text: 'Chop', kind: 'timber' }, dig: { text: 'Dig' }, fill: { text: 'Fill', kind: 'water' }, look: { text: 'Look', icon: 'spyglass' }, learn: { text: 'Learn', icon: 'tree' }, open: { text: 'Open', icon: 'bar' }, locked: { text: 'Locked', icon: 'lock', off: true }, full: { text: 'Full', icon: 'bag', off: true } };
/** What the big button would do just now. */
export function walkAct(g) { const w = g.walk, n = w.work?.it || w.near, can = w.can(); if (!can) return { id: 'act', icon: 'take', idle: true }; return { id: 'act', kind: DO[can].icon ? undefined : n.kind, ...DO[can], ...(can === 'dig' && n.kind === 'rock' ? { text: 'Break' } : {}), ...(w.chop ? { hot: true } : {}), fill: w.chop ? w.chop.cut : w.work ? clamp(w.work.t / w.work.long, 0, 1) : 0 }; }

export function drawWalk(u, g, o) {
  const { W, H, safe } = u, out = [];
  if (!o.buttons) return out; if (!o.thumb && !o.home) u.stick(safe.left + 74, H - safe.bottom - 84, 46);
  const a = walkAct(g), R = 41, mx = W - safe.right - R - 8, my = H - safe.bottom - R - 22; if (!a.idle) out.push({ id: a.id, x: mx - R - 6, y: my - R - 6, w: R * 2 + 12, h: R * 2 + 12, quick: true }); u.round({ x: mx, y: my, r: R, ...a, down: o.down === a.id });
  return out;
}
