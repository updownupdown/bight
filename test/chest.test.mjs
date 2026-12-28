import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRun } from '../src/run.js';
import { makeRaft, FREE } from '../src/raft.js';
import { PIECES } from '../src/build.js';
import { THINGS } from '../src/things.js';
const one = k => ({ kind: k, n: 1, x: 0 }), fill = (g, o) => { for (const [k, n] of Object.entries(o)) for (let i = 0; i < n; i++) g.raft.stow(one(k)); };

test('finds go into the chest, a kind to a place, and only what has no room lies on deck', () => {
  const g = makeRun(4); fill(g, { plastic: 6 }); assert.equal(g.raft.deck.length, 1); assert.equal(g.raft.count('plastic'), 9); assert.equal(g.raft.boxes()[0].goods.filter(q => q.kind === 'plastic').length, 2, 'eight to a place');
  fill(g, { barrel: 12 }); assert.equal(g.raft.used(), 12); const loose = g.raft.deck.filter(a => a.kind === 'barrel').length; assert.ok(loose > 0); assert.equal(g.raft.count('barrel'), 12); g.raft.use('water'); g.raft.tidy(); assert.equal(g.raft.deck.filter(a => a.kind === 'barrel').length, loose - 1, 'it is put away when there is room');
});
test('what is in a chest weighs where the chest stands', () => { const r = makeRaft(6); r.put(one('box'), 'deck', 1.5); const before = r.load(); for (let i = 0; i < 3; i++) r.stow(one('iron')); const after = r.load(); assert.ok(after.low > before.low && after.rest > before.rest); });
test('a chest stays aboard, however the raft is thrown about', () => { const r = makeRaft(5.8); r.put(one('box'), 'deck', -1.4); for (let i = 0; i < 9; i++) r.stow(one('rock')); for (let i = 0; i < 60 * 60; i++) r.step(1 / 60, { swell: 0.5 * Math.sin(i / 40) }); assert.equal(r.boxes().length, 1); });
test('an old voyage that lay awash floats again, with everything still aboard', () => { const g = makeRun(4); fill(g, { iron: 30, rock: 20 }); const n = [g.raft.count('iron'), g.raft.count('rock')], b = makeRun(4, JSON.parse(JSON.stringify(g.save()))); for (let i = 0; i < 60 * 60; i++) b.step(1 / 60, {}); assert.deepEqual([b.raft.count('iron'), b.raft.count('rock')], n); assert.ok(FREE - b.raft.low > 0.1); });
test('building takes its cost, says what is missing, and taking apart gives it back', () => {
  const g = makeRun(4); assert.deepEqual(g.plan('section').lacks, [['timber', 3]]); assert.equal(g.build('section'), false); fill(g, { timber: 6, barrel: 1, cord: 3 }); const w = g.raft.width; assert.ok(g.build('section')); assert.ok(Math.abs(g.raft.width - w - 0.8) < 1e-6);
  assert.ok(g.build('barrel', 1)); assert.equal(g.raft.under.length, 1); assert.equal(g.raft.count('barrel'), 0); const cord = g.raft.count('cord'); assert.ok(g.undo(g.raft.under[0])); assert.equal(g.raft.count('barrel'), 1); assert.equal(g.raft.count('cord'), cord + 1);
  assert.equal(g.undo(g.raft.boxes()[0]), false, 'never the last chest'); assert.ok(g.build('box', 1.5)); assert.equal(g.raft.room4(), 24); const all = g.raft.stores().reduce((n, q) => n + q.n, 0); assert.ok(g.undo(g.raft.boxes()[1])); assert.equal(g.raft.stores().reduce((n, q) => n + q.n, 0), all + 4);
});
test('every piece in the build menu can be built once its finds are there', () => { for (const p of PIECES) { const g = makeRun(4); g.hour = 7; fill(g, Object.fromEntries(Object.entries(p.cost))); if (p.step) { g.known.add(p.step); if (p.id === 'bottles') g.made.add(p.step); const need = [p.step]; while (need.length) for (const n of g.tech(need.pop()).before || []) { g.made.add(n); need.push(n); } } assert.ok(g.plan(p.id).ok, p.id); assert.ok(g.build(p.id, 1), p.id); assert.ok(!p.icon || p.once || p.coat || THINGS[p.kind || p.gives]); } });
test('a voyage is kept with its chests', () => { const g = makeRun(5); fill(g, { timber: 5, cord: 4, iron: 2 }); g.build('box', 1.5); const h = makeRun(5, JSON.parse(JSON.stringify(g.save()))); assert.deepEqual(h.raft.stores().sort((a, b) => a.kind < b.kind ? -1 : 1), g.raft.stores().sort((a, b) => a.kind < b.kind ? -1 : 1)); assert.equal(h.raft.boxes().length, 2); });
test('a voyage from before there were chests is given them, and loses nothing', () => {
  const g = makeRun(5), old = JSON.parse(JSON.stringify(g.save())); old.deck = [['timber', -2, 4], ['iron', 2, 3], ['hearth', 1.2, 1], ['fish', 0, 3], ...['cloth', 'rock', 'clay', 'sand', 'copper', 'float', 'water', 'cord', 'plastic', 'bone', 'pewter', 'skin'].map((k, i) => [k, i / 4 - 1.5, 2])]; old.made.push('hearth'); const h = makeRun(5, old);
  for (const [k, , n] of old.deck) assert.equal(h.raft.count(k), n, k); assert.equal(h.raft.boxes().length, 2); assert.ok(h.raft.deck.every(a => THINGS[a.kind].stays), 'the deck is clear');
});
const deck = () => makeRun(4, null, { iso: true, land: true }).begin();
test('most things can be built as often as you like, and each works by itself', () => {
  const g = deck(); g.raft.roomy = true; for (let i = 0; i < 14; i++) for (const [i2, j] of [[2, i - 7], [3, i - 7]]) g.raft.addTile(i2, j); fill(g, { cloth: 6, barrel: 3, plastic: 1, clay: 9, float: 4 }); g.known.add('rain'); assert.ok(g.build('rain')); assert.ok(g.own('rain')); assert.equal(g.plan('rain').done, false); assert.ok(g.build('rain')); const all = g.raft.deck.filter(q => q.kind === 'rain'); assert.equal(all.length, 2); assert.equal(g.plan('rain').n, 2);
  g.hour = 8; g.sky.rain = true; g.pass(7); assert.equal(g.tapped(), 2, 'two catch twice'); g.pass(24 * 5); assert.ok(all.every(q => q.jugs <= 4)); const was = g.raft.count('water') + g.bag.filter(q => q.kind === 'water').length; g.water = 0.2; assert.ok(g.sip(all[0])); assert.ok(g.water > 0.9); const n = Math.floor(all[0].jugs) + Math.floor(all[1].jugs); g.draw(all[0]); g.draw(all[1]); assert.equal(g.raft.count('water') + g.bag.filter(q => q.kind === 'water').length, was + n);
  all[1].jugs = 2; assert.ok(g.undo(all[0])); assert.ok(g.own('rain'), 'one is left'); const w = g.raft.count('water'); assert.ok(g.undo(all[1])); assert.ok(!g.own('rain') && g.known.has('rain')); assert.equal(g.raft.count('water'), w + 2, 'the water in it is yours');
});
test('squares of deck are bettered one by one, and all of it comes back', () => {
  const g = deck(), r = g.raft; fill(g, { cord: 12, plastic: 6, iron: 9, rock: 9 }); g.known.add('lashings'); g.known.add('hull'); const heavy = r.heavy(), fast = r.drag(), [i, j] = r.squares()[3]; assert.ok(g.build('lashings', { x: i, y: j })); assert.equal(r.coats(i, j), 'l'); assert.ok(!g.build('lashings', { x: i, y: j }), 'once each'); assert.ok(r.heavy() < heavy); assert.ok(g.build('hull', { x: i, y: j })); assert.ok(r.drag() > fast);
  const b = makeRun(4, JSON.parse(JSON.stringify(g.save())), { iso: true, land: true }); assert.equal(b.raft.coats(i, j), 'ls'); assert.ok(Math.abs(b.raft.heavy() - r.heavy()) < 1e-6);
});
test('two kinds of chest, and an old voyage keeps its racks and its lashed deck', () => {
  const g = deck(); fill(g, { timber: 7, cord: 3, iron: 2 }); g.known.add('crates'); g.known.add('lashings'); g.made.add('lashings'); assert.ok(g.build('crates')); const big = g.raft.boxes()[1]; assert.equal(g.raft.placesOf(big), 24); assert.equal(g.raft.room4(), 36); const b = makeRun(4, JSON.parse(JSON.stringify(g.save())), { iso: true, land: true }); assert.equal(b.raft.room4(), 36);
  const old = JSON.parse(JSON.stringify(deck().save())); delete old.coats; old.made.push('lashings', 'crates'); old.known.push('lashings', 'crates'); const o = makeRun(4, old, { iso: true, land: true }), plain = deck(); assert.equal(o.raft.room4(), 18); assert.ok(Math.abs(o.raft.heavy() - plain.raft.heavy() * 0.6) < 1e-6, 'as much help as before'); assert.equal(makeRun(4, JSON.parse(JSON.stringify(o.save())), { iso: true, land: true }).raft.room4(), 18);
});
test('what is in the bag counts for building and cooking', () => { const g = deck(); g.raft.boxes()[0].goods.length = 0; g.give('timber', 3, 'bag'); g.give('cord', 1, 'bag'); assert.ok(g.build('section')); assert.equal(g.bag.length, 1); g.grant('hearth'); g.give('fish', 2, 'bag'); assert.equal(g.cook('fish', 'bag', 2), 1, 'one piece of timber, one meal'); assert.deepEqual(g.bag.map(q => q.kind).sort(), ['fish', 'meal']); });
