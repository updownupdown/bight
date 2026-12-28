// An island as land you walk over in every direction, and nothing but its data: squares of one metre, each with a height.
// x runs to the lower right of the screen, y to the lower left, so the land climbs away from you and its cliffs face you. Heights are metres above the sea.
// How each kind of island lies is in lands.js. Here is what they share: ground, cliffs, climbs, ways, and what is saved.
//
// cell(i, j):  { h, kind } or null for the sea. kind: sand, grass, wood, rock, clay, water.
// corners(i, j): the four heights a square is drawn with, h00 h10 h11 h01. Gentle steps are smoothed, cliffs stay sharp. ground(x, y): the same under your feet.
// climbs:      { kind: vine | rope, x, y, z: the foot. tx, ty, tz: the top. dx, dy: which way the wall is }.
// walls:       { x0, y0, x1, y1, z, h }, along the edges of squares.   solids: { x, y, r }, what you walk round.
// spots, things: as on every island: what you can work at, and what lies about.   props: { kind: camp | ribs | palm..., x, y, turn }, only to look at.
import { clamp, seeded } from './util.js';
import { thing } from './site.js';
import { THINGS } from './things.js';
import { LANDS } from './lands.js';

/** Goes up when islands are laid out anew. */
export const LAID = 5, STEPUP = 0.45, HOP = 1.5, DROP = 1.7, PACE = 3.2, CLIMB = 2.4, SIZE = 52, OFF = 9;
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]], key = (i, j) => i * 1000 + j;
/** Along the shore, to the right of the screen, and out of the screen towards you. */
export const across = (x, y) => (x - y) / 2, toYou = (x, y) => (x + y) / 2;

export function makeLand(seed, n = 0, trait = 'green') {
  const r = Object.assign(seeded(seed * 9181 + 57), { int(a, b) { return a + Math.floor(this.next() * (b - a + 1) * 0.99999); } }), cells = new Map(), climbs = [], walls = [], solids = [], spots = [], things = [], plants = [], props = [], f = Array.from({ length: 6 }, () => [r.range(0.35, 0.8), r.range(0, 6.28)]), flip = r.pick([-1, 1]), bays = [2, 3, 5].map(n => [n, r.range(0.04, 0.115) / Math.sqrt(n / 2), r.range(0, 6.28)]), wob = (a, k) => Math.sin(a * f[k][0] + f[k][1]) + 0.5 * Math.sin(a * f[k][0] * 2.3 + f[k][1] * 2);
  const put = (i, j, h, kind) => cells.set(key(i, j), { i, j, h: Math.round(h * 20) / 20, kind }), cell = (i, j) => cells.get(key(i, j)) || null, at = (x, y) => cell(Math.floor(x), Math.floor(y));
  const V = c => flip * across(c.i + 0.5, c.j + 0.5), U = c => toYou(c.i + 0.5, c.j + 0.5) - OFF, all = ok => [...cells.values()].filter(ok), wall = (x0, y0, x1, y1, z, h) => walls.push({ x0, y0, x1, y1, z, h });
  /** Calls lie(u, v, rim) for every square of a rounded island, wide by deep, with a wavy shore. rim runs from 0 in the middle to 1 at the sea. It answers [height, kind], or nothing for the sea. Half of the islands are mirrored. */
  const shape = (wide, deep, lie, wavy = 0.035) => { for (let i = 0; i < SIZE; i++) for (let j = 0; j < SIZE; j++) { const u = toYou(i + 0.5, j + 0.5) - OFF, v = flip * across(i + 0.5, j + 0.5), a = Math.atan2(v / wide, (u - 16) / deep), rim = Math.hypot(v / wide, (u - 16) / deep) * bays.reduce((s, [n, k, p]) => s + k * Math.cos(n * a + p), 1.03) + wavy * wob(a * 4, 0), q = rim > 1 ? null : lie(u, v, rim); if (q) put(i, j, ...q); } };
  const K = { r, n, mid: 16 + OFF, wob, put, cell, at, cells, all, V, U, shape, wall, walls, solids, props, climbs }, L0 = LANDS[trait](K);
  // ---- ways up the cliffs, where the wall faces you
  const roomy = new Set(), seen = new Set(); for (const c of cells.values()) if (!seen.has(c)) { const patch = [c]; seen.add(c); for (const q of patch) for (const [a, b] of SIDES) { const o = cell(q.i + a, q.j + b); if (o && !seen.has(o) && Math.abs(o.h - q.h) < HOP - 0.1) { seen.add(o); patch.push(o); } } if (patch.length > 24) for (const q of patch) roomy.add(q); }   // so that no way up ends on a scrap of land
  const face = K.face = (lo, hi0, okTop, okFoot, want, kind = 'vine') => { let best = null, bs = 1e9; for (const c of cells.values()) for (const [dx, dy] of [[-1, 0], [0, -1]]) { const t = cell(c.i + dx, c.j + dy); if (!t || t.h - c.h < lo || t.h - c.h > hi0 || !roomy.has(t) || !roomy.has(c) || !okTop(t) || !okFoot(c)) continue; const open = (q, z) => SIDES.filter(([a, b]) => { const o = cell(q.i + a, q.j + b); return o && Math.abs(o.h - z) < 0.4; }).length; if (open(c, c.h) < 2 || open(t, t.h) < 2) continue; const s = Math.abs(V(c) - want) + r.next() * 0.8 + (open(c, c.h) < 3 ? 1 : 0); if (s < bs) { bs = s; best = { kind, x: c.i + 0.5 - dx * -0.22, y: c.j + 0.5 - dy * -0.22, z: c.h, tx: t.i + 0.5, ty: t.j + 0.5, tz: t.h, dx, dy }; } } if (best) climbs.push(best); return best; };
  L0.climbs?.();
  // ---- the ground as it is drawn and walked
  const corners = (i, j) => { const c = cell(i, j); if (!c) return null; if (c.at) return c.at; return (c.at = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => { let s = 0, k = 0; for (const [p, q] of [[a - 1, b - 1], [a, b - 1], [a, b], [a - 1, b]]) { const o = cell(i + p, j + q); if (o ? Math.abs(o.h - c.h) < 0.6 : c.h < 0.6) { s += o ? o.h : -0.2; k++; } } return s / k; })); };
  const ground = (x, y) => { const i = Math.floor(x), j = Math.floor(y), q = corners(i, j); if (!q) return null; const u = x - i, v = y - j; return q[0] * (1 - u) * (1 - v) + q[1] * u * (1 - v) + q[2] * u * v + q[3] * (1 - u) * v; };
  const barred = (x0, y0, x1, y1) => walls.some(w => (w.x0 === w.x1 ? (x0 - w.x0) * (x1 - w.x0) < 0 && (y0 + y1) / 2 > w.y0 && (y0 + y1) / 2 < w.y1 : (y0 - w.y0) * (y1 - w.y0) < 0 && (x0 + x1) / 2 > w.x0 && (x0 + x1) / 2 < w.x1));
  // ---- ways: from a square to those you can get to, and how many seconds it takes
  const ways = c => { const out = []; for (const [a, b] of [...SIDES, [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const o = cell(c.i + a, c.j + b); if (!o || o.h < 0) continue; const d = o.h - c.h, slant = a && b; if (slant) { const p = cell(c.i + a, c.j), q = cell(c.i, c.j + b); if (Math.abs(d) > 0.3 || !p || !q || Math.abs(p.h - c.h) > 0.3 || Math.abs(q.h - c.h) > 0.3 || blocked(p) || blocked(q) || walls.some(w => Math.hypot(clamp(c.i + 0.5 + a / 2, w.x0, w.x1) - c.i - 0.5 - a / 2, clamp(c.j + 0.5 + b / 2, w.y0, w.y1) - c.j - 0.5 - b / 2) < 0.4)) continue; } if (blocked(o) || barred(c.i + 0.5, c.j + 0.5, o.i + 0.5, o.j + 0.5)) continue; if (Math.abs(d) <= STEPUP - 0.05) out.push({ to: o, cost: (slant ? 1.42 : 1) / PACE }); else if (d > 0 ? d < HOP - 0.05 : d > -DROP + 0.05) out.push({ to: o, cost: 1 / PACE + 0.45, hop: true }); } for (const q of climbs) { const lo = at(q.x, q.y), hi1 = at(q.tx, q.ty), long = 0.5 + (q.tz - q.z) / CLIMB; if (c === lo) out.push({ to: hi1, cost: long, climb: q, up: true }); if (c === hi1) out.push({ to: lo, cost: long, climb: q, up: false }); } return out; };
  const blocked = c => solids.some(s => !s.gone && Math.floor(s.x) === c.i && Math.floor(s.y) === c.j && s.r > 0.3);
  /** Seconds from everywhere to one square, and the way there. */
  const flow = goal => { const far = new Map([[goal, 0]]), next = new Map(), open = [[0, goal]]; while (open.length) { let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i; const [d, c] = open.splice(m, 1)[0]; if (d > far.get(c)) continue; for (const w of back(c)) { const e = d + w.cost; if (e < (far.get(w.from) ?? 1e9) - 1e-9) { far.set(w.from, e); next.set(w.from, w); open.push([e, w.from]); } } } return { far, next }; };
  let into = null; const back = c => { if (!into) { into = new Map(); for (const o of cells.values()) if (o.h >= 0) for (const w of ways(o)) { if (!into.has(w.to)) into.set(w.to, []); into.get(w.to).push({ ...w, from: o }); } } return into.get(c) || []; };
  // Where the raft lies: at the beach, straight before you.
  let berth = null; for (const c of cells.values()) if (c.h < 0.6 && Math.abs(across(c.i + 0.5, c.j + 0.5)) < 4 && (!berth || toYou(c.i, c.j) > toYou(berth.i, berth.j))) berth = c;
  const L = { land: true, seed, trait, cells, cell, at, corners, ground, climbs, walls, solids, spots, things, plants, birds: [], props, raft: { x: berth.i + 0.5, y: berth.j + 0.5 }, top: null, ways, flow, barred, again: () => { into = null; L.home = flow(berth); }, home: null };
  // ---- what grows, stands and lies there. Only where you can get to.
  L.home = flow(berth); const open = kind => [...cells.values()].filter(c => kind(c) && L.home.far.has(c) && !climbs.some(q => Math.hypot(q.x - c.i - 0.5, q.y - c.j - 0.5) < 1.3 || Math.hypot(q.tx - c.i - 0.5, q.ty - c.j - 0.5) < 1.3) && Math.max(...corners(c.i, c.j)) - Math.min(...corners(c.i, c.j)) < 0.35 && corners(c.i, c.j).reduce((a, b) => a + b) > 0.2);
  const taken = [[L.raft.x, L.raft.y]], find = (kind, apart = 1.6) => { const all = typeof kind === 'function' ? open(kind) : kind; let best = null, bs = -1; for (let k = 0; k < 40 && all.length; k++) { const c = all[r.int(0, all.length - 1)], x = c.i + r.range(0.3, 0.7), y = c.j + r.range(0.3, 0.7), d = Math.min(9, ...taken.map(t => Math.hypot(t[0] - x, t[1] - y))); if (d > bs && ground(x, y) > 0.03) { bs = d; best = [x, y]; if (d > apart * 1.6) break; } } if (bs < 1) return null; taken.push(best); return best; };
  const lay = (kind, where, more = {}) => { if (where) things.push(thing(kind, where[0], where[1], { pin: 0, ...more })); }, spot = (kind, where, left) => { if (!where) return; spots.push({ id: spots.length, kind, x: where[0], y: where[1], left }); if (kind === 'tree') solids.push({ x: where[0], y: where[1], r: 0.26, tree: spots.length - 1 }); };
  /** The highest place there is, to look out from. */
  const peak = ok => { const c = open(ok).sort((a, b) => b.h - a.h)[0]; if (!c) return; const p = [c.i + 0.5, c.j + 0.5]; taken.push(p); spot('look', p, 1); L.top = spots.at(-1); };
  Object.assign(K, { L, lay, spot, find, peak, taken }); L0.fill();
  /** What a saved voyage says is left, and what lies about by now. */
  L.restore = was => { spots.forEach((q, i) => { if (was.spots[i] != null) q.left = was.spots[i] < 0 ? Infinity : was.spots[i]; }); for (const s of solids) if (s.tree != null && !spots[s.tree].left) s.gone = true; L.things = was.things.map(([k, x, y, holds]) => thing(k, x, y, { pin: k === 'chest' ? THINGS.chest.pin : 0, ...(holds ? { holds } : {}) })); L.again(); };
  /** The sea lays something new on the beach, unless enough lies there already. */
  L.wash = luck => { const low = c => c.h < 0.8 && (c.kind === 'sand' || c.kind === 'rock'), free = open(low); if (!free.length || L.things.filter(t => low(at(t.x, t.y) || {})).length >= 4) return; const c = luck.pick(free); L.things.push(thing(luck.pick(['timber', 'timber', 'plastic', 'cord', 'cloth', 'float']), c.i + 0.5, c.j + 0.5, { pin: 0 })); };
  // Only to look at.
  const dry = all(c => c.kind !== 'water'), GROWS = { grass: ['grass', 'grass', 'fern', 'bush', 'flower'], wood: ['grass', 'fern', 'fern', 'bush'], ...L0.grows }; for (let i = 0; i < (L0.lush ?? 240); i++) { const c = dry[r.int(0, dry.length - 1)], x = c.i + r.next(), y = c.j + r.next(); if (spots.some(s => Math.hypot(s.x - x, s.y - y) < 0.7) || climbs.some(q => Math.hypot(q.x - x, q.y - y) < 0.6)) continue; plants.push({ kind: r.pick(GROWS[c.kind] || ['grass', 'stone']), x, y, tall: r.range(0.25, 0.8), lean: r.range(0, 6.3) }); }
  for (let i = 0; i < (L0.birds ?? 5); i++) { const w = find(c => c.h > 1, 2); if (w) { taken.pop(); L.birds.push({ x: w[0], y: w[1], up: 0, vx: 0, vy: 0, wait: r.range(0, 5), side: 1 }); } } return L0.needs?.some(k => ![...spots, ...things].some(q => q.kind === k)) ? makeLand(seed + 100003, n, trait) : L;
}
