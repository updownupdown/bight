import test from 'node:test';
import assert from 'node:assert/strict';
import { makeFishing, angler } from '../src/fishing.js';
import { makeChop, chain, feller, REST } from '../src/chop.js';
import { seeded } from '../src/util.js';
const fish = (seed, press, secs = 90, o = {}) => { const f = makeFishing({ luck: seeded(seed), ...o }), all = []; for (let i = 0; i < secs * 60; i++) { f.step(1 / 60, press(f, i)); all.push(...f.events.splice(0)); } return all; }, many = (press, type, o) => { let n = 0; for (let s = 1; s < 16; s++) n += fish(s, press, 90, o).filter(e => e.type === type).length; return n; };
test('who watches the float and eases off catches fish', () => { assert.ok(many(angler(), 'landed') > 100); assert.ok(many(angler({ slow: 0.8 }), 'landed') > 90, 'and there is time to see the bite'); });
test('who only pulls snaps the line, and who only taps catches nothing', () => { const a = angler(), pull = f => (f.stage === 'fight' ? true : a(f)); assert.ok(many(pull, 'snapped') > many(pull, 'landed') * 2); assert.equal(many((f, i) => i % 20 < 10, 'landed'), 0); });
test('a strike at a nibble scares the fish off', () => { const a = angler(), hasty = f => (f.stage === 'wait' ? f.dip > 0.2 : a(f)); assert.ok(many(hasty, 'early') > 20); });
test('a cast at a shadow bites sooner than one into empty water', () => { const time = near => { let t = 0, n = 0; for (let s = 1; s < 30; s++) { const f = makeFishing({ luck: seeded(s) }), a = angler(), all = f.shoal; if (!near) f.shoal = []; for (let i = 0; i < 60 * 40 && f.stage !== 'bite'; i++) f.step(1 / 60, near ? a(f) : f.stage === 'ready' || (f.stage === 'aim' && f.t < 0.8)); t += f.clock; n++; } return t / n; }; assert.ok(time(true) * 1.5 < time(false)); });
test('big fish come up at dusk', () => { const big = o => { let n = 0; for (let s = 1; s < 30; s++) n += fish(s, angler(), 60, o).filter(e => e.type === 'landed' && e.size === 3).length; return n; }; assert.ok(big({ dim: true }) > big({}) * 1.4); });
test('three clean swings fell a tree, sloppy ones take longer, and none is lost', () => {
  const chop = press => { const c = makeChop(); let was = false, n = 0; for (let i = 0; i < 60 * 60 && !c.down; i++) { c.step(1 / 60); was = press(c, was); if (was && c.swing()) n++; } return [c, n]; }, [good, a] = chop(feller), [bad, b] = chop((c, was) => !was && c.rest <= 0 && Math.abs(c.at) > 0.6); assert.equal(a, 3); assert.ok(good.clean && good.down); assert.ok(b > 8 && bad.down && !bad.clean);
  const c = makeChop(); for (let i = 0; i < 60 * REST - 3; i++) c.step(1 / 60); assert.equal(c.swing(), null, 'the axe has to come up first');
});
test('a tree takes along the ones it falls against, that way only', () => { const t = [[0, 0], [3, 0.2], [6.5, 1.5], [14, 1.5], [-3, 0]].map(([x, y]) => ({ x, y, left: 1 })); assert.deepEqual(chain(t[0], 1, t).map(q => q.x), [0, 3, 6.5]); assert.deepEqual(chain(t[0], -1, t).map(q => q.x), [0, -3]); t[1].left = 0; assert.equal(chain(t[0], 1, t).length, 1); });
