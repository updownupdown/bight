// Fishing off the raft with a hand line, and nothing but the rules of it. How it looks, from the side or from above, is somebody else's business:
// all this file knows is how far out things are, in metres along the line.
//
// ready → aim (hold: the rod swings) → fly → wait (small dips are nibbles) → bite (strike!) → fight (hold to pull, let go to ease) → landed
import { clamp } from './util.js';

export const NEAREST = 2.4, FARTHEST = 9.5, SWING = 2.4, LINE = 13;   // metres a cast can go, how fast the rod swings, how much line there is
export const TIRED = 7;   // seconds of pulling that wear out the smallest fish
const SIZES = { 1: { fish: 1, window: 1.15 }, 2: { fish: 2, window: 1.0 }, 3: { fish: 3, window: 0.9 } };

/** luck: a seeded chance. rich: a good fishing ground. deep: metres of water. dim: dawn or dusk, when the big ones come up. */
export function makeFishing({ luck, rich = false, deep = 20, dim = false } = {}) {
  const f = { stage: 'ready', t: 0, clock: 0, power: 0, float: 0, dip: 0, shoal: [], fish: null, out: 0, tension: 0, run: 0, caught: [], events: [], held: false, best: 0 }; let id = 0, back = 0, plan = null, strain = 0, slack = 0, beat = 0;
  const say = (type, more) => f.events.push({ type, ...more }), to = stage => { f.stage = stage; f.t = 0; }, many = rich ? 5 : 3;
  const size = () => { const q = luck.next() + (dim ? 0.16 : 0) + (deep > 24 ? 0.08 : 0) + (rich ? 0.05 : 0); return q > 0.9 ? 3 : q > 0.58 ? 2 : 1; };
  const come = at => f.shoal.push({ id: ++id, at: at ?? luck.range(3.6, FARTHEST - 0.3), size: size(), way: luck.chance(0.5) ? 1 : -1, pace: luck.range(0.18, 0.45), fade: at == null ? 0 : 1 }); for (let i = 0; i < many; i++) come(3.4 + (i + luck.next()) * (FARTHEST - 3.6) / many);
  const gone = q => { f.shoal = f.shoal.filter(o => o !== q); back = back || luck.range(5, 9); }, home = why => { if (why) say(why); f.fish = null; f.tension = f.run = 0; plan = null; to('ready'); };
  /** A fish has seen the bait: so long until it is there, then so many nibbles, then it bites. */
  const lure = (who, wait) => { plan = { who, wait, nibbles: Math.floor(luck.range(0, who?.size === 3 ? 2 : 4)) }; };
  f.wait = () => plan; f.window = () => SIZES[f.fish?.size || 1].window;
  f.step = (dt, hold = false) => {
    const press = hold && !f.held, let_ = !hold && f.held; f.held = hold; f.t += dt; f.clock += dt; f.dip = Math.max(0, f.dip - dt * 3.2);
    for (const q of f.shoal) { q.fade = Math.min(1, q.fade + dt * 0.6); if (plan?.who === q) { q.at += clamp(f.float - q.at, -1, 1) * Math.min(1, dt * 1.6); continue; } q.at += q.way * q.pace * dt; if (q.at > FARTHEST - 0.2 || q.at < 3) q.way = q.at < 3 ? 1 : -1; } if (back > 0 && (back -= dt) <= 0) { back = 0; come(); if (f.shoal.length < many) back = luck.range(5, 9); }
    if (f.stage === 'ready') { if (press) { to('aim'); f.power = 0; } }
    else if (f.stage === 'aim') { f.power = 0.5 - 0.5 * Math.cos(f.t * SWING); f.float = NEAREST + f.power * (FARTHEST - NEAREST); if (let_) { to('fly'); say('cast'); } }
    else if (f.stage === 'fly') { if (f.t > 0.55) { to('wait'); const q = [...f.shoal].sort((a, b) => Math.abs(a.at - f.float) - Math.abs(b.at - f.float))[0]; if (q && Math.abs(q.at - f.float) < 1.7) lure(q, luck.range(1, 2.4) + Math.abs(q.at - f.float) * 0.6); else lure(null, luck.range(8, 13)); } }
    else if (f.stage === 'wait') {
      if (press) { const early = f.dip > 0 || (plan.who && plan.wait <= 0); if (early && plan.who) gone(plan.who); home(early ? 'early' : 'reeled'); return; }
      // One that swims by takes a look.
      if (!plan.who) { const q = f.shoal.find(q => Math.abs(q.at - f.float) < 0.7); if (q) lure(q, luck.range(0.8, 1.8)); }
      if ((plan.wait -= dt) <= 0) { if (plan.nibbles-- > 0) { f.dip = 0.45; say('nibble'); plan.wait = luck.range(0.55, 1.25); } else { f.fish = { size: plan.who?.size || 1, tired: 0 }; if (plan.who) gone(plan.who); to('bite'); say('bite'); } }
    } else if (f.stage === 'bite') {
      f.dip = 1; if (press) { f.out = f.float; f.tension = 0.35; f.run = 0; strain = slack = 0; beat = luck.range(0.9, 1.7); to('fight'); say('struck', { size: f.fish.size }); } else if (f.t > f.window()) { f.fish = null; say('slipped'); to('wait'); lure(null, luck.range(3, 6)); }
    } else if (f.stage === 'fight') {
      const q = f.fish, z = q.size - 1, spent = clamp(q.tired / (TIRED + z * 4), 0, 1); beat -= dt; if (beat <= 0) { if (f.run) { f.run = 0; beat = luck.range(1.3, 2.4) * (1 + spent); } else if (luck.chance(1 - spent * 0.75)) { f.run = 1; beat = luck.range(0.8, 1.3) + z * 0.2; say('run'); } else beat = 1; }
      // Pulling brings it in and strains the line. It strains far more while the fish runs, so then you give it line.
      if (hold) { f.tension += dt * (f.run ? 1.05 + z * 0.3 : 0.26 + z * 0.06); f.out -= dt * (f.run ? 0.1 : 1.45 - z * 0.22); q.tired += dt; } else { f.tension -= dt * (f.run ? 0.45 : 0.95); f.out += dt * (f.run ? 1.15 + z * 0.2 : 0.12); }
      f.tension = clamp(f.tension, 0, 1); f.out = Math.min(LINE, f.out); f.float = f.out; strain = f.tension >= 1 ? strain + dt : 0; slack = f.tension <= 0 && !hold ? slack + dt : 0; f.strain = strain;
      if (strain > 0.35) return home('snapped'); if (slack > 2.2) return home('slipped');
      if (f.out <= 1.5) { f.best = Math.max(f.best, q.size); f.caught.push(q.size); say('landed', { size: q.size, n: SIZES[q.size].fish, bone: q.size === 3 }); to('landed'); f.tension = f.run = 0; }
    } else if (f.stage === 'landed' && f.t > 0.9 && !hold) home();
  };
  return f;
}
/** What to press, for anyone who knows how. slow: how long they take to see a bite. */
export function angler({ slow = 0.35, ease = 0.8 } = {}) {
  let rest = 0; return f => {
    if (f.stage === 'ready') return f.t > 0.15; if (f.stage === 'aim') return !f.shoal.some(q => Math.abs(q.at + q.way * q.pace * 0.5 - f.float) < 0.5) || f.t < 0.2; if (f.stage === 'bite') return f.t > slow;
    if (f.stage === 'fight') { if (f.tension > ease || (f.run && f.tension > 0.3)) rest = 1; if (f.tension < 0.35 && !f.run) rest = 0; return !rest; } return false;
  };
}
