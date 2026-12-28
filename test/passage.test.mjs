// The raft on its way: what holds it, what moves it, and what it means to walk away from the helm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRun } from '../src/run.js';
import { REACH, SHORE, bearing, makeSea, turn } from '../src/sea.js';
import { phone } from '../tools/phone.mjs';
const O = { iso: true, land: true }, run = (seed = 5) => makeRun(seed, null, O).begin(), go = (g, s, ask = {}) => { for (let i = 0; i < s * 60; i++) g.step(1 / 60, ask); }, off = g => Math.hypot(g.x, g.y);
/** Somewhere with nothing in reach, under sail before the wind. */
const under = (seed = 5) => { const g = run(seed); g.startSail(); g.sail.heading = g.sail.want = g.look = g.wind().to; for (let i = 0; i < 60 * 60 && g.inReach(); i++) g.step(1 / 60, { want: g.wind().to, trim: 0 }); assert.equal(g.inReach(), null); return g; };
const press = (p, id) => { const b = p.s.buttons.find(q => q.id === id); assert.ok(b, `${id} can be pressed`); p.tap(b.x + b.w / 2, b.y + b.h / 2 - 8); p.run(0.1); };

test('the raft goes on while you walk about, fish and sleep, and stands still in the menus and at anchor', () => {
  const g = under(), gone = f => { const a = [g.x, g.y]; f(); return Math.hypot(g.x - a[0], g.y - a[1]); }; g.sail.want = g.sail.heading = g.wind().to;
  assert.ok(g.leave()); assert.equal(g.phase, 'deck'); assert.ok(gone(() => go(g, 4)) > 0.5, 'on foot'); assert.equal(gone(() => go(g, 2, { still: true })), 0, 'in a menu');
  assert.ok(g.startFish()); assert.ok(gone(() => go(g, 4)) > 0.5, 'fishing'); g.stopFish(); g.furl(); assert.ok(gone(() => go(g, 4)) < 0.1, 'with the sail down it only drifts');
  const h = run(), at = [h.x, h.y]; h.pass(8); assert.deepEqual([h.x, h.y], at, 'held by the anchor');
});
test('a night under sail takes you some way and costs nothing, with the sail down only a little', () => {
  for (const up of [true, false]) { const g = under(), a = [g.x, g.y]; g.leave(); if (!up) g.furl(); const all = JSON.stringify(g.raft.stores()); g.hour = 21; g.food = g.water = 1; assert.ok(g.lieDown()); while (g.asleep) g.step(1 / 60); const d = Math.hypot(g.x - a[0], g.y - a[1]); assert.ok(up ? d > 3 : d > 0.4 && d < 5, `${d} miles`); assert.equal(JSON.stringify(g.raft.stores()), all); assert.ok(g.events.some(e => e.type === 'dawn' && e.rough)); assert.ok(g.canSail()); }
});
test('with the sail down you can steer and work the raft along, slowly, also against the wind', () => {
  const g = under(); g.furl(); const to = (g.wind().to + 180) % 360, a = [g.x, g.y]; go(g, 8, { want: to }); assert.ok(Math.abs(turn(g.sail.heading - to)) < 2); go(g, 20, { want: to }); const d = (g.x - a[0]) * Math.sin(to * Math.PI / 180) + (g.y - a[1]) * Math.cos(to * Math.PI / 180); assert.ok(d > 0.3 && d < 4, `${d} miles`);
});
test('the anchor holds only where something is near, and says why not', () => {
  const g = under(); g.events.length = 0; g.anchor(); assert.equal(g.phase, 'sail', 'you stay at the helm'); assert.ok(g.events.some(e => e.type === 'deep')); assert.equal(g.place, null);
});
test('near an island you can go ashore without touching it, from the helm or the deck', () => {
  for (const seat of ['sail', 'deck']) { const g = run(), p = g.sea.near(0, 0, 20).find(q => q.key === 'isle'); g.startSail(); g.x = p.x + REACH.island - 0.1; g.y = p.y; g.hour = 9; go(g, 0.1); assert.ok(g.events.some(e => e.type === 'near')); if (seat === 'deck') g.leave(); assert.ok(g.comeIn('land')); go(g, 2); assert.equal(g.place, p); assert.equal(g.phase, 'deck'); assert.ok(Math.hypot(g.x - p.x, g.y - p.y) < SHORE + 0.1); assert.ok(g.events.some(e => e.type === 'anchored' && e.act === 'land')); assert.ok(g.land()); }
});
test('a crossing is kept as it was, and goes on when you come back', () => {
  const g = under(); g.trim = g.sail.trim = 0.2; const d = JSON.parse(JSON.stringify(g.save())), b = makeRun(5, d, O); assert.equal(b.phase, 'deck'); assert.ok(b.under); assert.deepEqual([b.x, b.y], [g.x, g.y]); assert.equal(b.place, null); assert.ok(Math.abs(turn(b.sail.heading - g.sail.heading)) < 0.1); assert.deepEqual(JSON.parse(JSON.stringify(b.save())), d); const x = [b.x, b.y]; go(b, 3); assert.ok(Math.hypot(b.x - x[0], b.y - x[1]) > 0.3);
});
test('asleep, whoever drifts onto a beach stays there', () => {
  const g = run(3), p = g.sea.near(0, 0, 20).find(q => q.key === 'isle'), w = g.windOver(p.x, p.y).to * Math.PI / 180; g.startSail(); g.x = p.x - Math.sin(w) * 4; g.y = p.y - Math.cos(w) * 4; g.sail.heading = g.sail.want = bearing(p.x - g.x, p.y - g.y); g.sail.from = null; g.leave(); g.hour = 21; g.food = g.water = 1; g.lieDown(); while (g.asleep) g.dream(0.05); assert.equal(g.place, p); assert.equal(g.sail, null); assert.equal(g.events.find(e => e.type === 'dawn').beached, p);
});
for (const [w, h] of [[412, 915], [915, 412], [360, 640], [640, 360]]) test(`the map by touch at ${w} by ${h}: at anchor you can steer and set sail, and the anchor says when it is too deep`, async () => {
  const p = await phone(w, h, 'still&sea=5'); press(p, 'play'); p.run(0.5); const { g, chart } = p.s; press(p, 'chart'); assert.ok(chart.open); assert.ok(g.place, 'still at anchor');
  for (const b of p.s.buttons) assert.ok(b.x >= -8 && b.y >= -8 && b.x + b.w <= w + 8 && b.y + b.h <= h + 14, `${b.id} is on the screen`); for (const a of p.s.buttons) for (const b of p.s.buttons) if (a !== b && ['leave', 'over', 'sailset', 'anchor', 'godive', 'goland', 'hook', 'menu', 'centre'].includes(a.id) && ['leave', 'over', 'sailset', 'anchor', 'godive', 'goland', 'hook', 'menu', 'centre'].includes(b.id)) assert.ok(a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1, `${a.id} and ${b.id} are apart`);
  const at = [g.x, g.y]; p.run(2); assert.deepEqual([g.x, g.y], at); press(p, 'sailset'); assert.equal(g.place, null); assert.ok(g.under); g.sail.want = g.wind().to; p.run(8); assert.ok(off(g) !== 0 && Math.hypot(g.x - at[0], g.y - at[1]) > 1); for (let i = 0; i < 300 && g.inReach(); i++) p.run(0.1); assert.equal(g.inReach(), null); press(p, 'anchor'); assert.equal(g.phase, 'sail'); assert.match(p.s.note.text, /Too deep/);
  press(p, 'sailset'); assert.ok(!g.under); press(p, 'sailset'); press(p, 'leave'); assert.equal(g.phase, 'deck'); assert.ok(!chart.open && g.under);
  // To bed with the sail up: it asks first, and time waits.
  g.hour = 21; p.run(0.1); p.act('sleep'); for (let i = 0; i < 80 && !p.s.buttons.some(b => b.id === 'restdown'); i++) p.run(0.1); const hour = g.hour; p.run(1); assert.equal(g.hour, hour); assert.ok(!g.asleep); press(p, 'restno'); assert.ok(!g.asleep && !p.s.buttons.some(b => b.id === 'restno')); p.act('sleep'); for (let i = 0; i < 80 && !p.s.buttons.some(b => b.id === 'restdown'); i++) p.run(0.1); press(p, 'restdown'); p.run(0.2); assert.ok(g.asleep && !g.under);
});
test('islands lie a crossing apart, and between two neighbours there is something to dive to', () => {
  let pairs = 0, dry = 0; for (let s = 1; s < 25; s++) { const sea = makeSea(s), all = sea.near(0, 0, 60), isles = all.filter(p => p.kind === 'island'); for (const p of isles.filter(p => Math.hypot(p.x, p.y) < 40)) { const [q] = isles.filter(o => o !== p).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)), L = Math.hypot(q.x - p.x, q.y - p.y); assert.ok(L > 9 && L < 27, `${L} miles from one island to the next`); pairs++; if (!all.some(c => c.kind !== 'island' && Math.hypot(c.x - (p.x + q.x) / 2, c.y - (p.y + q.y) / 2) < L * 0.4)) dry++; } }
  assert.ok(dry / pairs < 0.05, `${dry} of ${pairs} crossings with nothing on the way`); const a = makeSea(3).near(5, 5, 50).map(p => p.key).sort(), c = makeSea(3); c.near(40, -30, 20); assert.deepEqual(c.near(5, 5, 50).map(p => p.key).sort(), a, 'the same from wherever you come');
});
test('a voyage from before the islands moved apart keeps all it had found, and nothing new comes up beside it', () => {
  const g = run(), d = JSON.parse(JSON.stringify(g.save())); delete d.sea; Object.assign(d.seen, { '2,1': { kind: 'island', x: 14.2, y: 6.6, trait: 'clay', left: {} }, '3,1': { kind: 'island', x: 19.8, y: 7.4, trait: 'sandy', left: {} } }); Object.assign(d, { x: 14.2, y: 5.57, notes: [{ day: 1, hour: 9, x: 0, y: 0, bearing: 40, kind: 'cloud', id: 'cloud 4,4' }] });
  const b = makeRun(5, d, O); assert.equal(b.place.key, '2,1'); assert.equal(b.notes.length, 0); assert.deepEqual(b.raft.stores(), g.raft.stores().map((q, i) => ({ ...q, ...b.raft.stores()[i] }))); for (const k of ['2,1', '3,1']) { const p = d.seen[k]; assert.deepEqual(b.sea.near(p.x, p.y, 3.4).map(q => q.key), [k]); } assert.ok(b.land()); const c = makeRun(5, JSON.parse(JSON.stringify(b.save())), O); assert.equal(c.place.key, '2,1');
});
