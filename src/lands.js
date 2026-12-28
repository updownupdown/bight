// How each kind of island lies. Every one gets the same tools (see land.js) and answers what is particular to it:
// climbs(): ways up the cliffs, once the ground is there.   fill(): what stands and lies there, once it is known where you can get to.   grows, lush, birds: only to look at.
//
// u runs towards you, from 0 at the back to 32, v across from -13 to 13. The raft lies in front, so land is low where u is large.
import { clamp } from './util.js';
import { thing } from './site.js';
import { chestOf } from './places.js';

const locked = (K, where) => K.lay('chest', where, { pin: thing('chest', 0, 0).pin, holds: chestOf(K.n + 1, K.r) }), is = (...kinds) => c => kinds.includes(c.kind);
/** What is left of a wall, along a row of squares. */
const ruin = (K, c, z) => { const { r } = K, x = c.i, y = c.j; K.wall(x, y, x + 2, y, z, 1.5); K.wall(x + 2, y, x + 3, y, z, 0.6); K.wall(x, y, x, y + 1, z, 2); K.wall(x, y + 1, x, y + 2 + r.int(0, 1), z, 0.8); };

export const LANDS = {
  /** A beach, a meadow, a wood on its cliff, a rocky top behind, and to the right a bank of clay over a cove. */
  green(K) {
    const { r, wob } = K, WOOD = 1.9 + r.range(3.3, 4), TOP = WOOD + 1.25 + r.range(3.2, 3.9), side = 4.8 + r.range(0, 1);
    K.shape(12.8, 13, (u, v, rim) => {
      const cliff = 17.4 + 0.7 * wob(v, 1), ledge = 13 + 0.6 * wob(v, 2), crag = 8.6 + 0.6 * wob(v, 3), east = side + 1.9 + 0.4 * wob(u, 4), bank = 17.2 + 0.5 * wob(v, 5), low = clamp(0.1 + (1 - rim) * 4.4, 0.1, 1.15);
      if (v > east && u > 9.5) return u < bank ? [2.9 + (bank - u) * 0.05, 'clay'] : [low, 'sand']; if (u > cliff && v > side) return [3.9 + (cliff - u) * 0.06 + 0.2 * wob(u, 2), 'rock']; if (u > cliff + 6) return [low, 'sand']; if (u > cliff) return [1.2 + (cliff + 6 - u) * 0.12, 'grass'];
      if (u > ledge) return [WOOD + (cliff - u) * 0.05, 'wood']; return u > crag ? [WOOD + 1.25 + (ledge - u) * 0.05, 'wood'] : [TOP + (crag - u) * 0.14, 'rock'];
    });
    const { V } = K, top = c => c.kind === 'rock' && c.h > TOP - 0.1, camp = K.all(c => c.kind === 'wood' && c.h < WOOD + 0.6 && V(c) < -2.5 && V(c) > -9.5 && K.U(c) > 14 && K.U(c) < 17).sort((a, b) => a.j - b.j), wall = K.n > 0 && r.chance(0.35) && camp.length ? r.pick(camp) : null; if (wall) ruin(K, wall, wall.h);
    return { needs: ['clay', 'sand', 'chest', 'look', 'tools', 'spring', 'iron'],
      climbs() { K.face(2.4, 5, is('wood'), c => c.kind === 'grass' && V(c) > -7 && V(c) < 4, r.range(-4, 1)); K.face(2.2, 5.5, top, is('wood'), r.range(0, 3)); K.face(1.4, 6.5, is('wood'), is('clay'), 20) || K.face(1.4, 6.5, is('wood', 'rock'), is('clay'), 8); K.face(1.2, 4, is('clay'), c => c.kind === 'sand' && V(c) > side, 10); },
      fill() {
        const { lay, spot, find } = K, beach = c => c.kind === 'sand' && V(c) < side, cove = c => c.kind === 'sand' && V(c) > side, wood = is('wood'), meadow = is('grass'); K.peak(top);
        for (const k of ['timber', r.pick(['plastic', 'cord'])]) lay(k, find(beach)); spot('sand', find(beach, 2), 2); spot('spring', find(c => meadow(c) && K.U(c) < 21, 2), Infinity); lay('rock', find(meadow)); spot('tree', find(meadow, 2.4), 1); const at = find(camp.length ? camp.filter(c => K.L.home.far.has(c)) : wood, 1); if (at) { spot('tools', at, 1); K.props.push({ kind: 'camp', x: at[0], y: at[1], turn: r.range(0, 6.28) }); lay('iron', find(c => wood(c) && Math.hypot(c.i - at[0], c.j - at[1]) < 3, 0.8)); }
        for (let i = 0; i < 9; i++) spot('tree', find(wood, 1.7), 1); for (let i = 0; i < 2; i++) spot('clay', find(is('clay'), 1.8), 2); lay('rock', find(top)); lay(r.pick(['copper', 'pewter']), find(top, 2)); for (const k of ['float', 'cloth', 'barrel', r.pick(['cord', 'plastic'])]) lay(k, find(cove, 1.2)); spot('sand', find(cove, 1.6), 2); locked(K, find(cove, 1.8)); lay(r.pick(['copper', 'cloth']), find(wood, 2));
      },
    };
  },

  /** A stack of bare rock: shelf over shelf, a rope somebody left, and birds. */
  rocky(K) {
    const { r, wob, V, U } = K, A = 0.35, B = A + 1.2, C = B + 1.25, D = C + r.range(3, 3.8), E = D + 1.3, F = E + r.range(2.6, 3.4), lean = r.pick([-1, 1]);
    K.shape(10.6, 12.6, (u, v, rim) => { const s = u + lean * v * 0.22, w = 0.7 * wob(v, 1), low = clamp(0.06 + (1 - rim) * 2.2, 0.06, A); if (s > 24 + w) return [low, r.chance(0.12) ? 'sand' : 'rock']; if (rim > 0.9 && s > 15) return [low, 'rock']; if (s > 20.5 + 0.6 * wob(v, 2)) return [B, 'rock']; if (s > 16.5 + 0.7 * wob(v, 3)) return [C + (20 - s) * 0.04, 'rock']; if (s > 12.4 + 0.6 * wob(v, 4)) return [D, 'rock']; return s > 8.6 + 0.5 * wob(v, 5) ? [E + (12 - s) * 0.05, 'rock'] : [F + (8 - s) * 0.1, 'rock']; }, 0.05);
    for (let k = r.int(1, 3); k--;) { const a = r.range(0, 6.28), o = Math.round(K.mid + 13.5 * (Math.cos(a) + Math.sin(a) * 0.8)), q = Math.round(K.mid + 13.5 * (Math.cos(a) - Math.sin(a) * 0.8)), h = r.range(0.8, 4); if (Math.cos(a) < 0.3) for (const [x, y, z] of [[0, 0, 0], [1, 0, 0.3], [0, 1, 0.5], [1, 1, h * 0.6], [2, 0, h * 0.7]]) if (!K.cell(o + x, q + y)) K.put(o + x, q + y, h - z, 'rock'); }   // stacks in the sea
    const high = z => c => Math.abs(c.h - z) < 0.75;
    return { needs: ['rock', 'look', 'iron'], lush: 130, birds: 11, grows: { rock: ['grass', 'grass', 'bush', 'stone', 'stone'], sand: ['stone'] },
      climbs() { K.face(2.2, 5, high(D), high(C), r.range(-3, 3), 'rope'); K.face(1.9, 4.6, c => c.h > F - 0.2, high(E), r.range(-2, 2), 'rope'); },
      fill() {
        const { lay, spot, find } = K, shore = c => c.h < 0.5; K.peak(c => c.h > F - 0.2); for (let i = 0; i < 3; i++) lay('mussels', find(shore, 1.8)); lay('timber', find(shore, 2)); lay('cord', find(shore, 2)); for (const z of [C, D, E]) spot('tree', find(high(z), 2.6), 1); for (const q of K.L.spots) if (q.kind === 'tree') q.bare = true; for (const z of [B, C, D]) spot('rock', find(high(z), 2), 2); lay('rock', find(high(C), 2)); lay('bone', find(high(D), 2)); lay('bone', find(high(E), 1.6)); lay(r.pick(['copper', 'float']), find(high(E), 2)); if (K.n > 0 && r.chance(0.6)) locked(K, find(high(E), 2.5)); lay('iron', find(c => c.h > F - 0.2, 1.4));
      },
    };
  },

  /** Red terraces, worn down on both sides of a gully with a stream in it. */
  clay(K) {
    const { r, wob, V, U } = K, mid = r.range(-2.5, 2.5), Z = [1.35, 2.7, 4.05, 5.3];
    K.shape(12.6, 12.2, (u, v, rim) => {
      const bed = mid + 1.6 * Math.sin(u * 0.33 + wob(1, 1)), d = Math.abs(v - bed), low = clamp(0.1 + (1 - rim) * 3.6, 0.1, 0.95), run = clamp(0.12 + (24.5 - u) * 0.1, 0.12, 2.2); if (u > 24.2 + 0.6 * wob(v, 1)) return d < 0.9 && rim < 0.93 ? [0.1, 'water'] : [low, 'sand']; if (u > 6.5 && d < 0.75) return [run, 'water']; if (u > 6 && d < 2.1 + 0.3 * wob(u, 2)) return [run + 0.12, 'clay'];
      if (rim > 0.93) return [low, 'sand']; const back = (24.6 - u) / 4.4 + (d - 2) * 0.12 + 0.16 * wob(v, 3), s = clamp(Math.floor(back), 0, 3); return [Z[s] + 0.05 * wob(u, 4), s > 1 && (back % 1 > 0.35 || s === 3) ? 'grass' : 'clay'];
    });
    return { needs: ['clay', 'spring', 'tree'], lush: 150, grows: { clay: ['stone', 'grass', 'grass'] },
      climbs() { K.face(1.6, 3.6, c => c.h > Z[2] - 0.3, c => c.kind === 'clay' && c.h < 2.6, mid - 3); K.face(1.6, 3.6, c => c.h > Z[2] - 0.3, c => c.kind === 'clay' && c.h < 2.6, mid + 3); },
      fill() {
        const { lay, spot, find } = K, beach = is('sand'), bank = c => c.kind === 'clay' && c.h > 1, top = c => c.kind === 'grass'; K.peak(c => c.h > Z[3] - 0.4); const bed = K.all(c => c.kind === 'water' && K.L.home.far.has(c)).sort((a, b) => U(a) - U(b)); if (bed[0]) spot('spring', find(bed.slice(0, 4), 0), Infinity);
        for (let i = 0; i < 6; i++) spot('clay', find(bank, 2.4), 2); spot('sand', find(beach, 2.4), 2); lay('timber', find(beach, 2)); lay(r.pick(['plastic', 'cloth']), find(beach, 2)); lay('mussels', find(beach, 2)); for (let i = 0; i < 4; i++) spot('tree', find(top, 2.2), 1); lay('rock', find(c => c.kind === 'clay' && c.h < 1.2, 2)); lay('bone', find(top, 2)); lay('copper', find(c => c.h > Z[3] - 0.4, 2)); if (K.n > 0 && r.chance(0.5)) locked(K, find(top, 2.5));
      },
    };
  },

  /** Long low dunes round a lagoon, palms, and the ribs of a ship that got no further. */
  sandy(K) {
    const { r, wob, V, U } = K, way = r.pick([-1, 1]), lx = r.range(-1, 1), ly = 14.5;
    K.shape(13.2, 12.4, (u, v, rim) => { const pool = Math.hypot((v - lx) / 4.6, (u - ly) / 3.7) + 0.05 * wob(v + u, 1), mouth = Math.abs(u - ly - 0.6 * wob(v, 2)) < 1.7 && (v - lx) * way > 3; if (pool < 1 || mouth) return null; const dune = 0.75 + 0.45 * Math.sin(u * 0.7 + 0.35 * v + wob(v, 3)) + 0.25 * wob(u - v, 4), h = Math.min(clamp((1 - rim) * 5, 0.08, 9), clamp((pool - 1) * 5, 0.08, 9), 0.35 + dune); return [Math.max(0.08, h), h > 1.25 ? 'grass' : 'sand']; }, 0.05);
    return { needs: ['sand', 'tree', 'look'], lush: 170, birds: 7, grows: { grass: ['grass', 'grass', 'grass', 'bush'], sand: ['grass', 'grass', 'stone'] },
      climbs() {},
      fill() {
        const { lay, spot, find, props, solids } = K, sand = is('sand'), high = c => c.h > 0.9, shore = c => c.h < 0.5; K.peak(() => true); const hull = find(c => sand(c) && c.h > 0.3 && c.h < 0.9 && Math.abs(V(c)) > 4, 3); if (hull) { solids.push({ x: hull[0], y: hull[1], r: 0.7 }); props.push({ kind: r.pick(['ribs', 'ribs', 'hull']), x: hull[0], y: hull[1], turn: r.range(-0.6, 0.6) }); const near = c => Math.hypot(c.i + 0.5 - hull[0], c.j + 0.5 - hull[1]) < 4.5 && Math.hypot(c.i + 0.5 - hull[0], c.j + 0.5 - hull[1]) > 1.8; lay('timber', find(near, 1)); lay('iron', find(near, 1)); lay('cloth', find(near, 1)); if (K.n > 0) locked(K, find(near, 1.4)); }
        for (let i = 0; i < 5; i++) spot('sand', find(c => sand(c) && c.h > 0.3, 2.4), 2); for (let i = 0; i < 7; i++) spot('tree', find(high, 2), 1); for (const q of K.L.spots) if (q.kind === 'tree') q.palm = true; const mast = r.chance(0.5) && find(shore, 3); if (mast) props.push({ kind: 'mast', x: mast[0], y: mast[1], turn: r.range(0, 6.28) }); for (const k of ['float', 'float', 'plastic', 'cord', 'barrel']) lay(k, find(shore, 2)); lay('mussels', find(shore, 2)); lay('mussels', find(shore, 2)); lay('bone', find(sand, 2));
      },
    };
  },
};
