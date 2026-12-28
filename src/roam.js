// Going about on land seen from above, on foot. A thumb walks you any way; ledges and vines you take by pushing at them. The same button takes, cuts, digs and looks.
// Nothing here can hurt you. The day is what runs out. What the land is made of is in land.js.
import { clamp } from './util.js';
import { THINGS, hasRoom } from './things.js';
import { thing } from './site.js';
import { makeChop, FALLS } from './chop.js';
import { across, CLIMB, DROP, HOP, PACE, STEPUP, topple } from './land.js';
import { GRASP, WORKS } from './walk.js';

const GIVES = { clay: ['clay', 1], sand: ['sand', 1], spring: ['water', 1] }, R = 0.2, ARM = 1.2, RIGHT = [Math.SQRT1_2, -Math.SQRT1_2];   // how wide you are, how far you reach, and what is right on the screen
export function makeRoam(land, { bag = 6, carried = [], bar = false, bronze = false, jar = 1 } = {}) {
  const w = { isle: land, x: land.raft.x, y: land.raft.y - 0.6, z: 0, vx: 0, vy: 0, face: -2.36, speed: 0, doing: null, climb: null, hop: null, held: [...carried], room: bag, near: null, work: null, chop: null, done: null, t: 0, stride: 0, rest: 0, events: [], bar, jar, far: 0, hush: 0 }; w.z = land.ground(w.x, w.y) ?? 0;
  const say = (type, more) => w.events.push({ type, ...more }), load = () => w.held.reduce((n, h) => n + THINGS[h.kind].dry, 0), pace = () => PACE / (1 + 0.045 * load()); let way = null, push = 0;
  Object.defineProperty(w, 'inland', { get: () => (land.below(w.x, w.y) ? 14 : Math.hypot(w.x - land.raft.x, w.y - land.raft.y)) }); Object.defineProperty(w, 'under', { get: () => land.below(w.x, w.y) });
  /** Seconds back to the raft from here. */
  w.back = () => { const s = land.home.far.get(land.at(w.x, w.y)); return (s ?? 0) * (1 + 0.045 * load()); };
  const level = it => land.ground(it.x, it.y) ?? 0;
  function nearest() {
    let best = null, bd = 9; const see = (it, more = 0) => { const d = Math.hypot(it.x - w.x, it.y - w.y); if (d > ARM || Math.abs(level(it) - w.z) > 1 || land.barred(w.x, w.y, it.x, it.y)) return; const q = d + more - 0.25 * ((it.x - w.x) * Math.cos(w.face) + (it.y - w.y) * Math.sin(w.face)) / (d || 1); if (q < bd) { bd = q; best = it; } };
    for (const it of land.things) if (!(it.wait > 0)) see(it); for (const s of land.spots) if (s.left > 0) see(s, 0.3); if (!best && Math.hypot(w.x - land.raft.x, w.y - land.raft.y) < 1.7) best = land.boat ||= { kind: 'raft', x: land.raft.x + 0.8, y: land.raft.y + 0.8 }; return best;
  }
  const full = kind => !hasRoom(w.held, kind, w.room);
  /** What the button would do. */
  w.can = () => { const n = w.near; if (!n) return null; if (n.kind === 'raft') return 'board'; if (n.kind === 'chest') return w.bar ? 'open' : 'locked'; if (n.left !== undefined) return n.kind === 'tree' ? 'cut' : n.kind === 'spring' ? (full('water') ? 'full' : 'fill') : n.kind === 'look' ? 'look' : n.kind === 'tools' ? 'learn' : 'dig'; return full(n.kind) ? 'full' : 'take'; };
  w.act = () => { const n = w.near, can = w.can(); if (!n || w.work || w.chop) return; if (can === 'cut') return stand(n); if (can === 'board') { w.done = 'home'; return; } if (can === 'locked' || can === 'full') return say(can, { it: n }); w.face = Math.atan2(n.y - w.y, n.x - w.x); w.work = { it: n, t: 0, long: (can === 'take' ? GRASP : WORKS[n.kind] || THINGS[n.kind].pin) * (bronze && n.kind === 'clay' ? 0.5 : 1) }; if (can !== 'take') say(can === 'open' ? 'pry' : can === 'dig' ? 'dig' : 'reach', { it: n }); };
  w.letGo = (it = w.held.at(-1)) => { const i = w.held.indexOf(it); if (i < 0) return; w.held.splice(i, 1); const p = clearing(w.x, w.y, 0.45, w.face); Object.assign(it, { x: p[0], y: p[1], loose: false }); land.things.push(it); say('drop', { it }); };
  /** Lays something new down beside you. */
  w.lay = (kind, i = 0) => { const p = clearing(w.x, w.y, 0.55, i * 2.1); land.things.push(thing(kind, p[0], p[1], { pin: 0 })); };
  /** A place at some distance where a thing can lie, starting with one direction. */
  const clearing = (x, y, far, a0 = 0) => { const z = land.ground(x, y); for (let i = 0; i < 9; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.7, p = [x + Math.cos(a) * far, y + Math.sin(a) * far], q = land.ground(...p); if (q != null && Math.abs(q - z) < 0.45 && !land.barred(x, y, ...p)) return p; } return [x, y]; };

  // ---- trees. Left and right are those of the screen, as in the close view of the cut.
  const beside = (tree, side) => [tree.x - RIGHT[0] * side * 0.78, tree.y - RIGHT[1] * side * 0.78];
  function stand(tree) {
    const here = Math.sign(across(tree.x, tree.y) - across(w.x, w.y)) || 1, room = s => { const p = beside(tree, s), z = land.ground(...p); return z != null && Math.abs(z - level(tree)) < 0.6 && !land.barred(...p, tree.x, tree.y); }, ways = [-1, 1].filter(s => s === here || room(s)); way = null;
    if (room(here)) { [w.x, w.y] = beside(tree, here); w.z = land.ground(w.x, w.y); } w.face = Math.atan2(tree.y - w.y, tree.x - w.x); w.speed = 0; w.chop = Object.assign(makeChop({ cut: tree.cut || 0, clean: tree.clean !== false, keen: bronze }), { tree, way: here, ways, picking: ways.length > 1, over: 0, free: false }); say('stand', { it: tree });
  }
  w.pick = side => { const c = w.chop; if (!c?.picking || !c.ways.includes(side)) return; if (side !== c.way) { [w.x, w.y] = beside(c.tree, side); w.z = land.ground(w.x, w.y); } c.way = side; w.face = Math.atan2(c.tree.y - w.y, c.tree.x - w.x); c.picking = false; c.t = 0; say('picked', { it: c.tree }); };
  w.leave = () => { if (w.chop && !w.chop.down) { w.chop = null; w.rest = 0.4; } };
  /** Where the logs of a tree would come to lie. */
  w.logs = (tree, side, n = 3) => { const z = level(tree), out = []; for (const d of [1, 1.9, 2.8]) { const p = [tree.x + RIGHT[0] * side * d, tree.y + RIGHT[1] * side * d], q = land.ground(...p), c = land.at(...p); if (q != null && Math.abs(q - z) < 0.9 && !['floor', 'boards', 'hatch'].includes(c.kind) && land.home.far.has(c)) out.push(p); } while (out.length < n) { const i = out.length; out.push(clearing(tree.x, tree.y, 0.55 + 0.1 * i, i * 2.1)); } return out.slice(0, n); };
  function fell(c) { const all = topple(land, c.tree, c.way); all.forEach((q, i) => { const n = c.clean ? 3 : 2, lie = w.logs(q, c.way, n); q.left = 0; q.falls = { way: c.way, late: i * 0.55 }; for (const s of land.solids) if (s.tree === q.id) s.gone = true; for (const p of lie) land.things.push(thing('timber', p[0], p[1], { pin: 0, n: 1, wait: FALLS + i * 0.55 })); }); land.again(); w.chop = null; w.rest = 0.4; say('falling', { it: c.tree, n: all.length, clean: c.clean }); }
  function finish(it) {
    if (land.things.includes(it)) { land.things.splice(land.things.indexOf(it), 1); if (it.kind !== 'chest') { w.held.push(Object.assign(it, { n: 1, pin: 0 })); return say('take', { it }); } it.holds.forEach((k, i) => { const p = clearing(it.x, it.y, 0.5, i * 2.1); land.things.push(thing(k, p[0], p[1], { pin: 0 })); }); return say('opened', { it }); }
    if (it.left !== Infinity) it.left--; if (it.kind === 'look' || it.kind === 'tools') return say(it.kind === 'look' ? 'looked' : 'tools', { it }); const [kind, n] = GIVES[it.kind]; for (let i = 0; i < n; i++) { const q = thing(kind, it.x, it.y, { pin: 0, n: 1 }); if (!full(kind)) { w.held.push(q); say('take', { it: q }); } else land.things.push(q); }
  }

  // ---- walking
  /** What keeps you from a place: null if nothing does, 'up' or 'down' for a ledge you could take, or 'shut'. */
  function stop(x, y) {
    const z = land.ground(x, y); if (z == null || z < -0.1) return 'shut'; for (const s of land.solids) if (!s.gone && Math.hypot(s.x - x, s.y - y) < R + s.r && Math.hypot(s.x - x, s.y - y) < Math.hypot(s.x - w.x, s.y - w.y)) return 'shut';
    for (const q of land.walls) { if (q.z + q.h < w.z + 0.3 || q.z > w.z + 1.5) continue; const d = (a, b) => Math.hypot(a - clamp(a, q.x0, q.x1), b - clamp(b, q.y0, q.y1)), e = d(x, y); if (e < R + 0.05 && e < d(w.x, w.y)) return 'shut'; } const up = z - w.z; if (up > STEPUP) return up <= HOP ? 'up' : 'shut'; if (up < -STEPUP) return up >= -DROP ? 'down' : 'shut';
    let worst = null; for (const [a, b] of [[R, 0], [-R, 0], [0, R], [0, -R]]) { const q = land.ground(x + a, y + b); if (q == null) continue; if (q - w.z > STEPUP && (a * (x - w.x) + b * (y - w.y) > 0)) worst = q - w.z <= HOP && worst !== 'shut' ? 'up' : 'shut'; } return worst;
  }
  const takeClimb = (c, up) => { say('climb'); w.fresh = null; w.climb = { c, up, t: 0, long: 0.5 + (c.kind === 'hatch' ? 1.2 : (c.tz - c.z) / CLIMB) }; w.face = Math.atan2(c.dy, c.dx); push = 0; }, jump = (x, y) => { w.hop = { t: 0, x0: w.x, y0: w.y, z0: w.z, x1: x, y1: y, z1: land.ground(x, y) }; push = 0; say('hop'); };
  /** One step towards somewhere. eager: a ledge is taken at once. */
  function go(vx, vy, dt, eager) {
    const hard = Math.hypot(vx, vy); if (hard < 0.05) { push = 0; return; } const ux = vx / hard, uy = vy / hard, turn = Math.atan2(vy, vx); w.face += Math.atan2(Math.sin(turn - w.face), Math.cos(turn - w.face)) * Math.min(1, dt * 14);
    if (w.fresh && Math.hypot(w.fresh.tx - w.x, w.fresh.ty - w.y) > 0.6 && Math.hypot(w.fresh.x - w.x, w.fresh.y - w.y) > 0.6) w.fresh = null;
    if (!eager) for (const c of land.climbs) { if (c === w.fresh) continue; if (Math.hypot(c.x - w.x, c.y - w.y) < 0.62 && Math.abs(c.z - w.z) < 0.5 && ux * c.dx + uy * c.dy > 0.55) { if ((push += dt) > 0.1) return takeClimb(c, true); return; } if (Math.hypot(c.tx - w.x, c.ty - w.y) < 0.62 && Math.abs(c.tz - w.z) < 0.5 && ux * c.dx + uy * c.dy < -0.55 && (c.kind !== 'hatch' || Math.hypot(c.tx - w.x, c.ty - w.y) < 0.4)) { if ((push += dt) > 0.14) return takeClimb(c, false); return; } }
    const x = w.x + vx * dt, y = w.y + vy * dt, why = stop(x, y); if (!why) { move(x, y); push = 0; return; }
    if (why === 'up' || why === 'down') { for (const far of [0.5, 0.75, 1]) { const p = [w.x + ux * far, w.y + uy * far], z = land.ground(...p); if (z == null || land.barred(w.x, w.y, ...p)) continue; const d = z - w.z; if (Math.abs(d) > STEPUP && d <= HOP && d >= -DROP && !land.solids.some(s => !s.gone && Math.hypot(s.x - p[0], s.y - p[1]) < R + s.r)) { if ((push += dt) > (eager ? 0 : 0.14)) return jump(...p); break; } } }
    if (Math.abs(vx) > 0.2 && !stop(x, w.y)) return move(x, w.y); if (Math.abs(vy) > 0.2 && !stop(w.x, y)) return move(w.x, y); for (const s of [0.8, -0.8]) { const a = w.x + (vx * Math.cos(s) - vy * Math.sin(s)) * dt * 0.8, b = w.y + (vx * Math.sin(s) + vy * Math.cos(s)) * dt * 0.8; if (!stop(a, b)) return move(a, b); }
  }
  const move = (x, y) => { w.stride += Math.hypot(x - w.x, y - w.y); w.x = x; w.y = y; const z = land.ground(x, y); if (z != null) w.z = z; };
  /** Sets out for a place or a thing: { x, y, it, act }. Says whether there is a way. */
  w.walkTo = goal => { let c = land.at(goal.x, goal.y); if (!c) return false; const from = land.at(w.x, w.y); let f = land.flow(c); if (!f.far.has(from)) { const all = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => land.cell(c.i + a, c.j + b)).filter(o => o && Math.abs(o.h - c.h) < 0.6 && land.home.far.has(o)).sort((a, b) => Math.hypot(a.i + 0.5 - w.x, a.j + 0.5 - w.y) - Math.hypot(b.i + 0.5 - w.x, b.j + 0.5 - w.y)); c = all[0]; if (!c) return false; f = land.flow(c); if (!f.far.has(from)) return false; } way = { goal, f, end: c, stuck: 0 }; return true; };
  w.going = () => way?.goal || null; w.halt = () => { way = null; };
  function follow(dt) {
    const { goal, f, end } = way, c = land.at(w.x, w.y), arrived = () => { way = null; w.near = goal.it || nearest(); if (goal.it) w.face = Math.atan2(goal.y - w.y, goal.x - w.x); say('arrived', { goal }); }; if (goal.it && (w.near === goal.it || nearest() === goal.it)) return arrived(); const to = (x, y) => { const d = Math.hypot(x - w.x, y - w.y), v = Math.min(pace(), d / dt * 0.9); go((x - w.x) / (d || 1) * v, (y - w.y) / (d || 1) * v, dt, true); return d; };
    const x0 = w.x, y0 = w.y; if (c === end) { const d = to(goal.x, goal.y); if (d < 0.12 || (Math.hypot(w.x - x0, w.y - y0) < 0.002 && (way.stuck += dt) > 0.25)) return arrived(); return; } const n = f.next.get(c); if (!n) { way = null; return; } if (n.climb) { const q = n.climb, a = n.up ? [q.x, q.y] : [q.tx, q.ty]; if (Math.hypot(a[0] - w.x, a[1] - w.y) < 0.3) return takeClimb(q, n.up); to(...a); }
    else { const o = n.to, a = [clamp(w.x, o.i + 0.35, o.i + 0.65), clamp(w.y, o.j + 0.35, o.j + 0.65)]; if (n.hop) return jump(...a); to(...a); } if (Math.hypot(w.x - x0, w.y - y0) < 0.002) { if ((way.stuck += dt) > 0.4) { const o = n.climb ? null : n.to; if (o) { to(o.i + 0.5, o.j + 0.5); move(w.x + (o.i + 0.5 - w.x) * 0.2, w.y + (o.j + 0.5 - w.y) * 0.2); } if (way.stuck > 3) way = null; } } else way.stuck = 0;
  }
  /** ask.way: [x, y] over the ground, up to 1 long. ask.x, ask.y: the same thumb as on the screen, for the choice at a tree. */
  w.step = (dt, ask = {}) => {
    w.t += dt; const p = ask.way || [0, 0], hard = Math.hypot(...p), hold = ask.act || ask.hold, press = hold && !w.was; w.was = !!hold; w.rest = Math.max(0, w.rest - dt); w.doing = null; const x0 = w.x, y0 = w.y; for (const q of land.things) if (q.wait > 0 && (q.wait -= dt) <= 0) say('felled', { it: q });
    if (w.work) { const q = w.work; q.t += dt; w.doing = 'work'; if (!hold || (hard > 0.75 && q.t > 0.25)) w.work = null; else if (q.t >= q.long) { w.work = null; w.rest = 0.15; finish(q.it); } }
    else if (w.chop) { const c = w.chop, ax = ask.x || 0, ay = ask.y || 0; w.doing = 'work'; if (Math.hypot(ax, ay) < 0.3) c.free = true; if (c.picking) { c.t += dt; if (c.free && Math.abs(ax) > 0.5) w.pick(Math.sign(ax)); else if (c.free && Math.abs(ay) > 0.6) w.leave(); else if (press && c.t > 0.3) w.pick(c.way); } else { c.step(dt); const how = press && c.t > 0.25 ? c.swing() : null; if (how) { c.tree.cut = c.cut; c.tree.clean = c.clean; say('chop', { how, it: c.tree }); } if (!c.down) { if (c.free && ay > 0.6) w.leave(); } else if (c.rest < 0.2 && (c.over += dt) > 0.6) fell(c); } }
    else if (w.hop) { const q = w.hop, k = Math.min(1, (q.t += dt / 0.4)); w.x = q.x0 + (q.x1 - q.x0) * k; w.y = q.y0 + (q.y1 - q.y0) * k; w.z = q.z0 + (q.z1 - q.z0) * k + Math.sin(k * Math.PI) * 0.3; w.doing = 'jump'; if (k >= 1) { w.hop = null; w.z = q.z1; } }
    else if (w.climb) { const q = w.climb, c = q.c; if (hard > 0.5 && !way) { const along = (p[0] * c.dx + p[1] * c.dy) * (q.up ? 1 : -1); if (along < -0.5) { q.up = !q.up; q.t = q.long - q.t; } } q.t += dt; const k = clamp(q.t / q.long, 0, 1), e = q.up ? k : 1 - k; w.doing = 'climb'; if (c.kind === 'hatch') { const a = e < 0.5; w.x = a ? c.x : c.tx; w.y = a ? c.y : c.ty; w.z = a ? c.z + e * 3 : c.tz - (1 - e) * 3; } else { const m = clamp((e - 0.8) / 0.2, 0, 1); w.x = c.x + (c.tx - c.x) * m; w.y = c.y + (c.ty - c.y) * m; w.z = c.z + (c.tz - c.z) * clamp(e / 0.85, 0, 1); } w.stride += dt * 1.4; if (k >= 1) { w.climb = null; w.x = q.up ? c.tx : c.x; w.y = q.up ? c.ty : c.y; w.z = land.ground(w.x, w.y); if (c.kind === 'hatch') w.fresh = c; if (way) way.stuck = 0; } }
    else if (hard > 0.12) { way = null; go(p[0] * pace(), p[1] * pace(), dt); } else if (way) follow(dt); else push = 0;
    w.speed = w.climb || w.hop ? 0 : Math.hypot(w.x - x0, w.y - y0) / Math.max(dt, 1e-4); w.far = Math.max(w.far, Math.hypot(w.x - land.raft.x, w.y - land.raft.y)); w.near = w.work ? w.work.it : w.chop ? w.chop.tree : w.climb || w.hop ? null : nearest();
    if (ask.tap && ['board', 'locked', 'full'].includes(w.can())) w.act(); if (hold && !w.work && !w.chop && !w.rest && !w.hop && !w.climb && w.near && !['board', 'locked', 'full'].includes(w.can()) && hard < 0.76) w.act();
    // Birds fly up when you come close, and settle somewhere else.
    w.hush = Math.max(0, w.hush - dt); for (const b of land.birds) { if (b.up > 0) { b.up -= dt; const x = b.x + b.vx * dt, y = b.y + b.vy * dt, c = land.at(x, y); if (c && c.h > 0.2) { b.x = x; b.y = y; } else { b.vx = -b.vx; b.vy = -b.vy; } b.high = Math.min(1, b.up, 3.2 - b.up) * 3.5; } else if (!w.under && Math.hypot(b.x - w.x, b.y - w.y) < 2.4) { const a = Math.atan2(b.y - w.y, b.x - w.x) + (b.wait % 1 - 0.5); b.up = 3.2; b.vx = Math.cos(a) * 3.2; b.vy = Math.sin(a) * 3.2; if (!w.hush) { w.hush = 4; say('flutter', { it: { x: b.x, y: b.y } }); } } else { b.high = 0; if ((b.wait -= dt) < 0) { b.wait = 1.5 + (Math.abs(b.x) * 7) % 3; b.side *= -1; } } }
  };
  return w;
}
