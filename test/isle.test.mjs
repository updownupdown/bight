import test from 'node:test';
import assert from 'node:assert/strict';
import { makeIsle } from '../src/isle.js';
import { makeWalk } from '../src/walk.js';
import { makeRun, DUSK, DROWSY } from '../src/run.js';
import { THINGS } from '../src/things.js';
import { reach, toward, trip } from '../tools/walker.mjs';
import { phone } from '../tools/phone.mjs';
const landed = (seed = 5) => { const g = makeRun(seed); assert.ok(g.goTo('green')); g.hour = 8; assert.ok(g.land()); return g; };

test('whatever lies, grows or stands on an island can be reached, and you can always get back', () => {
  for (let seed = 1; seed < 14; seed++) {
    const I = makeIsle(seed * 37, seed % 4); assert.ok(I.end > 60 && I.end < 95 && I.height > 9 && I.height < 17, `size ${I.end} by ${I.height}`);
    for (const it of [...I.things, ...I.spots]) { if ((!I.things.includes(it) && !I.spots.includes(it)) || (it.kind === 'tree' && !it.left)) continue; const w = makeWalk(I, { bag: 99, bar: true }), step = a => w.step(1 / 60, a); assert.ok(reach(w, it, step, 60), `island ${seed}: ${it.kind} at ${it.x}`); let i = 0; while (w.near?.kind !== 'raft' && i++ < 60 * 60) step(toward(w, 0.8, I.ground(0.8))); assert.equal(w.near?.kind, 'raft', `island ${seed}: back from ${it.kind}`); }
  }
});
test('an island has what it should, and nothing lies inside the ground', () => { for (let seed = 1; seed < 20; seed++) { const I = makeIsle(seed); for (const k of ['tree', 'clay', 'sand', 'spring', 'look', 'tools']) assert.ok(I.spots.some(s => s.kind === k), k); for (const t of I.things) { assert.ok(THINGS[t.kind]); if (!(t.x > I.cellar.x && t.x < I.cellar.x + I.cellar.w)) assert.ok(t.y < I.ground(t.x) + 0.01); } } });
test('the mark for the way back is honest', () => { for (const seed of [3, 8, 21]) { const I = makeIsle(seed), w = makeWalk(I); w.x = I.end - 2; w.y = I.ground(w.x); const says = w.back(); let t = 0; while (w.near?.kind !== 'raft' && t < 90) { w.step(1 / 60, toward(w, 0.8, I.ground(0.8))); t += 1 / 60; } assert.ok(t < says * 1.12 + 1 && t > says * 0.75, `said ${says}, took ${t}`); } });
test('nothing ashore hurts you: no fall, no bird, and no dark takes breath or finds', () => { const g = landed(), w = g.walk, breath = g.breath(); g.walk.held.push({ kind: 'copper', id: 1 }); w.x = g.isle.spots.find(s => s.kind === 'look').x; w.y = g.isle.ground(w.x); for (let i = 0; i < 60 * 25; i++) g.step(1 / 60, { x: 1, y: 0 }); assert.equal(g.phase, 'ashore'); assert.equal(g.walk.held.length, 1); assert.equal(g.breath(), breath); });
test('the bag is the same bag: what you carry ashore comes with you, and what you find goes home in it', () => {
  const g = landed(); assert.equal(g.walk.room, g.room()); const wood = g.isle.things.find(t => t.kind === 'timber'); assert.ok(reach(g.walk, wood, a => g.step(1 / 60, a))); for (let i = 0; i < 60 * 40 && g.phase === 'ashore'; i++) { if (g.walk.near?.kind === 'raft') g.walk.act(); g.step(1 / 60, toward(g.walk, 0.8, 0)); } assert.equal(g.phase, 'deck'); assert.deepEqual(g.bag.map(b => b.kind), ['timber']); assert.ok(g.events.some(e => e.type === 'aboard' && e.n === 1));
  assert.ok(g.land()); for (const k of ['iron', 'copper', 'cloth', 'float', 'barrel', 'skin']) g.walk.held.push({ kind: k, id: Math.random() }); g.isle.things.unshift({ kind: 'bone', id: 9, x: 1.6, y: g.isle.ground(1.6) - 0.2 }); const n = g.isle.things.length; g.walk.near = g.isle.things[0]; assert.equal(g.walk.can(), 'full'); g.walk.act(); assert.equal(g.isle.things.length, n);
});
test('a day ashore: the light runs out, and whoever stays falls asleep there, hungry and thirsty', () => {
  const g = landed(); g.hour = DUSK - 0.05; const day = g.day; g.raft.stow({ kind: 'fish', n: 1 }); for (let i = 0; i < 60 * 4; i++) g.step(1 / 60, {}); assert.equal(g.daylight(), 0); assert.ok(g.events.some(e => e.type === 'dusk')); assert.equal(g.day, day); g.hour = DROWSY - 0.001; const x = g.walk.x; for (let i = 0; i < 10; i++) g.step(1 / 60, {});
  assert.equal(g.day, day + 1); assert.equal(g.phase, 'ashore', 'you wake where you lay'); assert.equal(g.walk.x, x); assert.ok(g.rough && g.thirst && g.hunger === 2); assert.ok(g.raft.count('fish') >= 1, 'the food was on the raft');
});
test('the top shows the way to other places, and the tools teach one thing you can use', () => {
  const g = landed(), spot = k => g.isle.spots.find(s => s.kind === k), step = a => g.step(1 / 60, a), notes = g.notes.length; assert.ok(reach(g.walk, spot('look'), step)); assert.ok(g.notes.length > notes); for (const n of g.notes.slice(notes)) assert.ok(n.bearing >= 0 && n.bearing <= 360); assert.equal(spot('look').left, 0);
  const known = g.known.size; assert.ok(reach(g.walk, spot('tools'), step)); assert.equal(g.known.size, known + 1); const id = [...g.known].at(-1); assert.equal(g.tech(id).act, 'make');
});
test('what you took stays gone when you come back, also from a saved voyage, and the sea brings a little more', () => {
  const g = landed(), step = a => g.step(1 / 60, a), tree = g.isle.spots.find(s => s.kind === 'tree'), left = g.isle.things.length; reach(g.walk, tree, step); for (let i = 0; i < 40; i++) step({ hold: true }); const d = JSON.parse(JSON.stringify(g.save())), b = makeRun(5, d); assert.equal(b.phase, 'deck', 'you wake up on the raft, with your bag'); assert.equal(b.bag.length, g.walk.held.length); assert.ok(b.land()); assert.equal(b.isle.spots.find(s => s.kind === 'tree').left, 0); assert.equal(b.isle.things.length, g.isle.things.length); assert.ok(b.isle.things.length >= left);
  for (const t of b.isle.things.filter(t => t.x < 12)) b.isle.things.splice(b.isle.things.indexOf(t), 1); b.walk.done = 'home'; b.step(1 / 60, {}); b.sleep(); b.sleep(); assert.ok(b.land()); const n = b.isle.things.filter(t => t.x < 12).length; assert.ok(n >= 1 && n <= 4, `${n} washed up`);
});
test('a voyage from before you could walk goes on, and its green island can be walked', () => { const g = makeRun(5); g.goTo('green'); const d = JSON.parse(JSON.stringify(g.save())); for (const s of Object.values(d.seen)) delete s.isle; const b = makeRun(5, d); b.hour = 8; assert.ok(b.canLand()); assert.equal(b.ashore().length, 0); assert.ok(b.land()); });
test('someone sensible brings home a full bag well before dark', () => { for (const s of [2, 5]) { const g = landed(s); assert.ok(trip(g, () => 1)); assert.ok(g.bag.length >= g.room()); assert.ok(g.hour < 16); } });
for (const [w, h] of [[412, 915], [412, 740], [915, 412]]) test(`by touch at ${w} by ${h}: go ashore, walk, take, put down, and go back to the raft`, async () => {
  const p = await phone(w, h), press = id => { const b = p.s.buttons.find(q => q.id === id); assert.ok(b, id); p.tap(b.x + b.w / 2, b.y + b.h / 2); }; press('play'); const { g } = p.s, v = p.s.view; g.goTo('green'); g.hour = 9; p.run(1); const m = v.sea.marks(g).find(q => q.id === 'land'); p.tap((m.x - v.cam.x) * v.px + w / 2, (m.y - v.cam.y) * v.px + h * v.anchor); assert.equal(g.phase, 'ashore'); p.run(1.6);
  const x = g.walk.x; p.down(1, w * 0.25, h * 0.75); p.move(1, w * 0.25 + 60, h * 0.75); p.run(0.8); assert.ok(g.walk.x > x + 1.5, 'the thumb walks'); p.up(1, w * 0.25 + 60, h * 0.75); g.isle.things.length = 0; g.isle.things.push({ kind: 'cloth', id: 1, x: g.walk.x + 0.6, y: g.isle.ground(g.walk.x + 0.6) - 0.2 }); p.run(0.2); const hold = () => { const b = p.s.buttons.find(q => q.id === 'act'); p.down(7, b.x + 30, b.y + 30); p.run(0.6); p.up(7, b.x + 30, b.y + 30); p.run(0.2); }; press('act'); assert.equal(g.walk.held.length, 0, 'a tap is not enough'); hold(); assert.equal(g.walk.held.at(-1).kind, 'cloth'); press('bag0'); assert.equal(g.walk.held.length, 0); p.run(0.2); hold(); press('letgo'); assert.equal(g.walk.held.length, 0); p.run(0.1); hold(); assert.equal(g.walk.held.length, 1);
  for (const b of p.s.buttons) assert.ok(b.x >= -8 && b.x + b.w <= w + 8 && b.y >= 0 && b.y + b.h <= h + 8, `${b.id} is on the screen`); p.down(1, w * 0.4, h * 0.75); p.move(1, w * 0.4 - 60, h * 0.75); p.run(3); p.up(1, w * 0.4 - 60, h * 0.75); p.run(0.1); press('act'); p.run(0.5); assert.equal(g.phase, 'deck'); assert.equal(p.s.chest.open, true, 'the chest opens for what you brought'); assert.equal(g.bag.length, 1);
});
