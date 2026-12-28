// Chopping, and nothing but the rules of it. Hold, and the axe goes up and comes down by itself, again and again: that always works.
// Let go as it reaches the top and it bites twice as deep, so a good rhythm fells a tree in a little over half the time.
// How it looks, from the side or from above, is somebody else's business.
export const LIFT = 0.44, TOP = 0.66, GOLD = [0.35, 0.6], FALL = 0.08, STUCK = 0.08, FALLS = 0.85;   // seconds: to the top, until it comes down by itself, when letting go is best, down, in the wood, and how long a tree takes to fall
export const PLAIN = 0.25, DEEP = 0.34;

/** One tree under the axe. cut: how deep it was already. keen: a better axe. */
export function makeChop({ cut = 0, keen = false } = {}) {
  const c = { cut, t: 0, phase: 'lift', up: 0, lift: 0, hits: [], last: null, down: false, idle: 0, struck: 9 }; let bite = 0, how = 'plain';
  const drop = h => { how = h; bite = (h === 'deep' ? DEEP : PLAIN * Math.min(1, c.up / LIFT)) * (keen ? 1.5 : 1); c.phase = 'fall'; c.t = 0; };
  /** hold: whether the button is down. Hands back how a swing went, in the step in which it lands. */
  c.step = (dt, hold) => {
    c.t += dt; c.struck += dt; c.idle = hold || c.phase !== 'lift' || c.up > 0 ? 0 : c.idle + dt; if (c.down) return null;
    if (c.phase === 'lift') { if (hold) { c.up += dt; c.lift = Math.min(1, c.up / LIFT); if (c.up >= TOP) drop('plain'); } else if (c.up > 0) drop(c.up >= GOLD[0] && c.up <= GOLD[1] ? 'deep' : 'plain'); return null; }
    if (c.phase === 'fall') { c.lift = Math.max(0, c.lift - dt / FALL); if (c.t < FALL) return null; c.phase = 'stuck'; c.t = c.up = c.lift = c.struck = 0; c.cut = Math.min(1, c.cut + bite); c.hits.push([c.hits.length, how]); c.last = how; if (c.cut >= 0.995) c.down = true; return how; }
    if (c.t >= STUCK) { c.phase = 'lift'; c.t = 0; } return null;
  };
  /** Letting go right now would bite deep. */
  Object.defineProperty(c, 'gold', { get: () => c.phase === 'lift' && c.up >= GOLD[0] && c.up <= GOLD[1] }); return c;
}
/** The button, for someone with a good rhythm. */
export const feller = c => !(c.phase === 'lift' && c.up >= 0.47);
