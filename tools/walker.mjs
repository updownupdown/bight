// Someone who walks an island by themselves, to test that everything on it can be reached and is worth the day it takes.
import { DUSK } from '../src/clock.js';
import { WALKING } from '../src/walk.js';
import { hasRoom } from '../src/things.js';
import { feller } from '../src/chop.js';
const REST = { x: 0, y: 0 };
/** Which way to push to get nearer to a place. */
export function toward(w, x, y) {
  const I = w.isle, L = I.cellar, R = I.ruin, below = w.y > R.y + 0.7 && w.x > L.x - 0.2 && w.x < L.x + L.w + 0.2, above = w.y < R.y - 1.6 && w.x > R.x + 3 && w.x < R.x + R.w, [down, up] = I.climbs.filter(c => c.kind === 'ladder'), deep = y > R.y + 0.7 && x > L.x && x < L.x + L.w; if (w.hop || w.work) return REST; if (w.climb) return { x: 0, y: w.climb === down && deep ? 1 : -1 };
  const high = y < R.y - 1.6 && x > R.x + 3.3 && x < R.x + R.w, go = (q, push) => (Math.abs(q - w.x) < 0.3 ? { x: 0, y: push } : { x: Math.sign(q - w.x), y: 0 });
  if (below && !deep) return go(down.x, -1); if (deep && !below) return above ? { x: -1, y: 0 } : roam(down.x, 1); if (high && !above) return roam(up.x, -1); if (above && !high) return { x: -1, y: 0 }; return roam(x, 0);
  function roam(q, push) { const dir = Math.sign(q - w.x) || 1; if (Math.abs(q - w.x) < 0.3) return { x: 0, y: push }; const c = I.climbs.find(c => c.kind === 'vine' && c.to === dir && Math.abs(c.x - w.x) < 0.6 && Math.abs(c.foot - w.y) < 0.6 && (q - c.x) * dir > 0); return c ? { x: 0, y: -1 } : { x: dir, y: 0 }; }
}
/** Walks to one thing and does what there is to do there. Says whether it worked. */
export function reach(w, it, step, most = 90) {
  if (w.walkTo) return reachOn(w, it, step, most);
  for (let i = 0; i < most * 60; i++) { if (w.near === it && !w.work && !w.climb && !w.hop && Math.abs(it.x - w.x) < 0.9) { if (['locked', 'full'].includes(w.can())) return false; if (it.kind === 'tree') { for (let k = 0; k < 60 * 30 && it.left > 0; k++) step({ x: 0, y: 0, hold: !w.chop || feller(w.chop) }); for (let k = 0; k < 90; k++) step({ x: 0, y: 0 }); return !(it.left > 0); } const had = it.left; for (let k = 0; k < 500 && (had === undefined ? w.isle.things.includes(it) : it.left === had && (had !== Infinity || k < 60)); k++) step({ x: 0, y: 0, hold: true }); step({ x: 0, y: 0 }); return true; } if (Math.abs(it.x - w.x) < 0.3 && w.near && w.near !== it && w.near.kind !== 'raft' && Math.abs(it.y - w.y) < 1.2 && w.can() === 'take') { for (let k = 0; k < 40; k++) step({ x: 0, y: 0, hold: true }); } step(toward(w, it.x, it.y)); if (w.done || !w.isle) return false; } return false;
}
/** The same on land you walk over in every direction. */
function reachOn(w, it, step, most) {
  const rest = { x: 0, y: 0 }, isle = w.isle; if (!w.walkTo({ x: it.x, y: it.y, it })) return false; for (let i = 0; i < most * 60 && w.going() && !w.done; i++) step(rest); if (w.near !== it || ['locked', 'full'].includes(w.can())) return false;
  if (it.kind === 'tree') { for (let k = 0; k < 60 * 30 && it.left > 0; k++) step({ ...rest, hold: !w.chop || feller(w.chop) }); for (let k = 0; k < 90; k++) step(rest); return !(it.left > 0); } const had = it.left; for (let k = 0; k < 500 && (had === undefined ? isle.things.includes(it) : it.left === had && (had !== Infinity || k < 60)); k++) step({ ...rest, hold: true }); step(rest); return true;
}
/** One trip: takes what is wanted most for the way, and comes back. want(kind) says how much. */
export function trip(g, want = () => 1) {
  const w = g.walk, I = g.isle, step = a => g.step(1 / 60, a), gives = q => (q.left !== undefined ? { tree: 'timber', clay: 'clay', sand: 'sand', spring: 'water', look: 'look', tools: 'tools' }[q.kind] : q.kind), late = () => (DUSK - g.hour) / WALKING < w.back() + 25;
  for (let n = 0; n < 40 && g.phase === 'ashore' && !late(); n++) {
    const full = !hasRoom(w.held, 'none', w.room), all = [...I.things, ...I.spots.filter(s => s.left > 0)].filter(q => (q.kind !== 'chest' || w.bar) && (!full || ['look', 'tools', 'tree'].includes(q.kind) || (q.left === undefined && hasRoom(w.held, q.kind, w.room)))).map(q => [q, want(gives(q)) / (6 + (I.land ? (I.home.far.get(I.at(q.x, q.y)) ?? 99) : Math.abs(q.x - w.x)))]).filter(q => q[1] > 0).sort((a, b) => b[1] - a[1]); if (!all.length) break; if (!reach(w, all[0][0], step, 60)) break;
  }
  if (w.walkTo) { w.walkTo({ x: I.raft.x, y: I.raft.y }); for (let i = 0; i < 60 * 120 && g.phase === 'ashore'; i++) { if (!w.going() && w.near?.kind === 'raft') w.act(); step({ x: 0, y: 0 }); } return g.phase === 'deck'; }
  for (let i = 0; i < 60 * 120 && g.phase === 'ashore'; i++) { if (w.near?.kind === 'raft' && !w.work) w.act(); step(toward(w, 0.8, I.ground(0.8))); } return g.phase === 'deck';
}
