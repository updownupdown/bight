// The sound of it all: what plays, how loud, from which side, through how much water. The sounds themselves are made in sound/bank.js.
// Loops run all the time and only their loudness moves, so nothing starts, stops or cuts. Everything ends in one limiter.
import { clamp, lerp, ramp } from './util.js';
import { SR, db } from './sound/dsp.js';
import { LOOPS, ORDER, bake, reverb } from './sound/bank.js';
import { TAKES } from './sound/takes.js';
import { makeLoader } from './sound/load.js';

const MASTER = 0.9, HUSH = 0.35, OFF = -90;
/** Straight up to 0.7, then bending, so nothing can pass 0.95 however much plays at once. */
const CEILING = Float32Array.from({ length: 4097 }, (_, i) => { const x = i / 2048 - 1, v = Math.abs(x); return Math.sign(x) * (v < 0.7 ? v : 0.7 + 0.25 * Math.tanh((v - 0.7) / 0.25)); });
/** What an event sounds like: [sound, dB, options]. wait: seconds. wet: how much of the room under water. pitch: how far takes differ. */
const EVENTS = {
  fill: [['soft', -7], ['tap', -9, { wait: 0.08 }]],
  ashore: [['slap', -10], ['soft', -9, { wait: 0.35 }]], aboard: [['wood', -7], ['slap', -12, { wait: 0.2 }]], chopplain: [['wood', -4]], chopdeep: [['wood', 0], ['hammer', -9]], stand: [['soft', -12]], falling: [['strain', -3], ['groan', -12, { wait: 0.1 }]], felled: [['wood', -2], ['soft', -5, { wait: 0.3 }]], dig: [['soft', -6], ['soft', -7, { wait: 0.55 }]], reach: [['soft', -12]], looked: [['tap', -10]], tools: [['pry', -9], ['tap', -8, { wait: 0.3 }]], hop: [['soft', -11]], climb: [['soft', -10], ['soft', -13, { wait: 0.3 }]], land: [['soft', -8]], flutter: [['throw', -17], ['throw', -19, { wait: 0.16 }], ['throw', -21, { wait: 0.31 }]],
  gear: [['tap', -8], ['soft', -9, { wait: 0.05 }]],
  rock: [['stone', -5], ['leak', -14, { wait: 0.1 }]], drop: [['tap', -4], ['leak', -12, { wait: 0.1 }]], pry: [['pry', -5]], locked: [['rattle', -3]], opened: [['burstopen', 0]], full: [['no', -6]], glow: [['glow', -5, { wet: 0.6 }], ['leak', -16]], sting: [['sting', -3]], hunted: [['growl', 0, { wet: 0.7 }]], bitten: [['bite', 3], ['burst', -4, { wait: 0.1 }]], driven: [['flee', -1], ['growl', -6, { wait: 0.1, pitch: 1.2 }]], speared: [['spear', -1]], killed: [['kill', 2]],
  breathe: [['up', -6], ['gasp', -3, { wait: 0.12 }]], barrel: [['gasp', -6, { wet: 0.5 }], ['leak', -10, { wait: 0.7 }]], home: [['up', -3], ['gasp', -4, { wait: 0.15 }], ['slap', -8, { wait: 0.8 }]], blackout: [['burst', 2], ['dark', 2, { wait: 0.15 }]], lost: [['tap', -8]], gone: [['groan', -20, { wet: 0.9 }]],
  hook: [['throw', -9], ['plop', -8, { wait: 0.5 }]], hooked: [['slap', -7], ['wood', -6, { wait: 0.14 }]], 
  // Fishing. With the reel, the line runs off it as you cast, and a running fish pulls more.
  fishing: [['grip', -9]], load: [['bend', -20]], cast: [['whip', -6], ['payout', -13, { wait: 0.12, reel: true }]], splash: [['float', -8]], nibble: [['nibble', -10]], bite: [['bite', -2]], struck: [['strike', -4]], run: [['thrash', -8], ['drag', -11, { reel: true }]], turn: [['swirl', -10]], reeling: [['click', -13]],
  strain: [['bend', -8]], fraying: [['fray', -7]], snapped: [['part', -3]], slipped: [['swirl', -9], ['nibble', -14, { wait: 0.25 }]], early: [['whip', -15], ['float', -12, { wait: 0.1 }]], fled: [['dart', -14]], landed: [['haul', -6], ['flop', -6, { wait: 0.6 }]], reeled: [['lift', -9]], lift: [['lift', -8]],
  sailing: [['sailup', -4], ['strain', -10, { wait: 0.7 }]], near: [['land', -9]], anchored: [['anchor', -4]], squall: [['thunder', 2], ['gust', -4]], caught: [['water', -6]], overboard: [['over', 1]], arrive: [['land', -9]],
  dusk: [['dusk', -9]], dawn: [['dawn', -9]], fetched: [['soft', -6], ['wood', -8, { wait: 0.2 }]], cooked: [['sizzle', -7]], boiled: [['boil', -5]], nowood: [['no', -5]], ate: [['eat', -8]], drank: [['drink', -6]], noted: [['scratch', -12]], learned: [['learned', -6], ['scratch', -14]], made: [['hammer', -6], ['made', -7, { wait: 0.75 }]],
  open: [['open', -5]], shut: [['shut', -5]], stow: [['stow', -7]], toss: [['toss', -4]], place: [['wood', -4]], move: [['wood', -4]], back: [['slideback', -9]], undo: [['slideback', -9], ['wood', -11, { wait: 0.05 }]], select: [['press', -13]], no: [['no', -7]], panel: [['slide', -13]], unpanel: [['slideback', -14]], press: [['press', -13]],
};
const BUILD = { widen: [['wood', -3], ['lash', -5, { wait: 0.18 }]], under: [['over', -7], ['lash', -6, { wait: 0.5 }]], deck: [['wood', -4], ['hammer', -6, { wait: 0.15 }]], gear: [['hammer', -5], ['made', -9, { wait: 0.75 }]] };
/** What a thing is made of, by ear. */
export const FEEL = { iron: 'metal', copper: 'metal', pewter: 'metal', float: 'clink', glass: 'clink', rock: 'stone', stone: 'stone', sand: 'soft', clay: 'soft', cloth: 'soft', cord: 'soft', plastic: 'soft', bundle: 'soft', skin: 'soft', bone: 'wood', mussels: 'stone', fish: 'fishy', meal: 'soft', water: 'water' };
const BUZZ = { take: 18, locked: [12, 40, 12], opened: 50, killed: [40, 30, 120], squall: [30, 50, 60], sting: [30, 30, 30], hunted: [20, 60, 40], bitten: [60, 30, 90], blackout: 300, place: 12, overboard: 40, bite: [20, 40, 20], build: 25, stow: 10, open: 14 };

/** How loud each loop is, in dB, from the state of the game. Pure, so it can be tested. */
export function scene(g, fear = 0) {
  const q = Object.fromEntries(Object.keys(LOOPS).map(k => [k, OFF])); if (!g) return { ...q, sea: -10, lap: -12, wind: -16, depth: 0, below: false }; const d = g.phase === 'dive' ? g.dive : null, up = (k, v) => { q[k] = Math.max(q[k], v); };
  if (d) {
    const deep = clamp(d.y / 26, 0, 1), dark = Math.max(g.night || 0, g.sinking?.() || 0); up('under', lerp(-4, -17, deep) - 2 * dark); up('deep', lerp(-22, -5, Math.sqrt(deep))); if (fear > 0.03) up('dread', lerp(-26, -7, clamp(fear, 0, 1)));
    const t = g.place?.trait, k = g.place?.kind; if (t === 'reef') up('crackle', lerp(-8, -14, deep)); else if (t === 'mussel' || t === 'rocky') up('crackle', -15); else if (k === 'shoal' || k === 'island') up('crackle', -21); return { ...q, depth: d.y, below: true };
  }
  const force = g.wind?.().force ?? 0.8, sq = g.squall?.() || 0, night = g.night || 0, s = g.phase === 'sail' ? g.sail : null, blow = clamp((force - 0.5) / 1.3, 0, 1), tilt = Math.abs(g.raft?.tilt || 0);
  up('sea', lerp(-11, -5, blow) + 4 * sq - 2.5 * night); up('lap', -9 + (s ? 2 : 0) - 2 * night + 3 * sq); up('wind', lerp(-19, -8, blow) + 5 * sq - 2 * night); if (force > 0.75) up('rope', lerp(-30, -17, ramp(force, 0.75, 1.7)) + (s ? 3 : 0));
  if (s) { up('wake', lerp(-28, -6, clamp((s.speed || 0) / 2.4, 0, 1))); const set = s.pull?.set ?? 1; if (set < 0.62) up('flap', lerp(-9, -30, clamp(set / 0.62, 0, 1)) + 5 * blow); } if (sq > 0.02) up('rain', lerp(-20, 1, clamp(sq * 1.8, 0, 1))); if ((g.rain > 0.4)) up('rain', -9);
  if (!s && g.raft?.deck?.some(a => a.kind === 'hearth')) up('fire', lerp(-21, -11, night)); if (g.phase === 'ashore' && g.walk?.isle.land) { const w = g.walk, L = g.isle, in2 = clamp(w.inland / 18, 0, 1), spring = L.spots.find(p => p.kind === 'spring'); q.sea -= 5 + 9 * in2; q.lap -= 24 * in2; q.rope = OFF; q.wind += 3 * clamp(w.z / 11, 0, 1) - 3 * in2; up('leaves', lerp(-34, lerp(-17, -9, blow), in2) + 3 * sq); if (night > 0.3 && !sq) up('crickets', lerp(-32, -18, in2) + 4 * night - 4); if (spring) up('brook', lerp(-15, -44, clamp(Math.hypot(spring.x - w.x, spring.y - w.y) / 9, 0, 1))); } else if (g.phase === 'ashore' && g.walk) { const in2 = clamp(Math.min(g.walk.x, g.isle.end - g.walk.x) / 24, 0, 1); q.sea -= 5 + 9 * in2; q.lap -= 24 * in2; q.rope = OFF; q.wind += 3 * clamp(-g.walk.y / 13, 0, 1) - 3 * in2; const w = g.walk, L = g.isle.cellar, low = L && w.y > g.isle.ruin.y + 1, spring = g.isle.spots.find(p => p.kind === 'spring'); up('leaves', lerp(-34, lerp(-17, -9, blow), in2) + 3 * sq); if (night > 0.3 && !sq) up('crickets', lerp(-32, -18, in2) + 4 * night - 4); if (spring) up('brook', lerp(-15, -44, clamp(Math.hypot(spring.x - w.x, spring.y - w.y) / 9, 0, 1))); if (low) for (const k of ['sea', 'lap', 'wind', 'leaves', 'crickets', 'brook', 'rain']) q[k] -= 14; } return { ...q, depth: 0, below: false, rock: g.phase === 'ashore' ? 0 : tilt };
}

export function makeSound({ context, make, loader } = {}) {
  let a = null, master, limit, air, water, wet, dry, fog, clock = 0, heart = 0, lastMix = 0, was = null, away = false, still = 0, begun = false; const s = { on: true }, bank = {}, loops = {}, last = {}, wait = {}, recent = {}, ends = [], packs = loader || makeLoader(), now = () => a.currentTime;
  const aim = (p, v, t = 0.3) => p.setTargetAtTime(v, now(), t), running = () => a && a.state === 'running' && s.on;
  const node = (kind, set, to) => { const n = a[`create${kind}`](); for (const k in set) { if (n[k]?.setValueAtTime) n[k].value = set[k]; else n[k] = set[k]; } if (to) n.connect(to); return n; };

  s.start = () => {
    begun = true; if (!s.on) return; if (a) { if (!away && s.on && a.state !== 'running') a.resume?.()?.catch?.(() => {}); return; } const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!context && !AC) return; try { a = context || new AC({ latencyHint: 'interactive' }); } catch { a = null; return; }
    // Two limits: a slow one that leans on the loud moments, and a fast one that nothing gets past.
    // The browser's compressor adds loudness of its own (2.3 and 4.8 dB at these settings), so each is turned down again after it.
    const top = node('WaveShaper', { curve: CEILING }, a.destination); limit = node('DynamicsCompressor', { threshold: -5, knee: 2, ratio: 20, attack: 0.001, release: 0.09 }, node('Gain', { gain: db(-2.3) }, top)); const lean = node('DynamicsCompressor', { threshold: -20, knee: 14, ratio: 2.6, attack: 0.012, release: 0.3 }, node('Gain', { gain: db(-4.8) }, limit));
    master = node('Gain', { gain: 0 }, lean); if (s.on) aim(master.gain, MASTER, 0.7); air = node('Gain', { gain: 1 }, master); fog = node('BiquadFilter', { type: 'lowpass', frequency: 2600, Q: 0.4 }, master); water = node('Gain', { gain: 0 }, fog); dry = node('Gain', { gain: 1 }, master); wet = node('Convolver', { normalize: false }, node('Gain', { gain: 0.5 }, fog));
    bakeAll(); a.addEventListener?.('statechange', () => { if (a.state === 'interrupted') still = 0; });
  };
  /** An echo has to be at the phone's own rate; other sounds are converted by the browser. */
  const suit = c => { const k = SR / a.sampleRate, y = new Float32Array(Math.floor((c.length - 1) / k)); for (let i = 0; i < y.length; i++) { const p = i * k, j = Math.floor(p); y[i] = (c[j] + (c[j + 1] - c[j]) * (p - j)) * Math.sqrt(k); } return y; };
  function got({ name, take, ch, loop }) {
    if (name === 'room') ch = ch.map(suit);
    const b = a.createBuffer(ch.length, ch[0].length, name === 'room' ? a.sampleRate : SR); ch.forEach((c, i) => (b.copyToChannel ? b.copyToChannel(c, i) : b.getChannelData(i).set(c))); if (name === 'room') { wet.buffer = b; return; } if (TAKES[name]) return; (bank[name] ||= [])[take] = b; if (!loop) return;
    // The same loop twice, from two places in it and a hair apart in speed, left and right: wide, and never the same twice.
    const to = node('Gain', { gain: 0 }, ['under', 'deep', 'crackle', 'dread'].includes(name) ? water : air); loops[name] = { g: to.gain, at: 0 };
    [-0.75, 0.75].forEach((pan, i) => { const src = node('BufferSource', { buffer: b, loop: true }, node('StereoPanner', { pan }, node('Gain', { gain: 0.75 }, to))); src.playbackRate.value = i ? 1.013 : 0.991; src.start(0, b.duration * (i ? 0.52 : 0.07)); });
  }
  function bakeAll() {
    for (const p of new Set(Object.values(TAKES).map(t => t.pack))) packs.want(p);
    if (make) return make(got); const here = () => { got({ name: 'room', take: 0, ch: reverb() }); let i = 0; const next = () => { if (i >= ORDER.length) return; const [name, take] = ORDER[i++]; got({ name, take, ...bake(name, take) }); setTimeout(next, 30); }; setTimeout(next, 0); };
    try { const w = new Worker(new URL('./sound/baker.js', import.meta.url), { type: 'module' }); let any = false; w.onmessage = e => { any = true; got(e.data); }; w.onerror = e => { e.preventDefault?.(); w.terminate(); if (!any) here(); }; } catch { here(); }
  }

  /** Plays one take of a sound. where: -1 left to 1 right. */
  function shot(name, level = 0, { delay = 0, where = 0, room = 0, pitch = 1, vary = 0.05, through = null } = {}) {
    if (!running()) return; const t0 = now(); for (let i = ends.length - 1; i >= 0; i--) if (ends[i] < t0) ends.splice(i, 1); if (ends.length > 26) return; const baked = (bank[name] || []).filter(Boolean), n = TAKES[name]?.at.length || baked.length; if (!n) return; let i = Math.floor(Math.random() * n); if (n > 1 && i === last[name]) i = (i + 1) % n; last[name] = i; const take = TAKES[name] ? packs.take(name, i) : { buffer: baked[i], at: 0, s: baked[i].duration }; if (!take) return;
    const t = t0 + delay, src = node('BufferSource', { buffer: take.buffer }), g = node('Gain', { gain: db(level + Math.random() * 2 - 1) }), pan = node('StereoPanner', { pan: clamp(where, -0.85, 0.85) }, through || dry); src.playbackRate.value = pitch * (1 + (Math.random() * 2 - 1) * vary); src.connect(g); g.connect(pan); let send = null; if (room > 0 && wet.buffer) { send = node('Gain', { gain: room }, wet); g.connect(send); }
    ends.push(t + take.s); src.onended = () => { g.disconnect(); pan.disconnect(); send?.disconnect(); }; src.start(t, take.at, take.s);
  }
  const buzz = p => { if (s.on && p) try { navigator.vibrate?.(p); } catch { /* not on this phone */ } };

  s.play = (e, g = null) => {
    const f = g?.phase === 'fish' && g.fishing; if (e.type === 'reeling' && f && f.wheel != null) return;   // the wheel clicks by itself, below
    buzz(BUZZ[e.type]); if (!running()) return; const t = now(); if (t - (recent[e.type] ?? -9) < 0.05) return; recent[e.type] = t; const d = g?.phase === 'dive' ? g.dive : null, below = was?.below && !['home', 'breathe'].includes(e.type), kind = e.it?.kind, feel = FEEL[kind] || 'wood';
    const x = e.it ? (d ? (e.it.x - d.x) / 7 : (e.it.x || 0) / 7) : 0; let list = EVENTS[e.type]; if (e.type === 'build') list = BUILD[e.how] || BUILD.deck;
    if (e.type === 'take') list = d ? [[feel === 'metal' ? 'ring' : feel === 'clink' ? 'clink' : feel === 'stone' ? 'stone' : 'tap', -4], ['leak', -13, { wait: 0.08 }]] : [[feel, -6]];
    if (e.type === 'stow' || e.type === 'place' || e.type === 'hooked') list = e.type === 'hooked' ? [['slap', -8], [feel, -6, { wait: 0.14 }]] : [[feel, -7], ['stow', -11]]; if (!list) return;
    for (const [name, level, o = {}] of list) if (!o.reel || f?.pole === 'reel') shot(name, level, { delay: o.wait || 0, where: x, room: below ? Math.max(0.35, o.wet || 0) : (o.wet || 0) * 0.3, pitch: o.pitch || 1, through: below ? water : null });
  };
  /** Something small that happens by itself now and then. gap: seconds, from and to. */
  const often = (name, dt, gap, level, o = {}) => { if (wait[name] == null) wait[name] = gap[0] + Math.random() * (gap[1] - gap[0]); if ((wait[name] -= dt) > 0) return false; wait[name] = gap[0] + Math.random() * (gap[1] - gap[0]); shot(o.as || name, level, { where: Math.random() * 1.6 - 0.8, ...o }); return true; };

  /** Your feet ashore, by what is under them, and the small birds of the wood. */
  const walked = (g, dt) => {
    const w = g.phase === 'ashore' && g.walk; if (!w) { wait.foot = null; return; } if (w.isle.land) { const n = Math.floor(w.stride * 1.5), at = w.isle.at(w.x, w.y)?.kind; if (wait.foot != null && n !== wait.foot) { if (w.climb) shot(w.climb.c.kind === 'vine' ? 'grass' : 'wood', w.climb.c.kind === 'vine' ? -17 : -21, { where: 0 }); else if (!w.hop) shot({ sand: 'grit', clay: 'grit', water: 'slap', rock: 'stone' }[at] || 'grass', at === 'rock' ? -22 : at === 'water' ? -26 : -18, { where: 0, vary: 0.06 }); } wait.foot = n; if (!g.night && !(g.rain > 0.4) && w.inland > 9) often('songbird', dt, [5, 16], -23, { vary: 0.05 }); return; } const I = g.isle, n = Math.floor(w.stride * 2.7 / Math.PI), top = I.ground(w.x), slab = I.floors.find(f => w.x > f.x && w.x < f.x + f.w && Math.abs(f.y - w.y) < 0.15), home = I.ruin && w.x > I.ruin.x && w.x < I.ruin.x + I.ruin.w;
    if (wait.foot != null && n !== wait.foot) { if (w.climb) shot(w.climb.kind === 'ladder' ? 'wood' : 'grass', w.climb.kind === 'ladder' ? -21 : -17, { where: 0 }); else if (w.on === 'ground') shot(slab ? (slab.kind === 'stone' ? 'stone' : 'wood') : home ? 'stone' : top > -1.05 ? 'grit' : 'grass', slab || home ? -22 : -18, { where: 0, vary: 0.06 }); } wait.foot = n;
    if (!g.night && !(g.rain > 0.4) && w.x > 9 && w.x < I.end - 9) often('songbird', dt, [5, 16], -23, { vary: 0.05 });
  };

  /** Every frame. hush: something is open over the game. */
  s.tick = (dt, g = null, fear = 0, hush = false) => {
    if (!running()) { still = 0; return; } clock += dt; const m = scene(g, fear); if (still === 0) { still = 1; aim(master.gain, MASTER * (hush ? HUSH : 1), 0.35); }
    const turned = !was || was.below !== m.below; if (turned && was && g) { if (m.below) shot('dive', -1); } const quick = turned ? 0.09 : 0.5;
    if (turned || clock - lastMix > 0.12) {
      lastMix = clock; for (const k in loops) { const v = m[k] <= -60 ? 0 : db(m[k]), l = loops[k]; if (Math.abs(v - l.at) > 0.0004) { l.at = v; aim(l.g, v, quick); } }
      aim(air.gain, m.below ? 0 : 1, quick); aim(water.gain, m.below ? 1 : 0, quick); aim(fog.frequency, lerp(3400, 700, clamp(m.depth / 30, 0, 1)) * (1 - 0.45 * clamp(fear, 0, 1)), 0.2); aim(master.gain, MASTER * (hush ? HUSH : 1), 0.3);
    }
    if (m.below) { const d = g.dive; if (was?.below) { // your own body in the water
        const v = Math.hypot(d.vx, d.vy); if ((wait.stroke = (wait.stroke ?? 0) - dt * (0.35 + v * 0.55)) <= 0 && v > 0.7) { wait.stroke = 0.75; shot('stroke', lerp(-17, -9, clamp(v / 2.6, 0, 1)), { through: water, room: 0.2, where: clamp(d.vx * 0.12, -0.3, 0.3) }); }
        if (!hush) { often('leak', dt, d.slack < 8 ? [1.2, 2.6] : [3.5, 8], d.slack < 8 ? -8 : -14, { through: water, room: 0.3 }); const p = g.place; if (p?.kind === 'wreck' || p?.trait === 'workshop') often('groan', dt, [9, 26], -13, { through: water, room: 0.8 }); if (p?.trait === 'chapel') often('bell', dt, [13, 24], -13, { through: water, room: 0.7, vary: 0.004 }); if (d.y > 7) often('whale', dt, [24, 70], -17, { through: water, room: 0.9 });
          if (d.work && (wait.pry = (wait.pry ?? 0) - dt) <= 0) { wait.pry = 0.55; shot('pry', -7, { through: water, room: 0.3 }); } } }
      if (d.inBell) often('barrel', dt, [1.6, 2.4], -13, { as: 'out', through: water, room: 0.3 });
    } else if (g && !hush) {
      const sail = g.phase === 'sail', q = g.squall?.() || 0, force = g.wind?.().force ?? 0.8, turn = Math.abs((m.rock || 0) - (was?.rock ?? 0)) / Math.max(dt, 0.004); walked(g, dt); { const f = g.phase === 'fish' && g.fishing, n = f && f.spin != null ? Math.floor(f.spin / 0.7) : null; if (n != null && wait.spin != null && n !== wait.spin) shot('click', -13, { vary: 0.04, where: 0.3 }); wait.spin = n; if (f && f.strain > 0.7) often('taut', dt, [0.6, 1.1], lerp(-19, -8, clamp((f.strain - 0.7) / 0.3, 0, 1)), { as: 'bend', where: 0.3, vary: 0.06 }); }
      if (g.phase !== 'ashore' || (g.walk.inland ?? g.walk.x) < 6) { wait.creak = Math.min(wait.creak ?? 3, sail || m.rock > 0.05 ? 4 : 12);
      if (wait.creak < 2.5) wait.creak -= dt * Math.min(3, turn * 14); often('creak', dt, sail ? [2.2, 5.5] : [5, 13], (sail ? -15 : -20) + Math.min(6, m.rock * 40)); often('knock', dt, sail ? [2.5, 7] : [5, 14], sail ? -18 : -21); } if (sail) often('strain', dt, [4, 11], -19 + 4 * clamp(force - 0.6, 0, 1));
      if (force > 0.9 || q) often('gust', dt, q ? [3, 6] : [9, 22], q ? -8 : -17); if (q > 0.05) often('thunder', dt, [7, 17], lerp(-12, 2, clamp(q * 1.5, 0, 1)));
      const day = !g.night && g.hour < 18.4, p = g.place; if (day && (p?.kind === 'island' || (sail && g.sail.near))) often('gull', dt, [8, 22], -19, { vary: 0.08 }); else if (day) often('gull', dt, [50, 120], -27, { vary: 0.08 }); if (g.night > 0.5) often('whale', dt, [35, 90], -25, { pitch: 0.9 });
    }
    was = m; if (!(fear > 0.08) || hush) { heart = 0; return; } heart -= dt; if (heart <= 0) { heart = lerp(1.05, 0.44, clamp(fear, 0, 1)); shot('heart', lerp(-9, 3, clamp(fear, 0, 1)), { vary: 0.01 }); buzz(fear > 0.45 ? [14, 90, 10] : 9); }
  };

  // ---- off, on and away. It fades first and stops the clock after, so nothing clicks and nothing piles up.
  let stopping = 0; const rest = () => { clearTimeout(stopping); aim(master.gain, 0, 0.03); stopping = setTimeout(() => { if (away || !s.on) a.suspend?.()?.catch?.(() => {}); }, 160); }, wake = () => { clearTimeout(stopping); still = 0; a.resume?.()?.catch?.(() => {}); aim(master.gain, MASTER, 0.25); };
  s.set = on => { s.on = on; if (a) on && !away ? wake() : rest(); else if (on && begun) s.start(); }; s.sleep = off => { away = off; if (a) off ? rest() : s.on && wake(); };
  s.says = () => (a ? `sound ${a.state}, ${Object.values(bank).flat().length} made, packs ${packs.packs().join(' ') || 'none'} (${(packs.size() / 1e6).toFixed(0)} MB)${packs.failed.length ? `, failed ${packs.failed.join(' ')}` : ''}, ${ends.length} playing${away ? ', away' : ''}${s.on ? '' : ', off'}` : 'no sound yet');
  /** For the listening page: one take by name, as it is. Answers how long it lasts, or 0 while it is still on its way. */
  s.hear = async (name, i, level = -4) => { s.start(); if (!a) return 0; if (a.state !== 'running') await a.resume?.(); if (!TAKES[name]) return 0; await packs.want(TAKES[name].pack); const t = packs.take(name, i); if (!t) return 0; const src = node('BufferSource', { buffer: t.buffer }, node('Gain', { gain: db(level) }, dry)); src.start(now() + 0.01, t.at, t.s); return t.s; };
  s.at = (name, level, o) => shot(name, level, o); s.ready = l => Promise.all(l.map(p => packs.want(p)));
  s.peek = () => ({ a, bank, loops, voices: ends.length, state: a?.state }); return s;
}
