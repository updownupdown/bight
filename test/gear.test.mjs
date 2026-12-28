import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRun } from '../src/run.js';
import { makeDive } from '../src/dive.js';
const over = (seed = 5) => { const g = makeRun(seed), q = g.sea.near(0, 0, 12).find(n => n.kind === 'wreck'); g.phase = 'sail'; g.sail = { x: q.x, y: q.y, heading: 0, want: 0, trim: 0 }; g.anchor(); assert.ok(g.canDive()); return g; };

test('new gear goes where it belongs by itself, but never pushes aside what you chose', () => {
  const g = over(); assert.deepEqual(g.gear, { hand: null, face: null, feet: null, belt: null }); for (const k of ['fins', 'goggles', 'bar']) g.grant(k); assert.deepEqual(g.gear, { hand: 'bar', face: 'goggles', feet: 'fins', belt: null });
  g.grant('spear'); assert.equal(g.gear.hand, 'bar', 'the bar stays in hand'); g.swap('hand'); assert.equal(g.gear.hand, 'spear'); g.grant('barbs'); g.grant('harpoon'); assert.equal(g.gear.hand, 'harpoon', 'a harpoon takes the place of the spear'); g.swap('hand'); assert.equal(g.gear.hand, 'bar'); g.swap('hand'); assert.equal(g.gear.hand, 'harpoon');
  g.swap('feet'); assert.equal(g.gear.feet, null, 'a lone thing goes on and off'); g.swap('feet'); assert.equal(g.gear.feet, 'fins'); assert.equal(g.equip('hand', 'fins'), false); assert.equal(g.swap('belt'), false, 'no rock, nothing at the belt');
});
test('a dive has only what is in hand: a spear strikes, a bar opens, and neither does both', () => {
  const g = over(); for (const k of ['spear', 'bar', 'fins']) g.grant(k); g.equip('hand', 'spear'); g.startDive(1); assert.equal(g.dive.hand, 'spear'); assert.ok(g.dive.strikes > 0); assert.ok(!g.dive.bar); g.dive.done = 'home'; g.step(1 / 60, {});
  g.equip('hand', 'bar'); g.startDive(1); assert.equal(g.dive.hand, 'bar'); assert.equal(g.dive.strikes, 0); assert.ok(g.dive.bar);
});
test('a rock at the belt costs one each dive, stays set, and takes no room in the bag', () => {
  const g = over(); g.give('rock', 2); assert.ok(g.equip('belt', 'rock')); const room = g.room(); g.startDive(1); assert.ok(g.dive.stone); assert.equal(g.dive.held.length, 0); assert.equal(g.dive.room, room); assert.equal(g.raft.count('rock'), 1); g.dive.dropStone(); g.dive.done = 'home'; g.step(1 / 60, {});
  assert.equal(g.gear.belt, 'rock'); g.startDive(1); assert.equal(g.raft.count('rock'), 0); g.dive.dropStone(); g.dive.done = 'home'; g.step(1 / 60, {}); g.startDive(1); assert.equal(g.dive.stone, null, 'none left, so none is used');
});
test('gear is kept, and a voyage from before there were slots wears what it had made', () => {
  const g = over(); for (const k of ['spear', 'bar', 'fins']) g.grant(k); g.equip('hand', 'bar'); g.equip('feet', null); const d = JSON.parse(JSON.stringify(g.save())); assert.deepEqual({ ...makeRun(5, d).gear }, { hand: 'bar', face: null, feet: null, belt: null });
  const e = JSON.parse(JSON.stringify(d)); delete e.geared; const old = makeRun(5, e); assert.ok(old.fits('hand').includes('spear') && old.fits('feet').includes('fins'), 'nothing is lost on the way'); delete d.gear; delete d.geared; d.bag = []; d.rock = true; d.deck[0][3].push(['rock', 1]); assert.deepEqual({ ...makeRun(5, d).gear }, { hand: 'spear', face: null, feet: 'fins', belt: 'rock' });
});
test('a thrown harpoon leaves the hand empty', () => {
  const g = over(); g.grant('harpoon'); g.startDive(1); const d = g.dive; for (let i = 0; i < 150; i++) g.step(1 / 60, { x: 0, y: 1 }); d.site.fish = []; d.site.things = []; d.site.hunters = [{ x: d.x + 1, y: d.y, vx: 0, vy: 0, homeX: 0, homeY: 9, turn: 0, mood: 0, full: 0 }]; g.step(1 / 60, { x: 0, y: 0 }); assert.ok(d.aim); d.act(); assert.equal(d.site.hunters.length, 0); assert.equal(d.hand, null); assert.equal(d.strikes, 0);
});
