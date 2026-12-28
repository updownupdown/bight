// What swims, and how it carries on. No drawing in here: each creature is plain data that dive.js moves on and the views read.
//
// Every kind has one habit you can learn, and use:
//   lantern  shy: slips into cover when you come fast, and looks out again if you wait
//   needle   a shoal that parts round whatever comes, and closes behind it
//   veil     curious: comes to look at whoever keeps still, and leaves whoever hurries
//   warden   guards one spot: it flares and holds, and only then it rams. Its brow turns a weak throw
//   lurker   lies in a hole with its eyes out: it leans towards you before it snaps
//   glider   large and slow, minds nobody, and tows whoever spears it
//   hunter   comes to light and to a struggle, eats what it can catch, and rears before it lunges
// What strikes always shows it first, in `warn`: 0 is nothing, at 1 it comes. Then it goes straight, so sideways is out of its way.
import { clamp, seeded } from './util.js';
import { push, settle, thing } from './site.js';

/** r: how big it is to a spear. size: 1 comes off the line at once, more has to be brought in. vigor: seconds of pulling it has in it. */
export const SORTS = {
  lantern: { name: 'Lantern', r: 0.36, size: 1, gives: ['fish'] },
  needle: { name: 'Needle', r: 0.27, size: 1, gives: ['fish'] },
  veil: { name: 'Veil', r: 0.44, size: 2, vigor: 2.2, gives: ['fish', 'fish'] },
  lurker: { name: 'Lurker', r: 0.42, size: 2, vigor: 2.8, gives: ['fish', 'fish', 'bone'] },
  warden: { name: 'Warden', r: 0.62, size: 3, vigor: 4.2, gives: ['fish', 'fish', 'fish', 'bone'] },
  glider: { name: 'Glider', r: 0.85, size: 4, vigor: 6, gives: ['fish', 'fish', 'fish', 'fish', 'bone'] },
  hunter: { name: 'Hunter', r: 0.62, size: 4, vigor: 6.5, gives: ['skin', 'skin', 'bone'] },
};
export const sortOf = q => SORTS[q.sort] || SORTS.lantern;
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------------------------------------------------------------- who lives where
/** One creature from its line in the list. */
const born = (l, i) => thing('fish', l.x, l.y, { slot: i, sort: l.sort, home: l.x, hx: l.x, hy: l.y, dir: l.dir, big: SORTS[l.sort].size > 1, shoal: l.shoal ?? null, ox: l.ox || 0, oy: l.oy || 0, ...(l.grown ? { grown: l.grown, gives: l.gives } : {}), scare: 0, warn: 0, hidden: l.sort === 'lurker' ? 0.6 : 0, state: 'roam', wait: 0, beat0: l.beat });
/** rare: 'run' (a huge shoal), 'oldglider' (twice the size, and it tows you) or 'pale' (a large hunter that makes no sound). */
/** Fills a place. It has numbers of its own, so nothing else about the place depends on it. */
export function populate(site) {
  const r = seeded(site.seed * 31 + site.n * 977 + 5), list = site.roster = [], n = site.n, bed = x => Math.min(site.ground(x), site.deep * 1.3), side = site.side, add = (sort, x, y, more = {}) => list.push({ sort, x, y: clamp(y, 2, site.ground(x) - 0.6), dir: r.chance(0.5) ? 1 : -1, beat: r.range(0, 6), ...more });
  const clear = x => (Math.abs(x) < 4 ? x + 7 * (x < 0 ? -1 : 1) : x), some = (a, b) => clear(r.range(a, b)); site.shoals = [];
  const shoal = (x, y, many) => { site.shoals.push({ x, y, vx: 0, vy: 0, home: x, hy: y, turn: r.range(0, 6), fear: 0 }); for (let i = 0; i < many; i++) add('needle', x + r.range(-1, 1), y + r.range(-0.6, 0.6), { shoal: site.shoals.length - 1, ox: (i - (many - 1) / 2) * 0.62 + r.range(-0.2, 0.2), oy: ((i * 2) % 3 - 1) * 0.5 + r.range(-0.15, 0.15) }); };
  { const x = some(-13, 13); shoal(x, 0.55 * bed(x), site.rare === 'run' ? 15 : 5 + (n > 1 ? 1 : 0)); }
  for (let i = 0; i < 3; i++) { const w = site.weed.length ? r.pick(site.weed) : { x: some(-20, 20) }, x = clamp(w.x + r.range(-1.5, 1.5), -28, 28); add('lantern', x, site.ground(x) - r.range(1, 2.6)); }
  for (let i = 0; i < 1 + (n > 1 ? 1 : 0); i++) { const x = some(-18, 18); add('veil', x, r.range(0.4, 0.75) * bed(x)); }
  const wreck = site.built[0], shelf = site.ledges[2];
  if (n >= 1) { const x = wreck ? wreck.x - (wreck.kind === 'ship' ? 4.6 : 2.6) * Math.sign(wreck.x || 1) : shelf.x + shelf.w / 2, y = wreck ? wreck.y - (wreck.kind === 'ship' ? 5.9 : 7.4) : shelf.y - 1.4; add('warden', x, y); }
  if (n >= 1) for (const l of [site.ledges[0], ...(n > 3 ? [site.ledges[3]] : [])]) { const x = l.x + l.w / 2, dir = site.ground(x + 1.2) > site.ground(x - 1.2) ? 1 : -1; add('lurker', x - dir * 0.3, settle(x, l.y - 1, site.ground, site.slabs) - 0.5, { dir }); }
  if (n >= 2 || site.deep > 22 || site.rare === 'oldglider') { const x = 16 * side; add('glider', x, 0.62 * bed(x), site.rare === 'oldglider' ? { grown: 1.9, gives: [...SORTS.glider.gives, ...SORTS.glider.gives] } : {}); }
  // What a rare place is known for. The pale one makes no sound.
  if (site.rare === 'pale') { const x = 12 * side, y = Math.min(site.ground(x) - 2.5, site.deep * 1.1), h = site.hunters[0] || { vx: 0, vy: 0, turn: r.range(0, 6), mood: 0, full: 0 }; Object.assign(h, site.hunters.length ? {} : { x, y, homeX: x, homeY: y }, { grown: 1.45, pale: true, gives: ['skin', 'skin', 'skin', 'bone', 'bone'] }); if (!site.hunters.length) site.hunters.push(h); }
  site.fish = list.map(born); return site;
}
/** What is left of a place, to save it, and to have it again. An older voyage only knew how many of five. */
export const left = site => site.fish.map(q => q.slot);
export function keepOnly(site, was) { if (Array.isArray(was)) site.fish = site.fish.filter(q => was.includes(q.slot)); else { let less = 5 - was; site.fish = site.fish.filter(q => q.big || q.sort === 'needle' || less-- <= 0); if (less > 0) site.fish = site.fish.filter(q => q.big || less-- <= 0); } }
/** Days go by, and some of what you took comes back. */
export function comeBack(site, many) { if (many > 0 && site.popped) site.jellies.push(...site.popped.splice(0)); const here = new Set(left(site)), gone = site.roster.map((l, i) => i).filter(i => !here.has(i)); for (; many > 0 && gone.length; many--) { const i = gone.splice((site.fish.length * 7 + site.seed) % gone.length, 1)[0]; site.fish.push(born(site.roster[i], i)); } }

/** What strikes picks its spot this long before it goes, and does not change its mind. */
const HOLD = 0.22;

// ---------------------------------------------------------------- how they move
/** Towards a place at a speed; quick: how fast it turns. */
function swim(q, x, y, sp, quick, dt) { const dx = x - q.x, dy = y - q.y, l = Math.hypot(dx, dy) || 1, s = Math.min(sp, l * 2.2), k = 1 - Math.exp(-dt * quick); q.vx += (dx / l * s - q.vx) * k; q.vy += (dy / l * s - q.vy) * k; }
const face = (q, x) => { q.look = x > q.x ? 1 : -1; };
function drift(q, dt, site, r = 0.35) { q.x += q.vx * dt; q.y += q.vy * dt; if (q.y < 1.4) { q.y = 1.4; if (q.vy < 0) q.vy = 0; } push(q, r, site); }
/** Nothing solid between two places. */
export function open(site, a, b) { for (let i = 1; i < 6; i++) { const x = a.x + (b.x - a.x) * i / 6, y = a.y + (b.y - a.y) * i / 6; if (y > site.ground(x)) return false; for (const s of site.slabs) if (x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return false; } return true; }
/** Somewhere to hide: a stand of weed, or a room in a wreck. The nearest that does not lie past you. */
function cover(q, d, site) {
  let best = null, bd = 13; const look = (x, y) => { const l = Math.hypot(x - q.x, y - q.y), past = (x - q.x) * (d.x - q.x) + (y - q.y) * (d.y - q.y) > 0.6 * l * far(q, d); if (l < bd && !past) { bd = l; best = { x, y }; } };
  for (const w of site.weed) if (w.tall > 0.9) look(w.x, w.y - 0.45); for (const b of site.built) for (const [x, y] of b.rooms) look(x, y); return best || { x: clamp(q.x + Math.sign(q.x - d.x || 1) * 6, -30, 30), y: site.ground(clamp(q.x + Math.sign(q.x - d.x || 1) * 6, -30, 30)) - 0.5 };
}

/** Everything that swims, one step on. d: the diver. hurt(seconds, by) and say(type) reach the dive. */
export function live(site, d, dt, { hurt, say, night = 0 }) {
  const speed = Math.hypot(d.vx, d.vy), W = { site, d, dt, hurt, say, night, speed, loud: d.loud ?? speed };
  // In a cloud of silt nobody sees you: to them you are somewhere else entirely. What was after you gives up.
  d.hid = (site.clouds || []).some(q => q.t < 10.5 && Math.hypot(q.x - d.x, q.y - d.y) < q.r * 0.85);
  if (d.hid) { W.d = { x: 999, y: -999, vx: 0, vy: 0, t: d.t, stir: 0 }; W.speed = W.loud = 0; for (const h of site.hunters) if (h.prey === d) { h.prey = h.mark = null; h.mood = h.warn = 0; h.look = 0; h.full = Math.max(h.full, 9); say('gone'); } for (const q of site.fish) { q.mark = null; if (q.sort === 'warden') q.warn = 0; } }
  for (const s of site.shoals || []) flock(s, W);
  for (const q of site.fish) { if (q.held) continue; q.scare = Math.max(0, (q.scare || 0) - dt); (HABIT[q.sort] || HABIT.lantern)(q, W); }
  for (const h of site.hunters) if (!h.held) hunt(h, W);
}
/** A shoal has one mind: where it wants to be. Each fish keeps its place in it, and out of everyone's way. */
function flock(s, W) {
  const { d, dt, site } = W; s.turn += dt; s.fear = Math.max(0, s.fear - dt); const q = far(s, d); if (q < 5.5 && W.loud > 1.35) { if (!s.fear) W.say('scatter'); s.fear = 1.6; }
  let gx = s.home + Math.sin(s.turn * 0.13) * 8, gy = clamp(s.hy + Math.sin(s.turn * 0.21) * 1.6, 2.5, site.ground(clamp(s.x, -33, 33)) - 1.2), sp = 0.75; if (s.fear > 0) { gx = s.x + (s.x - d.x) / (q || 1) * 6; gy = clamp(s.y + (s.y - d.y) / (q || 1) * 3, 2.5, site.ground(clamp(s.x, -33, 33)) - 1.2); sp = 2.6; }
  swim(s, clamp(gx, -29, 29), gy, sp, s.fear > 0 ? 4 : 1, dt); s.x += s.vx * dt; s.y += s.vy * dt;
}
const HABIT = {
  needle(q, W) {
    const { site, d, dt } = W, s = site.shoals?.[q.shoal]; if (!s) return HABIT.lantern(q, W);
    const f = Math.sign(s.vx) || 1, gx = s.x + q.ox * f, gy = s.y + q.oy + Math.sin(d.t * 1.7 + q.beat0) * 0.12; let ax = (gx - q.x) * 3.4 + (s.vx - q.vx) * 2.2, ay = (gy - q.y) * 3.4 + (s.vy - q.vy) * 2.2;
    // Whatever comes near is gone round: you, a hunter, a spear on its way.
    const shun = (o, R, k) => { const dx = q.x - o.x, dy = q.y - o.y, l = Math.hypot(dx, dy) || 0.1; if (l < R) { const p = (R - l) / R * k; ax += dx / l * p; ay += dy / l * p; } }; shun(d, W.loud > 1.35 ? 3.2 : 2.1, 34); for (const h of site.hunters) shun(h, 3.4, 40); if (q.scare > 0 && q.from) shun(q.from, 4, 46);
    q.vx += ax * dt; q.vy += ay * dt; const v = Math.hypot(q.vx, q.vy), most = 3.6; if (v > most) { q.vx *= most / v; q.vy *= most / v; } drift(q, dt, site, 0.25);
  },
  lantern(q, W) {
    const { site, d, dt } = W, l = far(q, d); if ((l < 5.5 && W.loud > 1.35) || q.scare > 1.2) { if (q.state !== 'hide' || !q.to) { q.to = cover(q, d, site); q.state = 'hide'; } q.wait = 3.5; }
    if (q.state === 'hide') {
      const there = Math.hypot(q.to.x - q.x, q.to.y - q.y) < 0.55; if (there) { swim(q, q.to.x, q.to.y, 0.3, 5, dt); q.wait -= dt * (l < 1.6 ? 0 : 1); q.hidden = clamp((q.hidden || 0) + dt * 3, 0, 1); } else { swim(q, q.to.x, q.to.y, 3, 6, dt); q.wait -= dt * 0.4; q.hidden = clamp((q.hidden || 0) - dt * 3, 0, 1); }
      if (q.wait <= 0) q.state = 'roam';
    } else { q.hidden = clamp((q.hidden || 0) - dt * 0.9, 0, 1); if (Math.abs(q.x - q.home) > 4) q.dir = Math.sign(q.home - q.x); swim(q, q.x + q.dir * 3, (q.hy ?? q.y) + Math.sin(d.t * 0.6 + q.home) * 0.7, 0.45, 2, dt); }
    drift(q, dt, site);
  },
  veil(q, W) {
    const { site, d, dt } = W, l = far(q, d); q.shy = Math.max(0, (q.shy || 0) - dt); if ((l < 4.5 && W.loud > 1.5) || q.scare > 1.2) { q.shy = 7; q.flee = 1.5; } q.flee = Math.max(0, (q.flee || 0) - dt); q.still = W.loud < 0.7 ? (q.still || 0) + dt : 0;
    if (q.flee > 0) swim(q, q.x + (q.x - d.x) / (l || 1) * 6, q.y + (q.y - d.y) / (l || 1) * 3, 3, 5, dt);
    else if (!q.shy && l < 10 && d.y > 2 && open(site, q, d)) { q.round = (q.round ?? Math.atan2(q.y - d.y, q.x - d.x)) + q.dir * dt * 0.42; const R = q.still > 2.5 ? 1.6 : 2.7; swim(q, d.x + Math.cos(q.round) * R, d.y + Math.sin(q.round) * R * 0.6, 1.15, 2.4, dt); if (l < 3.4) face(q, d.x); else q.look = 0; }
    else { q.round = undefined; q.look = 0; if (Math.abs(q.x - q.home) > 7) q.dir = Math.sign(q.home - q.x); swim(q, q.x + q.dir * 3, q.hy + Math.sin(d.t * 0.35 + q.home) * 1.2, 0.5, 1.4, dt); }
    drift(q, dt, site, 0.42);
  },
  warden(q, W) {
    const { site, d, dt } = W, l = far(q, d), near = Math.hypot(d.x - q.hx, d.y - q.hy), sees = near < 5.6 && d.y > 1.5 && open(site, q, d); q.rest = Math.max(0, (q.rest || 0) - dt);
    if (q.ram > 0) { q.ram -= dt; if (l < 0.85 && !q.did) { q.did = true; q.ram = Math.min(q.ram, 0.1); W.hurt(site.n > 2 ? 3 : 2, 'Rammed'); d.vx += q.vx * 1.1; d.vy += q.vy * 0.8; W.say('rammed'); } if (q.ram <= 0) { q.rest = 2.6; q.warn = 0; q.look = 0; } return drift(q, dt, site, 0.5); }
    if (q.rest) { swim(q, q.hx, q.hy, 0.9, 1.6, dt); q.warn = 0; return drift(q, dt, site, 0.5); }
    if (sees || (q.warn > 0.55 && near < 7)) {
      if (!q.warn) W.say('flare'); q.warn = Math.min(1, q.warn + dt / (near < 3.2 ? 1.1 : 1.5)); face(q, d.x); const k = clamp(near - 1.8, 0, 2.4) / (near || 1); swim(q, q.hx + (d.x - q.hx) * k * 0.6, q.hy + (d.y - q.hy) * k * 0.6, 1.4, 3, dt);
      if (q.warn >= 1 && (q.mark || near < 4.4)) { q.mark ||= { x: d.x, y: d.y, t: HOLD }; if ((q.mark.t -= dt) <= 0) { const a = Math.hypot(q.mark.x - q.x, q.mark.y - q.y) || 1; q.vx = (q.mark.x - q.x) / a * 5; q.vy = (q.mark.y - q.y) / a * 5; q.ram = 0.72; q.did = false; q.mark = null; W.say('lunge'); } }
    } else { q.mark = null; q.warn = Math.max(0, q.warn - dt * 0.7); if (!q.warn) q.look = 0; swim(q, q.hx + Math.cos(d.t * 0.4 + q.beat0) * 1.5, q.hy + Math.sin(d.t * 0.5 + q.beat0) * 0.4, 0.6, 1.4, dt); }
    drift(q, dt, site, 0.5);
  },
  lurker(q, W) {
    const { d, dt, site } = W, l = Math.hypot(d.x - q.hx, d.y - q.hy); q.rest = Math.max(0, (q.rest || 0) - dt); q.look = q.dir;
    const home = (lean, quick) => { const a = l || 1, k = 1 - Math.exp(-dt * quick), gx = q.hx + (d.x - q.hx) / a * lean, gy = q.hy + Math.min(0.1, (d.y - q.hy) / a * lean); q.vx = (gx - q.x) * k / dt; q.vy = (gy - q.y) * k / dt; q.x = q.x + (gx - q.x) * k; q.y = q.y + (gy - q.y) * k; };
    if (q.scare > 1.2) q.rest = Math.max(q.rest, 4);
    if (q.snap > 0) { q.snap -= dt; home(1.9, 16); if (!q.did && far(q, d) < 0.85) { q.did = true; W.hurt(site.n > 2 ? 3 : 2, 'Bitten'); d.vx += Math.sign(d.x - q.hx || 1) * 3; d.vy -= 1; W.say('rammed'); } if (q.snap <= 0) { q.rest = 3; q.warn = 0; } q.hidden = 0; return; }
    const near = l < 3 && !q.rest && open(site, { x: q.hx, y: q.hy - 0.2 }, d); if (near) { if (!q.warn) W.say('flare'); q.warn = Math.min(1, q.warn + dt / 1.15); if (Math.abs(d.x - q.hx) > 0.3) q.dir = Math.sign(d.x - q.hx); if (q.warn >= 1 && l < 2.4) { q.snap = 0.34; q.did = false; W.say('lunge'); } } else q.warn = Math.max(0, q.warn - dt);
    q.hidden = q.rest ? Math.min(1, q.hidden + dt * 4) : clamp(0.6 - q.warn, 0, 1); home(q.rest ? 0 : 0.25 + q.warn * 0.6, 4);
  },
  glider(q, W) {
    const { site, d, dt } = W, l = far(q, d); if (Math.abs(q.x) > 25) q.dir = -Math.sign(q.x); if (q.scare > 1.2 || (l < 3 && W.loud > 1.8)) q.flee = 1.4; q.flee = Math.max(0, (q.flee || 0) - dt);
    const y = clamp(q.hy + Math.sin(d.t * 0.22 + q.beat0) * 2, 3, site.ground(clamp(q.x + q.dir * 3, -33, 33)) - 1.8); swim(q, q.x + q.dir * 5, q.flee ? q.y - 3 : y, q.flee ? 2.6 : 1.0, 1.1, dt); drift(q, dt, site, 0.6);
  },
};
/** The hunter circles in the dark. A bright jar brings it, and so does a fish that struggles on a line. Go slow and dim, and it loses you.
 *  It comes close, rears with its jaws open, and then goes straight for where you are: whoever swims across its way is missed. */
const REAR = 0.8, DASH = 7.2;
export function hunt(h, W) {
  const { site, d, dt, night } = W, q = far(h, d) || 1, lit = d.stir > 0.45 && q < 11 + 2 * night && d.y > 6 - 3 * night;   // by night your jar shows from further off, and nearer the surface
  h.full = Math.max(0, h.full - dt); h.turn += dt; h.warn ??= 0; h.rest = Math.max(0, (h.rest || 0) - dt); const move = (x, y, sp, quick = 2.2) => { const ax = x - h.x, ay = y - h.y, a = Math.hypot(ax, ay) || 1, k = 1 - Math.exp(-dt * quick); h.vx += (ax / a * sp - h.vx) * k; h.vy += (ay / a * sp - h.vy) * k; }, go = () => { h.x += h.vx * dt; h.y = Math.max(3, h.y + h.vy * dt); push(h, 0.5, site); };
  // On its way: it can't turn any more.
  if (h.dash > 0) {
    h.dash -= dt; go(); const on = h.prey;
    if (on === d ? q < 0.88 : on && far(h, on) < 0.8) { h.dash = 0; h.warn = 0; h.mood = 0; if (on === d) { h.full = 9; W.hurt(6, 'Bitten'); d.vx += (d.x - h.x) / q * 5; d.vy += (d.y - h.y) / q * 5; W.say('bitten'); } else { h.full = 16; h.ate = true; const i = site.fish.indexOf(on); if (i >= 0) site.fish.splice(i, 1); on.eaten = true; W.say('eaten', { it: on }); } }
    else if (h.dash <= 0) { h.warn = 0; h.rest = 1.7; h.missed = (h.missed || 0) + 1; if (h.missed > 2) { h.full = 8; h.missed = 0; h.mood = 0; } W.say('gone'); } return;
  }
  const was = h.mood, bait = !h.full && site.fish.find(f => f.held && far(f, h) < 13 && f.y > 3); h.mood = clamp(h.mood + (lit && !h.full ? 0.32 : bait ? 0.5 : -0.3) * dt, 0, 1.2); if (was < 0.7 && h.mood >= 0.7 && !h.pale) W.say('hunted'); if (!h.mood) h.missed = 0;
  // What it is after: what struggles, then you, then some fish it happens on, once in a dive.
  let prey = null; if (!h.full) { if (bait && h.mood > 0.3) prey = bait; else if (h.mood >= 0.7) prey = d; else if (!h.ate && h.turn > 9) prey = site.fish.find(f => !f.big && !(f.hidden > 0.5) && far(f, h) < 6.5 && open(site, h, f)) || null; } if (prey !== h.prey) { h.prey = prey; h.warn = 0; h.mark = null; }
  if (h.full) { h.warn = 0; move(h.homeX, h.homeY, 2.6); } else if (h.rest) move(h.x + h.vx, h.y + 0.4, 0.5, 2.5);
  else if (prey) {
    const l = far(h, prey); if (h.warn > 0 || (l < 3.9 && open(site, h, prey))) {
      if (!h.warn && prey === d && !h.pale) W.say('rear'); h.warn = Math.min(1, h.warn + dt / (prey === d ? REAR : 0.45)); move(h.x + (h.x - prey.x) * 0.3, h.y + (h.y - prey.y) * 0.3 - 0.15, 0.5, 5); h.look = prey.x > h.x ? 1 : -1;
      if (h.warn >= 1) h.mark ||= { x: prey.x + (prey === d ? 0 : (prey.vx || 0) * l / DASH), y: prey.y, t: HOLD };
      if (h.mark && (h.mark.t -= dt) <= 0) { const tx = h.mark.x - h.x, ty = h.mark.y - h.y, a = Math.hypot(tx, ty) || 1; h.vx = tx / a * DASH; h.vy = ty / a * DASH; h.dash = 0.78; h.look = 0; h.mark = null; if (prey === d || q < 9) W.say('lunge'); if (l > 6) { h.dash = 0; h.warn = 0; } }
    } else { h.look = 0; move(prey.x, prey.y, prey === d ? 1.95 : 2.6); }
  } else { h.look = 0; move(h.homeX + Math.cos(h.turn * 0.25) * 5, h.homeY + Math.sin(h.turn * 0.4) * 2, 0.8); }
  go();
}
/** Jellies hang where the light suits them: lower by day, higher by night. One that a spear went through is out, for a while. */
export function jelly(j, W) {
  const { d, dt, night } = W; j.beat += dt; j.y0 ??= j.y; const to = Math.max(2.5, j.y0 * (1 - 0.35 * night)); j.y -= Math.max(0, Math.sin(j.beat * 1.6)) * 0.35 * dt - 0.111 * dt; j.y += clamp(to - j.y, -1, 1) * 0.06 * dt; j.sting = Math.max(0, j.sting - dt); j.dim = Math.max(0, (j.dim || 0) - dt);
  if (!j.sting && !j.dim && Math.hypot(j.x - d.x, j.y - d.y) < 0.95) { j.sting = 3; W.hurt(4, 'Jellyfish'); d.vx += Math.sign(d.x - j.x || 1) * 2.5; W.say('sting'); }
}
/** Something went by close: those near it are off. */
export function startle(site, x, y, R = 2.2) { for (const q of site.fish) if (!q.held && Math.hypot(q.x - x, q.y - y) < R) { q.scare = 1.6; q.from = { x, y }; if (q.shoal != null && site.shoals?.[q.shoal]) site.shoals[q.shoal].fear = 1.2; } }
