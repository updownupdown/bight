// The clock: days that run into each other, and all that goes by the hour.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRun } from '../src/run.js';
const run = (seed = 5) => makeRun(seed, null, { iso: true, land: true }).begin();
test('sailing goes on past dusk, through the night and into the next day, without a jump', () => {
  const g = run(); g.look = g.wind().to; assert.ok(g.startSail()); let last = null, day = g.day, most = 0; const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  for (let i = 0; i < 60 * 200; i++) { g.sail.trim = g.sail.pull?.best || 0; g.step(1 / 60, { want: g.wind().to }); assert.equal(g.phase, 'sail'); const w = g.windOver(0, 0), now = { to: w.to, night: g.night, sun: g.sun, rain: g.rain, h: g.hour % 24 }; if (last) { most = Math.max(most, turn(now.to, last.to)); for (const k of ['night', 'sun', 'rain']) assert.ok(Math.abs(now[k] - last[k]) < 0.02, `${k} jumps at ${g.hour}`); } last = now; }
  assert.equal(g.day, day + 1); assert.ok(most < 2, `the wind turns ${most} degrees at once`); assert.ok(g.events.some(e => e.type === 'newday') && !g.events.some(e => e.type === 'dawn'));
});
test('hunger and thirst go by the hour, and food and water fill them again', () => {
  const g = run(); g.pass(12); assert.ok(Math.abs(g.food - 0.4) < 0.01); g.pass(15); assert.equal(g.food, 0); assert.equal(g.hunger, 2); const low = g.breath(); g.raft.stow({ kind: 'meal', n: 1 }); assert.ok(g.eat('meal')); assert.ok(g.drink()); assert.ok(g.breath() > low + 9); assert.ok(g.well); g.raft.stow({ kind: 'fish', n: 2 }); g.food = 1; assert.equal(g.eat('fish'), false, 'full is full');
});
test('sleep passes before your eyes, takes you to dawn and rests you; up too long, you are slow', () => {
  const g = run(); assert.equal(g.canSleep(), false, 'not in the morning'); g.pass(13); assert.ok(g.canSleep()); assert.ok(g.lieDown()); const hours = []; for (let i = 0; i < 60 * 12 && g.asleep; i++) { g.step(1 / 60, { way: [1, 0] }); hours.push(g.hour); } assert.ok(hours.length > 200 && hours.length < 600); assert.equal(g.day, 2); assert.ok(g.hour < 6.2); assert.equal(g.awake < 0.2, true); assert.equal(g.raft.person.doing, null); assert.ok(g.events.some(e => e.type === 'sleep') && g.events.some(e => e.type === 'dawn') && !g.events.some(e => e.type === 'newday'));
  assert.equal(g.tired, 0); g.pass(26); assert.ok(g.tired > 0.4); assert.ok(g.events.some(e => e.type === 'tired')); assert.ok(g.canSleep(), 'then you may lie down by day'); const b = g.breath(); g.sleep(); assert.equal(g.tired, 0); assert.ok(g.breath() > b); assert.ok(g.hour > 14 && g.hour < 18, 'for eight hours');
});
test('rain and sun bring water by the hour, and fish come back to a place you leave alone', () => {
  const g = run(), n = g.raft.count('water'); g.grant('solar'); g.sky.rain = false; g.pass(13); assert.equal(g.raft.count('water'), n + 1); const h = run(); h.grant('rain'); h.hour = 7; h.sky.rain = true; h.pass(12); assert.ok(h.raft.count('water') >= n + 1);
  g.site.fish.length = 0; g.pass(24); assert.equal(g.site.fish.length, 2);
});
test('a voyage saved before the clock ran through goes on', () => { const g = run(), d = JSON.parse(JSON.stringify(g.save())); for (const k of ['food', 'water', 'awake', 'wellTill', 'soaked', 'stilled']) delete d[k]; Object.assign(d, { fed: 2, drunk: true, hour: 27, day: 3, hunger: 0, thirst: false }); const h = makeRun(5, d, { iso: true, land: true }); assert.ok(h.food > 0.8 && h.water > 0.8); assert.ok(h.canSleep()); h.sleep(); assert.equal(h.day, 4); });
