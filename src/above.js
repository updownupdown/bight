// The sea seen from above, as plain data in metres: x east, y north, directions in degrees clockwise from north.
// Nothing here draws. aboveview.js, or any other look, reads what above(g) returns and draws it to scale.
import { RARE } from './places.js';
import { clamp } from './util.js';
import { METRES as M, SIZE, cloudsAt } from './sea.js';
import { hookReach } from './run.js';

/** The raft from above: as long as the side you see from the deck, and a good deal narrower. */
export const beamOf = length => clamp(length * 0.55, 3.2, 7);
export const CLEAR = 145;   // metres you can make out plainly on a clear day

export function above(g) {
  const x = g.x * M, y = g.y * M, s = g.sail, rain = g.rain > 0.4, night = g.night, sight = CLEAR * g.sight() * (rain ? 0.55 : 1) * (1 - 0.35 * night), wind = g.wind(), far = sight * 1.7, light = g.hour > 5.4 && g.hour < 18.8;
  const near = g.sea.near(g.x, g.y, 14 * g.sight()), head = (s ? s.heading : g.look) * Math.PI / 180, ux = Math.sin(head), uy = Math.cos(head);
  return {
    raft: { x, y, heading: s ? s.heading : g.look, want: s ? s.want : g.look, length: g.raft.width, beam: beamOf(g.raft.width), trim: s ? s.trim : g.trim || 0, sailing: !!s?.up, speed: s ? s.speed : 0, set: s?.up && s.pull ? s.pull.set * Math.min(1, s.pull.power * 1.6) : 0, sails: g.own('sail2') ? 2 : 1, outrigger: g.own('outrigger'), anchored: !!g.place, cargo: g.raft.deck.map(d => ({ kind: d.kind, x: d.x, w: d.w, n: d.n || 1 })), body: g.raft.body, reach: g.casting && g.raft.iso ? 0 : hookReach(g.raft) },
    wind, drives: g.own('leeboard') ? 118 : 72, windAt: (mx, my) => g.windOver(mx / M, my / M),
    places: near.filter(p => Math.hypot(p.x * M - x, p.y * M - y) < far + SIZE[p.kind]).map(p => ({ key: p.key, kind: p.kind, trait: p.trait, x: p.x * M, y: p.y * M, r: SIZE[p.kind], seed: p.seed, call: s?.near === p.key })),
    // Birds go out from land at dawn and home at dusk. Cloud heaps up over islands and stays; the rest goes with the wind.
    birds: light ? near.filter(p => p.kind === 'island' && (g.hour < 9.5 || g.hour > 15.5) && Math.hypot(p.x - g.x, p.y - g.y) < 8 * g.sight()).map(p => ({ x: p.x * M, y: p.y * M, way: g.hour < 12 ? 'from' : 'to', reach: 8 * M, seed: p.seed })) : [],
    clouds: light && !rain ? [...near.filter(p => p.kind === 'island').map(p => ({ id: p.key, x: p.x * M, y: p.y * M, r: 62, still: true })), ...cloudsAt(g.sky, g.x, g.y, g.hour, g.clock).map(c => ({ id: c.id, x: c.x * M, y: c.y * M, r: c.squall ? 60 : c.heap ? 58 : 48, still: false, squall: !!c.squall }))] : [],
    drift: s ? s.drift.map(it => ({ kind: it.kind, x: x + ux * it.x + uy * (it.off || 0), y: y + uy * it.x - ux * (it.off || 0), it })) : [], hook: s?.hook ? { it: s.hook.it, t: s.hook.t } : null,
    // What gives the rare places away, however far off they lie.
    clues: g.signs().filter(k => RARE[k.kind]).map(k => ({ kind: k.kind, x: k.place.x * M, y: k.place.y * M, near: k.near, bearing: k.bearing, seed: k.place.seed, to: wind.to })),
    sight, far, hour: g.hour, time: g.time, night, rain, spyglass: g.own('spyglass'),
    notes: g.lines().map(n => ({ kind: n.kind, x: n.x * M, y: n.y * M, bearing: n.bearing, age: g.day - n.day })), track: [...g.track, [g.x, g.y]].map(([a, b]) => [a * M, b * M]), seen: Object.entries(g.seen).map(([key, p]) => ({ key, kind: p.kind, trait: p.trait, locked: !!p.locked, x: p.x * M, y: p.y * M, r: SIZE[p.kind] })),
  };
}
