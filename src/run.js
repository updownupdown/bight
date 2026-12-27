// A run ties dives and crossings together: dive while there is daylight, load the raft, sail on.
import { clamp, ramp } from './util.js';
import { THINGS } from './things.js';
import { makeSite } from './site.js';
import { makeDive, sink, BREATH } from './dive.js';
import { makeRaft } from './raft.js';

export const DAYLIGHT = 130;          // seconds in the water before dark
export function makeRun(seed = 1) {
  const g = { seed, n: 0, phase: 'deck', dives: 0, sun: 0, jar: 1, hungry: false, haul: [], dive: null, raft: makeRaft(), site: null, sail: null, events: [], last: null, best: 0 };
  const say = (type, more) => g.events.push({ type, ...more });
  g.site = makeSite(seed, 0);
  g.breath = () => BREATH - (g.hungry ? 9 : 0) + Math.min(3, g.raft.pots()) * 6;
  g.canDive = () => g.phase === 'deck' && g.sun < 0.94;
  g.startDive = (side = 1) => {
    if (!g.canDive()) return; leaveHaul(); g.dives++; g.phase = 'dive';
    g.dive = makeDive(g.site, { breath: g.breath(), jar: g.jar, half: g.raft.width / 2, side });
  };
  /** What is not on the raft goes back in the sea, and can be fetched again. */
  function leaveHaul() { for (const it of g.haul.splice(0)) { it.x = g.raft.width / 2 + 1; it.y = 1; it.vx = it.vy = 0; it.loose = true; g.site.things.push(it); } }
  function climbOut() {
    const d = g.dive, S = g.site; g.jar = d.jar; g.last = { why: d.done, deepest: d.deepest, t: d.t }; g.phase = 'deck';
    for (let i = 0; i < 60 * 60 && (i < 60 || S.things.some(t => t.loose && t.y > 0.2 && Math.abs(t.y - t.was) > 1e-3)); i++) { for (const t of S.things) t.was = t.y; sink(S, 1 / 60); }   // whatever is still falling comes to rest
    const up = S.things.filter(t => t.loose && t.y < 0.6); S.things = S.things.filter(t => !up.includes(t));
    // From the deck you can hook in what floats close by. Blacked out, you can't, and it drifts off.
    const near = d.done === 'home' ? up.filter(t => Math.abs(t.x) < g.raft.width / 2 + 12) : [];
    g.haul = [...d.held.filter(h => h.kind !== 'stone'), ...near];
    const lay = d.dropped.filter(it => S.things.includes(it)); say(d.done, { n: g.haul.length, gone: d.dropped.length - lay.length, lay: lay.length });
  }
  g.startSail = () => {
    if (g.phase !== 'deck') return; g.haul.length = 0; g.phase = 'sail';
    g.sail = { t: 0, long: 11 + 1.6 * (g.raft.width - 5), rough: Math.min(0.06 + g.n * 0.016, 0.17), start: g.raft.deck.length, lean: 0 };
  };
  g.step = (dt, ask = {}) => {
    if (g.phase === 'dive') { g.sun = Math.min(1, g.sun + dt / DAYLIGHT); g.dive.step(dt, ask); g.events.push(...g.dive.events.splice(0)); if (g.dive.done) climbOut(); }
    else if (g.phase === 'sail') {
      const s = g.sail, r = g.raft; s.t += dt; const a = s.rough * ramp(s.t, 0, 2) * ramp(s.long - s.t, 0, 2);
      s.lean = clamp(ask.lean ?? 0, -1, 1); const to = s.lean * (r.width / 2 - 0.3), run = 3.4 * dt; r.body += clamp(to - r.body, -run, run);
      r.step(dt, { swell: a * (Math.sin(s.t * 1.25) + 0.55 * Math.sin(s.t * 2.05 + g.n)), heave: a * 0.8 * Math.sin(s.t * 1.7) });
      for (const it of r.lost.splice(0)) say('overboard', { it });
      if (s.t > s.long) arrive();
    } else {
      g.raft.body += (0 - g.raft.body) * Math.min(1, dt * 3); g.raft.step(dt, { swell: 0.012 * Math.sin(g.raft.t * 1.1), hover: ask.hover });
      for (const it of g.raft.lost.splice(0)) { it.x = Math.sign(it.x) * (g.raft.width / 2 + 0.6); it.y = 0.8; it.vx = it.vy = 0; it.loose = true; g.site.things.push(it); say('overboard', { it }); }
    }
  };
  function arrive() {
    const r = g.raft, i = r.deck.findIndex(a => THINGS[a.kind].food); g.n++; g.best = Math.max(g.best, g.n); g.dives = 0; g.sun = 0;
    g.hungry = i < 0; const ate = i >= 0 ? r.deck[i] : null; if (ate) r.take(ate);
    g.site = makeSite(g.seed, g.n); g.phase = 'deck'; g.sail = null; say('arrive', { ate });
  }
  return g;
}
