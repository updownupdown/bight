// Fishing off the raft: the rules, and what your hands do. The thumb sets how high the rod is held, and nothing else; the float, the bait and the fish answer to the rod.
// It knows nothing of how it looks. Places are metres out from the raft (x) and metres deep (y). The rod is an angle: 0 lies flat out over the water, 1.57 stands upright, 2.5 is back over your shoulder.
// The thumb is measured in quarters of the short side of the screen: out is away from the raft, up is up, whichever way the picture lies.
//
//   ready → load (rod back) → fly (swing it forward) → bait (raise and lower to bring it to life) → bite (raise it quickly!) → fight → landed
//   In a fight: raise the rod to draw the fish in, lower it while it runs. What you win, you take up as you lower the rod: by hand on the wooden pole, with the wheel on the reel.
//   The reel has a wheel of its own, a longer line that sinks, and lets line slip before it snaps.
import { clamp } from './util.js';

export const POLES = { wood: { near: 2.2, far: 8.5, rest: 1.5, aware: 3.3, lively: [0.12, 1.15] }, reel: { near: 4, far: 17, rest: 6.6, aware: 4.2, lively: [0.3, 1.9] } };
export const FOOD = { 1: 1, 2: 2, 3: 3, 4: 6 }, BONES = { 1: 0, 2: 0, 3: 1, 4: 2 }, WINDOW = { 1: 1.3, 2: 1.2, 3: 1.1, 4: 1.05 };
export const LOW = -0.1, HIGH = 2.5, REST = 0.7, BACK = 1.6, GAIN = 1.55, QUICK = 3.6, HARD = 26, WAY = [-0.72, 0.7];   // radians: the rod's reach, where it rests, and where drawing back begins; radians for a quarter screen; radians a second: a quick swing, and too hard a one; which way the thumb raises it
const DEPTH = { 1: [0.5, 1.4], 2: [1, 2.2], 3: [1.8, 3.2], 4: [3.4, 6.2] }, LEVEL = 0.45, DRAW = 1.05, RAISE = 0.8, STRETCH = 1.5, SLIP = 0.74, TAUT = 0.88;   // the angle at which the line hangs straight, metres the line comes in and the bait comes up for each radian, metres of give in rod and line, when the reel lets line go, and how tight a line begins to fray

/** luck: a seeded chance. rich: a good fishing ground. deep: metres of water. dim: dawn or dusk, when the big ones come up. */
export function makeFishing({ luck, pole = 'wood', rich = false, deep = 20, dim = false } = {}) {
  const P = POLES[pole], floor = Math.max(1.2, Math.min(P.rest, deep - 0.6)), f = { pole, stage: 'ready', t: 0, clock: 0, rod: REST, swing: 0, load: 0, ring: P.near, flown: 0, bait: { x: 0, y: 0 }, float: { x: 0, y: 0, dip: 0 }, fish: [], hooked: null, strain: 0, fray: 0, bend: 0, tug: 0, spin: 0, wheel: null, rate: 0, caught: [], events: [] };
  let id = 0, more = 0, peak = 0, fast = 0, stir = 0, eye = null, nib = null, beat = 0, over = 0, slack = 0, cool = 0, x0 = 0, sunk = 0, line = 0, hurt = 0, from = null, base = 0, quick = 0;
  const say = (type, o) => f.events.push({ type, ...o }), to = s => { f.stage = s; f.t = 0; }, home = why => { if (why) say(why); f.hooked = null; f.strain = f.fray = hurt = f.load = peak = 0; nib = eye = null; to('ready'); };
  const size = x => { const q = luck.next() + (dim ? 0.13 : 0) + (rich ? 0.05 : 0); const far = x > 8.5 ? 0.1 : 0; return far && deep > 5 && q > 0.7 ? 4 : q > 0.82 - far * 3 ? 3 : q > 0.46 - far ? 2 : 1; };
  const come = (x = luck.range(2.8, 17), see = 0) => { const n = size(x), [a, b] = DEPTH[n]; f.fish.push({ id: ++id, x, y: luck.range(a, Math.min(b, deep - 0.4)), home: 0, vx: luck.chance(0.5) ? 0.3 : -0.3, vy: 0, size: n, see, clear: 0.2, mood: 'idle', want: 0, pace: luck.range(0.18, 0.42) }); const q = f.fish.at(-1); q.home = q.y; };
  const many = rich ? 10 : 7; for (let i = 0; i < many; i++) come(2.8 + (i + luck.next()) * 14 / many, 1);
  const flee = q => { q.mood = 'flee'; q.want = 0; if (eye === q) { eye = null; nib = null; } }, lose = q => { f.fish = f.fish.filter(o => o !== q); more = more || luck.range(4, 8); };

  /** The rod goes where the thumb takes it. With no thumb it comes to rest. */
  function hold(dt, q) {
    const was = f.rod; let want; if (q?.down) { const s = q.out * WAY[0] + q.up * WAY[1]; if (from == null) { from = s; base = f.rod; } want = base + (s - from) * GAIN; if (want < LOW || want > HIGH) { want = clamp(want, LOW, HIGH); from = s; base = want; } f.rod += (want - f.rod) * (1 - Math.exp(-dt / 0.025)); } else { from = null; f.rod += (REST - f.rod) * (1 - Math.exp(-dt * 4)); }
    f.swing += ((f.rod - was) / dt - f.swing) * (1 - Math.exp(-dt / 0.03)); cool = Math.max(0, cool - dt); quick = 0; if (q?.down && !cool && f.swing > QUICK) { quick = f.swing; cool = 0.35; }
  }
  /** The wheel: crank is the angle of the finger on it, or null. */
  function wind(dt, crank) {
    const reel = pole === 'reel' && crank != null; let v = 0; if (reel && f.wheel != null) { const d = Math.atan2(Math.sin(crank - f.wheel), Math.cos(crank - f.wheel)); v = d / dt; const n = Math.floor(f.spin / 1.05); f.spin += d; if (Math.floor(f.spin / 1.05) !== n && !['ready', 'load'].includes(f.stage)) say('reeling'); } f.wheel = reel ? crank : null;
    f.rate += (clamp(Math.abs(v) / 9, 0, 1.4) - f.rate) * (1 - Math.exp(-dt / (reel ? 0.09 : 0.05))); if (f.rate < 0.04) f.rate = 0;
  }
  f.step = (dt, thumb, crank = null) => {
    hold(dt, thumb); wind(dt, crank); f.t += dt; f.clock += dt; f.float.dip = Math.max(0, f.float.dip - dt * 3); f.tug = Math.max(0, f.tug - dt * 4);
    if (more > 0 && (more -= dt) <= 0) { more = 0; come(); if (f.fish.length < many) more = luck.range(4, 8); }
    const B = f.bait, bx = B.x, by = B.y;
    if (f.stage === 'ready') { f.bend = 0; if (f.rod > BACK) { peak = fast = 0; to('load'); say('load'); } }
    else if (f.stage === 'load') {
      f.load = clamp((f.rod - BACK) / 0.8, 0, 1); peak = Math.max(f.load, peak - dt * 0.6); fast = Math.max(fast * Math.exp(-dt * 5), -f.swing); f.bend = -clamp(-f.swing / 40, -0.3, 0.45); f.ring = P.near + peak * (P.far - P.near);
      if ((f.rod < 1.3 || (!thumb?.down && f.swing < -2)) && fast > 2.6) { const far = fast < 6.5 ? 0.5 + 0.5 * (fast - 2.6) / 3.9 : fast > HARD ? 1.14 : 1; f.aim = Math.max(P.near * 0.8, f.ring * far); f.fair = far === 1; f.load = 0; f.flown = 0; to('fly'); say('cast', { fair: f.fair }); } else if (f.rod < BACK - 0.1 && f.t > 0.1 && fast <= 2.6) { f.load = 0; to('ready'); }
    } else if (f.stage === 'fly') { f.bend = 0; f.flown = Math.min(1, f.t / (0.35 + f.aim * 0.035)); B.x = f.aim * f.flown; B.y = 0; if (f.flown >= 1) { x0 = B.x + pulled(); sunk = 0; f.float.x = B.x; to('bait'); stir = 0; say('splash'); for (const q of f.fish) { const d = Math.abs(q.x - B.x); if (d < 0.45 && q.y < 2 && q.mood === 'idle') flee(q); else if (d < P.aware) q.want = Math.max(q.want, 0.18); } } }
    else if (f.stage === 'bait' || f.stage === 'bite') alive(dt);
    else if (f.stage === 'fight') fight(dt);
    else if (f.stage === 'landed') { f.bend = Math.max(0, 0.5 - f.t); if (f.t > 1.1) home(); }
    for (const q of f.fish) { swim(q, dt); const d = Math.hypot(q.x - B.x, q.y - B.y), wet = f.stage === 'bait' || f.stage === 'bite', want = eye === q || (wet && d < 0.9) ? 0.95 : wet && d < 2.2 && q.mood !== 'idle' ? 0.5 : 0.2; q.clear += (want - q.clear) * (1 - Math.exp(-dt * 2.5)); }
    stir += (Math.hypot(B.x - bx, B.y - by) / dt - stir) * (1 - Math.exp(-dt / 0.3)); f.stir = stir;
  };
  const pulled = () => Math.max(0, f.rod - LEVEL) * DRAW;
  /** The bait in the water. Raising the rod draws it in and up, lowering it lets it sink back. Whoever is near takes notice. */
  function alive(dt) {
    const B = f.bait, up = Math.max(0, f.rod - LEVEL) * RAISE; if (f.stage === 'bite') { f.float.dip = 1; f.tug = Math.max(f.tug, 0.6 + 0.4 * Math.abs(Math.sin(f.clock * 17))); }
    if (f.rate) { x0 -= f.rate * 1.25 * dt; sunk = Math.max(0.35, sunk - f.rate * 0.55 * dt); } else sunk = Math.min(floor, sunk + (pole === 'reel' ? 1.3 : 2.2) * dt);
    const x = x0 - pulled(), y = Math.max(0.25, sunk - up), k = 1 - Math.exp(-dt * 9); B.x += (x - B.x) * k; B.y += clamp((y - B.y) * k, -9, 1.5 * dt); f.float.x = B.x; f.bend = clamp(0.06 + Math.max(0, f.swing) * 0.05 + 0.12 * f.rate + (f.stage === 'bite' ? 0.4 : 0), 0, 0.7);
    if (B.x < 1.1 || (f.stage === 'bait' && f.rod > 2.15 && (pole === 'wood' || B.x < 4))) return home('reeled');
    if (f.stage === 'bite') {
      if (quick) { f.hooked = { size: eye.size, x: B.x, y: B.y, vx: 0, vy: 0, away: true, tired: 0 }; f.fish = f.fish.filter(q => q !== eye); more = more || luck.range(5, 9); line = B.x + pulled() - 0.4; f.strain = 0.25; f.fray = hurt = 0; beat = luck.range(0.8, 1.2); over = slack = 0; eye = nib = null; to('fight'); return say('struck', { size: f.hooked.size }); }
      if (f.t > WINDOW[eye.size]) { flee(eye); say('slipped'); to('bait'); } return;
    }
    const [slow, most] = P.lively, wild = stir > most * 2.1;
    if (eye) {
      if (pole === 'wood' && quick) { flee(eye); return say('early'); }
      if (nib) { eye.x += (B.x - 0.12 - eye.x) * Math.min(1, dt * 6); eye.y += (B.y - eye.y) * Math.min(1, dt * 6); if ((nib.wait -= dt) <= 0) { if (nib.n-- > 0) { f.float.dip = 0.5; f.tug = 0.6; say('nibble'); nib.wait = luck.range(0.45, 0.95); } else { to('bite'); say('bite', { size: eye.size }); } } } else if (Math.hypot(eye.x - B.x, eye.y - B.y) < 0.35) nib = { n: Math.floor(luck.range(0, eye.size > 2 ? 2 : 3)), wait: luck.range(0.25, 0.6) }; return;
    }
    for (const q of f.fish) { if (q.mood === 'flee') continue; const d = Math.hypot(q.x - B.x, (q.y - B.y) * 0.8); if (d > P.aware || Math.abs(q.home - B.y) > 1.7) { q.want = Math.max(0, q.want - dt * 0.12); q.mood = 'idle'; continue; } if (wild && d < 1.8) { flee(q); say('fled'); continue; } q.want += dt * (stir > slow && stir <= most * 1.3 ? 0.36 : 0.025) * (pole === 'reel' ? [0, 0.4, 0.9, 1.1, 1.1] : [0, 1.25, 1, 0.6, 0.4])[q.size] * (dim ? 1.2 : 1) * (d > P.aware * 0.6 ? 0.6 : 1); q.mood = q.want > 0.35 ? 'look' : 'idle'; if (q.want >= 1) { q.mood = 'come'; eye = q; break; } }
  }
  function swim(q, dt) {
    const B = f.bait; q.see = q.mood === 'flee' ? q.see - dt * 0.9 : Math.min(1, q.see + dt * 0.7); if (q.see <= 0 && q.mood === 'flee') return lose(q); if (nib && eye === q) { q.vx = q.vy = 0; return; }
    let vx, vy = (q.home - q.y) * 0.4; if (q.mood === 'flee') { vx = q.x > B.x ? 3.4 : -3.4; vy = 0.9; } else if (q.mood === 'come' || (q.mood === 'look' && Math.hypot(q.x - B.x, q.y - B.y) > 0.9)) { const s = q.mood === 'come' ? 1.7 : 0.55, d = Math.hypot(B.x - q.x, B.y - q.y) || 1; vx = (B.x - q.x) / d * s; vy = (B.y - q.y) / d * s; } else vx = (q.x < 2.4 ? 1 : q.x > 17.5 ? -1 : Math.sign(q.vx) || 1) * q.pace;
    const k = Math.min(1, dt * 4); q.vx += (vx - q.vx) * k; q.vy += (vy - q.vy) * k; q.x += q.vx * dt; q.y = clamp(q.y + q.vy * dt, 0.35, Math.max(0.6, deep - 0.3));
  }
  /** Rod, line and fish. The line is as long as it is; how far it reaches depends on the rod, and what the fish takes beyond that stretches it. */
  function fight(dt) {
    const h = f.hooked, z = h.size - 1, wood = pole === 'wood', spent = clamp(h.tired / (3.5 + z * 2.6), 0, 1), draw = (f.rod - LEVEL) * 1.15; beat -= dt;
    if (beat <= 0) { if (h.away) { h.away = false; beat = luck.range(1.7, 2.6) * (1 + spent * 0.8) - z * 0.1; say('turn'); } else if (luck.chance(1 - spent * 0.6)) { h.away = true; beat = luck.range(0.8, 1.3) + z * 0.15; say('run'); } else beat = 0.8; }
    if (h.away && quick) { hurt += 0.3 + z * 0.06; say('strain'); } hurt = Math.max(0, hurt - dt * 0.35);
    const over0 = h.x - (line - draw), pull = clamp(over0 / STRETCH, 0, 1.3); h.x += dt * ((h.away ? (1.35 + z * 0.3) * (1 - 0.45 * spent) : 0.1) - pull * (3.4 - z * (wood ? 0.42 : 0.3)) * (h.away ? 0.8 : 1.25)); h.x = Math.min(P.far + 7, h.x);
    if (f.rate) line -= dt * f.rate * (h.away ? 1.2 : 2.9); else if (wood && !h.away && over0 < 0) line -= Math.min(-over0, dt * 2.6); if (!wood && !f.rate && pull > SLIP) { line += (pull - SLIP) * 9 * dt; if ((slip += dt) > 0.09) { slip = 0; say('reeling'); } } line = Math.max(0.8, line);
    f.strain += (clamp(pull + hurt + (h.away ? f.rate * 0.75 + 0.35 * clamp((f.rod - 0.8) / 0.7, 0, 1) : 0), 0, 1) - f.strain) * (1 - Math.exp(-dt * 14)); h.tired += dt * (0.12 + pull); h.vx = h.away ? 1.4 : -1; h.y += (clamp(0.5 + z * 0.5 + (h.away ? 0.9 : 0) - spent * 0.7, 0.3, deep) - h.y) * Math.min(1, dt * 1.8);
    f.bend = clamp(0.1 + f.strain * 0.85, 0, 1); if (h.away) f.tug = Math.max(f.tug, 0.35); f.bait.x = f.float.x = h.x; f.bait.y = h.y;
    // Pulled tight, the line frays, and only frayed through does it snap. Ease off, and it recovers.
    const was = f.fray; f.fray = Math.max(0, f.fray + dt * (f.strain > TAUT ? (0.5 + z * 0.07) * (0.6 + 4 * (f.strain - TAUT)) : f.strain < 0.8 ? -0.45 : 0)); if (f.fray > 0.12 && f.fray > was && (over -= dt) <= 0) { over = 0.34; f.tug = 1; say('fraying'); } if (f.fray <= was) over = 0;
    slack = over0 < -0.25 ? slack + dt : Math.max(0, slack - dt * 2); if (f.fray >= 1) return home('snapped'); if (slack > 4.5) return home('slipped'); if (h.x <= 1.6) { const n = h.size; f.caught.push(n); f.last = n; say('landed', { size: n, n: FOOD[n], bones: BONES[n] }); f.strain = 0; to('landed'); }
  }
  let slip = 0;
  /** Lays the pole down with the line still out. */
  f.stop = () => home(); return f;
}

/** Someone who knows how, as a thumb and a finger on the wheel: { down, out, up, crank }. slow: how long they take to see something. */
/** lag: in a fight they act on what was true that many seconds ago, hurry, and only mind the line once it frays. */
export function angler({ slow = 0.3, cast = null, care = 0.7, lag = 0 } = {}) {
  let c = null, base = null, a = REST, spin = 0, was = '', last = 0, dir = 1; const seen = []; return (f, dt) => {
    if (f.stage !== was) { was = f.stage; last = f.clock; dir = 1; } const at = f.clock - last, P = POLES[f.pole]; let to = REST, v = 3, turn = 0;
    if (f.stage === 'ready') { if (at > 0.25) { if (c == null) { const best = f.fish.filter(q => q.mood !== 'flee' && q.x < P.far + 1 && q.y < P.rest + 1).sort((p, q) => q.size - p.size)[0]; c = cast ?? clamp(((best ? best.x - 0.9 : P.far * 0.6) - P.near) / (P.far - P.near), 0.05, 1); } to = BACK + 0.8 * c; v = 5; } }
    else if (f.stage === 'load') { const top = BACK + 0.8 * (c ??= 0.5); if (f.rod > top - 0.04) dir = -1; if (dir < 0) { to = 0.35; v = 14; } else { to = top + 0.02; v = 5; } } else c = null;
    if (f.stage === 'fly') to = 0.35; if (f.stage === 'bite') { to = at > slow ? 1.8 : a; v = 10; }
    if (f.stage === 'bait') { if (f.pole === 'wood') to = 0.85 + 0.38 * Math.sin(f.clock * 2.1); else { const B = f.bait, near = f.fish.filter(q => q.mood !== 'flee' && Math.abs(q.x - B.x) < 3.6).sort((p, q) => q.size - p.size)[0], y = near ? near.home : 1.5; to = 0.6; if (B.y > y + 0.4 || (B.y > y - 0.5 && at % 1.5 < 0.75) || f.fish.some(q => q.mood === 'come')) turn = 9; } }
    if (f.stage === 'fight' && lag) { seen.push([f.clock, f.hooked.away, f.fray]); while (seen.length > 1 && seen[0][0] < f.clock - lag) seen.shift(); const [, away, fray] = seen[0]; to = away || fray > 0.3 ? 0.2 : 1.8; v = 6; if (f.pole === 'reel' && !away) turn = 7; } else if (f.stage === 'fight') { if (f.hooked.away) { to = 0.1; v = 4; dir = 1; } else if (dir > 0) { to = 1.9; v = f.strain > care ? 0 : 2.4; if (f.rod > 1.85) dir = -1; } else { to = 0.3; v = 3; if (f.rod < 0.35) dir = 1; } if (f.pole === 'reel' && !f.hooked.away && f.strain < care * 0.8) turn = 9; }
    if (base == null) { base = a = f.rod; } a += clamp(to - a, -v * dt, v * dt); a = clamp(a, LOW, HIGH); spin += turn * dt; const s = (a - base) / GAIN / (WAY[0] ** 2 + WAY[1] ** 2); return { down: true, out: s * WAY[0], up: s * WAY[1], crank: turn ? spin : null };
  };
}
