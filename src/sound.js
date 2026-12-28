// The sound of it all: what plays, how loud, from which side, through how much water. The sounds are recordings, put together by tools/sound and listed in SOUNDS.md.
// Beds run without end while they can be heard, and only their loudness moves. Single sounds lie over them. Everything ends in one limiter.
import { clamp, lerp } from './util.js';
import { TAKES } from './sound/takes.js';
import { makeLoader } from './sound/load.js';
import { scene, wanted, WET, OFF } from './sound/scene.js';
import { heard, BUZZ } from './sound/events.js';
import { GOLD } from './chop.js';
export { scene } from './sound/scene.js'; export { FEEL } from './sound/events.js';

const MASTER = 0.9, HUSH = 0.35, VOICES = 26, KEEP = 45, db = v => 10 ** (v / 20);
/** Straight up to 0.7, then bending, so nothing can pass 0.95 however much plays at once. */
const CEILING = Float32Array.from({ length: 4097 }, (_, i) => { const x = i / 2048 - 1, v = Math.abs(x); return Math.sign(x) * (v < 0.7 ? v : 0.7 + 0.25 * Math.tanh((v - 0.7) / 0.25)); });
/** Beds of single small sounds: twice over they would turn into rain. */
const ONE = new Set(['fire', 'crackle']);
/** Which birds are heard by day and by night, by the kind of island. */
const BIRDS = { green: [['blackbird', 'finch', 'warbler'], ['owl']], clay: [['warbler', 'finch'], ['nightjar']], sandy: [['gull'], ['nightjar']], rocky: [['gull'], []] };
/** What you tread on, by ear. */
const GROUND = { sand: ['sand', -17], clay: ['mud', -17], water: ['wade', -17], rock: ['rock', -18], grass: ['grass', -17], wood: ['grass', -16] };

/** The space under water: a long, soft, dark echo, left and right. */
export function hollow(rate, long = 2.4) {
  let seed = 7; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647, n = Math.floor(rate * long);
  return [0, 1].map(() => { const c = new Float32Array(n); let a = 0, b = 0, sum = 0; for (let i = 0; i < n; i++) { const t = i / rate, k = 1 - Math.exp(-2 * Math.PI * (1500 * Math.exp(-t * 1.6) + 160) / rate); a += k * (dice() * 2 - 1 - a); b += k * (a - b); c[i] = b * Math.min(1, t / 0.03) * Math.exp(-t / 0.52); sum += c[i] * c[i]; } const g = 1 / Math.sqrt(sum); for (let i = 0; i < n; i++) c[i] *= g; return c; });
}

export function makeSound({ context, loader } = {}) {
  let a = null, master, air, water, wet, dry, fog, clock = 0, heart = 0, lastMix = 0, was = null, away = false, still = 0, begun = false, count = 0; const s = { on: true }, beds = {}, last = {}, wait = {}, recent = {}, ends = [], used = {}, packs = loader || makeLoader(), now = () => a.currentTime;
  const aim = (p, v, t = 0.3) => p.setTargetAtTime(v, now(), t), running = () => a && a.state === 'running' && s.on;
  const node = (kind, set, to) => { const n = a[`create${kind}`](); for (const k in set) { if (n[k]?.setValueAtTime) n[k].value = set[k]; else n[k] = set[k]; } if (to) n.connect(to); return n; };

  s.start = () => {
    begun = true; if (!s.on) return; if (a) { if (!away && s.on && a.state !== 'running') a.resume?.()?.catch?.(() => {}); return; } const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!context && !AC) return; try { a = context || new AC({ latencyHint: 'interactive' }); } catch { a = null; return; }
    // Two limits: a slow one that leans on the loud moments, and a fast one that nothing gets past.
    // The browser's compressor adds loudness of its own (2.3 and 4.8 dB at these settings), so each is turned down again after it.
    const top = node('WaveShaper', { curve: CEILING }, a.destination), limit = node('DynamicsCompressor', { threshold: -5, knee: 2, ratio: 20, attack: 0.001, release: 0.09 }, node('Gain', { gain: db(-2.3) }, top)), lean = node('DynamicsCompressor', { threshold: -20, knee: 14, ratio: 2.6, attack: 0.012, release: 0.3 }, node('Gain', { gain: db(-4.8) }, limit));
    master = node('Gain', { gain: 0 }, lean); if (s.on) aim(master.gain, MASTER, 0.7); air = node('Gain', { gain: 1 }, master); fog = node('BiquadFilter', { type: 'lowpass', frequency: 2600, Q: 0.4 }, master); water = node('Gain', { gain: 0 }, fog); dry = node('Gain', { gain: 1 }, master);
    const [l, r] = hollow(a.sampleRate), b = a.createBuffer(2, l.length, a.sampleRate); [l, r].forEach((c, i) => (b.copyToChannel ? b.copyToChannel(c, i) : b.getChannelData(i).set(c))); wet = node('Convolver', { normalize: false, buffer: b }, node('Gain', { gain: 0.5 }, fog));
    fill(null); a.addEventListener?.('statechange', () => { if (a.state === 'interrupted') still = 0; });
  };

  // ---- packs: the ones this moment can ask for, one after the other, and none that has been idle for long
  let filling = false; async function fill(g) { for (const p of wanted(g)) used[p] = clock; for (const p of packs.packs()) if (clock - (used[p] ?? 0) > KEEP) packs.drop(p); if (filling) return; filling = true; for (const p of wanted(g)) await packs.want(p); filling = false; }

  // ---- beds. Each plays twice, from two places in it and a hair apart in speed, left and right: wide, and never the same twice.
  function bed(name) {
    const t = packs.take(name, 0); if (!t) return null; const g = node('Gain', { gain: 0 }, WET.has(name) ? water : air), out = [g], src = (ONE.has(name) ? [0] : [-0.75, 0.75]).map((pan, i) => { const p = node('StereoPanner', { pan }, node('Gain', { gain: 0.75 }, g)), n = node('BufferSource', { buffer: t.buffer, loop: true, loopStart: t.at, loopEnd: t.at + t.s }, p); n.playbackRate.value = i ? 1.013 : 0.991; n.start(now(), t.at + t.s * ((Math.random() * 0.45 + i * 0.5) % 1)); out.push(p); return n; });
    return { g: g.gain, at: 0, quiet: 0, stop() { for (const n of src) { try { n.stop(); } catch { /* never began */ } n.disconnect(); } for (const n of out) n.disconnect(); } };
  }
  function mix(m, quick) {
    for (const k in m) { if (TAKES[k]?.loop !== true) continue; const v = m[k] <= -60 ? 0 : db(m[k]); let b = beds[k]; if (!b) { if (!v) continue; b = beds[k] = bed(k); if (!b) { delete beds[k]; continue; } }
      if (Math.abs(v - b.at) > 0.0004) { b.at = v; aim(b.g, v, quick); } if (v) b.quiet = clock; else if (clock - b.quiet > 4) { b.stop(); delete beds[k]; } }
  }

  /** Plays one take of a sound. where: -1 left to 1 right. room: how much of the space under water. through: what it passes on its way. Answers whether it did. */
  function shot(name, level = 0, { delay = 0, where = 0, room = 0, pitch = 1, vary = 0.05, through = null } = {}) {
    if (!running()) return false; const t0 = now(); for (let i = ends.length - 1; i >= 0; i--) if (ends[i] < t0) ends.splice(i, 1); const n = TAKES[name]?.at.length; if (ends.length >= VOICES || !n) return false; let i = Math.floor(Math.random() * n); if (n > 1 && i === last[name]) i = (i + 1) % n; last[name] = i; const take = packs.take(name, i); if (!take) return false;
    const t = t0 + delay, speed = pitch * (1 + (Math.random() * 2 - 1) * vary), src = node('BufferSource', { buffer: take.buffer }), g = node('Gain', { gain: db(level + Math.random() * 2 - 1) }), pan = node('StereoPanner', { pan: clamp(where, -0.85, 0.85) }, through || dry); src.playbackRate.value = speed; src.connect(g); g.connect(pan); let send = null; if (room > 0) { send = node('Gain', { gain: room }, wet); g.connect(send); }
    ends.push(t + take.s / speed); count++; src.onended = () => { g.disconnect(); pan.disconnect(); send?.disconnect(); }; src.start(t, take.at, take.s); return true;
  }
  const buzz = p => { if (s.on && p) try { navigator.vibrate?.(p); } catch { /* not on this phone */ } };

  s.play = (e, g = null) => {
    const f = g?.phase === 'fish' && g.fishing; if (e.type === 'reeling' && f && f.wheel != null) return;   // the wheel clicks by itself, below
    buzz(BUZZ[e.type]); if (!running()) return; const t = now(); if (t - (recent[e.type] ?? -9) < 0.05) return; recent[e.type] = t; const d = g?.phase === 'dive' ? g.dive : null, below = (was?.below || !!d) && !['home', 'breathe'].includes(e.type), x = e.it ? (d ? (e.it.x - d.x) / 7 : (e.it.x || 0) / 7) : 0;
    for (const [name, level, o = {}] of heard(e, !!d) || []) if (!o.reel || f?.pole === 'reel') shot(name, level, { delay: o.wait || 0, where: x, room: below ? Math.max(0.3, o.wet || 0) : 0, pitch: o.pitch || 1, vary: TAKES[name]?.pack === 'ui' ? 0.004 : 0.05, through: below ? water : null });
  };
  /** Something small that happens by itself now and then. gap: seconds, from and to. */
  const often = (name, dt, gap, level, o = {}) => { const next = () => gap[0] + Math.random() * (gap[1] - gap[0]); if (wait[name] == null) wait[name] = next(); if ((wait[name] -= dt) > 0) return; wait[name] = next(); shot(o.as || name, level, { where: Math.random() * 1.6 - 0.8, ...o }); };

  // ---- on foot: a sound for each step, by the ground under it, and the axe going up
  const step = (key, n, name, level) => { if (wait[key] != null && n !== wait[key]) shot(name, level, { where: 0, vary: 0.06 }); wait[key] = n; };
  function aboard(g) { const p = g.raft?.person; if (!p || g.phase !== 'deck') { wait.deck = null; return; } const at = wait.deck; if (at) { const d = Math.hypot(p.x - at.x, p.y - at.y); if (d < 1) at.far += d; at.x = p.x; at.y = p.y; if (d > 0 && at.far > 0.62) { at.far -= 0.62; shot('step', -19, { where: 0, vary: 0.05 }); } else if (!d) at.far = Math.min(at.far, 0.4); } else wait.deck = { x: p.x, y: p.y, far: 0.3 }; }
  function afoot(g, dt) {
    const w = g.phase === 'ashore' && g.walk; if (!w) { wait.foot = wait.up = null; return; } const chop = w.chop, up = chop && chop.phase === 'lift' ? chop.up : 0;
    if (up > 0 && !wait.up) shot('heave', -19, { where: 0, vary: 0.02 }); if (up >= GOLD[0] && wait.up < GOLD[0]) shot('pick', -15, { where: 0, vary: 0 }); wait.up = up;   // it swells to the moment when letting go bites deepest
    if (w.isle?.land) { const c = w.isle.at(w.x, w.y)?.kind, [name, level] = w.climb ? ['climb', -13] : GROUND[c] || GROUND.grass; if (w.hop) wait.foot = Math.floor(w.stride * 1.5); else step('foot', Math.floor(w.stride * 1.5), name, level); }
    else { const I = g.isle, top = I.ground(w.x), slab = I.floors.find(f => w.x > f.x && w.x < f.x + f.w && Math.abs(f.y - w.y) < 0.15), home = I.ruin && w.x > I.ruin.x && w.x < I.ruin.x + I.ruin.w, [name, level] = w.climb ? ['climb', -13] : slab && slab.kind !== 'stone' ? ['step', -16] : slab || home ? GROUND.rock : top > -1.05 ? GROUND.sand : GROUND.grass; if (w.climb || w.on === 'ground') step('foot', Math.floor(w.stride * 2.7 / Math.PI), name, level); }
    const inland = w.isle?.land ? w.inland : Math.min(w.x, g.isle.end - w.x), [day, night] = BIRDS[g.place?.trait] || BIRDS.green, fair = !(g.rain > 0.4) && !(g.squall?.() > 0.05), list = g.night > 0.5 ? night : g.night < 0.2 ? day : [], spring = g.isle?.spots?.find(p => p.kind === 'spring');
    if (fair && list.length && inland > 5) for (const b of list) often(b, dt, b === 'owl' || b === 'nightjar' ? [14, 34] : [6 * list.length, 15 * list.length], b === 'gull' ? -19 : b === 'finch' ? -26 : -22, { vary: 0.03 }); if (fair && spring && g.night > 0.4) { const far = Math.hypot(spring.x - w.x, spring.y - w.y); if (far < 16) often('frog', dt, [3, 8], lerp(-15, -28, far / 16), { where: clamp((spring.x - w.x) / 9, -0.8, 0.8) }); }
  }
  function under(g, dt, hush) {
    const d = g.dive, v = Math.hypot(d.vx, d.vy), p = g.place; if ((wait.stroke = (wait.stroke ?? 0) - dt * (0.35 + v * 0.55)) <= 0 && v > 0.7) { wait.stroke = 0.75; shot('stroke', lerp(-15, -8, clamp(v / 2.6, 0, 1)), { through: water, room: 0.2, where: clamp(d.vx * 0.12, -0.3, 0.3) }); } if (d.inBell) often('barrel', dt, [2.4, 3.4], -13, { as: 'breath', through: water, room: 0.3 }); if (hush) return;
    often('leak', dt, d.slack < 8 ? [1.2, 2.6] : [3.5, 8], d.slack < 8 ? -8 : -13, { through: water, room: 0.3 }); if (p?.kind === 'wreck' || p?.trait === 'workshop') often('groan', dt, [9, 26], -11, { through: water, room: 0.9 }); if (p?.trait === 'chapel') often('bell', dt, [13, 24], -12, { through: water, room: 0.8, vary: 0.004 }); if (d.y > 7) often('whale', dt, [24, 70], -15, { through: water, room: 0.9 });
    if (d.work && (wait.pry = (wait.pry ?? 0) - dt) <= 0) { wait.pry = 0.6; shot('pry', -8, { through: water, room: 0.3 }); }
  }
  function afloat(g, m, dt) {
    const sail = g.under ?? g.phase === 'sail', q = g.squall?.() || 0, force = g.wind?.().force ?? 0.8, turn = Math.abs(m.rock - (was?.rock ?? 0)) / Math.max(dt, 0.004), blow = clamp((force - 0.5) / 1.3, 0, 1), near = g.phase !== 'ashore' || (g.walk.inland ?? g.walk.x) < 6;
    { const f = g.phase === 'fish' && g.fishing, n = f && f.spin != null ? Math.floor(f.spin / 0.7) : null; if (n != null && wait.spin != null && n !== wait.spin) shot('click', -13, { vary: 0.04, where: 0.3 }); wait.spin = n; if (f && f.strain > 0.7) often('taut', dt, [0.6, 1.1], lerp(-19, -8, clamp((f.strain - 0.7) / 0.3, 0, 1)), { as: 'bend', where: 0.3, vary: 0.06 }); }
    if (near) { wait.creak = Math.min(wait.creak ?? 3, sail || m.rock > 0.05 ? 5 : 14); if (wait.creak < 2.5) wait.creak -= dt * Math.min(3, turn * 14); often('creak', dt, sail ? [2.6, 7] : [6, 16], (sail ? -19 : -23) + Math.min(5, m.rock * 40)); often('knock', dt, sail ? [3, 9] : [6, 17], sail ? -19 : -22); often('wave', dt, sail || q ? [2.5, 7] : [6, 18], lerp(-22, -14, blow) + 3 * q); }
    if (sail) { often('ropes', dt, [5, 14], -22 + 4 * blow); const set = g.sail?.pull?.set ?? 1; if (set < 0.62) often('beat', dt, [0.5, 1.5], lerp(-10, -22, clamp(set / 0.62, 0, 1)) + 3 * blow, { where: 0.1 }); }
    if (force > 0.9 || q) often('gust', dt, q ? [5, 10] : [12, 28], q ? -10 : -19); if (q > 0.05) often('thunder', dt, [9, 20], lerp(-12, 0, clamp(q * 1.5, 0, 1)));
    const day = !g.night && g.hour < 18.4, p = g.place; if (g.phase !== 'ashore' && day && (p?.kind === 'island' || (sail && g.sail.near))) often('gull', dt, [9, 26], -21, { vary: 0.06 }); if (g.night > 0.5 && g.phase !== 'ashore') often('whale', dt, [40, 100], -23, { pitch: 0.94 });
  }

  /** Every frame. hush: something is open over the game. */
  s.tick = (dt, g = null, fear = 0, hush = false) => {
    if (!running()) { still = 0; return; } clock += dt; const m = scene(g, fear); if (still === 0) { still = 1; aim(master.gain, MASTER * (hush ? HUSH : 1), 0.35); }
    const turned = !was || was.below !== m.below; if (turned && was && g && m.below) shot('plunge', -2); const quick = turned ? 0.09 : 0.6;
    if (turned || clock - lastMix > 0.12) {
      const sway = 1.6 * Math.sin(clock * 0.37) + 1.4 * Math.sin(clock * 0.151 + 2); for (const k of ['wind', 'gale', 'leaves']) if (m[k] > OFF) m[k] += sway; m.sea += 0.8 * Math.sin(clock * 0.23 + 1);   // it breathes, slowly
      lastMix = clock; fill(g); mix(m, quick); aim(air.gain, m.below ? 0 : 1, quick); aim(water.gain, m.below ? 1 : 0, quick); aim(fog.frequency, lerp(3400, 800, clamp(m.depth / 30, 0, 1)) * (1 - 0.4 * clamp(fear, 0, 1)), 0.2); aim(master.gain, MASTER * (hush ? HUSH : 1), 0.3);
    }
    if (m.below) { if (was?.below) under(g, dt, hush); wait.foot = wait.deck = null; } else if (g && !hush) { afoot(g, dt); aboard(g); afloat(g, m, dt); }
    was = m; if (!(fear > 0.08) || hush) { heart = 0; return; } heart -= dt; if (heart <= 0) { heart = lerp(1.05, 0.44, clamp(fear, 0, 1)); shot('heart', lerp(-12, -3, clamp(fear, 0, 1)), { vary: 0.01 }); buzz(fear > 0.45 ? [14, 90, 10] : 9); }
  };

  // ---- off, on and away. It fades first and stops the clock after, so nothing clicks and nothing piles up.
  let stopping = 0; const rest = () => { clearTimeout(stopping); aim(master.gain, 0, 0.03); stopping = setTimeout(() => { if (away || !s.on) a.suspend?.()?.catch?.(() => {}); }, 160); }, wake = () => { clearTimeout(stopping); still = 0; a.resume?.()?.catch?.(() => {}); aim(master.gain, MASTER, 0.25); };
  s.set = on => { s.on = on; if (a) on && !away ? wake() : rest(); else if (on && begun) s.start(); }; s.sleep = off => { away = off; if (a) off ? rest() : s.on && wake(); };
  s.says = () => (a ? `sound ${a.state}, ${packs.packs().join(' ') || 'no packs'} (${(packs.size() / 1e6).toFixed(0)} MB)${packs.failed.length ? `, failed ${packs.failed.join(' ')}` : ''}, ${Object.keys(beds).length} beds, ${count} played${away ? ', away' : ''}${s.on ? '' : ', off'}` : 'no sound yet');

  // ---- for the listening page: one take by name, or ten seconds of a bed. Answers how long it lasts, or 0 if it could not be had.
  let alone = null; s.ready = l => Promise.all(l.map(p => packs.want(p))); s.quiet = () => { alone?.stop(); alone = null; was = null; for (const k in beds) { beds[k].stop(); delete beds[k]; } if (a) { aim(water.gain, 1, 0.01); aim(air.gain, 1, 0.01); aim(fog.frequency, 2600, 0.01); } };
  s.hear = async (name, i) => {
    s.start(); s.quiet(); if (!a || !TAKES[name]) return 0; if (a.state !== 'running') await a.resume?.(); const mine = alone = { stop() {} }; await packs.want(TAKES[name].pack); if (alone !== mine) return 0.01; const wetly = TAKES[name].pack === 'dive', t = packs.take(name, i); if (!t) return 0;
    if (TAKES[name].loop) { const b = alone = bed(name); aim(b.g, db(4), 0.3); return 10; }
    const g = node('Gain', { gain: db(-4) }, wetly ? water : dry), src = node('BufferSource', { buffer: t.buffer }, g); if (wetly) g.connect(node('Gain', { gain: 0.4 }, wet)); src.start(now() + 0.01, t.at, t.s); alone = { stop() { try { src.stop(); } catch { /* over */ } g.disconnect(); } }; return t.s;
  };
  s.peek = () => ({ a, beds, voices: ends.length, state: a?.state }); return s;
}
