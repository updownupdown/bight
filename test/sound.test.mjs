// Nobody can listen in a test, so it measures: nothing missing, nothing too loud, no seams, and a mixer that follows the game.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createHash } from 'node:crypto';
import { makeSound, hollow } from '../src/sound.js'; import { scene, wanted, BEDS } from '../src/sound/scene.js'; import { EVENTS, BUILD, FEEL, heard } from '../src/sound/events.js'; import { makeLoader } from '../src/sound/load.js'; import { PACKS, TAKES } from '../src/sound/takes.js'; import { NAMES } from '../src/sound/names.js'; import { makeRun } from '../src/run.js';
const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url)), made = JSON.parse(read('tools/sound/made.json')), wait = ms => new Promise(r => setTimeout(r, ms));

test('the packs are the ones the list was made for', () => {
  let all = 0; for (const [p, q] of Object.entries(PACKS)) {
    const b = read(`src/sound/packs/${p}.ogg`); all += b.length; assert.equal(createHash('sha256').update(b).digest('hex').slice(0, 16), q.sum, `${p}: run tools/sound/make.py again`);
    const last = b.lastIndexOf('OggS'), long = Number(b.readBigInt64LE(last + 6)) / 48000; assert.ok(Math.abs(long - q.s) < 0.05, `${p} lasts ${long}, not ${q.s}`);
    const l = Object.values(TAKES).filter(t => t.pack === p).flatMap(t => t.at).sort((a, c) => a[0] - c[0]); assert.ok(l.length); l.forEach(([at, s], i) => { assert.ok(s > 0.02 && at + s <= q.s); if (i) assert.ok(at >= l[i - 1][0] + l[i - 1][1] + 0.04, `${p}: two takes run into each other at ${at}`); });
  }
  assert.ok(all < 6e6, `all sounds together are ${(all / 1e6).toFixed(1)} MB`); for (const n in TAKES) assert.ok(NAMES[n]?.[1] && NAMES[n][2], `${n} has no name on the listening page`);
});
test('every version sits at one loudness, and no bed has a seam or a hole', () => {
  for (const [p, q] of Object.entries(made)) for (const [n, l] of Object.entries(q.measured)) l.forEach((m, i) => {
    const bed = TAKES[n].loop, at = `${n} ${i + 1} in ${p}`; assert.ok(m.peak <= 0.9, `${at} peaks at ${m.peak}`); assert.ok(bed ? Math.abs(m.loud + 30) < 1.5 : m.loud < -18.5 && m.loud > -28, `${at} is at ${m.loud}`);
    if (bed) { assert.ok(m.join < 1, `${at} jumps where it meets itself`); assert.ok(m.hole > -9 && m.bump < 7, `${at} is uneven: ${m.hole} to ${m.bump}`); }
  });
});
test('nothing is made from a recording without saying whose it is', () => {
  const list = read('SOUNDS.md').toString(), rows = read('tools/sound/sources.csv').toString().trim().split('\n').slice(1); for (const r of rows) assert.ok(/CC0 1\.0/.test(r), r);
  for (const p of Object.values(made)) for (const l of Object.values(p.used)) for (const id of l) assert.ok(list.includes(`/${id}/)`), `${id} is not in SOUNDS.md`);
});

/** Just enough of a browser's audio to see what the mixer asks of it. */
function fake() {
  const c = { t: 0, state: 'running', sampleRate: 48000, started: [], stopped: 0, get currentTime() { return c.t; }, destination: {}, createBuffer: (n, length, rate) => ({ duration: length / rate, getChannelData: () => ({ set() {} }) }), suspend() { c.state = 'suspended'; return Promise.resolve(); }, resume() { c.state = 'running'; return Promise.resolve(); } };
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime(v) { assert.ok(Number.isFinite(v), 'a setting is not a number'); this.value = v; } });
  for (const k of ['Gain', 'BufferSource', 'BiquadFilter', 'StereoPanner', 'DynamicsCompressor', 'Convolver', 'WaveShaper']) c['create' + k] = () => ({ gain: param(), pan: param(), frequency: param(), Q: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect(to) { return to; }, disconnect() {}, start(at, from, long) { assert.ok(this.buffer && [at, from].every(Number.isFinite)); if (this.loop) assert.ok(from >= this.loopStart && from < this.loopEnd); else assert.ok(long > 0); c.started.push(this); }, stop() { c.stopped++; } }); return c;
}
/** Packs that are there at once, with nothing in them. */
const loader = () => { const l = { asked: new Set(), want: p => { l.asked.add(p); return Promise.resolve({}); }, take: (n, i) => ({ buffer: {}, at: TAKES[n].at[i][0], s: TAKES[n].at[i][1] }), packs: () => [...l.asked], size: () => 0, drop: p => l.asked.delete(p), failed: [] }; return l; };

test('every event in the game makes a sound, and every sound that is asked for exists', () => {
  const c = fake(), s = makeSound({ context: c, loader: loader() }); s.start(); const g = makeRun(1), names = new Set();
  for (const f of fs.readdirSync(new URL('../src/', import.meta.url)).filter(f => f.endsWith('.js') && !['sound.js', 'main.js'].includes(f))) for (const m of read(`src/${f}`).toString().matchAll(/\bsay\((?:[^'()]*\? )?'([a-z]+)'(?: : (?:[^'()]*\? )?'([a-z]+)')?/g)) { names.add(m[1]); if (m[2]) names.add(m[2]); }
  for (const m of read('src/main.js').toString().matchAll(/sound\.play\(\{ type: (?:[^'}]*\? )?'([a-z]+)'(?: : '([a-z]+)')?/g)) { names.add(m[1]); if (m[2]) names.add(m[2]); }
  names.delete('chop'); for (const n of ['chopplain', 'chopdeep', 'home', 'blackout', 'build', 'take', 'fill']) names.add(n); assert.ok(names.size > 60, `${names.size}`);
  for (const n of names) { if (n === 'arrived') continue; c.t += 9; const was = c.started.length; s.play({ type: n, it: { kind: 'iron', x: 1 } }, g); assert.ok(c.started.length > was, `${n} is silent`); }
  for (const l of [...Object.values(EVENTS), ...Object.values(BUILD)]) for (const [n, level] of l) { assert.ok(TAKES[n] && !TAKES[n].loop, n); assert.ok(level <= 3 && level >= -20, n); } for (const n of Object.values(FEEL)) assert.ok(TAKES[n], n); assert.ok(heard({ type: 'take', it: { kind: 'copper' } }, true)[0][0] === 'metal');
  for (const m of read('src/sound.js').toString().matchAll(/(?:shot|often|as:)\(?\s?'([a-z]+)'/g)) assert.ok(TAKES[m[1]] || ['taut', 'barrel'].includes(m[1]), m[1]);
});
test('the mixer follows the game, off, on and away', async () => {
  const c = fake(), l = loader(), s = makeSound({ context: c, loader: l }), g = makeRun(1); s.start(); const run = (n, fear = 0) => { for (let i = 0; i < n * 30; i++) { c.t += 1 / 30; g.step(1 / 30, { x: 0, y: g.phase === 'dive' ? 0.5 : 0 }); s.tick(1 / 30, g, fear); for (const e of g.events.splice(0)) s.play(e, g); } }, on = k => s.peek().beds[k]?.at > 0;
  run(20); assert.ok(on('sea') && on('wind') && !s.peek().beds.deep, 'beds run only while they are heard'); g.startSail(); run(20); assert.ok(on('wake')); g.anchor(); const w = g.sea.near(0, 0, 90).find(p => p.kind === 'wreck'); g.x = w.x; g.y = w.y; g.phase = 'sail'; g.sail = { x: w.x, y: w.y, heading: 0, trim: 0 }; g.anchor(); g.startDive(1); run(12, 0.8); await wait(5); run(1, 0.8); assert.ok(on('deep') && on('dread') && !s.peek().beds.wake && l.asked.has('dive')); assert.ok(s.peek().voices < 27 && c.stopped >= 2);
  s.sleep(true); await wait(220); assert.equal(c.state, 'suspended'); const was = c.started.length; run(5, 0.8); s.play({ type: 'hunted' }, g); assert.equal(c.started.length, was, 'sounds pile up while away'); s.sleep(false); assert.equal(c.state, 'running');
  s.set(false); await wait(220); assert.equal(c.state, 'suspended'); s.sleep(true); s.sleep(false); assert.equal(c.state, 'suspended', 'coming back must not undo mute'); s.start(); assert.equal(c.state, 'suspended'); s.set(true); assert.equal(c.state, 'running');
});
test('you hear your own feet on the deck and ashore', () => {
  const c = fake(), s = makeSound({ context: c, loader: loader() }), g = makeRun(1); s.start(); g.raft.iso = true; g.raft.person ||= { x: 0, y: 0 }; g.phase = 'deck'; const steps = go => { const was = c.started.filter(n => !n.loop).length; for (let i = 0; i < 90; i++) { c.t += 1 / 30; g.raft.person.x += go / 30; s.tick(1 / 30, g); } return c.started.filter(n => !n.loop).length - was; }; const still = steps(0), walking = steps(1.4); assert.ok(walking - still >= 4, `${still} and ${walking}`);
});
test('a calm day is quiet, and weather, place and depth change it', () => {
  const g = makeRun(1), calm = scene(g); assert.ok(calm.sea < -7 && calm.wind < -10 && calm.rain < -80 && calm.gale < -80); g.squall = () => 0.8; const wild = scene(g); assert.ok(wild.rain > -5 && wild.gale > -12); g.squall = () => 0; g.hour = 23; assert.ok(scene(g).sea < calm.sea); for (const v of Object.values(scene(null))) assert.ok(v === false || Number.isFinite(v));
  const isle = (inland, night) => scene({ phase: 'ashore', night, hour: 12, place: { kind: 'island', trait: 'green' }, isle: { spots: [] }, walk: { isle: { land: {} }, x: 0, y: 0, z: 1, inland } }); assert.ok(isle(0, 0).surf > isle(15, 0).surf + 10 && isle(15, 0).leaves > isle(0, 0).leaves + 8 && isle(15, 1).crickets > -30 && isle(15, 0).crickets < -80); assert.ok(BEDS.length >= 14); assert.ok(wanted({ phase: 'dive' })[0] === 'dive' && !wanted({ phase: 'dive' }).includes('land'));
});
test('a pack that cannot be had is asked for again later, not without end', async () => {
  let asked = 0; const l = makeLoader({ fetch: () => { asked++; return Promise.reject(new Error('404')); }, unpack: b => b }); assert.equal(await l.want('ui'), null); assert.equal(await l.want('ui'), null); assert.equal(asked, 1); assert.equal(l.failed.length, 1); assert.equal(l.take('press', 0), null); assert.ok(hollow(8000).every(c => c.length === 19200 && c.every(Number.isFinite)));
});
