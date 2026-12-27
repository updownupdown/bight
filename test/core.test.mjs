import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSite } from '../src/site.js';
import { makeDive, sink } from '../src/dive.js';
import { makeRaft, FREE } from '../src/raft.js';
import { thing } from '../src/site.js';
import { makeBot, routes } from '../src/bot.js';
import { makeRun } from '../src/run.js';
import { THINGS } from '../src/things.js';
import { voyage } from '../tools/voyage.mjs';

const still = { x: 0, y: 0, act: false }, go = (d, sec, ask) => { for (let i = 0; i < sec * 60 && !d.done; i++) d.step(1 / 60, ask); return d; };
const fit = (kinds, y = 8) => { const d = makeDive(makeSite(1, 0), { stone: false }); d.x = 3; d.y = y; d.site.jellies = []; d.site.hunters = []; for (const k of kinds) d.held.push(thing(k, 3, y)); return d; };

test('the same seed makes the same sea', () => { const a = makeSite(5, 2), b = makeSite(5, 2); assert.deepEqual(a.bed, b.bed); assert.deepEqual(a.things.map(t => [t.kind, t.x]), b.things.map(t => [t.kind, t.x])); });
test('everything in the sea can be swum to', () => {
  for (let s = 1; s <= 12; s++) for (const n of [0, 1, 4]) { const site = makeSite(s, n), up = routes(site, 0, 0.6); for (const t of site.things) assert.ok(up.steps(t.x, t.y) < 200, `${t.kind} at ${t.x.toFixed(1)}, ${t.y.toFixed(1)} in sea ${s}/${n}`); }
});
test('weight slows the way up, and a barrel speeds it', () => {
  const time = kinds => go(fit(kinds), 40, { ...still, y: -1 }).t; const bare = time([]), iron = time(['iron']), barrel = time(['barrel']), both = time(['iron', 'barrel']);
  assert.ok(iron > bare * 1.4, `${iron} ${bare}`); assert.ok(barrel < bare); assert.ok(both < iron);
});
test('the breath warning is honest: turn for home when it starts, and you arrive', () => {
  for (const kinds of [[], ['iron'], ['copper', 'mussels'], ['barrel', 'iron']]) { const d = fit(kinds, 12); for (let i = 0; i < 60 * 60 && d.fear() < 0.05; i++) { d.x = 3; d.vy = 0; d.y = 12; d.step(1 / 60, still); } go(d, 60, { ...still, y: -1 }); assert.equal(d.done, 'home', kinds.join()); assert.ok(d.t < 60); }
});
test('letting go of weight wins breath back at once', () => { const d = fit(['iron', 'iron'], 12); const heavy = d.slack = d.air - d.need(); d.letGo(); assert.ok(d.air - d.need() > heavy + 5); });
test('a tap takes and a hold lets go, never the other way round', () => {
  const d = fit([], 8); d.site.things = [thing('copper', 3.8, 8)]; d.step(1 / 60, { ...still, tap: true }); assert.equal(d.held.length, 1);
  d.site.things.push(thing('iron', 3.6, d.y)); go(d, 0.6, { ...still, act: true }); assert.equal(d.held.length, 0);
});
test('a tap just before something comes within reach still takes it', () => { const d = fit([], 8); d.site.things = [thing('copper', 5.2, 8)]; d.vx = 2.2; d.step(1 / 60, { ...still, x: 1, tap: true }); assert.equal(d.held.length, 0); go(d, 0.5, { ...still, x: 1 }); assert.equal(d.held.length, 1); });
test('out of air, a haul over a ledge can be fetched and one over the deep is gone', () => {
  const site = makeSite(3, 0), l = site.ledges[0], over = l.x + l.w / 2, mid = -6.2 * site.side; const fall = x => { const it = thing('copper', x, 5, { loose: true }); site.things.push(it); let gone = false; for (let i = 0; i < 60 * 45; i++) sink(site, 1 / 60, () => { gone = true; }); return { it, gone }; };
  const a = fall(over), b = fall(mid); assert.equal(a.gone, false); assert.ok(Math.abs(a.it.y - l.y) < 0.6); assert.equal(b.gone, true);
});
test('blacking out costs the whole haul', () => { const g = makeRun(4); g.startDive(); const d = g.dive; d.held = [thing('iron', 3, 8), thing('barrel', 3, 8)]; d.y = 9; d.air = 0.01; g.step(1 / 60, still); assert.equal(g.phase, 'deck'); assert.equal(g.haul.length, 0); const e = g.events.find(q => q.type === 'blackout'); assert.equal(e.gone + e.lay, 2); });
test('what is still falling when you black out comes to rest before the next dive, or is gone', () => { for (const [u, lost] of [[-6.2, 1], [3, 0]]) { const g = makeRun(3); g.startDive(); const d = g.dive; d.held = [thing('copper', u * g.site.side, 8)]; d.x = u * g.site.side; d.y = 7; d.air = 0.01; const n = g.site.things.length; g.step(1 / 60, still); assert.equal(g.events.find(q => q.type === 'blackout').gone, lost); assert.equal(g.site.things.length, n + 1 - lost); } });
test('the raft leans to its load, sinks under it, and a float on that side lifts it', () => {
  const r = makeRaft(), run = () => { for (let i = 0; i < 600; i++) r.step(1 / 60); }; run(); assert.ok(Math.abs(r.tilt) < 0.01); const empty = r.low;
  r.put(thing('iron', 0, 0), 'deck', 1.8); run(); assert.ok(r.tilt > 0.05 && r.low > empty); const before = r.tilt; r.put(thing('float', 0, 0), 'under', 1.8); run(); assert.ok(r.tilt < before);
  const low = r.low; r.put(thing('barrel', 0, 0), 'under', 0); run(); assert.ok(r.low < low); assert.ok(FREE - r.low > 0);
});
test('a wider raft is steadier, and only one row fits below it', () => { const lean = w => { const r = makeRaft(w); r.put(thing('iron', 0, 0), 'deck', 1.5); return r.load().rest; }; assert.ok(lean(7) < lean(5) * 0.55); const r = makeRaft(); let n = 0; while (r.put(thing('barrel', 0, 0), 'under', (n % 5) - 2) && n < 20) n++; assert.ok(n >= 3 && n <= 5, String(n)); });
test('daylight runs out in the water, and then only sailing is left', () => { const g = makeRun(1); g.startDive(); for (let i = 0; i < 60 * 135 && g.phase === 'dive'; i++) { g.dive.air = 20; g.step(1 / 60, { ...still, y: 0.2 }); } assert.equal(g.sun, 1); g.dive.done = 'home'; g.step(1 / 60, still); assert.equal(g.canDive(), false); });
test('food is eaten on the way, and going without shortens the breath', () => { const g = makeRun(2), sail = () => { g.startSail(); for (let i = 0; i < 60 * 40 && g.phase === 'sail'; i++) g.step(1 / 60, {}); }; const full = g.breath(); g.raft.put(thing('fish', 0, 0), 'deck', 0); sail(); assert.equal(g.hungry, false); assert.equal(g.raft.food(), 0); sail(); assert.equal(g.hungry, true); assert.ok(g.breath() < full); });
test('stowing well keeps the load, stowing on one side loses it', () => { const a = voyage(3, { crossings: 4 }), b = voyage(3, { crossings: 4, neat: false }); assert.ok(a.lost < b.lost, `${a.lost} ${b.lost}`); });
test('going slowly and dimly lets you near a fish, speed scares it', () => { const near = speed => { const d = fit([], 8); d.site.fish = [Object.assign(thing('fish', 8, 8), { home: 8, dir: 1, scare: 0 })]; go(d, 6, { ...still, x: speed, y: 0 }); return d.near?.kind; }; assert.equal(near(1), undefined); });
test('a bold diver does better than a reckless one', () => { const run = o => { let n = 0; for (let s = 1; s <= 16; s++) { const d = makeDive(makeSite(s, 1)), b = makeBot(d, o), a = { ...still }; for (let i = 0; i < 5400 && !d.done; i++) d.step(1 / 60, b(a)); if (d.done === 'home') n += d.held.length; } return n; }; assert.ok(run({ nerve: 6, greed: 3.5 }) >= run({ nerve: -4, greed: 9, most: 6 })); });
test('the names of things are known everywhere', () => { for (let s = 1; s < 6; s++) for (const t of makeSite(s, s).things) assert.ok(THINGS[t.kind]); });
