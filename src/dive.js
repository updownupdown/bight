// One dive. No drawing in here: step() takes what the thumbs ask for and moves
// the sea on, and `events` says what happened, for sound and for messages.
import { clamp, ramp } from './util.js';
import { THINGS, hasRoom } from './things.js';
import { push, thing } from './site.js';

/** Moves everything loose: it sinks, rises, or comes to rest. Nothing is ever gone: what falls past the bottom of the world lies on it. */
export function sink(site, dt) {
  for (const it of [...site.things]) {
    if (!it.loose) continue; if (it.fresh > 0) it.fresh -= dt; const w = THINGS[it.kind].wet, k = 1 - Math.exp(-dt * 3);
    it.vy += (clamp(w * 0.8, -1.9, 1.9) - it.vy) * k; it.vx += -it.vx * k; if (it.y <= 0.16 && w < 0) { it.y = 0.15; it.vy = 0; continue; }
    it.x += it.vx * dt; it.y += it.vy * dt; const x = it.x, y = it.y; if (push(it, 0.28, site) === 2 && Math.abs(site.ground(x + 0.4) - site.ground(x - 0.4)) < 0.95) { it.x = x; it.y = Math.min(y, site.ground(x) - 0.28); it.vx = it.vy = 0; } if (it.y > site.ground(it.x) - 0.28) { it.y = site.ground(it.x) - 0.28; it.vy = 0; } it.x = clamp(it.x, -34, 34);
  }
}
export const SWIM = 2.3, REACH = 1.7, GRASP = 0.4, BAG = 6, BREATH = 48, HEART = 12;
const PULL = 0.29, BODY = 0.3, LINE = 1.1;

export function makeDive(site, { breath = BREATH, jar = 1, half = 2.5, stone = false, side = 1, bag = BAG, carried = [], fins = false, spear = false, glass = false, bar = false, barbs = false, bronze = false, harpoon = false, bell = 0, night = 0 } = {}) {
  const d = {
    site, x: side * (half + 0.5), y: 0.6, vx: 0, vy: 0, t: 0, deepest: 0, air: breath, breath, jar, half, face: 1,
    held: [], room: bag, hand: harpoon ? 'harpoon' : spear ? 'spear' : bar ? 'bar' : null, stone: null, hits: [], stir: 0.4, near: null, work: null, slack: breath, onLine: false, wet: false, done: null, events: [], dropped: [], last: null, long: 1, rest: 0, strikes: spear || harpoon ? (barbs ? 5 : 3) : 0, harpoon, bar, bell: bell ? { x: 0, y: Math.max(4, site.ground(0) - 2.6), air: bell, full: bell } : null, aim: null, lineX: 0,
  };
  // held: what is in the bag. stone: a rock tied to you, which takes you down fast. It is spent, but it lies where it falls.
  if (stone) d.stone = thing('rock', d.x, 1.4, { pin: 0, loose: true }); for (const h of carried) d.held.push(h);
  const say = (type, more) => d.events.push({ type, ...more });

  const HEAVY = THINGS.stone.wet; d.night = night;
  d.pull = () => d.held.reduce((s, h) => s + THINGS[h.kind].wet, d.stone ? HEAVY : 0);
  d.bulk = () => d.held.reduce((s, h) => s + Math.abs(THINGS[h.kind].wet), d.stone ? HEAVY : 0);
  const swim = (bulk = d.bulk()) => SWIM * (fins ? 1.16 : 1) / (1 + (fins ? 0.026 : 0.035) * bulk);
  // Full lungs float you near the surface. Deep down they are squeezed, and you sink a little.
  const lungs = y => -0.28 + 0.42 * ramp(y, 0, 26);
  // What is in the bag drags you down or lifts you, each thing a little less than the one before, so no single find turns an easy climb into a hopeless one.
  const tug = p => (p > 0 ? p * PULL / (1 + 0.2 * p) * (d.onLine ? 0.55 : 1) : p * PULL), drift = (pull = d.pull(), rock = !!d.stone) => tug(pull - (rock ? HEAVY : 0)) + (rock ? HEAVY * PULL : 0) + lungs(d.y);
  /** Seconds needed to get up from here, going straight up with what is in the bag. The rock doesn't count: it can always go.
   *  Air goes at the same speed at every depth: this is what grows as you go down. */
  d.need = () => { const s = d.stone ? HEAVY : 0, up = swim(d.bulk() - s) * (d.onLine ? 1.25 : 1) - drift(d.pull() - s, false); return d.y <= 0.7 ? 0 : d.y / Math.max(0.12, up); };
  /** The same, without jumps, for the gauge and the dark. */
  d.way = 0;

  /** The way to the air in the barrel, or endless when there is none worth having. */
  const toBell = () => (d.bell && d.bell.air > 6 ? Math.max(0, Math.hypot(d.bell.x - d.x, d.bell.y - d.y) - 1) / Math.max(0.6, swim() - Math.abs(d.pull()) * 0.12) : Infinity);
  function unlock(it) { site.things.splice(site.things.indexOf(it), 1); d.work = null; (it.holds || []).forEach((k, i) => site.things.push(thing(k, it.x + (i - 1) * 0.5, it.y - 0.3, { pin: 0, loose: true, fresh: 0.3 }))); say('opened', { it }); }
  function take(it) {
    if (it.kind === 'chest') return unlock(it);
    const from = [site.things, site.fish].find(l => l.includes(it)); from.splice(from.indexOf(it), 1);
    it.loose = true; it.pin = 0; it.n = 1; d.held.push(it); d.work = null; say('take', { it });
  }
  function letGo(why = 'drop', it = d.held.at(-1)) {
    if (!d.held.includes(it) || THINGS[it.kind].gear) return; d.held.splice(d.held.indexOf(it), 1); it.x = d.x - d.face * 0.3; it.y = d.y + 0.2; it.vx = d.vx * 0.5; it.vy = 0; it.loose = true; it.fresh = 0.8;
    site.things.push(it); say(why, { it });
  }
  d.letGo = letGo; d.dropStone = () => { if (d.stone) dropStone(); };
  /** Breath lost at once, and to what. The gauge names it. */
  const hurt = (n, by) => { const was = d.air; d.air = Math.min(was, Math.max(0.5, was - n)); d.hits.push({ by, n: Math.round(was - d.air), t: 0 }); };

  d.step = (dt, ask) => {
    d.t += dt; const len = Math.hypot(ask.x, ask.y), eff = Math.min(1, len), ux = len ? ask.x / len : 0, uy = len ? ask.y / len : 0;
    // ---- swimming
    d.onLine = Math.abs(d.x - d.lineX) < LINE && d.y > 1;
    const hauling = d.onLine && uy < -0.3 ? 1.25 : 1, sp = swim() * eff * hauling;
    let tx = ux * sp, ty = uy * sp + drift(); const f = site.flow;
    if (f && d.y > f.top && d.y < f.bottom && !d.onLine) tx += f.speed * Math.sin(Math.PI * (d.y - f.top) / (f.bottom - f.top));
    const lag = 0.26 + 0.035 * d.bulk(), k = 1 - Math.exp(-dt / lag), ox = d.vx, oy = d.vy;
    d.vx += (tx - d.vx) * k; d.vy += (ty - d.vy) * k; d.x += d.vx * dt; d.y += d.vy * dt;
    if (Math.abs(ux * eff) > 0.15) d.face = Math.sign(ux);
    const hit = push(d, BODY, site); if (d.y < 0.35) { d.y = 0.35; if (d.vy < 0) d.vy = 0; }
    d.deepest = Math.max(d.deepest, d.y);
    // ---- light: the jar glows when it is shaken, by speed or by turning sharply
    const shake = Math.hypot(d.vx - ox, d.vy - oy) * 0.32 + Math.hypot(d.vx, d.vy) * 0.2 * dt; d.stir = clamp(d.stir + shake * (fins ? 1.3 : 1) - d.stir * 0.36 * dt, 0.12, 1);
    // ---- breath
    d.near = nearest(); d.aim = target(); for (const h of d.hits) h.t += dt; d.hits = d.hits.filter(h => h.t < 3);
    if (d.y < 0.75) { if (d.wet) { say('breathe'); d.wet = false; } d.air = Math.min(d.breath, d.air + dt * d.breath / 3); }
    else { if (d.y > 2) d.wet = true; d.air -= dt; }
    const b = d.bell; d.inBell = !!b && b.air > 0 && Math.hypot(b.x - d.x, b.y - d.y) < 1.4 && d.y > 1;
    if (d.inBell && d.air < d.breath) { const q = Math.min(dt * d.breath / 2.5, b.air, d.breath - d.air); d.air += q; if (b.air !== Infinity) b.air -= q; if (!d.drew) { d.drew = true; say('barrel'); } } else if (!d.inBell) d.drew = false;
    const way = Math.min(d.need(), toBell()); d.way += (way - d.way) * (1 - Math.exp(-dt * 3)); d.slack = d.air - way;
    // ---- the other thumb: hold to collect, for as long as it takes. A tap strikes, or drops the rock.
    if (ask.tap) tap();
    if (ask.act || ask.hold) {
      if (!d.work && d.rest <= 0 && canTake(d.near)) { d.work = d.near; if (d.stone) dropStone(); if (d.work !== d.last) { d.last = d.work; d.long = Math.max(GRASP, d.work.pin); d.work.pin = d.long; } say('pry', { it: d.work }); }
    } else d.work = null;
    d.rest = Math.max(0, d.rest - dt);
    if (d.work) { if (Math.hypot(d.work.x - d.x, d.work.y - d.y) > REACH + 0.3 || !(site.things.includes(d.work) || site.fish.includes(d.work))) d.work = null; else { d.work.pin -= dt * (bronze ? 2 : 1); if (d.work.pin <= 0) { take(d.work); d.rest = 0.15; } } }
    if (hit === 2 && d.stone) dropStone();
    // ---- everything else in the sea
    trail(dt); sink(site, dt);
    for (const it of site.fish) school(it, dt); drifters(dt);
    // ---- the end of it
    if (d.air <= 0) { d.air = 0; if (d.stone) dropStone(); for (const it of d.held.filter(h => !THINGS[h.kind].gear)) { d.dropped.push(it); letGo('lost', it); } d.done = 'blackout'; }
    else if (d.deepest > 2.5 && d.y < 0.95 && Math.abs(d.x) < half + 0.9 && uy * eff < 0.3) { d.done = 'home'; }
  };
  /** What a spear would reach: a hunter that has come close, or a fish still too far to take by hand. */
  function target() {
    if (!(d.strikes || d.harpoon) || d.stone) return null; const near = (l, r, ok) => l.filter(q => ok(q) && Math.hypot(q.x - d.x, q.y - d.y) < r && clear(q)).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0];
    const h = near(site.hunters, d.harpoon ? 5 : 3.4, q => (d.harpoon || q.mood >= 0.5) && !q.full); if (h) return h; return d.near || !d.strikes ? null : near(site.fish, barbs ? 5 : 3.6, () => true) || null;
  }
  function strike(q) {
    if (site.hunters.includes(q) && d.harpoon) { d.harpoon = false; d.strikes = 0; d.hand = null; site.hunters.splice(site.hunters.indexOf(q), 1); ['skin', 'skin', 'bone'].forEach((k, i) => site.things.push(thing(k, q.x + (i - 1) * 0.6, q.y, { pin: 0, loose: true, fresh: 0.3 }))); return say('killed'); }
    if (!--d.strikes) d.hand = d.harpoon ? 'harpoon' : null; if (site.hunters.includes(q)) { q.full = 14; q.mood = 0; const a = Math.hypot(q.x - d.x, q.y - d.y) || 1; q.vx = (q.x - d.x) / a * 5; q.vy = (q.y - d.y) / a * 5; say('driven'); } else { take(q); say('speared'); } }
  function tap() {
    if (d.aim) return strike(d.aim);
    if (d.near?.kind === 'chest' && !bar) { d.site.locked = true; return say('locked'); }
    if (d.near) { if (d.near.kind !== 'chest' && !hasRoom(d.held, d.near.kind, d.room)) say('full'); } else if (d.stone) dropStone();
  }
  const canTake = it => it && !d.aim && (it.kind === 'chest' ? bar : hasRoom(d.held, it.kind, d.room));
  /** How far along the hold is, 0 to 1. */
  d.done01 = () => (d.work ? clamp(1 - d.work.pin / d.long, 0, 1) : 0);
  d.act = tap;
  /** The rock goes to the bottom, and can be picked up there like any other. */
  function dropStone() { const s = d.stone; d.stone = null; s.loose = true; s.fresh = 1.2; s.vx = 0; s.vy = d.vy; site.things.push(s); say('rock', { it: s }); }

  function nearest() {
    let best = null, bd = REACH; const look = l => { for (const it of l) { if (it.fresh > 0) continue; const q = Math.hypot(it.x - d.x, it.y - d.y); if (q < bd && clear(it)) { bd = q; best = it; } } };
    look(site.things); look(site.fish); return best;
  }
  /** Nothing solid between you and it. */
  function clear(it) { for (let i = 1; i < 6; i++) { const x = d.x + (it.x - d.x) * i / 6, y = d.y + (it.y - d.y) * i / 6; for (const s of site.slabs) if (x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return false; } return true; }
  // The bag is on your back. Only the rock hangs from its rope.
  function trail(dt) {
    for (const h of d.held) { h.x = d.x; h.y = d.y; }
    if (d.stone) { const h = d.stone, k = 1 - Math.exp(-dt * 7); h.x += (d.x - d.vx * 0.2 - h.x) * k; h.y += (d.y + 1.25 - h.y) * k; h.y = Math.min(h.y, site.ground(h.x) - 0.2); }
  }
  function school(it, dt) {
    const dx = it.x - d.x, dy = it.y - d.y, q = Math.hypot(dx, dy) || 1, speed = Math.hypot(d.vx, d.vy);
    // Swim fast and they bolt. Come in slowly and they let you close.
    if (q < 5.5 && speed > 1.35) it.scare = 1.4; it.scare = Math.max(0, it.scare - dt);
    if (it.scare > 0) { it.vx += (dx / q * 3 - it.vx) * dt * 5; it.vy += (dy / q * 1.6 - it.vy) * dt * 5; } else { if (Math.abs(it.x - it.home) > 4) it.dir = Math.sign(it.home - it.x); it.vx += (it.dir * 0.45 - it.vx) * dt * 2; it.vy += (Math.sin(d.t + it.home) * 0.12 - it.vy) * dt * 2; }
    it.x += it.vx * dt; it.y = Math.max(2, it.y + it.vy * dt); push(it, 0.35, site);
  }
  function drifters(dt) {
    for (const j of site.jellies) {
      j.beat += dt; j.y -= Math.max(0, Math.sin(j.beat * 1.6)) * 0.35 * dt - 0.111 * dt; j.sting = Math.max(0, j.sting - dt);
      if (!j.sting && Math.hypot(j.x - d.x, j.y - d.y) < 0.95) { j.sting = 3; hurt(4, 'Jellyfish'); d.vx += Math.sign(d.x - j.x || 1) * 2.5; say('sting'); }
    }
    for (const h of site.hunters) hunt(h, dt);
    for (const f of site.fry) { f.x += f.way * 0.5 * dt; if (Math.abs(f.x) > 24) f.way = -Math.sign(f.x); for (const q of f.all) { const dx = f.x + q[0] + q[2] - d.x, dy = f.y + q[1] + q[3] - d.y, r = Math.hypot(dx, dy) || 1, k = r < 2.2 ? (2.2 - r) * 6 : 0; q[2] += (dx / r * k - q[2] * 1.5) * dt; q[3] += (dy / r * k - q[3] * 1.5) * dt; } }
    for (const g of site.glows) { if (g.taken) continue; g.beat += dt; if (Math.hypot(g.x - d.x, g.y - d.y) < 1.2) { g.taken = true; d.jar = Math.min(3, d.jar + 0.2); d.stir = 1; say('glow'); } }
  }
  /** The hunter circles in the dark. A bright jar brings it. Go slow and dim, and it loses you. */
  function hunt(h, dt) {
    const dx = d.x - h.x, dy = d.y - h.y, q = Math.hypot(dx, dy) || 1, lit = d.stir > 0.45 && q < 11 + 2 * night && d.y > 6 - 3 * night;   // by night your jar shows from further off, and nearer the surface h.full = Math.max(0, h.full - dt); h.turn += dt;
    const was = h.mood; h.mood = clamp(h.mood + (lit && !h.full ? 0.32 : -0.3) * dt, 0, 1.2); if (was < 0.7 && h.mood >= 0.7) say('hunted');
    let gx, gy, sp; if (h.full) { gx = h.homeX; gy = h.homeY; sp = 2.6; } else if (h.mood >= 0.7) { gx = d.x; gy = d.y; sp = 1.95; } else { gx = h.homeX + Math.cos(h.turn * 0.25) * 5; gy = h.homeY + Math.sin(h.turn * 0.4) * 2; sp = 0.8; }
    const ax = gx - h.x, ay = gy - h.y, a = Math.hypot(ax, ay) || 1, k = 1 - Math.exp(-dt * 2.2); h.vx += (ax / a * sp - h.vx) * k; h.vy += (ay / a * sp - h.vy) * k; h.x += h.vx * dt; h.y = Math.max(3, h.y + h.vy * dt); push(h, 0.5, site);
    if (!h.full && h.mood >= 0.7 && q < 1) { h.full = 9; h.mood = 0; hurt(6, 'Bitten'); d.vx += dx / q * 5; d.vy += dy / q * 5; say('bitten'); }
  }
  /** How far the jar lights, in metres. */
  d.light = () => (1.7 + 2.5 * d.stir) * (0.75 + 0.25 * d.jar) * (glass ? 1.35 : 1);
  /** 0 when there is breath to spare for the way up, 1 when there is none. */
  d.fear = () => (d.y < 1 ? 0 : clamp(Math.max(Math.min(1 - (d.air - d.way + 1) / (HEART + 1), 1.3 - d.air / 24), 1 - d.air / 6), 0, 1));
  return d;
}
