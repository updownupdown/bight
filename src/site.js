// One place to dive: the sea bed, what stands on it, and what lies about.
// x is metres from the raft, y is metres below the surface.
import { clamp, lerp, seeded } from './util.js';
import { THINGS } from './things.js';
import { TRAITS, chestOf } from './places.js';
import { populate } from './life.js';

export const HALF = 34, WALL = 0.35;
let nextId = 1;
export const thing = (kind, x, y, more = {}) => ({ id: nextId++, kind, x, y, vx: 0, vy: 0, pin: THINGS[kind].pin || 0, loose: false, ...more });

/** Solid slabs of a sunken ship, with its keel at (cx, cy). */
function ship(cx, cy, flip) {
  const slab = (x, y, w, h) => ({ x: flip > 0 ? cx + x : cx - x - w, y: cy + y, w, h });
  return {
    kind: 'ship', x: cx, y: cy, flip, rooms: [[-3.5, -3.3], [3.6, -3.3], [-3.8, -1], [0.4, -1]].map(([x, y]) => [cx + x * flip, cy + y]),
    slabs: [slab(-6, -4.6, 4.8, WALL), slab(1.4, -4.6, 4.6, WALL), slab(-6, -2.3, 7.6, WALL), slab(4, -2.3, 2, WALL), slab(-6, -4.6, WALL, 4.6), slab(5.65, -4.6, WALL, 2.6)],
  };
}
/** A drowned house: two floors, a door, a hole in the roof. */
function house(cx, cy, flip) {
  const slab = (x, y, w, h) => ({ x: flip > 0 ? cx + x : cx - x - w, y: cy + y, w, h });
  return {
    kind: 'house', x: cx, y: cy, flip, rooms: [[-1.8, -4], [2, -4], [-2, -1], [1.4, -1]].map(([x, y]) => [cx + x * flip, cy + y]),
    slabs: [slab(-3.4, -5.6, 2.6, WALL), slab(1.2, -5.6, 2.2, WALL), slab(-3.4, -5.6, WALL, 5.6), slab(3.05, -5.6, WALL, 3.6), slab(-0.9, -2.8, 4.3, WALL)],
  };
}

/** n is how many crossings have been made: each place lies deeper than the last.
 *  The raft is anchored over a shelf that steps down on one side. On the other side the bed
 *  rises to a beach, or falls away, or drops into a trench with another shelf beyond it.
 *  Whatever sinks lies somewhere. Whether you have the breath to fetch it is another matter. */
export function makeSite(seed, n = 0, kind = null, trait = null, rare = null) {
  const T = TRAITS[trait] || {}, r = seeded(seed * 7919 + n * 104729 + 13), deep = kind === 'shoal' || kind === 'island' ? Math.min(11 + n * 1.5, 24) : Math.min(15 + n * 4, 42) * (T.deep || 1), side = r.chance(0.5) || !n ? 1 : -1, edge = 2;
  const waves = [0, 1, 2].map(i => [r.range(0.25, 0.4) * (i + 1), r.range(0, 6.28), 0.5 / (i + 1)]), rough = x => waves.reduce((s, [f, p, a]) => s + a * Math.sin(x * f + p), 0);
  const gap = r.range(6, 8), shelf = deep * 0.8, far = deep * 0.9, low = deep * 1.28, shore = kind === 'island', mound = kind === 'shoal', floor = shelf + 9 + Math.min(deep * 0.2, 5);
  // The sea bed from edge to edge, along u: metres from the raft towards the side that steps down. It slopes, it never just ends.
  // An island rises to its beach on one side. A shoal is a low hill. Elsewhere a trench runs past, with a bench in each wall and a floor.
  const T1 = shelf + (floor - shelf) * 0.46, T2 = far + (floor - far) * 0.36, line = shore ? [[-36, -1.4], [-34.6, 0.3], [-33, 1.4], [-28, 2.6], [-24.5, 3.1], [-21, shelf * 0.5], [-14.5, shelf * 0.56], [-10, shelf * 0.86], [-2, shelf], [3, shelf], [7, deep], [15.5, deep * 1.02], [19, low], [24.5, low * 1.02], [28.5, low * 1.24], [32, low * 1.26], [36, low * 1.5]]
    : mound ? [[-36, low * 1.42], [-31, low * 1.2], [-26, low * 1.17], [-20, deep * 1.04], [-15, deep], [-9, shelf], [-2, shelf * 0.94], [3, shelf], [7, deep * 0.95], [15, deep], [20, low], [25, low * 1.03], [29, low * 1.24], [32, low * 1.26], [36, low * 1.45]]
    : [[-36, far * 0.86], [-32, far * 0.97], [-21, far], [-19, T2], [-17.2, T2 + 0.2], [-13.6, floor], [-12, floor + 0.2], [-7.4, T1 + 0.2], [-5.2, T1], [-1.6, shelf], [3, shelf], [7, deep], [20.4, deep], [25.6, low], [31.6, low * 1.02], [34, low + 3], [36, low + 4]];
  const bare = x => { const u = x * side; let i = 0; while (i < line.length - 2 && u > line[i + 1][0]) i++; const [u0, y0] = line[i], [u1, y1] = line[i + 1], y = lerp(y0, y1, clamp((u - u0) / (u1 - u0), 0, 1)); return y + rough(x) * clamp(y / 6, 0.15, 1); };
  const built = [], add = (make, u) => built.push(make(u * side, bare(u * side), r.chance(0.5) ? 1 : -1));
  const bare0 = kind === 'shoal' || kind === 'island', first = kind === 'wreck' ? ship : kind === 'town' ? house : n % 2 ? house : ship, second = kind ? first : n % 2 ? ship : house;
  if (!bare0) { add(first, 13.3); if (n >= 1 || kind === 'town') add(second, -27.4 + r.range(0, 0.4)); if (n >= 3) add(house, 28.6); }
  const bed = [], STEP = 0.5, N = Math.round((HALF + 2) * 2 / STEP);
  for (let i = 0; i <= N; i++) {
    const x = -HALF - 2 + i * STEP; let y = bare(x);
    for (const b of built) { const reach = b.kind === 'ship' ? 6.4 : 3.8, d = Math.abs(x - b.x) - reach; if (d < 1.5) y = lerp(b.y, y, clamp(d / 1.5, 0, 1)); }
    bed.push(y);
  }
  // Corners wear round, and nothing stands steeper than about 65 degrees, except where something was built or cut level.
  const firm = new Set(), STEEP = 2.2 * STEP; for (let i = 0; i <= N; i++) if (built.some(b => Math.abs(-HALF - 2 + i * STEP - b.x) < (b.kind === 'ship' ? 6.4 : 3.8))) firm.add(i);
  const wear = rounds => { for (let k = 0; k < rounds; k++) for (let i = 1; i <= N; i++) { const d = bed[i] - bed[i - 1], over = Math.abs(d) - STEEP; if (over <= 0) continue; const a = firm.has(i - 1), b = firm.has(i), q = Math.sign(d) * over / (a || b ? 1 : 2); if (a && b) continue; if (!a) bed[i - 1] += q; if (!b) bed[i] -= q; } };
  for (let k = 0; k < 2; k++) { const was = [...bed]; for (let i = 1; i < N; i++) if (!firm.has(i)) bed[i] = (was[i - 1] + 2 * was[i] + was[i + 1]) / 4; } wear(60);
  const ground = x => { const u = clamp((x + HALF + 2) / STEP, 0, N - 0.001), i = Math.floor(u); return lerp(bed[i], bed[i + 1], u - i); };
  // Ledges are benches cut level into the slope: where what falls comes to rest.
  const ledge = (u, w) => { const m = (u + w / 2) * side, y = ground(m); for (let i = 0; i <= N; i++) { const d = Math.abs(-HALF - 2 + i * STEP - m) - w / 2; if (d < 0.1) firm.add(i); if (d < 1.6) bed[i] = lerp(y, bed[i], clamp(d / 1.6, 0, 1)); } return { x: m - w / 2, y, w, h: 0.7, rock: true }; };
  const ledges = shore || mound ? [ledge(-13.5, 3), ledge(mound ? -30.4 : -27, 3), ledge(21, 3), ledge(29, 3)] : [ledge(-7.4, 2.2), ledge(-19.2, 2.2), ledge(-13.8, 2), ledge(28.6, 3)];
  wear(80); const slabs = built.flatMap(b => b.slabs), things = [], mid = l => l.x + l.w / 2;
  const inside = x => built.some(b => Math.abs(x - b.x) < (b.kind === 'ship' ? 6.6 : 4));
  const SHELVES = [[-1.4, 3], [7, 19.5], shore ? [-27, -9] : mound ? [-26, -9] : [-33, -21], [25.8, 31.4]];
  const open = i => { const [a, b] = SHELVES[i]; let x = 0; for (let k = 0; k < 40; k++) { x = r.range(a, b) * side; if (!inside(x)) break; } return x; };
  const lay = (kind, x, y = ground(x)) => things.push(thing(kind, x, y - 0.3));
  // Rooms hold the good things. Floating things have come to rest against the ceiling.
  const stock = [['barrel', 'iron', 'copper', 'iron'], ['float', 'copper', 'barrel', 'iron'], ['barrel', 'copper', 'iron', 'float']];
  built.forEach((b, i) => b.rooms.forEach(([x, y], j) => {
    const kind = (T.stock || stock[(i + n) % 3])[i && T.stock ? (j + 1) % 4 : j], over = slabs.filter(s => x > s.x && x < s.x + s.w && s.y < y).map(s => s.y + s.h);
    things.push(thing(kind, x, THINGS[kind].wet < 0 && over.length ? Math.max(...over) + 0.5 : settle(x, y, ground, slabs) - 0.3));
  }));
  // In the open: easy food and timber near the raft, better things on the ledges and far shelves.
  lay('mussels', open(0)); lay('timber', open(0)); lay('timber', open(1)); lay('mussels', open(1));
  const bench = i => { const l = ledges[i]; lay(i === 2 || (bare0 && !i) ? 'copper' : 'float', mid(l) + r.range(-0.6, 0.6)); };
  lay('timber', open(2)); lay('mussels', open(2)); lay('iron', open(1)); lay('copper', open(bare0 ? 1 : 3)); bench(0); bench(1); bench(2);
  // What the place is known for.
  if (T.lay) for (const k of T.lay) lay(k, built.length && r.chance(0.4) ? r.pick(built).x + r.range(-2, 2) : open(r.pick(bare0 ? [0, 1, 2] : [0, 1, 1, 2, 3])));
  // Locked chests: one where you can't miss it, any other in the dark.
  for (let i = 0; i < (T.chest || 0); i++) { const x = built[i]?.x ?? open(3); things.push(thing('chest', x, settle(x, (built[i]?.y ?? ground(x)) - 0.6, ground, slabs) - 0.4, { holds: chestOf(n, r) })); }
  if (T.lay) ; else if (kind === 'shoal') for (const k of ['clay', 'clay', 'sand', 'sand', 'mussels', 'mussels', 'rock']) lay(k, open(Math.floor(r.range(0, 3))));
  if (!T.lay && kind === 'island') for (const k of ['rock', 'rock', 'sand', 'mussels', 'clay']) lay(k, open(Math.floor(r.range(0, 3))));
  if (!T.lay && kind === 'wreck') { for (const k of ['cloth', 'cord', 'rock']) lay(k, open(1)); if (built[0]) { lay('cloth', built[0].x + 1); lay('cord', built[0].x - 1.4); } }
  if (!T.lay && kind === 'town') { for (const k of ['float', 'clay', 'cloth']) lay(k, open(2)); for (const b of built) { lay('cloth', b.x + 0.6); lay('float', b.x - 0.7); } }
  // Food that swims, drifters that sting, and a hunter that comes to a bright light.
  const fish = []; for (let i = 0; i < 5; i++) { const x = r.range(-22, 22); fish.push(thing('fish', x, r.range(0.4, 0.85) * Math.min(ground(x), deep), { home: x, dir: r.chance(0.5) ? 1 : -1, scare: 0 })); }
  const jellies = []; for (let i = 0; i < 2 + Math.min(n * 2, 8) + (T.sting || 0); i++) { const x = r.range(-24, 24); jellies.push({ x: Math.abs(x) < 5 ? x + 8 : x, y: r.range(0.3, 0.8) * Math.min(ground(x), deep), beat: r.range(0, 6), sting: 0 }); }
  const hunters = []; for (let i = 0; i < (bare0 && n < 3 ? 0 : 1 + (n > 3 ? 1 : 0) + (T.hunt || 0)); i++) { const x = i > 1 ? (built[0]?.x ?? 12 * side) : i ? 24 * side : (shore ? 24 : -12.8) * side; hunters.push({ x, y: deep * 1.15, vx: 0, vy: 0, homeX: x, homeY: deep * 1.15, turn: r.range(0, 6), mood: 0, full: 0 }); }
  // Glowing things: some drift, some grow on rock.
  const glows = [], glow = (x, y, grows) => glows.push({ x, y, grows, beat: r.range(0, 6), taken: false });
  for (const l of ledges.slice(0, 2)) glow(mid(l) + 0.6, l.y - 0.3, true); glow(open(3), 0, true); glow(open(2), 0, true); for (const g of glows) if (!g.y) g.y = ground(g.x) - 0.3;
  for (let i = 0; i < 3 + Math.min(n, 4) + (T.glow || 0); i++) { const x = r.range(-26, 26); glow(x, r.range(0.6, 0.95) * Math.min(ground(x), low) - 0.6, false); }
  // Only to look at: weed, and a shoal of fry that parts around you.
  const weed = []; for (let i = 0; i < 46; i++) { const x = r.range(-30, 30); if (!inside(x) && ground(x) < low + 4 && ground(x) > 1) weed.push({ x, y: ground(x), tall: r.range(0.6, 3.2), lean: r.range(0, 6) }); }
  const fry = [0, 1].map(i => ({ x: r.range(-18, 18), y: deep * (0.3 + 0.25 * i), way: r.chance(0.5) ? 1 : -1, all: Array.from({ length: 16 }, () => [r.range(-1.8, 1.8), r.range(-0.8, 0.8), 0, 0]) }));
  const flow = n >= 1 ? { top: deep * 0.35, bottom: deep * 0.6, speed: r.pick([-1, 1]) * (0.5 + Math.min(n, 5) * 0.09) } : null;
  return populate({ seed, n, kind, trait, rare, deep, side, gone: Math.max(...bed) + edge, built, ledges, slabs, bed, step: STEP, ground, things, fish, jellies, hunters, glows, weed, fry, flow });
}

/** The first solid thing below a point. */
export function settle(x, y, ground, slabs) {
  let best = ground(x);
  for (const s of slabs) if (x > s.x && x < s.x + s.w && s.y >= y - 0.05 && s.y < best) best = s.y;
  return best;
}
/** Where a thing from an older save belongs now: on the bed, if the bed has moved since. */
export const rest = (site, kind, x, y) => { const to = THINGS[kind].wet > 0 ? settle(x, y, site.ground, site.slabs) - 0.3 : Math.min(y, site.ground(x) - 0.3); return Math.abs(to - y) > 0.5 ? to : y; };
/** Pushes a round body out of the sea bed and the slabs. Changes b in place, and says what it touched. */
export function push(b, r, site) {
  let hit = 0;
  for (const s of site.slabs) {
    const nx = clamp(b.x, s.x, s.x + s.w), ny = clamp(b.y, s.y, s.y + s.h), dx = b.x - nx, dy = b.y - ny, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue; hit = 1;
    if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) / d; b.x += dx * k; b.y += dy * k; const vn = (b.vx * dx + b.vy * dy) / d; if (vn < 0) { b.vx -= vn * dx / d; b.vy -= vn * dy / d; } }
    else b.y = b.vy > 0 ? s.y - r : s.y + s.h + r;
  }
  // The sea bed: pushed away from its nearest point, so a cliff stops you and a hill lets you slide.
  const under = b.y > site.ground(b.x), S = site.step, i0 = Math.max(0, Math.floor((b.x - 1.5 + HALF + 2) / S)), i1 = Math.min(site.bed.length - 2, i0 + Math.ceil(3 / S)); let bd = 1e9, nx = 0, ny = -1;
  for (let i = i0; i <= i1; i++) {
    const x0 = -HALF - 2 + i * S, y0 = site.bed[i], ey = site.bed[i + 1] - y0, k = clamp(((b.x - x0) * S + (b.y - y0) * ey) / (S * S + ey * ey), 0, 1), dx = b.x - x0 - S * k, dy = b.y - y0 - ey * k, q = Math.hypot(dx, dy);
    if (q < bd) { bd = q; if (q > 1e-4) { nx = dx / q; ny = dy / q; } }
  }
  if (under) { nx = -nx; ny = -ny; bd = -bd; }
  if (bd < r) { b.x += nx * (r - bd); b.y += ny * (r - bd); const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= vn * nx; b.vy -= vn * ny; } hit = 2; }
  if (Math.abs(b.x) > HALF) { b.x = Math.sign(b.x) * HALF; b.vx = 0; }
  return hit;
}
