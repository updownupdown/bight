// Nobody can listen in a test, so it measures: no gaps, no clicks, nothing missing, nothing too loud.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { LOOPS, SHOTS, ORDER, bake } from '../src/sound/bank.js'; import { SR, loudness, loudest, parts, peak } from '../src/sound/dsp.js'; import { makeSound, scene, FEEL } from '../src/sound.js'; import { makeRun } from '../src/run.js'; import { THINGS } from '../src/things.js';
const dB = v => 10 * Math.log10(v + 1e-12);

test('loops have no seam and no hole', () => {
  for (const name in LOOPS) {
    const { ch } = bake(name), c = ch[0]; assert.ok(c.every(v => Number.isFinite(v)), `${name} is broken`); let step = 0; for (let i = 1; i < c.length; i++) step = Math.max(step, Math.abs(c[i] - c[i - 1])); assert.ok(Math.abs(c[0] - c.at(-1)) < step, `${name} jumps where it meets itself`);
    const p = parts(ch, SR, 0.5).map(dB), mean = dB(p.reduce((a, v) => a + 10 ** (v / 10), 0) / p.length), ends = dB((10 ** (p[0] / 10) + 10 ** (p.at(-1) / 10)) / 2); const always = ['sea', 'lap', 'wind', 'under', 'deep', 'wake', 'rain', 'dread', 'fire'].includes(name); if (always) assert.ok(ends > mean - 12, `${name} goes quiet at the seam: ${(ends - mean).toFixed(1)} dB`); if (always) assert.ok(Math.min(...p) > mean - 16, `${name} has a hole in it: ${(Math.min(...p) - mean).toFixed(1)} dB`);
  }
});
test('single sounds begin and end at nothing, and sit at one loudness', () => {
  for (const [name, take] of ORDER) { if (LOOPS[name]) continue; const { ch } = bake(name, take); for (const c of ch) { assert.ok(c.every(v => Number.isFinite(v)), `${name} ${take} is broken`); assert.ok(Math.abs(c[0]) < 0.01 && Math.abs(c.at(-1)) < 0.002, `${name} clicks`); } assert.ok(peak(ch) <= 0.81, `${name} peaks`); const l = (loudest(ch) + loudest(ch, SR, 300)) / 2; assert.ok(l > -25 && l < -19, `${name} is at ${l.toFixed(1)}`); }
});

/** Just enough of a browser's audio to see what the mixer asks of it. */
function fake() {
  const c = { t: 0, state: 'running', sampleRate: 48000, started: [], get currentTime() { return c.t; }, destination: {}, createBuffer: (n, length, rate) => ({ duration: length / rate, getChannelData: () => ({ set() {} }) }), suspend() { c.state = 'suspended'; return Promise.resolve(); }, resume() { c.state = 'running'; return Promise.resolve(); } };
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime(v) { assert.ok(Number.isFinite(v), 'a setting is not a number'); this.value = v; } });
  for (const k of ['Gain', 'BufferSource', 'BiquadFilter', 'StereoPanner', 'DynamicsCompressor', 'Convolver', 'WaveShaper']) c['create' + k] = () => ({ gain: param(), pan: param(), frequency: param(), Q: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect(to) { return to; }, disconnect() {}, start() { c.started.push(this); } }); return c;
}
const small = got => { got({ name: 'room', take: 0, ch: [new Float32Array(64), new Float32Array(64)] }); for (const [name, take] of ORDER) got({ name, take, ch: [new Float32Array(6400)], loop: !!LOOPS[name] }); };

test('every event in the game makes a sound', () => {
  const c = fake(), s = makeSound({ context: c, make: small }); s.start(); const g = makeRun(1), names = new Set();
  for (const f of ['run.js', 'dive.js']) for (const m of fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').matchAll(/say\((?:[^'()]*\? )?'(\w+)'(?: : '(\w+)')?/g)) { names.add(m[1]); if (m[2]) names.add(m[2]); } assert.ok(names.size > 35);
  for (const n of [...names, 'open', 'shut', 'stow', 'toss', 'build', 'undo', 'select', 'no', 'panel', 'unpanel', 'place']) { c.t += 5; const was = c.started.length; s.play({ type: n, it: { kind: 'iron', x: 1 } }, g); assert.ok(c.started.length > was, `${n} is silent`); }
  for (const k in THINGS) assert.ok(!FEEL[k] || SHOTS[FEEL[k]], k);
});
test('the mixer follows the game, off, on and away', async () => {
  const c = fake(), s = makeSound({ context: c, make: small }), g = makeRun(1); s.start(); const run = (n, fear = 0) => { for (let i = 0; i < n * 30; i++) { c.t += 1 / 30; g.step(1 / 30, { x: 0, y: g.phase === 'dive' ? 0.5 : 0 }); s.tick(1 / 30, g, fear); for (const e of g.events.splice(0)) s.play(e, g); } };
  run(20); assert.ok(s.peek().loops.sea.at > 0 && s.peek().loops.deep.at === 0); g.startSail(); run(20); assert.ok(s.peek().loops.wake.at > 0); g.anchor(); const w = g.sea.near(0, 0, 90).find(p => p.kind === 'wreck'); g.x = w.x; g.y = w.y; g.phase = 'sail'; g.sail = { x: w.x, y: w.y, heading: 0, trim: 0 }; g.anchor(); g.startDive(1); run(12, 0.8); assert.ok(s.peek().loops.deep.at > 0 && s.peek().loops.dread.at > 0); assert.ok(s.peek().voices < 27);
  const wait = ms => new Promise(r => setTimeout(r, ms)); s.sleep(true); await wait(220); assert.equal(c.state, 'suspended'); const was = c.started.length; run(5, 0.8); s.play({ type: 'hunted' }, g); assert.equal(c.started.length, was, 'sounds pile up while away'); s.sleep(false); assert.equal(c.state, 'running');
  s.set(false); await wait(220); assert.equal(c.state, 'suspended'); s.sleep(true); s.sleep(false); assert.equal(c.state, 'suspended', 'coming back must not undo mute'); s.start(); assert.equal(c.state, 'suspended'); s.set(true); assert.equal(c.state, 'running');
});
test('a calm day is quiet, and weather and depth change it', () => {
  const g = makeRun(1), calm = scene(g); assert.ok(calm.sea < -7 && calm.wind < -10 && calm.rain < -80); g.squall = () => 0.8; const wild = scene(g); assert.ok(wild.rain > -5 && wild.wind > calm.wind + 3); g.squall = () => 0; g.hour = 23; assert.ok(scene(g).sea < calm.sea); for (const v of Object.values(scene(null))) assert.ok(v === false || Number.isFinite(v));
});
