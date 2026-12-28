// Spearing: aim, throw, hit or miss, and bringing in what is on the line. Only rules here, no drawing.
//
// One thumb swims on, the other slides on the button the way the spear should go, and lets go to throw. A short tap throws at what is nearest.
// Waiting for the arm to be full back throws further; letting go just as it gets there (`ripe`) hits harder. Whoever ignores that still hits.
// The spear hangs on a cord. A miss costs the seconds it takes to come back, and warns whatever was near. It is never lost.
// What is small comes off at once. What is big has to tire: hold to pull it in, ease off while it runs.
import { clamp } from './util.js';
import { SORTS, open, sortOf, startle } from './life.js';

/** draw: seconds until the arm is full back. reach: metres. speed: metres a second. hold: what is hit stays on. pierce: goes through plates, and kills a hunter. wide: how much further to the side it hits, many: how many small fish it holds at once; on big ones it slides off. */
export const ARMS = {
  spear: { name: 'Stone spear', draw: 0.55, reach: 5.6, speed: 13, bite: 1, hold: false, pierce: false },
  barbs: { name: 'Bone barbs', draw: 0.55, reach: 6.6, speed: 14, bite: 1.25, hold: true, pierce: false },
  fork: { name: 'Fork', draw: 0.32, reach: 3.9, speed: 13, bite: 0.6, hold: false, pierce: false, wide: 0.42, many: 3 },
  harpoon: { name: 'Bronze harpoon', draw: 0.95, reach: 7.4, speed: 16, bite: 2.2, hold: true, pierce: true },
};
const BELL = 0.42, RIPE = 0.24, FOCUS = 1.5, CORD = 7.5, SLOW = 0.38;

/** d: the dive. o: { slow, arm }. ask, once a step: { down, dir: [x, y] or null, off (let go now, and nothing is thrown) } */
export function makeSpear(d, { slow = false, arm = 'spear' } = {}) {
  const A = ARMS[arm], site = d.site, say = (type, more) => d.events.push({ type, ...more });
  const s = { slow, arm, A, stage: 'ready', t: 0, k: 0, ripe: 0, dir: [d.face || 1, 0], x: d.x, y: d.y, vx: 0, vy: 0, len: 0, prey: null, fight: null, focus: FOCUS, wait: 0, will: null, note: null, hits: 0, throws: 0, down: false, load: [], wills: [] }, SIDE = A.wide || 0;
  const targets = () => (d.stone ? [] : [...site.fish.filter(q => !(q.hidden > 0.75) && !q.held), ...site.hunters]), isHunter = q => site.hunters.includes(q), isJelly = q => site.jellies.includes(q), jellies = () => (d.stone ? [] : site.jellies), radius = q => (isJelly(q) ? BELL : isHunter(q) ? SORTS.hunter.r : sortOf(q).r) * (q.grown || 1), spec = q => (isHunter(q) ? SORTS.hunter : sortOf(q));
  const unit = (x, y) => { const l = Math.hypot(x, y); return l > 1e-3 ? [x / l, y / l] : null; };
  const power = () => 0.45 + 0.55 * s.k;

  /** How the spear would fly: where it is after t seconds. Water slows it, and it sinks a little. */
  const DRAG = 1.15, flown = (v, t) => v * (1 - Math.exp(-DRAG * t)) / DRAG, reachOf = p => A.reach * (0.5 + 0.5 * p);
  /** What it would hit if it went that way now, with everything going on as it goes: { q, t } or null. */
  function foresee(dir, p, wide = 0, among = targets()) {
    const v = A.speed * (0.6 + 0.4 * p), R = reachOf(p); let best = null; for (const q of among) { const l0 = Math.hypot(q.x - d.x, q.y - d.y); if (l0 > R + 1.2) continue; for (let t = 0.02; t < 1.1; t += 0.03) { const l = flown(v, t) + 0.5; if (l > R) break; const qx = q.x + (q.vx || 0) * t, qy = q.y + (q.vy || 0) * t; if (Math.hypot(d.x + dir[0] * l - qx, d.y + dir[1] * l + 0.25 * t * t - qy) < radius(q) + 0.12 + SIDE + wide) { if (!best || t < best.t) best = { q, t }; break; } } }
    return best && open(site, d, best.q) ? best : null;
  }
  /** A little help: when the throw would pass close by something, it bends towards it, by a few degrees at most. */
  function helped(dir, p) {
    if (foresee(dir, p)) return dir; const near = foresee(dir, p, 0.42) || (foresee(dir, p, 0, jellies()) ? null : foresee(dir, p, 0.3, jellies())); if (!near) return dir; const { q, t } = near, to = unit(q.x + (q.vx || 0) * t - d.x, q.y + (q.vy || 0) * t - d.y); if (!to) return dir;
    const a = Math.atan2(dir[1], dir[0]), b = Math.atan2(to[1], to[0]), by = clamp(Math.atan2(Math.sin(b - a), Math.cos(b - a)), -0.12, 0.12); return [Math.cos(a + by), Math.sin(a + by)];
  }
  /** Who only taps throws at what is nearest, where it is now. A jellyfish only when it is much nearer than any fish. */
  const nearby = () => { let best = null, bd = reachOf(power()); for (const q of targets()) { const l = Math.hypot(q.x - d.x, q.y - d.y) - (isHunter(q) ? 2 : 0); if (l < bd && open(site, d, q)) { bd = l; best = q; } } for (const q of jellies()) { const l = Math.hypot(q.x - d.x, q.y - d.y) + 1.5; if (l < bd + (best ? 0 : 1.5) && open(site, d, q)) { bd = l; best = q; } } return best; };
  s.foresee = foresee; s.power = power; s.reach = () => reachOf(power());

  // ---------------------------------------------------------------- the arm
  function begin() { s.stage = 'aim'; s.t = s.k = s.ripe = 0; s.led = false; say('draw'); }
  function cancel() { s.stage = 'ready'; s.k = s.t = 0; s.will = null; }
  /** Lets go. */
  function loose() {
    const p = power(); s.popped = false; s.clean = s.ripe > 0; s.throws++; s.will = null; if (Math.abs(s.dir[0]) > 0.15) d.face = Math.sign(s.dir[0]);
    const dir = helped(s.dir, p), v = A.speed * (0.6 + 0.4 * p) * (s.clean ? 1.12 : 1); s.dir = dir; s.stage = 'fly'; s.t = 0; s.len = 0; s.max = reachOf(p) * (s.clean ? 1.08 : 1); s.x = d.x + dir[0] * 0.5; s.y = d.y + dir[1] * 0.5; s.vx = dir[0] * v; s.vy = dir[1] * v; d.vx -= dir[0] * 0.7; d.vy -= dir[1] * 0.7; say('fling');
  }
  /** Hits something between two places? */
  function struck(x0, y0, x1, y1, wide = 0.12) { let best = null, bt = 2; const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1e-6; for (const q of targets()) { const u = clamp(((q.x - x0) * dx + (q.y - y0) * dy) / l2, 0, 1), m = Math.hypot(x0 + dx * u - q.x, y0 + dy * u - q.y); if (m < radius(q) + wide + SIDE && u < bt) { bt = u; best = q; } } return best; }
  function solid(x, y) { if (y > site.ground(x)) return true; for (const b of site.slabs) if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return true; return false; }
  function back(why) { if ((s.popped || s.load.length) && why === 'missed') why = null; if (s.load.length) startle(site, s.x, s.y, 3); s.stage = 'back'; s.wait = why === 'missed' ? 0.3 : why === 'stuck' ? 0.45 : 0; if (why) { say(why); s.note = { type: why, x: s.x, y: s.y, t: 0 }; startle(site, s.x, s.y); } }

  /** Onto the prongs: small ones stay there and the fork goes on. A big one shrugs it off. Says whether it stops there. */
  function prong(q) {
    if (spec(q).size > 1) { s.note = { type: 'glance', x: s.x, y: s.y, t: 0 }; say('glance'); if (isHunter(q)) { q.full = Math.max(q.full, 4); q.mood = q.warn = q.dash = 0; q.mark = null; } else { q.scare = 1.6; q.from = { x: d.x, y: d.y }; } back(null); s.wait = 0.35; return true; }
    s.hits++; q.held = true; q.hidden = 0; q.warn = 0; q.slip = [-0.10 - 0.05 * s.load.length, [0, 0.24, -0.24][s.load.length]]; s.load.push(q); s.note = { type: s.clean ? 'clean' : 'hit', x: q.x, y: q.y, t: 0 }; say('pierce', { it: { kind: 'fish' }, clean: s.clean }); if (s.load.length >= A.many) { back(null); return true; } return false;
  }
  /** What is on the prongs goes where they go. */
  const carry = () => { const l = Math.hypot(s.dir[0], s.dir[1]) || 1, ux = s.dir[0] / l, uy = s.dir[1] / l; s.load = s.load.filter(q => !q.eaten); for (const q of s.load) { q.vx = -ux; q.vy = -uy; q.x = s.x + ux * q.slip[0] - uy * q.slip[1]; q.y = s.y + uy * q.slip[0] + ux * q.slip[1]; } };
  const unload = () => { for (const q of s.load.splice(0)) { q.held = false; d.bring(q); } };
  function pierce(q) {
    s.hits++; const S = spec(q), ang = Math.atan2(s.vy || s.dir[1], s.vx || s.dir[0]), front = q.sort === 'warden' && !q.rest && (q.look || Math.sign(q.vx) || 1) * Math.cos(ang) < -0.35;
    if (front && !A.pierce && !s.clean && s.k < 0.95) { s.note = { type: 'glance', x: s.x, y: s.y, t: 0 }; say('glance'); q.warn = Math.max(q.warn, 0.6); s.stage = 'back'; s.wait = 0.35; return; }
    s.note = { type: s.clean ? 'clean' : 'hit', x: q.x, y: q.y, t: 0 }; say('pierce', { it: { kind: 'fish' }, clean: s.clean }); startle(site, s.x, s.y, 3);
    if (isHunter(q) && !A.pierce) { q.full = 14; q.mood = q.warn = q.dash = 0; q.mark = null; q.vx = s.dir[0] * 5; q.vy = s.dir[1] * 5; say('driven'); s.stage = 'back'; s.wait = 0.2; return; }
    q.held = true; q.hidden = 0; q.warn = 0; q.ram = q.snap = q.dash = 0; q.mark = null; s.prey = q;
    if (S.size === 1) { s.stage = 'back'; s.wait = 0; return; }
    q.vigor ??= S.vigor * (q.grown || 1); q.vigor -= 0.55 * A.bite * (s.clean ? 1.8 : 1) * power(); s.stage = 'fight'; s.fight = { full: S.vigor * (q.grown || 1), size: S.size, len: Math.min(CORD, Math.hypot(q.x - d.x, q.y - d.y) + 0.3), strain: 0, run: 0.7, rest: 0, swing: q.x >= d.x ? 1 : -1, beat: 0, sweet: 0, t: 0, n: 1 };
  }

  // ---------------------------------------------------------------- what is on the line
  function fight(dt, ask) {
    const q = s.prey, f = s.fight, pull = !!ask.down, dx = q.x - d.x, dy = q.y - d.y, l = Math.hypot(dx, dy) || 0.01, ux = dx / l, uy = dy / l; f.t += dt; f.pull = pull;
    if (q.eaten) { s.prey = null; s.fight = null; s.note = { type: 'eaten', x: q.x, y: q.y, t: 0 }; s.stage = 'back'; s.wait = 0.3; return; }
    if (q.vigor <= 0) { if (!q.spent) say('spentfish'); q.spent = true; q.vx = q.vy = 0; f.len -= dt * 3.6; const k = Math.max(0.4, f.len); q.x = d.x + ux * k; q.y = d.y + uy * k; if (f.len <= 0.7) return caught(); s.x = q.x; s.y = q.y; return; }
    // It runs, and it rests. While it rests the cord comes in, and pulling just as it turns is worth most.
    if (f.run > 0) { f.run -= dt; if (f.run <= 0) { f.rest = 1.0 + 0.15 * f.size * 0.5 + 0.25 * Math.sin(f.t * 7); f.sweet = 0.34; say('turn'); } } else { f.rest -= dt; f.sweet = Math.max(0, f.sweet - dt); if (f.rest <= 0) { f.run = 0.75 + 0.14 * f.size + 0.2 * Math.cos(f.t * 5); f.swing = Math.sin(f.t * 3.1 + q.id) > 0 ? 1 : -1; f.n++; say('tow'); } }
    const running = f.run > 0, strong = clamp(q.vigor / f.full, 0.25, 1);
    if (running) {
      // Away from you, and a little to one side, but not into the ground.
      let ax = ux - uy * 0.55 * f.swing, ay = uy + ux * 0.55 * f.swing; if (q.y > site.ground(q.x) - 1) ay = Math.min(ay, -0.4); const sp = (1.5 + 0.45 * f.size) * strong; q.vx += (ax * sp - q.vx) * Math.min(1, dt * 5); q.vy += (ay * sp - q.vy) * Math.min(1, dt * 5);
      if (pull) { f.strain += dt / (A.hold ? 1.5 : 1); q.vigor -= dt * 0.35; } else { f.strain = Math.max(0, f.strain - dt * 1.6); f.len = Math.min(CORD, f.len + dt * 2.4); q.vigor -= dt * 0.45; }
      if (f.strain >= 1) { if (!A.hold) return torn(); f.strain = 0.35; f.len = Math.min(CORD, f.len + 1.6); s.note = { type: 'slip', x: q.x, y: q.y, t: 0 }; say('heave'); }
    } else {
      q.vx *= Math.exp(-dt * 3); q.vy *= Math.exp(-dt * 3); f.strain = Math.max(0, f.strain - dt * 1.1);
      if (pull && !f.was && f.sweet > 0) { f.len -= 0.5; q.vigor -= 0.45 * A.bite; f.sweet = 0; s.note = { type: 'sweet', x: q.x, y: q.y, t: 0 }; say('ripe'); }
      if (pull) { f.len -= dt * 2.3 / (0.7 + 0.2 * f.size); q.vigor -= dt * 0.8 * A.bite ** 0.4; f.beat -= dt; if (f.beat <= 0) { f.beat = 0.42; say('heave'); } }
    }
    f.was = pull; f.len = Math.max(0.8, f.len); q.x += q.vx * dt; q.y = clamp(q.y + q.vy * dt, 0.8, site.ground(q.x) - 0.35); q.look = 0;
    // The cord is as long as it is. Whoever is lighter comes along.
    const nx = q.x - d.x, ny = q.y - d.y, now = Math.hypot(nx, ny) || 0.01; if (now > f.len) { const over = now - f.len, mine = clamp(0.18 + 0.13 * f.size, 0, 0.7) * strong, k = Math.min(1, dt * 9); q.x -= nx / now * over * (1 - mine) * k * 1.4; q.y -= ny / now * over * (1 - mine) * k * 1.4; d.vx += nx / now * over * mine * dt * 13; d.vy += ny / now * over * mine * dt * 13; }
    if (f.len <= 0.85 && q.vigor < f.full * 0.35) q.vigor = 0; s.x = q.x; s.y = q.y;
  }
  /** A jellyfish comes apart, and the spear goes on. It gives nothing, but it is out of the way until another drifts in. */
  function burst(j) { site.jellies.splice(site.jellies.indexOf(j), 1); (site.burst ||= []).push({ x: j.x, y: j.y, t: 0 }); (site.popped ||= []).push(j); s.hits++; s.popped = true; s.note = { type: 'hit', x: j.x, y: j.y, t: 0 }; say('popped'); }
  function torn() { const q = s.prey; q.held = false; q.scare = 2.5; q.from = { x: d.x, y: d.y }; if (q.rest !== undefined || q.sort === 'warden') q.rest = 3; if (isHunter(q)) { q.full = 6; q.mood = 0; } s.note = { type: 'torn', x: q.x, y: q.y, t: 0 }; s.prey = s.fight = null; s.stage = 'back'; s.wait = 0.4; say('torn'); }
  function caught() { const q = s.prey; s.prey = s.fight = null; q.held = false; s.note = { type: 'got', x: d.x, y: d.y - 0.6, t: 0 }; if (isHunter(q)) { q.sort = 'hunter'; say('killed'); } d.bring(q); s.stage = 'ready'; s.lull = 0.15; }
  /** The dive is over. What is on the line and nearly done comes up with you; the rest swims off. */
  s.end = home => { if (home) unload(); else for (const q of s.load.splice(0)) { q.held = false; q.scare = 2; } const q = s.prey; if (!q) return; if (home) { s.fight = null; caught(); } else { q.held = false; q.scare = 2; s.prey = s.fight = null; } };

  // ---------------------------------------------------------------- one step
  /** Time runs slower while you aim, for as long as your focus lasts. real: seconds on the clock. */
  s.time = real => { if (s.slow && s.stage === 'aim') { if (s.focus <= 0) return real; s.focus -= real; return real * SLOW; } s.focus = Math.min(FOCUS, s.focus + real * 0.6); return real; };
  /** How much of your swimming is left while the arm is busy. */
  s.drag = () => (s.stage === 'aim' ? 0.55 : s.stage === 'fight' ? 0.7 : 1);
  s.step = (dt, ask, real = dt) => {
    ask ||= {}; if (s.note && (s.note.t += real) > 1.1) s.note = null; s.lull = Math.max(0, (s.lull || 0) - real); const press = ask.down && !s.down, lift = !ask.down && s.down; s.down = !!ask.down;
    if (d.stone) { if (s.stage === 'aim') cancel(); return; }
    if (press && s.stage === 'ready' && !s.lull) begin(); else if (press) s.eager = real;   // pressed too early: it starts as soon as the spear is back
    if (s.stage === 'ready' && s.eager && ask.down && !s.lull) { s.eager = 0; begin(); } if (lift) s.eager = 0;
    if (s.stage === 'aim') {
      s.t += real; const was = s.k; s.k = clamp(s.t / A.draw, 0, 1); if (was < 1 && s.k >= 1) { s.ripe = RIPE; say('ripe'); } else if (s.ripe > 0) s.ripe -= real; if (ask.dir && ask.down) { s.dir = ask.dir; s.led = true; } else if (ask.down && !s.led) { const q = nearby(); if (q) s.dir = unit(q.x - d.x, q.y - d.y) || s.dir; }
      if (s.k >= 1 && s.ripe <= 0) { const w = 0.02 * Math.sin(s.t * 11); s.dir = [s.dir[0] - s.dir[1] * w, s.dir[1] + s.dir[0] * w]; }
      if (ask.off) { s.will = null; s.wills = []; } else { const to = helped(s.dir, power()); s.will = (foresee(to, power()) || foresee(to, power(), 0, jellies()))?.q || null; s.wills = !s.will ? [] : A.many ? targets().filter(q => spec(q).size === 1).map(q => foresee(to, power(), 0, [q])).filter(Boolean).sort((a, b) => a.t - b.t).slice(0, A.many).map(o => o.q) : [s.will]; } s.off = !!ask.off; if (lift) { if (ask.off) cancel(); else loose(); } return;
    }
    if (s.stage === 'fly') {
      const n = Math.max(1, Math.ceil(Math.hypot(s.vx, s.vy) * dt / 0.12)), h = dt / n; for (let i = 0; i < n; i++) { const x0 = s.x, y0 = s.y; s.x += s.vx * h; s.y += s.vy * h; s.len += Math.hypot(s.x - x0, s.y - y0); s.vx *= Math.exp(-DRAG * h); s.vy = s.vy * Math.exp(-DRAG * h) + 0.5 * h; const q = struck(x0, y0, s.x, s.y); if (q && A.many) { if (prong(q)) return carry(); } else if (q) return pierce(q); const j = site.jellies.find(j => Math.hypot(j.x - s.x, j.y - s.y) < BELL + 0.12 + SIDE * 0.7); if (j) burst(j); if (solid(s.x, s.y)) return back('stuck'); if (s.y < 0.2) return back('missed'); }
      if (s.len > s.max) back('missed'); carry(); return;
    }
    if (s.stage === 'back') {
      if ((s.wait -= dt) > 0) { s.y = Math.min(s.y + 0.25 * dt, site.ground(s.x) - 0.1); carry(); return; } const dx = d.x - s.x, dy = d.y - s.y, l = Math.hypot(dx, dy) || 0.01, v = Math.min(l, (s.prey ? 8 : 9.5) * dt); s.x += dx / l * v; s.y += dy / l * v; s.dir = l > 0.6 ? [-dx / l, -dy / l] : s.dir; if (s.prey) { s.prey.x = s.x; s.prey.y = s.y; s.prey.vx = dx / l; s.prey.vy = dy / l; if (s.prey.eaten) s.prey = null; } carry(); if (l < 0.55) { if (s.prey) caught(); unload(); s.stage = 'ready'; } return;
    }
    if (s.stage === 'fight') fight(dt, ask);
    if (s.stage === 'ready') { s.x = d.x; s.y = d.y; if (ask.dir) s.dir = ask.dir; }
  };
  return s;
}
