// One place to dive: the sea bed, what stands on it, and what lies about.
// x is metres from the raft, y is metres below the surface.
import { clamp, lerp, ramp, seeded } from './util.js';
import { THINGS } from './things.js';
import { TRAITS, chestOf } from './places.js';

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
 *  The raft is anchored over a shelf that slopes down on one side. On the other side is a
 *  ravine, stepped with terraces, and another shelf beyond it. What falls on a shelf or a
 *  terrace can be fetched. What rolls into the bottom of the ravine is gone. Shallows and
 *  islands have only a gully, and nothing is lost there. By an island the bed climbs to the shore. */
export function makeSite(seed, n = 0, kind = null, trait = null) {
  const T = TRAITS[trait] || {}, r = seeded(seed * 7919 + n * 104729 + 13), deep = kind === 'shoal' || kind === 'island' ? Math.min(11 + n * 1.5, 24) : Math.min(15 + n * 4, 42) * (T.deep || 1), side = r.chance(0.5) || !n ? 1 : -1, shore = kind === 'island';
  const waves = [0, 1, 2].map(i => [r.range(0.25, 0.4) * (i + 1), r.range(0, 6.28), 0.5 / (i + 1)]), rough = x => waves.reduce((s, [f, p, a]) => s + a * Math.sin(x * f + p), 0);
  const mild = shore || kind === 'shoal', E = (mild ? 13 : 16) + r.range(0, 1.2), shelf = deep * 0.8, far = deep * 0.9, low = shore ? deep * 0.5 : deep * 1.28, pit = mild ? deep * 1.2 + 3 : deep * 1.6 + 11, t1 = deep * (mild ? 0.95 : r.range(1.08, 1.18)), t2 = deep * (mild ? 0.98 : r.range(1.02, 1.12)), t3 = mild ? deep * 1.12 + 1 : deep * 1.46 + 1;
  // Corners of the sea bed, along u: metres from the raft towards the sloping side.
  const line = [[-37, far * 1.12], [-32.5, far], [-E, far], [-E + 1.5, t2], [-E + 4.1, t2 + 0.35], [-E + (mild ? 5.2 : 6.4), pit - (mild ? 0.6 : 2)], [-7.8, pit], [-6.5, t3], [-5.1, t3 - 0.3], [-4.7, t1 + 0.4], [-2.3, t1], [-1.1, shelf], [4, shelf], [6.8, deep], ...(shore ? [[14, deep], [22, deep * 0.62], [29, low], [37, 1.6]] : [[20, deep], [24, low], [31, low], [37, low * 1.1]])];
  const bare = x => { const u = x * side; let i = 0; while (i < line.length - 2 && u > line[i + 1][0]) i++; const [u0, y0] = line[i], [u1, y1] = line[i + 1]; return lerp(y0, y1, clamp((u - u0) / (u1 - u0), 0, 1)) + rough(x) * (Math.abs(y1 - y0) < (u1 - u0) * 0.7 ? 1 : 0.35); };
  const built = [], add = (make, u) => built.push(make(u * side, bare(u * side), r.chance(0.5) ? 1 : -1));
  const bare0 = kind === 'shoal' || kind === 'island', first = kind === 'wreck' ? ship : kind === 'town' ? house : n % 2 ? house : ship, second = kind ? first : n % 2 ? ship : house;
  if (!bare0) { add(first, 14.2); if (n >= 1 || kind === 'town') add(second, -E - r.range(7.4, 8.4)); if (n >= 3) add(house, 26); }
  const bed = [], STEP = 0.5, N = Math.round((HALF + 2) * 2 / STEP);
  for (let i = 0; i <= N; i++) {
    const x = -HALF - 2 + i * STEP; let y = bare(x);
    for (const b of built) { const reach = b.kind === 'ship' ? 6.4 : 3.8, d = Math.abs(x - b.x) - reach; if (d < 2 && y < pit - 6) y = lerp(b.y, y, ramp(d, 0.7, 2)); }
    bed.push(y);
  }
  const ground = x => { const u = clamp((x + HALF + 2) / STEP, 0, N - 0.001), i = Math.floor(u); return lerp(bed[i], bed[i + 1], u - i); };
  // The terraces of the ravine, where things come to rest.
  const terrace = (a, b) => { const x = side > 0 ? a : -b; return { x, y: ground((a + b) / 2 * side), w: b - a, h: 0.7, rock: true }; };
  const ledges = [terrace(-4.6, -2.4), terrace(-E + 1.6, -E + 4), terrace(-6.4, -5.2)];
  const slabs = built.flatMap(b => b.slabs), things = [], mid = l => l.x + l.w / 2;
  const inside = x => built.some(b => Math.abs(x - b.x) < (b.kind === 'ship' ? 6.6 : 4));
  const SHELVES = [[-0.8, 4.4], [8, 20], [-30, -E - 0.6], [24, 30]];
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
  lay('timber', open(2)); lay('mussels', open(2)); lay('float', open(2)); lay('iron', open(shore ? 2 : 3)); lay('copper', open(shore ? 1 : 3));
  lay('copper', mid(ledges[2]), ledges[2].y); if (n) lay('float', mid(ledges[0]), ledges[0].y);
  // What the place is known for.
  if (T.lay) for (const k of T.lay) lay(k, built.length && r.chance(0.4) ? r.pick(built).x + r.range(-2, 2) : open(r.pick(bare0 ? [0, 1, 2] : [1, 2, 3])));
  // Locked chests: one where you can't miss it, any other in the dark.
  for (let i = 0; i < (T.chest || 0); i++) { const x = built[i]?.x ?? open(3); things.push(thing('chest', x, settle(x, (built[i]?.y ?? ground(x)) - 0.6, ground, slabs) - 0.4, { holds: chestOf(n, r) })); }
  if (T.lay) ; else if (kind === 'shoal') for (const k of ['clay', 'clay', 'sand', 'sand', 'mussels', 'mussels', 'rock']) lay(k, open(Math.floor(r.range(0, 3))));
  if (!T.lay && kind === 'island') for (const k of ['rock', 'rock', 'sand', 'mussels', 'clay']) lay(k, open(Math.floor(r.range(0, 3))));
  if (!T.lay && kind === 'wreck') { for (const k of ['cloth', 'cord', 'rock']) lay(k, open(1)); if (built[0]) { lay('cloth', built[0].x + 1); lay('cord', built[0].x - 1.4); } }
  if (!T.lay && kind === 'town') { for (const k of ['float', 'clay', 'cloth']) lay(k, open(2)); for (const b of built) { lay('cloth', b.x + 0.6); lay('float', b.x - 0.7); } }
  // Food that swims, drifters that sting, and a hunter that comes to a bright light.
  const fish = []; for (let i = 0; i < 5; i++) { const x = r.range(-22, 22); fish.push(thing('fish', x, r.range(0.4, 0.85) * Math.min(ground(x), deep), { home: x, dir: r.chance(0.5) ? 1 : -1, scare: 0 })); }
  const jellies = []; for (let i = 0; i < 2 + Math.min(n * 2, 8) + (T.sting || 0); i++) { const x = r.range(-24, 24); jellies.push({ x: Math.abs(x) < 5 ? x + 8 : x, y: r.range(0.3, 0.8) * Math.min(ground(x), deep), beat: r.range(0, 6), sting: 0 }); }
  const hunters = []; for (let i = 0; i < (bare0 && n < 3 ? 0 : 1 + (n > 3 ? 1 : 0) + (T.hunt || 0)); i++) { const x = i > 1 ? (built[0]?.x ?? 12 * side) : i ? 24 * side : -7.4 * side; hunters.push({ x, y: deep * 1.15, vx: 0, vy: 0, homeX: x, homeY: deep * 1.15, turn: r.range(0, 6), mood: 0, full: 0 }); }
  // Glowing things: some drift, some grow on rock.
  const glows = [], glow = (x, y, grows) => glows.push({ x, y, grows, beat: r.range(0, 6), taken: false });
  for (const l of ledges.slice(0, 2)) glow(mid(l) + 0.6, l.y - 0.3, true); glow(open(3), 0, true); glow(open(2), 0, true); for (const g of glows) if (!g.y) g.y = ground(g.x) - 0.3;
  for (let i = 0; i < 3 + Math.min(n, 4); i++) { const x = r.range(-26, 26); glow(x, r.range(0.6, 0.95) * Math.min(ground(x), deep * 1.28) - 0.6, false); }
  // Only to look at: weed, and a shoal of fry that parts around you.
  const weed = []; for (let i = 0; i < 46; i++) { const x = r.range(-30, 30); if (!inside(x) && ground(x) < deep * 1.28 + 3) weed.push({ x, y: ground(x), tall: r.range(0.6, 3.2), lean: r.range(0, 6) }); }
  const fry = [0, 1].map(i => ({ x: r.range(-18, 18), y: deep * (0.3 + 0.25 * i), way: r.chance(0.5) ? 1 : -1, all: Array.from({ length: 16 }, () => [r.range(-1.8, 1.8), r.range(-0.8, 0.8), 0, 0]) }));
  const flow = n >= 1 ? { top: deep * 0.35, bottom: deep * 0.6, speed: r.pick([-1, 1]) * (0.5 + Math.min(n, 5) * 0.09) } : null;
  return { seed, n, kind, trait, deep, side, shore, pit, gone: mild ? pit + 9 : pit - 3.5, built, ledges, slabs, bed, step: STEP, ground, things, fish, jellies, hunters, glows, weed, fry, flow };
}

/** The first solid thing below a point. */
export function settle(x, y, ground, slabs) {
  let best = ground(x);
  for (const s of slabs) if (x > s.x && x < s.x + s.w && s.y >= y - 0.05 && s.y < best) best = s.y;
  return best;
}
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
