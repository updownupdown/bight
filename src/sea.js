// The sea seen from above: where things lie, how the wind blows, what gives a place away, and how the raft sails.
// No drawing here. x is miles east, y is miles north, bearings are degrees clockwise from north.
import { clamp, lerp, ramp, seeded } from './util.js';
import { GUESTS, TRAITS, guestFor, rareFor, traitFor } from './places.js';

export const CELL = 7, WIDE = 17, NEAR = 1.1, HOURS = 1 / 10;   // miles between places to dive, and between islands; how near counts as there; hours that pass in a second under sail
export const LAYOUT = 2;   // how the sea is laid out: raise it when places move
export const turn = a => ((a % 360) + 540) % 360 - 180;   // the short way round, -180 to 180
export const bearing = (dx, dy) => (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360;
const rad = a => a * Math.PI / 180, mix = (...n) => n.reduce((h, k) => Math.imul(h ^ (k + 0x9e3779b9), 0x85ebca6b) ^ (h >>> 13), 0x2545f49) >>> 0;
/** How big one mile of this sea is drawn from above, in metres, and how far each kind of place reaches from its middle. */
export const RING = 14;   // every so many miles from the start the sea is a step deeper, richer and rougher
export const METRES = 40, SIZE = { island: 32, shoal: 45, wreck: 18, town: 36 }, SHORE = 1;
const SKY = 26;   // empty clouds come round again after so many miles
/** From how far off, in miles from its middle, the raft can come in to a place by itself. */
export const REACH = { island: 2.4, shoal: 1.8, wreck: 1.6, town: 1.8 };
export const PLACES = { island: 'Island', shoal: 'Shallows', wreck: 'Wreck', town: 'Drowned houses' };

/** known: places of this voyage that were found already, by key. They stay as they were found, however the sea is laid out since. */
export function makeSea(seed, known = {}) {
  const cells = new Map(), r0 = seeded(mix(seed, 77)), blows = r0.range(0, 360), first = blows + r0.range(-18, 18), isle = blows + r0.pick([-1, 1]) * r0.range(48, 62), at = (b, d) => [Math.sin(rad(b)) * d, Math.cos(rad(b)) * d];
  const make = (key, kind, x, y, trait) => { const n = Math.min(8, Math.floor(Math.hypot(x, y) / RING)), s = mix(seed, Math.round(x * 100), Math.round(y * 100)) % 1e6; const t = trait || traitFor(kind, n, (s % 997) / 997); return { key, kind, trait: t, guest: null, x, y, n, seed: s }; }, home = p => { p.guest = guestFor(p.kind, p.trait, p.n, (p.seed % 1009) / 1009); return p; };
  // Two places are always there to begin with: a wreck before the wind, and an island off to one side.
  const start = [make('first', 'wreck', ...at(first, 3.9), 'coaster'), make('isle', 'island', ...at(isle, 8.6), 'green')];
  // And one rare place not too far, so that you soon meet a sign you can't read yet.
  const [rx, ry] = at(first + r0.pick([-1, 1]) * r0.range(25, 50), r0.range(15, 18)), odd = rareFor(1, r0.next()); if (known.rare || !Object.values(known).some(q => Math.hypot(q.x - rx, q.y - ry) < 5)) start.push(make('rare', TRAITS[odd].kind, rx, ry, odd));
  const rare = (k, x, y, q) => { const t = rareFor(Math.min(8, Math.floor(Math.hypot(x, y) / RING)), q); return make(k, TRAITS[t].kind, x, y, t); };
  // Islands lie on a wide grid of their own, a crossing apart. Between them, closer together, lies all there is to dive to.
  // A voyage from before that keeps every place it had found, and nothing new comes up beside one (o: found before).
  const old = Object.values(known).filter(q => q.o), clear = (all, x, y, far) => all.every(q => Math.hypot(q.x - x, q.y - y) >= far), keep = (k, was) => Object.assign(make(k, was.kind, was.x, was.y, was.trait), { guest: was.guest || null });
  const island = (i, j) => {
    const k = `I${i},${j}`; if (cells.has(k)) return cells.get(k); const r = seeded(mix(seed, i, j, 41)), x = (i + r.range(-0.22, 0.22)) * WIDE, y = (j + r.range(-0.22, 0.22)) * WIDE, was = known[k];
    const p = was ? keep(k, was) : r.chance(0.95) && Math.hypot(x, y) > 10 && clear(start, x, y, 5) && Math.hypot(start[1].x - x, start[1].y - y) > 11 && clear(old, x, y, 4) && clear(old.filter(q => q.kind === 'island'), x, y, 11) ? make(k, 'island', x, y) : null; cells.set(k, p); return p;
  };
  // Half way between two neighbours there is always something to dive to, a little off the straight line.
  const between = (i, j, d) => {
    const k = `M${i},${j},${d}`; if (cells.has(k)) return cells.get(k); const r = seeded(mix(seed, i, j, 43 + d)), was = known[k], a = island(i, j), b = island(i + (d ? 0 : 1), j + (d ? 1 : 0)); let p = null;
    if (was) p = keep(k, was); else if (a && b) { const t = r.range(0.4, 0.6), off = r.pick([-1, 1]) * r.range(0.4, 1.8), L = Math.hypot(b.x - a.x, b.y - a.y), x = a.x + (b.x - a.x) * t + (b.y - a.y) / L * off, y = a.y + (b.y - a.y) * t - (b.x - a.x) / L * off, q = r.next(); if (clear(start, x, y, 5) && clear(old, x, y, 3)) p = home(make(k, q < 0.4 ? 'shoal' : q < 0.7 ? 'wreck' : 'town', x, y)); }
    cells.set(k, p); return p;
  }, middle = (i, j) => [between(i, j, 0), between(i, j, 1)];
  const cell = (i, j) => {
    const k = `${i},${j}`; if (cells.has(k)) return cells.get(k); const r = seeded(mix(seed, i, j)), x = (i + r.range(-0.36, 0.36)) * CELL, y = (j + r.range(-0.36, 0.36)) * CELL, q = r.next(), was = known[k]; let p = null;
    if (was) p = keep(k, was); else if (r.chance(0.94) && clear(start, x, y, 6) && Math.hypot(x, y) > 7) { const a = Math.round(x / WIDE), b = Math.round(y / WIDE), land = [-1, 0, 1].flatMap(m => [-1, 0, 1].map(n => island(a + m, b + n))).filter(Boolean); if (clear(land, x, y, 3.6) && clear([-1, 0, 1].flatMap(m => [-1, 0, 1].flatMap(n => middle(a + m, b + n))).filter(Boolean), x, y, 3.2)) p = q > 0.88 ? rare(k, x, y, r.next()) : home(make(k, q < 0.42 ? 'shoal' : q < 0.64 ? 'wreck' : 'town', x, y)); }
    cells.set(k, p); return p;
  };
  return {
    seed, blows,
    /** Every place within so many miles, nearest first. */
    near(x, y, far) {
      const out = start.filter(p => Math.hypot(p.x - x, p.y - y) < far);
      for (const [size, find] of [[CELL, cell], [WIDE, island], [WIDE, middle]]) { const n = Math.ceil(far / size + (find === middle ? 1.2 : 0.36)), ci = Math.round(x / size), cj = Math.round(y / size); for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) for (const p of [find(i, j)].flat()) if (p && Math.hypot(p.x - x, p.y - y) < far) out.push(p); }
      return out.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    },
    /** The day's weather. The wind keeps to one side of the sky, and is never quite the same twice. */
    day(d) { const r = seeded(mix(seed, d, 5)); return { to: (blows + (d === 1 ? 0 : r.range(-80, 80)) + 360) % 360, force: d === 1 ? 0.95 : r.range(0.6, 1.25), veer: r.range(-22, 22), rain: d > 2 && r.chance(0.24), wild: Math.min(1, 0.3 + d * 0.14), swirl: [r.range(0, 6), r.range(0, 6), r.range(0, 6), r.range(0, 6)], clouds: Array.from({ length: 6 }, () => [r.range(0, SKY), r.range(0, SKY), r.range(0.7, 1.3)]), squalls: d < 3 ? [] : [0, 1].map(() => [r.range(0, SKY), r.range(0, SKY), r.next()]) }; },
  };
}
/** The wind at an hour: it veers a little through the day. */
export const windAt = (day, hour) => ({ to: (day.to + day.veer * ramp(hour, 8, 16) + 360) % 360, force: day.force });
/** The wind at one spot: it bends and freshens from place to place, in bands you can see on the water, and wilder on later days. */
export function windOver(day, hour, x, y) {
  const w = windAt(day, hour), [a, b, c, d] = day.swirl, k = day.wild, bend = (Math.sin(x * 0.52 + a + Math.sin(y * 0.31 + b)) + Math.sin(y * 0.47 - x * 0.2 + c)) / 2, gust = (Math.sin(y * 0.58 + d + Math.sin(x * 0.37 + a)) + Math.sin(x * 0.44 + y * 0.25 + b)) / 2;
  return { to: (w.to + bend * 30 * k + 360) % 360, force: w.force * (1 + gust * 0.34 * k) };
}
/** Empty clouds, wherever they have got to. They go with the wind. */
export function cloudsAt(day, x, y, hour, clock = 0) {
  const w = windAt(day, hour).to * Math.PI / 180, on = hour * 0.9 + clock * 0.1, wrap = q => ((q % SKY) + SKY * 1.5) % SKY - SKY / 2;
  const all = day.clouds.map(([cx, cy, v], i) => { const dx = wrap(cx + Math.sin(w) * on * v - x), dy = wrap(cy + Math.cos(w) * on * v - y); return { id: `drift ${i}`, x: x + dx, y: y + dy, far: Math.hypot(dx, dy), heap: i % 3 === 1 }; });
  // Squalls run faster than the rest, and there are more of them the further out you are.
  const out = Math.min(8, Math.hypot(x, y) / RING); (day.squalls || []).forEach(([cx, cy, q], i) => { if (q > 0.1 + out * 0.09) return; const dx = wrap(cx + Math.sin(w) * on * 1.7 - x), dy = wrap(cy + Math.cos(w) * on * 1.7 - y); all.push({ id: `squall ${i}`, x: x + dx, y: y + dy, far: Math.hypot(dx, dy), squall: true }); });
  return all;
}
/** How far into a squall a spot lies: 0 outside, 1 in the middle of it. */
export const SQUALL = 1.5;
export const squallAt = (day, x, y, hour, clock) => Math.max(0, ...cloudsAt(day, x, y, hour, clock).filter(c => c.squall).map(c => 1 - c.far / SQUALL));

/** Everything on the horizon that means something, or seems to. Reading it is up to the player.
 *  By day: land itself, cloud that stays put over an island, paler water over shallows. Birds leave land at dawn and go back at dusk.
 *  A rare place has its own: rust that runs downwind, gulls that circle at midday, a bell from dusk to dawn, a shimmer by night.
 *  So have rare creatures: birds that drop into the water, a long shadow at noon, a cold light at night that goes out when you come near.
 *  By night: glow over shallow water. Among them drift clouds that mean nothing. */
export function signsAt(sea, x, y, hour, day, sight = 1, clock = 0) {
  const see = sight * (day.rain ? 0.55 : 1), light = hour > 5.4 && hour < 18.8, out = [], wind = windAt(day, hour);
  for (const p of sea.near(x, y, 14 * see)) {
    const far = Math.hypot(p.x - x, p.y - y), b = bearing(p.x - x, p.y - y), add = (kind, reach, more) => { if (far < reach * see && far > 0.5) out.push({ id: `${kind} ${p.key}`, kind, bearing: b, near: 1 - far / (reach * see), far, place: p, true: true, ...more }); }, own = TRAITS[p.trait]?.sign, guest = GUESTS[p.guest]?.sign;
    if (light) {
      if (p.kind === 'island') { add('land', 3.6); if (!day.rain) add('cloud', 14); if (hour < 9.5) add('birds', 8, { way: 'from' }); if (hour > 15.5) add('birds', 8, { way: 'to' }); }
      add('pale', 5);
    } else if (own !== 'shimmer' && guest !== 'cold' && p.kind !== 'island') add('glow', 9); else if (p.kind === 'island') add('surf', 5);
    // The rare ones each have a sign that nothing else has.
    if (own === 'rust' && light) add('rust', 10); if (own === 'gulls' && hour > 9 && hour < 16) add('gulls', 10); if (own === 'shimmer' && !light) add('shimmer', 13); if (own === 'bell' && (hour < 7.5 || hour > 17)) add('bell', 10 / see);
    if (guest === 'divers' && hour > 7 && hour < 17.5) add('divers', 9); if (guest === 'shade' && hour > 10 && hour < 14.5 && !day.rain) add('shade', 8); if (guest === 'cold' && !light && far > 1.7) add('cold', 11);
  }
  // Empty clouds go with the wind, so they slide along the horizon.
  if (light) for (const c of cloudsAt(day, x, y, hour, clock)) if (c.far < 11.5 * see && c.far > 1.2) out.push({ id: c.id, kind: c.squall ? 'squall' : 'cloud', bearing: bearing(c.x - x, c.y - y), near: 0.7 * (1 - c.far / 11.5), far: c.far, true: false, heap: c.heap });
  return out;
}

/** How well a raft goes on a heading. Without a leeboard it can only run before the wind. */
export function pull(heading, wind, trim, leeboard = false) {
  const off = turn(heading - wind.to), a = Math.abs(off), last = leeboard ? 118 : 72, power = 1 - ramp(a, last * 0.5, last), best = clamp(-off / 75, -1, 1), set = Math.max(0.2, 1 - Math.abs(trim - best) * 1.15);
  return { off, best, set, power, slide: Math.sin(rad(a)) * (leeboard ? 0.12 : 0.42), go: power * set };
}
const ROW = 0.8, LOOSE = 0.28;   // miles an hour with the oar alone, and what the wind does to a bare raft
/** Moves the raft for dt seconds under sail. s holds x, y, heading, want and trim. up: whether the sail is set, row: whether someone works the oar. */
export function sail(s, wind, dt, { leeboard = false, load = 0.3, slow = 1, stiff = 1, up = true, row = false } = {}) {
  s.heading = (s.heading + clamp(turn(s.want - s.heading), -26 * stiff * dt, 26 * stiff * dt) + 360) % 360;
  const p = pull(s.heading, wind, s.trim, leeboard), heavy = 1 - 0.5 * clamp(load, 0, 1.6) / 1.6, v = Math.max(up ? 3 * wind.force * p.go * heavy * slow : 0, row ? ROW * heavy : 0), l = up ? 0.75 * wind.force * p.slide * slow : LOOSE * wind.force;
  s.speed += (v - s.speed) * (1 - Math.exp(-dt * 1.6)); s.pull = p; const k = dt * HOURS;
  const dx = (Math.sin(rad(s.heading)) * s.speed + Math.sin(rad(wind.to)) * l) * k, dy = (Math.cos(rad(s.heading)) * s.speed + Math.cos(rad(wind.to)) * l) * k; s.x += dx; s.y += dy; s.gone = (s.gone || 0) + Math.hypot(dx, dy); return s;
}
/** Where two sightings cross, or null when they don't. */
export function cross(a, b) {
  const ax = Math.sin(rad(a.bearing)), ay = Math.cos(rad(a.bearing)), bx = Math.sin(rad(b.bearing)), by = Math.cos(rad(b.bearing)), d = ax * by - ay * bx; if (Math.abs(d) < 0.2) return null;
  const t = ((b.x - a.x) * by - (b.y - a.y) * bx) / d, u = ((b.x - a.x) * ay - (b.y - a.y) * ax) / d; return t > 0.4 && u > 0.4 && t < 16 && u < 16 ? [a.x + ax * t, a.y + ay * t] : null;
}
/** What drifts by: never better than this. */
const ADRIFT = [['plastic', 0.36], ['cord', 0.34], ['timber', 0.2], ['cloth', 0.06], ['float', 0.04]];
export const adrift = q => { for (const [k, p] of ADRIFT) { if (q < p) return k; q -= p; } return 'plastic'; };
export { lerp };
