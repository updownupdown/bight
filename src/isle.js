// One island to walk over, as plain data: its ground, what grows and stands there, and what lies about.
// x is metres from the raft on the beach, y is metres below the sea, so the land is above 0 and its y is negative.
//
// ground(x): the surface you stand on.          floors: boards and stone you can stand on, from x to x + w at y. Over a hatch you walk, and push down to climb through.
// walls:     what you can't walk through.        climbs: vines and ladders, from top to foot. to: which way you step off on top.
// spots:     what you can work at: { id, kind: tree | clay | sand | spring | look | tools, x, y, left }.
// things:    what lies about, to put in the bag. ruin, cellar: rooms, to draw behind you.
import { clamp, lerp, seeded } from './util.js';
import { thing } from './site.js';
import { chestOf } from './places.js';

/** Goes up when islands are laid out anew, so that an old voyage gets a fresh one and nothing hangs in the air. */
export const LAYOUT = 1;
export const STEP = 0.25;
export function makeIsle(seed, n = 0) {
  const r = seeded(seed * 9181 + 57), climbs = [], floors = [], walls = [], spots = [], things = [], plants = []; let x = 0, h = 0.1; const line = [[-14, -3.4], [-3, -1.2], [0, 0.1]];
  const on = (dx, to) => { x += dx; h = to; line.push([x, h]); return x; };
  // The beach where the raft lies, a meadow, and a cliff with a vine down it.
  const beach = [1.5, on(r.range(8, 10), 1.1)], meadow = [beach[1], on(r.range(5, 6), r.range(1.9, 2.3))]; on(r.range(4, 5), h + 0.2); meadow[1] = x;
  const vine = (up, kind = 'vine') => { const foot = h, x0 = x; on(0.5, h + up); climbs.push({ kind, x: x0 - 0.15, top: -h, foot: -foot, to: 1 }); };
  const pool = x - 1.6; vine(r.range(3.6, 4.4)); on(1.2, h);
  // The wood above it, with a ledge in it to pull yourself up.
  const wood = [x, 0]; on(r.range(5, 7), h + 0.4); on(0.3, h + 1.3); on(r.range(6, 8), h + 0.3); wood[1] = x;
  // A stone house, half fallen in, with a cellar under it.
  const hx = on(1.5, h), hw = 8.4, base = h, deep = base - 3.1, cx = hx + 2.6, cw = 5; line.push([cx, base], [cx + 0.02, deep], [cx + cw - 0.02, deep], [cx + cw, base]); x = hx + hw; line.push([x, base]);
  const hole = cx + (r.chance(0.5) ? 0.9 : cw - 1.7), up = base + 2.9; floors.push({ x: cx - 0.2, y: -base, w: hole - 0.45 - cx + 0.2, kind: 'stone' }, { x: hole - 0.45, y: -base, w: 0.9, kind: 'hatch' }, { x: hole + 0.45, y: -base, w: cx + cw + 0.2 - hole - 0.45, kind: 'stone' }, { x: hx + 3.4, y: -up, w: hw - 3.4, kind: 'boards' });
  climbs.push({ kind: 'ladder', x: hole, top: -base, foot: -deep, to: hole < cx + cw / 2 ? 1 : -1 }, { kind: 'ladder', x: hx + 3.75, top: -up, foot: -base, to: 1 }); walls.push({ x: hx + hw - 0.35, y: -up - 1.6, w: 0.35, h: 1.6, kind: 'stone' });
  const ruin = { x: hx, y: -base, w: hw, h: 6 }, cellar = { x: cx, y: -deep, w: cw, h: 3.1 };
  // The rocky top, with a long view. Then down in steps to a bank of clay and a cove on the far side.
  on(2, h + 0.2); vine(r.range(3.4, 4.2)); on(1.5, h + 0.3); const top = on(r.range(2.5, 3.5), h + 0.5); on(2.5, h - 0.3);
  const down = (fall, flat) => { const top0 = h; on(0.5, h - fall); climbs.push({ kind: 'vine', x: x + 0.12, top: -top0, foot: -h, to: -1 }); on(flat, h - 0.2); return x; };
  const drop = (h - 3.4) / 2, t1 = x + 0.6, bank = [t1, down(drop, r.range(5, 6))]; const t2 = x + 0.6, low = [t2, down(drop, r.range(4, 5))]; on(4, 0.9); const cove = [x, on(r.range(6, 8), 0.1)], end = x - 0.8; on(3, -1.2); on(11, -3.4);
  // Rough ground, except where something was built.
  const waves = [0, 1, 2].map(i => [r.range(0.3, 0.5) * (i + 1), r.range(0, 6.28), 0.13 / (i + 1)]), rough = q => waves.reduce((s, [f, p, a]) => s + a * Math.sin(q * f + p), 0), flat = q => (q > hx - 1 && q < hx + hw + 0.5 ? 0 : 1);
  const x0 = -12, bed = []; for (let q = x0; q <= x + 0.01; q += STEP) { let i = 0; while (i < line.length - 2 && q > line[i + 1][0]) i++; const [a, ha] = line[i], [b, hb] = line[i + 1], steep = Math.abs(hb - ha) > (b - a) * 1.2; bed.push(-(lerp(ha, hb, clamp((q - a) / (b - a || 1), 0, 1)) + (steep ? 0 : rough(q) * flat(q)))); }
  const ground = q => { const u = clamp((q - x0) / STEP, 0, bed.length - 1.001), i = Math.floor(u); return lerp(bed[i], bed[i + 1], u - i); };
  for (const c of climbs) if (c.kind === 'vine') { c.top = ground(c.x + c.to * 0.75); c.foot = ground(c.x - c.to * 0.45); }
  /** Somewhere between a and b, not on top of what is there already. */
  const at = ([a, b]) => { let best = 0, far = -1; for (let i = 0; i < 12 && far < 1.3; i++) { const q = r.range(a + 0.6, b - 0.6), d = Math.min(9, ...things.map(t => Math.abs(t.x - q)), ...spots.map(t => Math.abs(t.x - q))); if (d > far) { far = d; best = q; } } return best; }, lay = (kind, q, y = ground(q)) => things.push(thing(kind, q, y - 0.2, { pin: 0 })), spot = (kind, q, left, y = ground(q)) => spots.push({ id: spots.length, kind, x: q, y, left });
  // What washes up, what grows, and what can be dug.
  for (const k of ['timber', r.pick(['plastic', 'cord'])]) lay(k, at(beach)); spot('sand', at([beach[0] + 2, beach[1]]), 2); spot('spring', pool, Infinity); lay('rock', at(meadow));
  const trees = (area, many) => { const w = (area[1] - area[0] - 1) / many; for (let i = 0; i < many; i++) spot('tree', area[0] + 0.7 + w * (i + r.range(0.25, 0.75)), 1); }; trees(meadow, 1); trees(wood, 3); trees([hx + hw + 0.2, hx + hw + 2.2], 1);
  spot('look', top, 1); for (let i = 0; i < 2; i++) spot('clay', bank[0] + 1.2 + i * 2.2, 2); lay('rock', at(low)); for (const k of ['float', 'cloth', 'barrel', r.pick(['cord', 'plastic'])]) lay(k, at(cove)); spot('sand', at(cove), 2);
  // Under the roof: things people kept.
  spot('tools', hx + hw - 1.3, 1, -up); lay(r.pick(['copper', 'cloth']), hx + 5.6, -up); lay('iron', hx + hw - 1.2, -base); const chest = thing('chest', hole < cx + cw / 2 ? cx + cw - 1.1 : cx + 1.1, -deep - 0.35, { holds: chestOf(n + 1, r) }); things.push(chest); lay(r.pick(['pewter', 'copper']), cx + cw / 2, -deep);
  // Only to look at.
  for (let i = 0; i < 90; i++) { const q = r.range(3, end), y = ground(q); if ((q > hx - 0.6 && q < hx + hw + 0.4) || Math.abs(ground(q + 0.3) - ground(q - 0.3)) > 0.5) continue; const dry = y > -0.9; plants.push({ kind: dry ? 'grass' : r.pick(['grass', 'grass', 'fern', 'bush', 'flower']), x: q, y, tall: r.range(0.25, 0.8), lean: r.range(0, 6.3) }); }
  const birds = Array.from({ length: 5 }, () => ({ x: at([meadow[0], end - 4]), y: 0, up: 0, vx: 0, vy: 0, wait: r.range(0, 5), side: r.chance(0.5) ? 1 : -1 })); for (const b of birds) b.y = ground(b.x);
  return { seed, trait: 'green', ground, bed, x0, step: STEP, end, floors, walls, climbs, spots, things, plants, birds, ruin, cellar, top, height: -Math.min(...bed) };
}
