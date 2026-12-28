// The clock: days that run into each other, and all that goes by the hour.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRun } from '../src/run.js';
const run = (seed = 5) => makeRun(seed, null, { iso: true, land: true }).begin();
test('sailing goes on past dusk, through the night and into the next day, without a jump', () => {
  const g = run(); g.look = g.wind().to; assert.ok(g.startSail()); let last = null, day = g.day, most = 0; const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  for (let i = 0; i < 60 * 260; i++) { g.sail.trim = g.sail.pull?.best || 0; g.step(1 / 60, { want: g.wind().to }); assert.equal(g.phase, 'sail'); const w = g.windOver(0, 0), now = { to: w.to, night: g.night, sun: g.sun, rain: g.rain, h: g.hour % 24 }; if (last) { most = Math.max(most, turn(now.to, last.to)); for (const k of ['night', 'sun', 'rain']) assert.ok(Math.abs(now[k] - last[k]) < 0.02, `${k} jumps at ${g.hour}`); } last = now; }
  assert.equal(g.day, day + 1); assert.ok(most < 2, `the wind turns ${most} degrees at once`); assert.ok(g.events.some(e => e.type === 'newday') && !g.events.some(e => e.type === 'dawn'));
});
test('hunger and thirst go by the hour, and food and water fill them again', () => {
  const g = run(); g.pass(12); assert.ok(Math.abs(g.food - 0.4) < 0.01); g.pass(15); assert.equal(g.food, 0); assert.equal(g.hunger, 2); const low = g.breath(); g.raft.stow({ kind: 'meal', n: 1 }); assert.ok(g.eat('meal')); assert.ok(g.drink()); assert.ok(g.breath() >= low + 4); assert.ok(g.well); g.raft.stow({ kind: 'fish', n: 2 }); g.food = 1; assert.equal(g.eat('fish'), false, 'full is full');
});
test('sleep passes before your eyes, takes you to dawn and rests you; up too long, you are slow', () => {
  const g = run(); assert.equal(g.canSleep(), false, 'not in the morning'); g.pass(13); assert.ok(g.canSleep()); assert.ok(g.lieDown()); const hours = []; for (let i = 0; i < 60 * 12 && g.asleep; i++) { g.step(1 / 60, { way: [1, 0] }); hours.push(g.hour); } assert.ok(hours.length > 200 && hours.length < 600); assert.equal(g.day, 2); assert.ok(g.hour < 6.2); assert.equal(g.awake < 0.2, true); assert.equal(g.raft.person.doing, null); assert.ok(g.events.some(e => e.type === 'sleep') && g.events.some(e => e.type === 'dawn') && !g.events.some(e => e.type === 'newday'));
  assert.equal(g.tired, 0); g.pass(26); assert.ok(g.tired > 0.4); assert.ok(g.events.some(e => e.type === 'tired')); assert.ok(g.canSleep(), 'then you may lie down by day'); g.food = g.water = g.health = 1; const b = g.breath(); g.sleep(); assert.equal(g.tired, 0); assert.ok(g.breath() > b); assert.ok(g.hour > 14 && g.hour < 18, 'for eight hours');
});
test('rain and sun bring water by the hour, and fish come back to a place you leave alone', () => {
  const g = run(), n = g.raft.count('water'), at = (g, kind) => g.raft.deck.find(q => q.kind === kind); g.grant('solar'); g.sky.rain = false; g.pass(13); if (g.raft.iso) { assert.equal(g.tapped(), 1, 'the jug stays where it filled'); assert.equal(g.draw(at(g, 'solar')), 1); assert.equal(g.bag.filter(q => q.kind === 'water').length, 1); } else assert.equal(g.raft.count('water'), n + 1); const h = run(); h.grant('rain'); h.hour = 7; h.sky.rain = true; h.pass(12); assert.ok(h.raft.count('water') + h.tapped() >= n + 1);
  g.site.fish.length = 0; g.pass(24); assert.equal(g.site.fish.length, 2);
});
test('a voyage saved before the clock ran through goes on', () => { const g = run(), d = JSON.parse(JSON.stringify(g.save())); for (const k of ['food', 'water', 'awake', 'wellTill', 'soaked', 'stilled']) delete d[k]; Object.assign(d, { fed: 2, drunk: true, hour: 27, day: 3, hunger: 0, thirst: false }); const h = makeRun(5, d, { iso: true, land: true }); assert.ok(h.food > 0.8 && h.water > 0.8); assert.ok(h.canSleep()); h.sleep(); assert.equal(h.day, 4); });
test('health falls with stings, bites and blackouts, and mends when you eat, drink and sleep', () => {
  const g = run(); assert.equal(g.health, 1); g.goTo('coaster'); const well = g.breath(); g.startDive(); g.dive.events.push({ type: 'sting' }); g.step(1 / 60); assert.ok(Math.abs(g.health - 0.9) < 0.01); g.dive.events.push({ type: 'bitten' }); g.step(1 / 60); assert.ok(Math.abs(g.health - 0.65) < 0.01); g.dive.air = 0.001; g.step(1 / 60); assert.equal(g.phase, 'deck'); assert.ok(Math.abs(g.health - 0.317) < 0.01); assert.ok(g.breath() < well + 1);
  const before = g.health; g.food = g.water = 0.9; g.hour = 21; g.sleep(); assert.ok(g.health > before + 0.6, `a night's sleep: ${g.health}`);
});
test('with nothing left you pass out and wake on the raft, weak, with all you had', () => {
  const g = run(); g.goTo('coaster'); g.startDive(); g.dive.held.push({ kind: 'iron', n: 1 }); g.health = 0.2; g.dive.events.push({ type: 'bitten' }); g.step(1 / 60); assert.equal(g.phase, 'deck'); assert.ok(g.asleep?.faint); const h = g.hour; assert.equal(g.bag.length, 1, 'what you held is yours'); for (let i = 0; i < 1200 && g.asleep; i++) g.step(1 / 60); assert.equal(g.asleep, null); assert.ok(Math.abs(g.health - 1 / 3) < 0.02); assert.ok(g.food >= 0.5 && g.water >= 0.5); assert.ok(((g.hour - h + 24) % 24) > 7.8); assert.ok(g.canSail() && g.canDive());
});
test('going without food and water makes you weak but never puts you out, and a careless diver finds a way back', () => {
  const g = run(); g.raft.deck = g.raft.deck.filter(q => !['fish', 'water', 'meal', 'mussels'].includes(q.kind)); for (const b of g.raft.boxes()) b.holds = (b.holds || []).filter?.(() => false) ?? b.holds; g.pass(200); assert.ok(Math.abs(g.health - 0.15) < 0.01); assert.equal(g.asleep, null); assert.ok(g.breath() > 28, `${g.breath()}`);
  // Never eats, drinks or sleeps, dives all the time, and is bitten once in every sixth dive, about every four hours.
  const c = run(3); let out = 0, dives = 0, least = 99, short = 99, last = null; c.goTo('coaster');
  while (c.day <= 10) { if (c.asleep) { c.step(1 / 20); continue; } if (c.phase === 'deck') { if (c.events.splice(0).some(e => e.type === 'faint')) { out++; const at = c.day * 24 + c.hour; if (last != null) short = Math.min(short, at - last); last = at; } if (!c.canDive()) c.goTo('coaster'); least = Math.min(least, c.breath()); c.startDive(); dives++; } c.dive.t += 0; if (dives % 6 === 0 && !c.bitten) { c.bitten = true; c.dive.events.push({ type: 'bitten' }); } if (dives % 6) c.bitten = false; c.pass(0.7); c.step(1 / 60); if (c.phase === 'dive') { c.dive.done = 'home'; c.step(1 / 60); } }
  assert.ok(out >= 1 && out <= 12, `passed out ${out} times in ten days, ${dives} dives`); assert.ok(least > 25, `breath ${least}`); assert.ok(short > 12, `only ${short} hours from one to the next, eight of them asleep`);
});
