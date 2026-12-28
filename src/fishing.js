// Fishing off the raft: the rules, and what a thumb does. Two poles, and they handle differently.
// It knows nothing of how it looks. Places are metres out from the raft (x) and metres deep (y). The thumb is measured in quarters
// of the short side of the screen: out is away from the raft, up is up, whichever way the picture lies.
//
//   ready → load (draw the pole back) → fly (flick) → bait (bring it to life) → bite (flick up!) → fight → landed
//   wood:  short line. The thumb bobs the bait. In a fight, flick up whenever the fish turns toward you.
//   reel:  long line that sinks. Circle the thumb to reel, hold still to hold, lift the thumb to let line run.
import { clamp } from './util.js';

export const POLES = { wood: { near: 2.2, far: 8.5, rest: 1.5, aware: 3.3, lively: [0.12, 1.15] }, reel: { near: 4, far: 17, rest: 6.6, aware: 4.2, lively: [0.3, 1.9] } };
export const FOOD = { 1: 1, 2: 2, 3: 3, 4: 6 }, BONES = { 1: 0, 2: 0, 3: 1, 4: 2 }, WINDOW = { 1: 1.2, 2: 1.1, 3: 1, 4: 0.95 }, FLICK = 2.4, HARD = 17;   // how fast a flick is, and how hard is too hard
const DEPTH = { 1: [0.5, 1.4], 2: [1, 2.2], 3: [1.8, 3.2], 4: [3.4, 6.2] }, LIFTS = { 1: 2, 2: 3, 3: 5, 4: 7 };

/** luck: a seeded chance. rich: a good fishing ground. deep: metres of water. dim: dawn or dusk, when the big ones come up. */
export function makeFishing({ luck, pole = 'wood', rich = false, deep = 20, dim = false } = {}) {
  const P = POLES[pole], floor = Math.max(1.2, Math.min(P.rest, deep - 0.6)), f = { pole, stage: 'ready', t: 0, clock: 0, load: 0, ring: P.near, flown: 0, bait: { x: 0, y: 0 }, float: { x: 0, y: 0, dip: 0 }, fish: [], hooked: null, strain: 0, bend: 0, spin: 0, rate: 0, caught: [], events: [], lifts: 0, miss: 0 };
  let id = 0, more = 0, from = null, peak = 0, stir = 0, goal = 0, eye = null, nib = null, beat = 0, over = 0, slack = 0, rest = 0;
  const say = (type, o) => f.events.push({ type, ...o }), to = s => { f.stage = s; f.t = 0; }, home = why => { if (why) say(why); f.hooked = null; f.strain = f.load = 0; f.miss = 0; nib = eye = from = null; to('ready'); };
  const size = x => { const q = luck.next() + (dim ? 0.13 : 0) + (rich ? 0.05 : 0); const far = x > 8.5 ? 0.1 : 0; return far && deep > 5 && q > 0.7 ? 4 : q > 0.82 - far * 3 ? 3 : q > 0.46 - far ? 2 : 1; };
  const come = (x = luck.range(2.8, 17), see = 0) => { const n = size(x), [a, b] = DEPTH[n]; f.fish.push({ id: ++id, x, y: luck.range(a, Math.min(b, deep - 0.4)), home: 0, vx: luck.chance(0.5) ? 0.3 : -0.3, vy: 0, size: n, see, mood: 'idle', want: 0, pace: luck.range(0.18, 0.42) }); const q = f.fish.at(-1); q.home = q.y; };
  const many = rich ? 10 : 7; for (let i = 0; i < many; i++) come(2.8 + (i + luck.next()) * 14 / many, 1);
  const flee = q => { q.mood = 'flee'; q.want = 0; if (eye === q) { eye = null; nib = null; } }, lose = q => { f.fish = f.fish.filter(o => o !== q); more = more || luck.range(4, 8); };

  // ---- the thumb: how fast it goes, how it turns, and whether that was a flick
  const T = { down: false, was: false, out: 0, up: 0, vo: 0, vu: 0, turn: 0, dir: null, flick: 0, cool: 0 };
  function feel(dt, q) {
    T.was = T.down; T.down = !!q?.down; T.cool = Math.max(0, T.cool - dt); T.flick = 0; const k = 1 - Math.exp(-dt / 0.035);
    if (T.down && T.was) { const a = q.out - T.out, b = q.up - T.up, far = Math.hypot(a, b); T.vo += (a / dt - T.vo) * k; T.vu += (b / dt - T.vu) * k; let turned = 0; if (far > 0.012) { const dir = Math.atan2(b, a); if (T.dir != null) { const d = Math.atan2(Math.sin(dir - T.dir), Math.cos(dir - T.dir)); if (Math.abs(d) < 1.3) turned = d; } T.dir = dir; } T.turn += (turned / dt - T.turn) * (1 - Math.exp(-dt / 0.14)); if (!T.cool && T.vu - T.vo * 0.5 > FLICK && Math.abs(T.turn) < 5) { T.flick = T.vu - T.vo * 0.5; T.cool = 0.3; } } else { if (T.down) T.vo = T.vu = 0; T.dir = null; T.turn += -T.turn * (1 - Math.exp(-dt / 0.1)); }
    if (q) { T.out = q.out; T.up = q.up; }
  }
  f.step = (dt, thumb) => {
    feel(dt, thumb); f.t += dt; f.clock += dt; f.float.dip = Math.max(0, f.float.dip - dt * 3); f.rate = pole === 'reel' && T.down ? clamp(Math.abs(T.turn) / 9, 0, 1.4) : 0; if (f.rate < 0.12) f.rate = 0; { const was = Math.floor(f.spin / 1.05); f.spin += Math.sign(T.turn) * f.rate * 9 * dt; if (Math.floor(f.spin / 1.05) !== was && f.stage !== 'ready' && f.stage !== 'load') say('reeling'); }
    if (more > 0 && (more -= dt) <= 0) { more = 0; come(); if (f.fish.length < many) more = luck.range(4, 8); }
    const lifted = T.was && !T.down, press = T.down && !T.was, B = f.bait, x0 = B.x, y0 = B.y;
    if (f.stage === 'ready') { f.bend = 0; if (press) { from = [T.out, T.up]; peak = 0; to('load'); say('load'); } }
    else if (f.stage === 'load') {
      const back = (from[0] - T.out) * 0.8 + (from[1] - T.up) * 0.6; f.load = clamp(back / 1.15, 0, 1); peak = Math.max(f.load, peak - dt * 0.8); f.bend = -0.5 * f.load; f.ring = P.near + peak * (P.far - P.near);
      if (lifted) { const v = T.vo * 0.8 + T.vu * 0.6; if (v < 1.3) { f.load = 0; to('ready'); return; } const far = v < 4 ? 0.55 + 0.45 * v / 4 : v > HARD ? 1.14 : 1; f.aim = Math.max(P.near * 0.8, f.ring * far); f.fair = far === 1; f.load = 0; f.flown = 0; to('fly'); say('cast', { fair: f.fair }); }
    } else if (f.stage === 'fly') { f.bend = 0; f.flown = Math.min(1, f.t / (0.35 + f.aim * 0.035)); B.x = f.aim * f.flown; B.y = 0; if (f.flown >= 1) { f.float.x = B.x; to('bait'); stir = 0; from = null; say('splash'); for (const q of f.fish) { const d = Math.abs(q.x - B.x); if (d < 0.45 && q.y < 2 && q.mood === 'idle') flee(q); else if (d < P.aware) q.want = Math.max(q.want, 0.18); } } }
    else if (f.stage === 'bait' || f.stage === 'bite') alive(dt, press);
    else if (f.stage === 'fight') (pole === 'reel' ? reeling : lifting)(dt);
    else if (f.stage === 'landed') { f.bend = Math.max(0, 0.5 - f.t); if (f.t > 1.1 && !T.down) home(); }
    for (const q of f.fish) swim(q, dt);
    stir += (Math.hypot(B.x - x0, B.y - y0) / dt - stir) * (1 - Math.exp(-dt / 0.3)); f.stir = stir;
  };
  /** The bait in the water: the thumb gives it life, and whoever is near takes notice. */
  function alive(dt, press) {
    const B = f.bait; if (f.stage === 'bite') f.float.dip = 1;
    if (pole === 'wood') { if (press) from = [T.out, T.up]; const lift = T.down && from ? clamp((T.up - from[1]) * 0.85 + 0.25, 0, 1) : 0; goal = floor < P.rest ? floor : P.rest; const y = goal - lift * (goal - 0.3); B.y += (y - B.y) * (1 - Math.exp(-dt * 5)); B.x = f.float.x; f.bend = 0.12 + lift * 0.2; }
    else { if (f.rate) { B.x -= f.rate * 1.25 * dt; B.y = Math.max(0.35, B.y - f.rate * 0.55 * dt); f.bend = 0.12 + 0.14 * f.rate; } else { f.bend = 0.08; if (!T.down) B.y = Math.min(floor, B.y + 1.5 * dt); } f.float.x = B.x; if (B.x < 1.1) return home('reeled'); }
    if (f.stage === 'bite') { if (T.flick) { f.hooked = { size: eye.size, x: B.x, y: B.y, vx: 0, vy: 0, away: true, tired: 0, need: LIFTS[eye.size], reach: B.x }; f.fish = f.fish.filter(q => q !== eye); more = more || luck.range(5, 9); f.strain = 0.25; f.lifts = f.miss = 0; beat = luck.range(0.9, 1.4); over = slack = 0; eye = nib = null; to('fight'); return say('struck', { size: f.hooked.size }); } if (f.t > WINDOW[eye.size]) { flee(eye); say('slipped'); to('bait'); } return; }
    const [slow, fast] = P.lively, wild = stir > fast * 2.1;
    if (eye) { if (pole === 'wood' && T.flick) { flee(eye); return say('early'); } if (nib) { eye.x += (B.x - 0.12 - eye.x) * Math.min(1, dt * 6); eye.y += (B.y - eye.y) * Math.min(1, dt * 6); if ((nib.wait -= dt) <= 0) { if (nib.n-- > 0) { f.float.dip = 0.5; say('nibble'); nib.wait = luck.range(0.45, 0.95); } else { to('bite'); say('bite', { size: eye.size }); } } } else if (Math.hypot(eye.x - B.x, eye.y - B.y) < 0.35) nib = { n: Math.floor(luck.range(0, eye.size > 2 ? 2 : 3)), wait: luck.range(0.25, 0.6) }; return; }
    for (const q of f.fish) { if (q.mood === 'flee') continue; const d = Math.hypot(q.x - B.x, (q.y - B.y) * 0.8); if (d > P.aware || Math.abs(q.home - B.y) > 1.7) { q.want = Math.max(0, q.want - dt * 0.12); q.mood = 'idle'; continue; } if (wild && d < 1.8) { flee(q); say('fled'); continue; } q.want += dt * (stir > slow && stir <= fast * 1.3 && (pole === 'reel' || Math.hypot(T.vo, T.vu) > 0.15) ? 0.36 : 0.025) * (pole === 'reel' ? [0, 0.4, 0.9, 1.1, 1.1] : [0, 1.25, 1, 0.6, 0.4])[q.size] * (dim ? 1.2 : 1) * (d > P.aware * 0.6 ? 0.6 : 1); q.mood = q.want > 0.35 ? 'look' : 'idle'; if (q.want >= 1) { q.mood = 'come'; eye = q; break; } }
  }
  function swim(q, dt) {
    const B = f.bait; q.see = q.mood === 'flee' ? q.see - dt * 0.9 : Math.min(1, q.see + dt * 0.7); if (q.see <= 0 && q.mood === 'flee') return lose(q); if (nib && eye === q) { q.vx = q.vy = 0; return; }
    let vx, vy = (q.home - q.y) * 0.4; if (q.mood === 'flee') { vx = q.x > B.x ? 3.4 : -3.4; vy = 0.9; } else if (q.mood === 'come' || (q.mood === 'look' && Math.hypot(q.x - B.x, q.y - B.y) > 0.9)) { const s = q.mood === 'come' ? 1.7 : 0.55, d = Math.hypot(B.x - q.x, B.y - q.y) || 1; vx = (B.x - q.x) / d * s; vy = (B.y - q.y) / d * s; } else vx = (q.x < 2.4 ? 1 : q.x > 17.5 ? -1 : Math.sign(q.vx) || 1) * q.pace;
    const k = Math.min(1, dt * 4); q.vx += (vx - q.vx) * k; q.vy += (vy - q.vy) * k; q.x += q.vx * dt; q.y = clamp(q.y + q.vy * dt, 0.35, Math.max(0.6, deep - 0.3));
  }
  function land() { const n = f.hooked.size; f.caught.push(n); f.last = n; say('landed', { size: n, n: FOOD[n], bones: BONES[n] }); f.strain = 0; to('landed'); }
  /** The wooden pole has no line to give. The fish pulls off, then turns: that is when to lift it closer. */
  function lifting(dt) {
    const h = f.hooked, z = h.size - 1; beat -= dt; f.strain = Math.max(0, f.strain - dt * 0.1); h.x += (h.reach - h.x) * Math.min(1, dt * 5); h.y += ((h.away ? 0.9 + z * 0.35 : 0.35) - h.y) * Math.min(1, dt * 2.5); h.vx = h.away ? 1 : -0.6;
    if (beat <= 0) { if (h.away) { h.away = false; beat = 1.15 - z * 0.1; say('turn'); } else { h.away = true; beat = luck.range(0.8, 1.5) + z * 0.1; if (++f.miss > 3) return home('slipped'); say('run'); } }
    if (h.away) { if (!T.down) h.reach = Math.min(P.far + 1, h.reach + dt * 0.4); if (T.flick) { f.strain = Math.min(1, f.strain + 0.36 + z * 0.08); say('strain'); if (f.strain >= 1) return home('snapped'); } }
    else if (T.flick) { f.miss = 0; f.lifts++; h.away = true; beat = luck.range(0.8, 1.4); h.reach -= (h.reach - 1.1) / Math.max(1, h.need - f.lifts + 1); say('lift', { left: h.need - f.lifts }); if (f.lifts >= h.need) land(); }
    f.bend = clamp(0.35 + z * 0.08 + (h.away ? 0.18 : 0) + f.strain * 0.3, 0, 1); f.bait.x = f.float.x = h.x; f.bait.y = h.y;
  }
  /** With a reel you give and take: circle to win line, stop when it runs. */
  function reeling(dt) {
    const h = f.hooked, z = h.size - 1, spent = clamp(h.tired / (5 + z * 3.5), 0, 1); beat -= dt; if (beat <= 0) { if (h.away) { h.away = false; beat = luck.range(1.4, 2.6) * (1 + spent); say('turn'); } else if (luck.chance(1 - spent * 0.7)) { h.away = true; beat = luck.range(0.8, 1.3) + z * 0.22; say('run'); } else beat = 0.9; }
    const p = f.rate; if (p) { f.strain += dt * (h.away ? 0.5 + 0.65 * p : 0.07 + 0.17 * p + z * 0.02); h.x -= dt * p * (h.away ? 0.2 : 2.7 - z * 0.3); h.tired += dt * p; } else if (T.down) { f.strain += ((h.away ? 0.68 + z * 0.05 : 0.3) - f.strain) * Math.min(1, dt * 1.7); h.x += dt * (h.away ? 0.6 : 0.05); h.tired += dt * 0.3; } else { f.strain -= dt * 0.9; h.x += dt * (h.away ? 1.7 + z * 0.2 : 0.2); }
    f.strain = clamp(f.strain, 0, 1); h.x = Math.min(P.far + 6, h.x); h.y += (clamp(0.5 + z * 0.55 + (h.away ? 0.9 : 0) - spent * 0.8, 0.3, deep) - h.y) * Math.min(1, dt * 1.6); h.vx = h.away ? 1.4 : p ? -1 : 0.1; f.bend = clamp(0.15 + f.strain * 0.8, 0, 1); f.bait.x = f.float.x = h.x; f.bait.y = h.y;
    over = f.strain >= 1 ? over + dt : 0; slack = f.strain <= 0 && !T.down ? slack + dt : 0; if (over > 0.4) return home('snapped'); if (slack > 2.4) return home('slipped'); if (h.x <= 1.3) land();
  }
  /** Lays the pole down with the line still out. */
  f.stop = () => home(); return f;
}

/** Someone who knows how, as a thumb. slow: how long they take to see something. */
export function angler({ slow = 0.3, cast = null, care = 0.72 } = {}) {
  let c = null, up = 0, out = 0, a = 0, wait = 0, flick = 0, was = '', last = 0; return (f, dt) => {
    if (f.stage !== was) { was = f.stage; last = f.clock; wait = 0; } const at = f.clock - last; if (flick > 0) { flick -= dt; up += 9 * dt; return { down: true, out, up }; }
    if (f.stage === 'ready') { if (at < 0.25) return { down: false, out: 0, up: 0 }; c = null; out = up = 0; return { down: true, out, up }; }
    if (f.stage === 'load') {
      if (c == null) { const P = POLES[f.pole], best = f.fish.filter(q => q.mood !== 'flee' && q.x < P.far + 1 && q.y < P.rest + 1).sort((p, q) => q.size - p.size)[0]; c = cast ?? clamp(((best ? best.x - 0.9 : P.far * 0.6) - P.near) / (P.far - P.near), 0, 1); }
      if (at < 0.5) { const k = Math.min(1, at / 0.35) * c * 1.15; out = -k * 0.8; up = -k * 0.6; return { down: true, out, up }; } if (at < 0.6) { out += 6.4 * dt; up += 4.8 * dt; return { down: true, out, up }; } return { down: false, out, up };
    }
    if (f.stage === 'bite') { if (at > slow && !wait) { wait = 1; flick = 0.16; } return { down: true, out, up }; }
    const round = () => { a += 9 * dt; return { down: true, out: 0.42 * Math.cos(a), up: 0.42 * Math.sin(a) }; };
    if (f.stage === 'bait') { if (f.pole === 'wood') { up = 0.35 + 0.33 * Math.sin(f.clock * 2.4); return { down: true, out, up }; } const B = f.bait, near = f.fish.filter(q => q.mood !== 'flee' && Math.abs(q.x - B.x) < 3.6).sort((p, q) => q.size - p.size)[0], y = near ? near.home : 1.5; return B.y < y - 0.5 && at > 0.1 && !(f.fish.some(q => q.mood === 'come')) ? { down: false, out, up } : B.y > y + 0.4 || at % 1.5 < 0.75 ? round() : { down: true, out, up }; }
    if (f.stage === 'fight') { if (f.pole === 'wood') { if (f.hooked.away) { wait = 0; up = Math.max(0, up - 1.6 * dt); } else if ((wait += dt) > slow && wait < 9) { wait = 9; flick = 0.16; } return { down: true, out, up }; } return f.strain > care || (f.hooked.away && f.strain > 0.35) ? { down: false, out, up } : round(); }
    return { down: false, out, up };
  };
}
