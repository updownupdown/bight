// Felling a tree, and nothing but the rules of it. A mark sweeps past the notch; swing as it meets it, and the axe bites deep.
// The tree falls away from you, so where you stand decides where it goes, and it takes along any tree it falls against.
// How it looks, from the side or from above, is somebody else's business.
export const CLEAN = 0.17, FAIR = 0.45, REST = 0.36, REACH = 4.4, FALLS = 1.15;   // how near is clean and fair (of 1), seconds between swings, how far a tree reaches when it falls, and how long that takes
const BITE = { clean: 0.36, fair: 0.22, glance: 0.08 };

/** One tree under the axe. cut: how deep it was already. keen: a better axe. */
export function makeChop({ cut = 0, clean = true, keen = false } = {}) {
  const c = { cut, clean, t: 0, at: 1, rest: REST, hits: [], last: null, down: false }; let turn = 1.57;
  c.pace = () => Math.min(4.1, 2.5 + c.hits.length * 0.22);
  c.step = dt => { c.t += dt; if (c.rest > 0) c.rest -= dt; else turn += dt * c.pace(); c.at = Math.sin(turn); };
  /** A swing. Says how it went, or nothing while you still lift the axe. */
  c.swing = () => { if (c.rest > 0 || c.down) return null; const q = Math.abs(c.at), how = q < CLEAN ? 'clean' : q < FAIR ? 'fair' : 'glance'; c.hits.push([c.at, how]); c.last = how; if (how !== 'clean') c.clean = false; c.cut = Math.min(1, c.cut + BITE[how] * (keen ? 1.5 : 1)); c.rest = REST; if (c.cut >= 0.995) c.down = true; return how; };
  return c;
}
/** The trees that come down when this one falls that way: itself first, then each it falls against. */
export function chain(tree, way, trees) { const all = [tree]; for (let last = tree; ;) { const next = trees.filter(t => t.left > 0 && !all.includes(t) && (t.x - last.x) * way > 0.2 && Math.abs(t.x - last.x) < REACH && t.y - last.y < 2.6 && last.y - t.y < 1.3).sort((a, b) => Math.abs(a.x - last.x) - Math.abs(b.x - last.x))[0]; if (!next) return all; all.push(last = next); } }
/** What to press, for anyone who knows how. */
export const feller = (c, was) => !was && (c.picking || c.rest <= 0 && Math.abs(c.at) < 0.13);
