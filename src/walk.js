// Going about on an island on foot. The same thumb as in a dive: along to walk, up and down to climb. The same button takes, cuts, digs and looks.
// Nothing here can hurt you. The day is what runs out.
import { clamp, ramp } from './util.js';
import { THINGS, hasRoom } from './things.js';
import { thing } from './site.js';
import { makeChop, chain, FALLS } from './chop.js';

export const PACE = 3.4, CLIMB = 2.1, HOP = 1.75, WALKING = 1 / 30, REACH = 1.35, GRASP = 0.35;   // metres a second, the highest ledge you can pull yourself up, hours in a second, how far your arms go
export const WORKS = { clay: 1.3, sand: 1, spring: 0.7, look: 1.4, tools: 1.6 };   // seconds
const GIVES = { clay: ['clay', 1], sand: ['sand', 1], spring: ['water', 1] }, BODY = 1.55;

export function makeWalk(isle, { bag = 6, carried = [], bar = false, bronze = false, jar = 1 } = {}) {
  const w = { isle, x: 1.4, y: 0, vx: 0, vy: 0, face: 1, on: 'ground', climb: null, hop: null, held: [...carried], room: bag, near: null, work: null, chop: null, hush: 0, done: null, t: 0, stride: 0, events: [], bar, jar, far: 0 }; w.y = isle.ground(w.x);
  const say = (type, more) => w.events.push({ type, ...more });
  const load = () => w.held.reduce((n, h) => n + THINGS[h.kind].dry, 0), pace = () => PACE / (1 + 0.045 * load());
  /** The highest thing under your feet, a small step up allowed. */
  const under = (x, y) => { let best = isle.ground(x); for (const f of isle.floors) if (x > f.x - 0.1 && x < f.x + f.w + 0.1 && f.y >= y - 0.5 && f.y < best) best = f.y; if (best < y - 0.5) for (const f of [...isle.floors, { x: -99, w: 199, y: isle.ground(x) }]) if (f.y >= y - 0.5 && x > f.x && x < f.x + f.w) { best = f.y; } return best; };
  const shut = (x, y) => isle.walls.some(q => x > q.x - 0.25 && x < q.x + q.w + 0.25 && y > q.y + 0.1 && y - BODY < q.y + q.h);
  /** Seconds back to the raft from here, for the mark on the bar: the way along, and the climbs between. */
  w.back = () => { let s = Math.max(0, w.x - 1) / pace(); for (const c of isle.climbs) if (c.kind === 'vine' && c.x < w.x) s += (c.to < 0 ? (c.foot - c.top) / CLIMB : 0.6); if (isle.cellar && w.y > isle.ruin.y + 0.6 && w.x > isle.cellar.x && w.x < isle.cellar.x + isle.cellar.w) s += 2.5; return s; };
  function nearest() {
    let best = null, bd = 9; const see = (it, y, reach = REACH) => { const dx = Math.abs(it.x - w.x), dy = Math.abs(y - (w.y - 0.5)); if (dx < reach && dy < 1.3) { const q = dx + dy * 0.5 + (it.kind === 'tree' || it.left ? 0.35 : 0); if (q < bd) { bd = q; best = it; } } };
    for (const it of isle.things) if (!(it.wait > 0)) see(it, it.y); for (const s of isle.spots) if (s.left > 0) see(s, s.y - 0.5); if (w.x < 1.1 && !best) best = { kind: 'raft', x: 0, y: 0 }; return best;
  }
  const full = kind => !hasRoom(w.held, kind, w.room), spot = it => it && it.left !== undefined;
  /** What the button would do. */
  w.can = () => { const n = w.near; if (!n) return null; if (n.kind === 'raft') return 'board'; if (n.kind === 'chest') return w.bar ? 'open' : 'locked'; if (spot(n)) return n.kind === 'tree' ? 'cut' : n.kind === 'spring' ? (full('water') ? 'full' : 'fill') : n.kind === 'look' ? 'look' : n.kind === 'tools' ? 'learn' : 'dig'; return full(n.kind) ? 'full' : 'take'; };
  w.act = () => { const n = w.near, can = w.can(); if (!n || w.work || w.chop) return; if (can === 'cut') return stand(n); if (can === 'board') { w.done = 'home'; return; } if (can === 'locked' || can === 'full') return say(can, { it: n }); w.work = { it: n, t: 0, long: (can === 'take' ? GRASP : WORKS[n.kind] || THINGS[n.kind].pin) * (bronze && n.kind === 'clay' ? 0.5 : 1) }; if (can !== 'take') say(can === 'open' ? 'pry' : can === 'dig' ? 'dig' : 'reach', { it: n }); };
  w.letGo = (it = w.held.at(-1)) => { const i = w.held.indexOf(it); if (i < 0) return; w.held.splice(i, 1); Object.assign(it, { x: w.x - w.face * 0.35, y: w.y - 0.2, loose: false }); isle.things.push(it); say('drop', { it }); };
  /** You take your stand by a tree: it will fall the other way. */
  function stand(tree) {
    const here = Math.sign(tree.x - w.x) || w.face, room = way => { const x = tree.x - way * 0.78; return Math.abs(isle.ground(x) - tree.y) < 0.6 && !shut(x, w.y); }, ways = [-1, 1].filter(way => way === here || room(way)); if (room(here)) { w.x = tree.x - here * 0.78; w.y = under(w.x, w.y); } w.face = here; w.vx = 0;
    w.chop = Object.assign(makeChop({ cut: tree.cut || 0, clean: tree.clean !== false, keen: bronze }), { tree, way: here, ways, picking: ways.length > 1, over: 0, free: false }); say('stand', { it: tree });
  }
  /** Which side it falls to. You walk round if you have to. */
  w.pick = way => { const c = w.chop; if (!c?.picking || !c.ways.includes(way)) return; if (way !== c.way) { w.x = c.tree.x - way * 0.78; w.y = under(w.x, w.y); } c.way = w.face = way; c.picking = false; c.t = 0; say('picked', { it: c.tree }); };
  w.leave = () => { if (w.chop && !w.chop.down) { w.chop = null; w.rest = 0.4; } };
  /** Whether a log can lie here: on open ground, level or lower than where the tree stood. */
  const lies = (x, y) => x > 1.5 && x < isle.end - 0.5 && !(x > isle.ruin.x - 0.5 && x < isle.ruin.x + isle.ruin.w + 0.2) && Math.abs(isle.ground(x + 0.3) - isle.ground(x - 0.3)) < 0.5 && isle.ground(x) > y - 0.9;
  function fell(c) {
    const all = chain(c.tree, c.way, isle.spots.filter(s => s.kind === 'tree')); all.forEach((q, i) => {
      q.left = 0; q.falls = { way: c.way, late: i * 0.55 }; const n = c.clean ? 3 : 2, spots = [1, 1.9, 2.8].map(d => q.x + d * c.way).filter(x => lies(x, q.y)); for (let k = 0; k < n; k++) { const x = spots[k] ?? q.x + [-0.5, 0.55, 0.05][k]; isle.things.push(thing('timber', x, isle.ground(x) - 0.2, { pin: 0, n: 1, wait: FALLS + i * 0.55 })); }
    }); w.chop = null; w.rest = 0.4; say('falling', { it: c.tree, n: all.length, clean: c.clean });
  }
  function finish(it) {
    if (isle.things.includes(it) && it.kind !== 'chest') { isle.things.splice(isle.things.indexOf(it), 1); w.held.push(Object.assign(it, { n: 1, pin: 0 })); return say('take', { it }); }
    if (it.kind === 'chest') { isle.things.splice(isle.things.indexOf(it), 1); it.holds.forEach((k, i) => isle.things.push(thing(k, it.x + (i - 1) * 0.6, it.y + 0.15, { pin: 0 }))); return say('opened', { it }); }
    if (it.left !== Infinity) it.left--; if (it.kind === 'look' || it.kind === 'tools') return say(it.kind === 'look' ? 'looked' : 'tools', { it });
    const [kind, n] = GIVES[it.kind]; for (let i = 0; i < n; i++) { const q = thing(kind, it.x + (n > 1 ? (i ? 0.7 : -0.5) : 0), it.y - 0.2, { pin: 0, n: 1 }); if (!full(kind)) { w.held.push(q); say('take', { it: q }); } else isle.things.push(q); }
  }
  w.step = (dt, ask = {}) => {
    w.t += dt; const ax = clamp(ask.x || 0, -1, 1), ay = clamp(ask.y || 0, -1, 1), hold = ask.act || ask.hold; w.rest = Math.max(0, (w.rest || 0) - dt); if (Math.abs(ax) > 0.2 && !w.chop) w.face = Math.sign(ax); const press = hold && !w.was; w.was = !!hold; for (const q of isle.things) if (q.wait > 0 && (q.wait -= dt) <= 0) say('felled', { it: q });
    if (w.work) { const q = w.work; q.t += dt; w.vx = 0; if (!hold || (Math.hypot(ax, ay) > 0.75 && q.t > 0.25)) w.work = null; else if (q.t >= q.long) { w.work = null; w.rest = 0.15; finish(q.it); } }
    else if (w.chop) {
      const c = w.chop, push = Math.hypot(ax, ay); w.vx = 0; if (push < 0.3) c.free = true;
      if (c.picking) { c.t += dt; if (c.free && Math.abs(ax) > 0.5) w.pick(Math.sign(ax)); else if (c.free && Math.abs(ay) > 0.6) w.leave(); else if (press && c.t > 0.3) w.pick(c.way); }
      else { c.step(dt); const how = press && c.t > 0.25 ? c.swing() : null; if (how) { c.tree.cut = c.cut; c.tree.clean = c.clean; say('chop', { how, it: c.tree }); } if (!c.down) { if (c.free && ay > 0.6) w.leave(); } else if (c.rest < 0.2 && (c.over += dt) > 0.6) fell(c); }
    }
    else if (w.hop) { const q = w.hop; q.t += dt / 0.42; const k = Math.min(1, q.t); w.y = q.y0 + (q.y1 - q.y0) * Math.min(1, k * 1.5); w.x = q.x0 + (q.x1 - q.x0) * ramp(k, 0.45, 1); if (k >= 1) { w.hop = null; w.vy = 0; } }
    else if (w.climb) {
      const c = w.climb; w.x += (c.x - w.x) * Math.min(1, dt * 12); w.y += ay * CLIMB * dt; w.stride += Math.abs(ay) * dt * 3; w.vx = 0; w.vy = ay * CLIMB;
      if (w.y <= c.top + 0.05 && ay < 0) { w.climb = null; w.hop = { t: 0.4, x0: w.x, y0: c.top, x1: c.x + c.to * 0.85, y1: under(c.x + c.to * 0.85, c.top + 0.1) }; w.on = 'ground'; } else if (w.y >= c.foot) { w.y = c.foot; w.climb = null; w.on = 'ground'; } else if (Math.abs(ax) > 0.75 && Math.abs(ay) < 0.4) { w.climb = null; w.on = 'air'; w.vy = 0; w.vx = ax; }
    } else {
      const want = ax * pace(); w.vx += (want - w.vx) * Math.min(1, dt * (w.on === 'ground' ? 11 : 3)); let nx = clamp(w.x + w.vx * dt, 0.4, isle.end); const dir = Math.sign(w.vx) || w.face, ahead = nx + dir * 0.28, rise = w.y - under(ahead, w.y - HOP + 0.5), stands = w.on === 'ground';
      // A vine or a ladder takes you when you push up at its foot, or down at its top.
      if (stands && Math.abs(ay) > 0.45) { const c = isle.climbs.find(c => Math.abs(c.x - w.x) < (ay < 0 ? 0.75 : 1.15) && (ay < 0 ? Math.abs(c.foot - w.y) < 0.7 : Math.abs(c.top - w.y) < 0.5)); if (c) { say('climb'); w.climb = c; w.on = 'climb'; w.vx = w.vy = 0; w.y = clamp(w.y, c.top + 0.1, c.foot - 0.1); w.near = nearest(); return; } }
      if (shut(nx, w.y)) { nx = w.x; w.vx = 0; } else if (rise > 0.5) { if (stands && rise < HOP && Math.abs(ax) > 0.5 && (w.push = (w.push || 0) + dt) > 0.12) { w.hop = { t: 0, x0: w.x, y0: w.y, x1: ahead + dir * 0.3, y1: under(ahead + dir * 0.3, w.y - HOP + 0.4) }; w.push = 0; say('hop'); return; } nx = w.x; w.vx = 0; } else w.push = 0;
      w.x = nx; const floor = under(w.x, w.y); if (stands && floor - w.y < 0.55) { w.y = floor; w.vy = 0; } else { w.on = 'air'; w.vy = Math.min(14, w.vy + 20 * dt); w.y += w.vy * dt; if (w.y >= under(w.x, w.y - w.vy * dt)) { w.y = under(w.x, w.y - w.vy * dt); if (w.vy > 5) say('land'); w.vy = 0; w.on = 'ground'; } }
      w.stride += Math.abs(w.vx) * dt;
    }
    w.far = Math.max(w.far, w.x); w.near = w.work ? w.work.it : w.chop ? w.chop.tree : nearest(); if (ask.tap && ['board', 'locked', 'full'].includes(w.can())) w.act(); if (hold && !w.work && !w.chop && !w.rest && !w.hop && !w.climb && w.near && !['board', 'locked', 'full'].includes(w.can()) && Math.hypot(ax, ay) < 0.76) w.act();
    // Birds fly up when you come close, and pass over your head to settle behind you.
    w.hush = Math.max(0, w.hush - dt); for (const b of isle.birds) {
      if (b.up > 0) { b.up -= dt; b.x += b.vx * dt; const g = isle.ground(b.x), aim = b.up > 0.9 ? Math.min(g, w.y) - 4.5 : g; b.y += (aim - b.y) * Math.min(1, dt * (b.up > 0.9 ? 1.6 : 4)); if (b.up <= 0) { b.y = g; b.wait = 2 + (Math.abs(b.x) % 3); } }
      else if (Math.hypot(b.x - w.x, b.y - w.y) < 2.6) { const back = b.x > w.x ? -1 : 1, room = back < 0 ? b.x - 3 : isle.end - b.x; b.side = room > 9 ? back : -back; b.up = 3.2; b.vx = b.side * 4.4; if (!w.hush) { w.hush = 4; say('flutter', { it: { x: b.x } }); } }
      else if ((b.wait -= dt) < 0) { b.wait = 1.5 + (Math.abs(b.x) * 7) % 3; b.side *= -1; }
    }
  };
  return w;
}
