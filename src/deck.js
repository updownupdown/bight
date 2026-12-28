// The raft as a floor you walk on, and nothing but its rules: squares of one metre, the things that stand on them, and you.
// x runs to the lower right of the screen, y to the lower left. Square (i, j) covers i to i+1 by j to j+1. How it looks is somebody else's business.
// It has no floats, no keel and no balance: a big raft is a slow raft, and that is all it costs.
import { clamp } from './util.js';
import { THINGS } from './things.js';
import { makeStore } from './store.js';

/** Half the width and half the depth of everything that can stand on deck. A loose bundle is a pile. */
export const FOOT = { mast: [0.17, 0.17], box: [0.42, 0.28], hearth: [0.47, 0.47], still: [0.42, 0.34], kiln: [0.62, 0.62], solar: [0.55, 0.4], rain: [0.62, 0.55], pole: [0.14, 0.14], bedroll: [0.38, 0.86], pile: [0.3, 0.3] };
export const RUN = 1.65, PACE = 2.4, GIRTH = 0.2, STEP = 0.25, REACH = 0.62, MOST = 40, WIDE = 96, LEAST = 6, SPAN = 14, LASHED = 2 / 3, SLICK = 0.25;   // metres a second, half your width, the grid you find your way on, an arm's length, squares: with and without the outrigger, the fewest, the longest side, and what lashing and a smooth hull add
const FLAT = new Set(['bedroll']), USED = new Set(['box', 'hearth', 'still', 'mast', 'pole', 'bedroll', 'kiln']), NEAR = new Set([...USED, 'rain', 'solar']), SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const key = (i, j) => `${i},${j}`, square = k => k.split(',').map(Number);
export const foot = (kind, turn = 0) => { const f = FOOT[kind] || FOOT.pile; return turn % 2 ? [f[1], f[0]] : f; };

/** A raft of n squares, as round as squares allow: the same for the same n, and each a part of the next. */
export function plan(n) { const all = []; for (let i = -8; i < 8; i++) for (let j = -8; j < 8; j++) { const x = Math.abs(i + 0.5), y = Math.abs(j + 0.5); all.push([Math.max(x, y * 0.92) + (x + y) * 0.06 + (i > 0 ? 0.001 : 0) + (j > 0 ? 0.002 : 0), i, j]); } return new Set(all.sort((a, b) => a[0] - b[0]).slice(0, n).map(([, i, j]) => key(i, j))); }

export function makeDeck(tiles = plan(16)) {
  const r = { iso: true, tiles: new Set(tiles), skin: new Map(), deck: [], under: [], person: { x: 0.1, y: 0.9, face: 1.57, speed: 0, doing: null }, places: 12, roomy: false, most: MOST, arm: 0, load0: 0, t: 0, tilt: 0, low: 0.12, spin: 0, body: 0, near: null, events: [], rev: 0 };
  let ids = 0, way = null, busy = 0, seen = null; const say = (type, more) => r.events.push({ type, ...more }), has = (x, y) => r.tiles.has(key(Math.floor(x), Math.floor(y)));
  r.things = r.deck; r.size = it => { it.n ||= 1; const k = THINGS[it.kind]; it.w = k.w; it.h = k.h; return it; }; r.settle = () => { r.rev++; r.things = r.deck; }; makeStore(r);

  // ---- the squares. What a square was given lies in skin: 'l' lashed down, it carries more; 's' smooth below, it slips through the water.
  r.coats = (i, j) => r.skin.get(key(i, j)) || ''; r.coat = (i, j, f) => { const k = key(i, j), was = r.skin.get(k) || ''; if (!r.tiles.has(k) || was.includes(f)) return false; r.skin.set(k, was + f); r.rev++; return true; };
  /** Squares that don't have it yet. */
  r.bare = f => r.squares().filter(([i, j]) => !r.coats(i, j).includes(f)); const coated = f => { let n = 0; for (const k of r.tiles) if (r.skin.get(k)?.includes(f)) n++; return n; };
  r.squares = () => [...r.tiles].map(square); r.has = has;
  r.box = () => { const T = r.squares(), xs = T.map(t => t[0]), ys = T.map(t => t[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1]; };
  /** How long it is from end to end: what a dive, a throw of the hook and the map go by. */
  Object.defineProperty(r, 'width', { get: () => { if (seen?.rev !== r.rev || seen.n !== r.tiles.size) { const [a, b, c, d] = r.box(); seen = { rev: r.rev, n: r.tiles.size, w: Math.max(c - a, d - b) }; } return seen.w; } });
  /** Open water beside the deck, where another square can go. */
  r.edges = () => { if (r.tiles.size >= r.most) return []; const [a, b, c, d] = r.box(), out = new Set(); for (const [i, j] of r.squares()) for (const [p, q] of SIDES) { const x = i + p, y = j + q; if (!r.tiles.has(key(x, y)) && Math.max(c, x + 1) - Math.min(a, x) <= SPAN && Math.max(d, y + 1) - Math.min(b, y) <= SPAN) out.add(key(x, y)); } return [...out].map(square); };
  r.addTile = (i, j) => { if (!r.edges().some(q => q[0] === i && q[1] === j)) return false; r.tiles.add(key(i, j)); r.rev++; return true; };
  const under = (it, i, j) => { const [a, b] = foot(it.kind, it.turn); return it.x + a > i + 0.01 && it.x - a < i + 0.99 && it.y + b > j + 0.01 && it.y - b < j + 0.99; };
  /** Why squares can't be taken away together, or '' if they can: 'few', 'used' or 'splits'. all: [[i, j], ...]. */
  r.held = all => {
    if (!all.every(([i, j]) => r.tiles.has(key(i, j))) || r.tiles.size - all.length < LEAST) return 'few'; if (r.deck.some(it => all.some(([i, j]) => under(it, i, j)))) return 'used'; const rest = new Set(r.tiles); for (const [i, j] of all) rest.delete(key(i, j)); const first = rest.values().next().value, open = [first], got = new Set(open); while (open.length) { const [a, b] = square(open.pop()); for (const [p, q] of SIDES) { const k = key(a + p, b + q); if (rest.has(k) && !got.has(k)) { got.add(k); open.push(k); } } } if (got.size < rest.size) return 'splits';
    r.tiles = rest; r.rev++; const ok = passable(); r.tiles = new Set([...rest, ...all.map(([i, j]) => key(i, j))]); r.rev++; return ok ? '' : 'used';
  };
  r.dropTiles = all => { if (!all.length || r.held(all)) return false; for (const [i, j] of all) { r.tiles.delete(key(i, j)); r.skin.delete(key(i, j)); } r.rev++; nudge(); return true; };

  // ---- where you can stand
  const gap = (it, x, y) => { const [a, b] = foot(it.kind, it.turn); return Math.hypot(Math.max(0, Math.abs(x - it.x) - a), Math.max(0, Math.abs(y - it.y) - b)); }, G = GIRTH * 0.9, D = G * 0.72;
  const on = (x, y) => has(x - G, y) && has(x + G, y) && has(x, y - G) && has(x, y + G) && has(x - D, y - D) && has(x + D, y - D) && has(x - D, y + D) && has(x + D, y + D);
  const clear = (x, y, list = r.deck, wide = GIRTH) => on(x, y) && !list.some(it => !FLAT.has(it.kind) && gap(it, x, y) < wide);
  /** Every quarter of a metre: which points are free, and which of them hang together. */
  let map = null; function field(list = r.deck) {
    if (list === r.deck && map?.rev === r.rev) return map; const [a, b, c, d] = r.box(), w = (c - a) / STEP, h = (d - b) / STEP, free = new Uint8Array(w * h), part = new Int16Array(w * h).fill(-1), at = n => [a + (n % w + 0.5) * STEP, b + (Math.floor(n / w) + 0.5) * STEP], count = [];
    for (let n = 0; n < free.length; n++) free[n] = clear(...at(n), list, GIRTH - 0.02) ? 1 : 0; for (let n = 0; n < free.length; n++) { if (!free[n] || part[n] >= 0) continue; const id = count.length, open = [n]; part[n] = id; let k = 0; while (open.length) { const m = open.pop(), x = m % w; k++; for (const q of [x > 0 ? m - 1 : -1, x < w - 1 ? m + 1 : -1, m - w, m + w]) if (q >= 0 && q < free.length && free[q] && part[q] < 0) { part[q] = id; open.push(q); } } count.push(k); }
    const M = { rev: r.rev, a, b, w, h, free, part, at, count, main: count.length ? count.indexOf(Math.max(...count)) : -1, find: (x, y) => { const i = Math.floor((x - a) / STEP), j = Math.floor((y - b) / STEP); return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i; } }; if (list === r.deck) map = M; return M;
  }
  /** Whether you can still walk up to everything, and to the water. */
  function passable(list = r.deck) { const M = field(list); if (M.main < 0) return false; const mine = []; for (let n = 0; n < M.free.length; n++) if (M.part[n] === M.main) mine.push(M.at(n)); if (!mine.some(([x, y]) => brink(x, y))) return false; return list.every(it => !USED.has(it.kind) || mine.some(([x, y]) => gap(it, x, y) < REACH - 0.12)); }
  /** The open side next to a place, if the water is within a step. */
  const brink = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let best = null, bd = 0.52; for (const [p, q] of SIDES) if (!r.tiles.has(key(i + p, j + q))) { const d = p > 0 ? i + 1 - x : p < 0 ? x - i : q > 0 ? j + 1 - y : y - j; if (d < bd) { bd = d; best = { kind: 'edge', x: p ? (p > 0 ? i + 1 : i) : x, y: q ? (q > 0 ? j + 1 : j) : y, dx: p, dy: q, d }; } } return best; };
  function nudge() { const p = r.person; if (clear(p.x, p.y)) return; const M = field(); let best = null, bd = 1e9; for (let n = 0; n < M.free.length; n++) if (M.part[n] === M.main) { const [x, y] = M.at(n), d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; best = [x, y]; } } if (best) [p.x, p.y] = best; way = null; }

  // ---- placing things
  const lies = (kind, x, y, turn, skip) => {
    const [a, b] = foot(kind, turn); for (let i = Math.floor(x - a + 0.01); i <= Math.floor(x + a - 0.01); i++) for (let j = Math.floor(y - b + 0.01); j <= Math.floor(y + b - 0.01); j++) if (!r.tiles.has(key(i, j))) return false;
    if (kind === 'pole') { const e = brink(x, y); if (!e || e.d > 0.3) return false; } return !r.deck.some(it => { if (it === skip) return false; const [c, d] = foot(it.kind, it.turn); return Math.abs(it.x - x) < a + c - 0.02 && Math.abs(it.y - y) < b + d - 0.02; });
  };
  /** Whether a thing can stand here: '' if so, or 'taken' or 'blocks' (you could no longer get past). skip: the thing itself, when it only moves. */
  r.fits = (kind, x, y, turn = 0, skip = null) => { if (!lies(kind, x, y, turn, skip)) return 'taken'; return FLAT.has(kind) || passable([...r.deck.filter(it => it !== skip), { kind, x, y, turn }]) ? '' : 'blocks'; };
  /** How far a place is from the outline of a thing. */
  r.gap = gap; const snap = v => Math.round(v / STEP) * STEP; let asked = null;
  /** The nearest place where it can stand, or null. */
  r.nearest = (kind, x, y, turn = 0, skip = null, far = 1.6) => { x = snap(x); y = snap(y); const k = `${kind},${x},${y},${turn},${skip?.id},${r.rev}`; if (asked?.k === k) return asked.at; const all = []; const most = Math.ceil(far / STEP) * STEP; for (let u = -most; u <= most; u += STEP) for (let w = -most; w <= most; w += STEP) all.push([Math.hypot(u, w), x + u, y + w]); all.sort((a, b) => a[0] - b[0]); let at = null, tries = 0; for (const [d, p, q] of all) { if (d > far || tries > 24) break; if (!lies(kind, p, q, turn, skip)) continue; tries++; if (!r.fits(kind, p, q, turn, skip)) { at = { x: p, y: q, turn }; break; } } asked = { k, at }; return at; };
  /** A place for it when nobody says where: along the rim, on the far side, where it hides nothing. */
  r.spot = (kind, near = null) => { const [a, b, c, d] = r.box(), mx = (a + c) / 2, my = (b + d) / 2, all = [], M = r.deck.find(q => q.kind === 'mast'), hid = (x, y) => (M && Math.abs(x - M.x - y + M.y) < 1.3 && M.x - x + M.y - y > -0.2 ? 2.5 : 0); for (const turn of [0, 1]) for (let x = a + STEP; x < c; x += STEP) for (let y = b + STEP; y < d; y += STEP) if (lies(kind, x, y, turn, null)) all.push([near ? Math.hypot(x - near.x, y - near.y) + turn * 0.3 : (x - mx + y - my) * 0.35 - Math.max(Math.abs(x - mx) / (c - a), Math.abs(y - my) / (d - b)) * 5 + turn * 0.2 + hid(x, y), x, y, turn]); all.sort((p, q) => p[0] - q[0]); for (const [, x, y, turn] of all) if (!r.fits(kind, x, y, turn)) return { x, y, turn }; return all.length ? { x: all[0][1], y: all[0][2], turn: all[0][3] } : null; };
  /** Puts something down: at a place given as { x, y, turn }, or wherever there is room. */
  r.put = (it, how, at = null) => {
    if (how === 'widen') { if (!at) { const e = r.edges(), [a, b, c, d] = r.box(); at = e.sort((p, q) => Math.max(Math.abs(p[0] + 0.5 - (a + c) / 2), Math.abs(p[1] + 0.5 - (b + d) / 2)) - Math.max(Math.abs(q[0] + 0.5 - (a + c) / 2), Math.abs(q[1] + 0.5 - (b + d) / 2)))[0]; if (!at) return false; at = { x: at[0], y: at[1] }; } return r.addTile(Math.floor(at.x), Math.floor(at.y)); }
    if (how === 'under') return false; r.size(it); if (it.kind === 'box') { it.goods ||= []; it.no ||= Math.max(0, ...r.boxes().map(b => b.no || 0)) + 1; }
    const most = THINGS[it.kind].bulk, b = !THINGS[it.kind].stays && most && r.deck.find(a => a !== it && a.kind === it.kind && a.n + it.n <= most); if (b && !(at && typeof at === 'object')) { b.n += it.n; r.settle(); return true; }
    const to = at && typeof at === 'object' ? (r.fits(it.kind, at.x, at.y, at.turn || 0) ? null : at) : r.spot(it.kind); if (!to && at && typeof at === 'object') return false; Object.assign(it, { id: ++ids, x: to?.x ?? r.person.x, y: to?.y ?? r.person.y, turn: to?.turn || 0 }); r.deck.push(it); if (it.kind === 'box') r.christen(); r.settle(); nudge(); return true;
  };
  /** Moves something that stands on deck. */
  r.move = (it, at) => { if (!r.deck.includes(it) || !at || r.fits(it.kind, at.x, at.y, at.turn || 0, it)) return false; Object.assign(it, { x: at.x, y: at.y, turn: at.turn || 0 }); r.settle(); nudge(); return true; };
  /** As it was in an older voyage or a saved one: put down there even if it is tight. */
  r.lay = (it, at) => { r.size(it); if (it.kind === 'box') { it.goods ||= []; it.no ||= Math.max(0, ...r.boxes().map(b => b.no || 0)) + 1; } Object.assign(it, { id: ++ids, turn: 0 }, at); r.deck.push(it); if (it.kind === 'box') r.christen(); r.settle(); return it; };
  r.stow = it => { it.n ||= 1; if (!THINGS[it.kind].stays) { while (it.n > 0 && r.pack(it.kind)) it.n--; if (!it.n) { it.packed = true; return it; } const most = THINGS[it.kind].bulk || 1, b = r.deck.find(a => a.kind === it.kind && (a.n || 1) < most); if (b) { const q = Math.min(most - b.n, it.n); b.n += q; it.n -= q; r.settle(); if (!it.n) return b; } while (it.n > most) { r.put({ ...it, n: most }, 'deck'); it.n -= most; } } r.put(it, 'deck'); return it; };
  r.room = () => null; r.turned = it => ({ x: it.x, y: it.y, turn: ((it.turn || 0) + 1) % 4 });

  // ---- weight. Only goods count, against the size of the deck.
  const dry = a => THINGS[a.kind].dry * (a.n || 1), loadOf = () => 1.5 + r.load0 + r.deck.reduce((m, a) => m + dry(a) + (a.goods && !r.roomy ? a.goods.reduce((q, b) => q + dry(b), 0) : 0), 0);
  /** A lashed square carries as much as one and two thirds. */
  const bears = () => r.tiles.size + coated('l') * LASHED; r.heavy = () => loadOf() / (bears() * 1.05); r.load = () => ({ m: loadOf(), turn: 0, stiff: 99, rest: 0, low: loadOf() / (r.tiles.size * 1.7) }); r.free = () => 0.4;
  /** How much the size alone slows it: 1 for the raft you set out with. Smooth all over, it is a quarter faster. */
  r.drag = () => Math.max(0.6, 1 - 0.0045 * (r.tiles.size - 16)) * (1 + SLICK * coated('s') / r.tiles.size);

  // ---- walking
  const straight = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08); for (let i = 1; i <= n; i++) if (!clear(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, r.deck, GIRTH - 0.03)) return false; return true; };
  /** Sets out for a place, or for something: { x, y, it, act }. Says whether there is a way. act comes back with the news that you are there. */
  r.walkTo = goal => {
    const p = r.person, M = field(), s = M.find(p.x, p.y); let from = s; if (s < 0 || !M.free[s]) { let bd = 1e9; for (let n = 0; n < M.free.length; n++) if (M.free[n]) { const [x, y] = M.at(n), d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; from = n; } } } if (from < 0) return false;
    const far = new Int32Array(M.free.length).fill(-1), prev = new Int32Array(M.free.length).fill(-1), queue = [from]; far[from] = 0; for (let h = 0; h < queue.length; h++) { const m = queue[h], x = m % M.w; for (const [q, ok] of [[m + 1, x < M.w - 1], [m - 1, x > 0], [m + M.w, true], [m - M.w, true], [m + M.w + 1, x < M.w - 1], [m + M.w - 1, x > 0], [m - M.w + 1, x < M.w - 1], [m - M.w - 1, x > 0]]) if (ok && q >= 0 && q < far.length && M.free[q] && far[q] < 0) { far[q] = far[m] + 1; prev[q] = m; queue.push(q); } }
    const it = goal.it, off = (x, y) => (it && it.kind !== 'edge' ? (FLAT.has(it.kind) ? Math.hypot(x - it.x, y - it.y) : gap(it, x, y)) : Math.hypot(x - goal.x, y - goal.y)); let best = -1, bs = 1e9; for (const n of queue) { const [x, y] = M.at(n), d = off(x, y), score = (it && d < REACH - 0.2 ? 0 : d * 40) + far[n]; if (score < bs) { bs = score; best = n; } } if (best < 0) return false;
    const pts = []; for (let n = best; n >= 0; n = prev[n]) pts.unshift(M.at(n)); const out = []; let a = [p.x, p.y], i = 0; while (i < pts.length) { let k = i; for (let q = pts.length - 1; q > i; q--) if (straight(a, pts[q])) { k = q; break; } out.push(pts[k]); a = pts[k]; i = k + 1; } way = { pts: out, goal }; return true;
  };
  r.going = () => way?.goal || null; r.halt = () => { way = null; };
  /** Something done with your hands for a while, for the picture's sake. */
  r.busy = (doing, long = 1.2) => { r.person.doing = doing; busy = long; };
  const beside = () => { const p = r.person, ahead = [Math.cos(p.face), Math.sin(p.face)]; let best = null, bs = 1e9; for (const it of r.deck) { if (!NEAR.has(it.kind)) continue; const d = gap(it, p.x, p.y); if (d > (FLAT.has(it.kind) ? 0.25 : REACH - 0.05)) continue; const l = Math.hypot(it.x - p.x, it.y - p.y) || 1, s = d + 0.3 * (1 - ((it.x - p.x) * ahead[0] + (it.y - p.y) * ahead[1]) / l) + (it.kind === 'bedroll' ? 0.35 : 0); if (s < bs) { bs = s; best = it; } } const e = brink(p.x, p.y); if (e && e.d + 0.25 + 0.3 * (1 - (e.dx * ahead[0] + e.dy * ahead[1])) < bs) best = e; return best; };
  /** ask.way: [x, y] over the floor, up to 1 long. */
  r.step = (dt, ask = {}) => {
    r.t += dt; for (const it of r.deck) if (it.busy > 0) it.busy -= dt; r.low = 0.12 + 0.02 * Math.sin(r.t * 1.1); const p = r.person, push = ask.way || [0, 0], hard = Math.hypot(...push); if (busy > 0 && (busy -= dt) <= 0) p.doing = null; let vx = 0, vy = 0; if (hard > 0.12) { way = null; const v = PACE * (ask.run ? RUN : 1) * (1 - 0.28 * (r.tired || 0)); vx = push[0] * v; vy = push[1] * v; } else if (way) { const to = way.pts[0]; if (!to) { const goal = way.goal; way = null; const at = goal.it || goal, d = Math.hypot(at.x - p.x, at.y - p.y); if (goal.it?.kind === 'edge') p.face = Math.atan2(goal.it.dy, goal.it.dx); else if (d > 0.1) p.face = Math.atan2(at.y - p.y, at.x - p.x); r.near = goal.it || beside(); p.speed = 0; say('arrived', { goal }); return; } const dx = to[0] - p.x, dy = to[1] - p.y, d = Math.hypot(dx, dy), go = PACE * 1.25; if (d < go * dt + 0.02) { p.x = to[0]; p.y = to[1]; way.pts.shift(); vx = p.vx || 0; vy = p.vy || 0; if (way.pts.length) return; vx = vy = 0; } else { vx = dx / d * go; vy = dy / d * go; } }
    if (vx || vy) { p.doing = null; busy = 0; const x = p.x + vx * dt, y = p.y + vy * dt; const turn = Math.atan2(vy, vx); p.face += Math.atan2(Math.sin(turn - p.face), Math.cos(turn - p.face)) * Math.min(1, dt * 14); const ox = p.x, oy = p.y, free = clear(p.x, p.y); if (!free || clear(x, y)) { if (free || on(x, y)) { p.x = x; p.y = y; } } else if (clear(x, p.y)) p.x = x; else if (clear(p.x, y)) p.y = y; else { for (const s of [0.7, -0.7]) { const c = Math.cos(s), q = Math.sin(s), a = p.x + (vx * c - vy * q) * dt * 0.7, b = p.y + (vx * q + vy * c) * dt * 0.7; if (clear(a, b)) { p.x = a; p.y = b; break; } } } p.speed = Math.hypot(p.x - ox, p.y - oy) / Math.max(dt, 1e-4); } else p.speed = 0;
    p.vx = vx; p.vy = vy; r.near = beside();
  };
  /** The same raft from the side, for the dive: its length, and what stands on it. */
  r.side = () => { const [a, , c] = r.box(), m = (a + c) / 2; return { width: Math.max(4, c - a), tilt: 0, low: 0.15, body: clamp(r.person.x - m, a - m + 0.5, c - m - 0.5), under: [], boxes: r.boxes, deck: r.deck.filter(it => ['box', 'hearth', 'still', 'kiln'].includes(it.kind)).map(it => ({ ...it, x: it.x - m, y: 0, w: THINGS[it.kind].w, h: THINGS[it.kind].h })) }; };
  return r;
}

/** The first raft: mast, chest, a bed and a pole, with room to walk between them. On a bigger one, as near to that as they fit. */
export const FIRST = [['mast', 0, -1, 0], ['box', -1.5, 0, 1], ['bedroll', 1.25, -0.5, 0], ['pole', -1.75, 1.5, 0]];
export function settle(r, kinds = FIRST.map(f => f[0])) { for (const [kind, x, y, turn] of FIRST) if (kinds.includes(kind)) r.put({ kind, n: 1 }, 'deck', r.nearest(kind, x, y, turn, null, 5)); return r; }
/** What each piece hung under the old raft was made of: it all comes back. */
const BACK = { barrel: { barrel: 1, cord: 1 }, float: { float: 1, cord: 1 }, bundle: { plastic: 6, cord: 1 }, iron: { iron: 1, cord: 1 } };
/** A raft from the days when it was seen from the side: a deck to match its length, the same chests and stoves, and its floats and keels as finds. own: the steps already made. */
export function fromSide(old, own = () => false) {
  const sections = Math.max(0, Math.round((old.width - 5.8) / 0.8)), r = makeDeck(plan(16 + sections * 2)); r.most = own('outrigger') ? WIDE : MOST; settle(r, ['mast', 'bedroll', 'pole']);
  for (const it of old.boxes()) r.put({ kind: 'box', n: 1, goods: it.goods, no: it.no, name: it.name }, 'deck', r.nearest('box', -1.5, 0, 1, null, 9)); for (const it of old.deck) if (it.kind !== 'box' && THINGS[it.kind].stays) r.put({ kind: it.kind, n: 1 }, 'deck');
  for (const it of old.deck) if (!THINGS[it.kind].stays) r.stow({ kind: it.kind, n: it.n || 1 }); for (const it of old.under) for (const [kind, n] of Object.entries(BACK[it.kind] || {})) r.stow({ kind, n }); return r;
}
