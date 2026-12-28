// Hints that come once, and dev mode with a voyage of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HINTS, makeHints } from '../src/hints.js';
import { makeRun } from '../src/run.js';
import { phone } from '../tools/phone.mjs';
const press = (p, id) => { const b = p.s.buttons.find(q => q.id === id); assert.ok(b, `there is a ${id} button`); p.tap(b.x + b.w / 2, b.y + b.h / 2); p.run(0.2); };
const scene = (g, more = {}) => ({ g, d: null, sail: null, hands: true, above: false, panel: null, sheet: null, ready: {}, ...more });
const watch = (h, s, sec) => { const seen = []; for (let i = 0; i < sec * 30; i++) { const q = h.now(1 / 30, s()); if (q && seen.at(-1) !== q.id) seen.push(q.id); } return seen; };

test('a hint comes once, and never again', () => { const g = makeRun(3).begin(), h = makeHints({}), s = () => scene(g); assert.deepEqual(watch(h, s, 8), ['dive']); assert.ok(!watch(h, s, 60).includes('dive')); });
test('what you have done already needs no hint', () => { const g = makeRun(3).begin(), h = makeHints({}); h.learn('dive'); assert.ok(!watch(h, () => scene(g), 30).includes('dive')); });
test('switched off, there are none, and they can be shown again', () => { const keep = {}, g = makeRun(3).begin(), h = makeHints(keep), s = () => scene(g); h.on = false; assert.deepEqual(watch(h, s, 20), []); h.on = true; watch(h, s, 20); assert.ok(h.used); h.again(); assert.equal(h.used, false); assert.equal(watch(h, s, 5)[0], 'dive'); });
test('a hint waits while there is news, and only one is up at a time', () => { const g = makeRun(3).begin(), h = makeHints({}); for (let i = 0; i < 90; i++) assert.equal(h.now(1 / 30, scene(g), true), null); });
test('something that happens can call its own hint', () => { const g = makeRun(3), h = makeHints({}); h.poke('locked'); assert.equal(watch(h, () => scene(g), 2)[0], 'locked'); });
test('hints never pile up: what came while another showed is dropped, and what was said below is not said above', () => {
  const g = makeRun(3).begin(), h = makeHints({}); let d = { t: 99, y: 3, held: [], way: 1, air: 40, breath: 45 }; const s = () => scene(g, { d }); g.phase = 'dive'; watch(h, s, 3); for (const id of ['glow', 'hunted', 'rear', 'flare', 'locked']) h.poke(id); const below = watch(h, s, 12); assert.deepEqual(below, ['locked'], 'only the last of them');
  for (const id of ['glow', 'hunted', 'rear']) h.poke(id); g.phase = 'deck'; d = null; g.dives = 2; g.hour = 10; const up = watch(h, () => scene(g, { iso: true, ready: { build: 1, tree: 1 } }), 22); assert.ok(up.length <= 1, `after a dive there is one at most: ${up}`); assert.ok(!up.some(id => ['glow', 'hunted', 'rear'].includes(id)));
});
test('hints are short, one or two short sentences, and each is spelled for both ways of playing', () => { const g = makeRun(3).begin(); assert.equal(new Set(HINTS.map(h => h.id)).size, HINTS.length); for (const h of HINTS) for (const hands of [true, false]) for (const above of [true, false]) { const t = h.text(scene(g, { hands, above })); assert.ok(t.length < 84, t); assert.ok(!/[—–]/.test(t)); } });
test('an old voyage is not told what it has done', () => {
  const g = makeRun(5); g.day = 4; g.count.hooked = 6; g.count.studied = 2; const h = makeHints({}); h.know(g, { rock: 1, build: 1 }); const seen = watch(h, () => scene(g, { ready: { build: 2, tree: 2 } }), 90); for (const id of ['dive', 'look', 'sail', 'build', 'learn', 'eat']) assert.ok(!seen.includes(id), id);
  const f = makeHints({}); f.know(makeRun(5).begin(), {}); assert.equal(f.used, false, 'a new one is told everything');
});

for (const [w, h] of [[412, 915], [412, 740], [915, 412]]) test(`dev mode at ${w} by ${h}: a voyage of its own, with anything you like`, async () => {
  const p = await phone(w, h, 'still&sea=3'), out = q => q.touch.spots.filter(s => !s.rolls).at(-1), hit = f => { p.run(0.1); const s = p.s.devs.touch.spots.find(f); assert.ok(s, 'something to press'); p.tap(s.x + s.w / 2, s.y + s.h / 2); p.run(0.3); };
  press(p, 'play'); p.s.g.give('timber', 1); const real = JSON.stringify(p.s.g.save()); press(p, 'menu'); press(p, 'settings'); press(p, 'dev'); assert.equal(p.s.dev.on, true); press(p, 'unset'); press(p, 'play'); assert.equal(p.s.g.raft.count('timber'), 1, 'it starts as a copy');
  press(p, 'devs'); assert.equal(p.s.devs.open, true); hit(s => s.rolls); assert.equal(p.s.g.raft.count('timber'), 6); p.s.devs.to = 'bag'; hit(s => s.rolls); assert.equal(p.s.g.bag.length, 5); hit(s => s.rolls); for (let i = 0; i < 9; i++) hit(s => s.rolls); assert.equal(p.s.g.bag.length, 36, 'six places of six');
  for (const tab of ['items', 'tech', 'world']) { p.s.devs.tab = tab; p.run(0.1); for (const s of p.s.devs.touch.spots.filter(s => !s.rolls)) assert.ok(s.x >= 0 && s.x + s.w <= w && s.y >= 0 && s.y + s.h <= h, tab); }
  p.s.devs.tab = 'tech'; hit(s => s.rolls); assert.ok(p.s.g.own('lashings')); hit(s => s.rolls); assert.ok(!p.s.g.own('lashings')); press(p, 'menu'); press(p, 'settings'); press(p, 'dev'); assert.equal(p.s.dev.on, false); const bare = s => JSON.stringify({ ...s, hour: 0, food: 0, water: 0, awake: 0 }); assert.equal(bare(p.s.g.save()), bare(JSON.parse(real)), 'the real voyage is as it was');
  press(p, 'dev'); assert.equal(p.s.g.raft.count('timber'), 6, 'and the test voyage is kept'); void out;
});
test('dev mode gives, teaches and moves', () => {
  const g = makeRun(4).begin(); assert.equal(g.give('timber', 400), 400 - (400 - g.raft.count('timber'))); assert.ok(g.raft.count('timber') < 100, 'a chest has an end'); g.raft.roomy = true; const n = g.raft.count('iron'); assert.equal(g.give('iron', 200), 200); assert.equal(g.raft.count('iron'), n + 200); assert.ok(g.raft.load().low < 0.4, 'and nothing sinks');
  g.grant('hearth'); assert.equal(g.raft.count('hearth'), 1); g.grant('hearth'); assert.equal(g.raft.count('hearth'), 1); g.grant('hearth', false); assert.equal(g.raft.count('hearth'), 0); assert.ok(g.goTo('green')); assert.equal(g.place.trait, 'green'); assert.ok(g.canLand()); g.clearOut('chest'); assert.equal(g.raft.used(), 0);
});
