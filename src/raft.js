// The raft: a floating plank that tilts and settles by where the weight is.
// x is metres from the middle of the hull, y is metres above the deck (below it for what is lashed under).
import { clamp } from './util.js';
import { THINGS } from './things.js';

export const HULL = 0.8, FREE = 0.62, BODY = 1.5, SLIP = 0.2, ONE_HULL = 9.8, WIDEST = 16, NET = 6;      // height of an empty deck, weight of the sailor, tilt at which things slide
const STIFF = 4.5, SWING = 2.4;
const overlaps = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.08;

export function makeRaft(width = 5) {
  const r = { width, deck: [], under: [], body: 0, tilt: 0, spin: 0, low: 0.15, sinkV: 0, lost: [], t: 0, slip: SLIP, most: ONE_HULL, arm: 0, nets: false };   // most: how wide it may be built. arm: what an outrigger steadies
  const size = it => { const k = THINGS[it.kind]; it.n ||= 1; it.w = k.w; it.h = k.h * (1 + 0.32 * (it.n - 1)); return it; }, weight = a => THINGS[a.kind].dry * (a.n || 1);
  r.put = (it, how, x) => {
    const k = THINGS[it.kind], lim = Math.max(0, r.width / 2 - k.w * 0.3);
    if (how === 'widen') { if (r.width >= r.most) return false; r.width = Math.min(r.most, r.width + 0.8); return true; }
    // The same kind goes in one bundle.
    if (how === 'deck' && k.bulk) { size(it); const b = r.deck.find(a => a.kind === it.kind && a.n + it.n <= k.bulk && Math.abs(a.x - x) < (k.w + a.w) / 2); if (b) { b.n += it.n; size(b); stack(); return true; } }
    if (how === 'under') { x = r.room(it.kind, x); if (x == null) return false; }
    Object.assign(size(it), { x: clamp(x, -lim, lim), v: 0, y: 0 }); r[how].push(it); stack(); return true;
  };
  /** The nearest free place against the hull, where only one row fits: a wider raft has more of it. */
  r.room = (kind, x) => {
    const w = THINGS[kind].w, lim = Math.max(0, r.width / 2 - w / 2); let best = null;
    for (let q = -lim; q <= lim + 1e-6; q += 0.05) if (Math.abs(q - x) < 1.3 && (best == null || Math.abs(q - x) < Math.abs(best - x)) && !r.under.some(a => Math.abs(a.x - q) < (a.w + w) / 2)) best = q;
    return best;
  };
  /** Stows a thing where it upsets the raft least: with its own kind, or else low and on the light side. */
  r.stow = it => {
    const k = THINGS[it.kind]; size(it); const b = k.bulk && r.deck.find(a => a.kind === it.kind && a.n + it.n <= k.bulk); if (b) { b.n += it.n; size(b); stack(); return b; }
    const L = r.load(), lim = r.width / 2 - k.w / 2; let best = 0, bs = 1e9;
    for (let x = -lim; x <= lim + 1e-6; x += 0.25) { let y = 0; for (const a of r.deck) if (Math.abs(a.x - x) < (a.w + k.w) / 2 - 0.08) y = Math.max(y, a.y + a.h); const score = y * 1.5 + Math.abs(L.turn - BODY * r.body + weight(it) * x) / L.stiff * 9; if (score < bs) { bs = score; best = x; } }
    r.put(it, 'deck', best); return it;
  };
  r.count = kind => r.deck.reduce((n, a) => n + (a.kind === kind ? a.n || 1 : 0), 0);
  /** Uses up n of a kind. Says whether there was enough. */
  r.use = (kind, n = 1) => { if (r.count(kind) < n) return false; for (const a of [...r.deck].reverse()) { if (a.kind !== kind || !n) continue; const q = Math.min(n, a.n || 1); n -= q; if (q >= (a.n || 1)) r.deck.splice(r.deck.indexOf(a), 1); else { a.n -= q; size(a); } } stack(); return true; };
  r.one = it => { if ((it.n || 1) < 2) return null; it.n--; size(it); stack(); return { ...it, n: 1 }; };
  r.take = it => { for (const l of [r.deck, r.under]) { const i = l.indexOf(it); if (i >= 0) l.splice(i, 1); } stack(); };
  /** Where a thing would go if it were let go at x, y (y up from the deck). */
  r.spot = (kind, x, y, n = 1) => {
    if (kind === 'plastic' && r.nets && n >= NET && y <= -0.5) { const s = r.spot('bundle', x, y); return s && { ...s, kind: 'bundle' }; }   // enough bottles make a float
    const k = THINGS[kind], e = r.width / 2;
    if (kind === 'timber' && Math.abs(x) > e - 0.1 && Math.abs(x) < e + 2.4 && Math.abs(y) < 1.6 && r.width < r.most) return { how: 'widen', side: Math.sign(x) };
    if (Math.abs(x) > e + 0.4) return null;
    if (y > -0.5) return { how: 'deck' };
    if (y > -3.4 && (k.lift || k.keel)) { const at = r.room(kind, clamp(x, -e, e)); return at == null ? null : { how: 'under', x: at }; }
    return null;
  };
  // Things rest on whatever was put down before them.
  function stack() { for (const l of [r.deck, r.under]) l.forEach((a, i) => { a.y = 0; for (let j = 0; j < i; j++) if (overlaps(a, l[j])) a.y = Math.max(a.y, l[j].y + l[j].h); }); }
  /** Weight, turning force and steadiness, with a thing still in the hand counted too. */
  r.load = hover => {
    let m = BODY, turn = BODY * r.body, stiff = STIFF * r.width * Math.min(r.width, 11) ** 2 / 12 + r.arm;   // past one hull's worth, more width only adds room
    for (const a of r.deck) { const w = weight(a); m += w; turn += w * a.x; stiff -= w * (a.y + a.h / 2) * 2.2; }
    for (const a of r.under) { const k = THINGS[a.kind], w = k.lift ? -k.lift : k.dry * 0.8; m += w; turn += w * a.x; stiff += k.keel || 0; }
    if (hover) { const k = THINGS[hover.kind], w = hover.how === 'under' ? (k.lift ? -k.lift : k.dry) : k.dry * (hover.n || 1); m += w; turn += w * clamp(hover.x, -r.width / 2, r.width / 2); }
    return { m, turn, stiff: Math.max(8, stiff), rest: turn / Math.max(8, stiff), low: m / (STIFF * r.width) };
  };
  r.food = () => r.deck.reduce((n, a) => n + (THINGS[a.kind].food ? a.n || 1 : 0), 0);
  r.pots = () => r.count('copper');
  /** Height of the deck above the water at one end: below 0, the sea comes over it. */
  r.free = side => FREE - r.low - side * r.tilt * r.width / 2;
  r.step = (dt, { swell = 0, heave = 0, hover = null } = {}) => {
    r.t += dt; const L = r.load(hover);
    r.spin += (SWING * SWING * (clamp(L.rest, -0.6, 0.6) + swell - r.tilt) - 0.9 * SWING * r.spin) * dt; r.tilt = clamp(r.tilt + r.spin * dt, -0.6, 0.6);
    r.sinkV += (14 * (Math.max(-0.1, L.low) + heave - r.low) - 5 * r.sinkV) * dt; r.low += r.sinkV * dt;
    // Sliding, and going over the side.
    let moved = false; const down = Math.sign(r.tilt), awash = r.free(down) < 0;
    for (const a of [...r.deck]) {
      const hold = awash && a.x * down > 0 ? r.slip * 0.7 : r.slip, over = Math.abs(r.tilt) - hold;
      if (over > 0) a.v += down * (over * 9 + 0.25) * dt; else a.v *= Math.exp(-dt * 6);
      if (Math.abs(a.v) > 0.01) { a.x += a.v * dt; moved = true; }
      if (Math.abs(a.x) > r.width / 2 + 0.1) { r.deck.splice(r.deck.indexOf(a), 1); r.lost.push(a); moved = true; }
    }
    if (moved) stack();
  };
  return r;
}
