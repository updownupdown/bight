import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSea, signsAt, windAt, pull, sail, cross, bearing, turn, NEAR } from '../src/sea.js';
import { makeRun } from '../src/run.js';
import { makeSite } from '../src/site.js';
import { routes } from '../src/bot.js';
import { STEPS } from '../src/tech.js';
import { days } from '../tools/days.mjs';

test('the same seed makes the same sea and the same weather', () => { const a = makeSea(9), b = makeSea(9); assert.deepEqual(a.near(3, 4, 30).map(p => p.key), b.near(3, 4, 30).map(p => p.key)); assert.deepEqual(a.day(4), b.day(4)); });
test('the first morning always shows something that can be reached before the wind', () => { for (let s = 1; s < 40; s++) { const g = makeRun(s), seen = g.signs().filter(n => n.true); assert.ok(seen.some(n => n.kind === 'pale' && pull(n.bearing, g.wind(), 0).power > 0.7), `sea ${s}`); assert.ok(seen.some(n => n.kind === 'cloud')); } });
test('true cloud stays over its island, empty cloud slides away', () => { const sea = makeSea(5), at = t => Object.fromEntries(signsAt(sea, 0, 0, 9, sea.day(1), 1, t).filter(s => s.kind === 'cloud').map(s => [s.id, s])); const a = at(0), b = at(20); for (const id of Object.keys(a)) { const moved = Math.abs(turn(a[id].bearing - b[id].bearing)); if (a[id].true) assert.equal(moved, 0); else assert.ok(moved > 5, id); } });
test('different signs show by day and by night', () => { const sea = makeSea(5), kinds = h => new Set(signsAt(sea, 0, 0, h, sea.day(1)).map(s => s.kind)); assert.ok(kinds(8).has('pale') && !kinds(8).has('glow')); assert.ok(kinds(22).has('glow') && !kinds(22).has('cloud')); });
test('two sightings of one island cross where it lies', () => { const p = { x: 6, y: 5 }, see = (x, y) => ({ x, y, bearing: bearing(p.x - x, p.y - y) }), q = cross(see(0, 0), see(4, -2)); assert.ok(Math.hypot(q[0] - 6, q[1] - 5) < 0.01); });
test('trim matters, the wind matters, and a leeboard opens the sides', () => {
  const w = { to: 90, force: 1 }; const run = (heading, o = {}, t) => { const s = { x: 0, y: 0, heading, want: heading, trim: t ?? pull(heading, w, 0, o.leeboard).best, speed: 0 }; for (let i = 0; i < 1200; i++) sail(s, w, 1 / 60, o); return s; };
  assert.ok(run(90).x > 5); assert.ok(run(90).x > run(90, {}, 0.8).x * 1.8, 'badly trimmed'); assert.ok(run(0).y < 0.7, 'no going across without a leeboard'); assert.ok(run(0, { leeboard: true }).y > 3); assert.ok(run(270, { leeboard: true }).x > -0.2, 'never straight into the wind');
});
test('every place can be dived, and everything in it reached', () => { for (const kind of ['shoal', 'wreck', 'town', 'island']) for (const n of [0, 3]) for (let s = 1; s < 4; s++) { const site = makeSite(s, n, kind), up = routes(site, 0, 0.6); for (const t of site.things) assert.ok(up.steps(t.x, t.y) < 220, `${t.kind} in ${kind} ${s}/${n}`); } });
test('nothing better than scraps drifts by', () => { const g = makeRun(4), kinds = new Set(); g.look = g.wind().to; g.startSail(); for (let i = 0; i < 60 * 70 && g.phase === 'sail'; i++) { g.step(1 / 60, { trim: 0 }); g.sail?.drift.forEach(d => kinds.add(d.kind)); } for (const k of ['iron', 'copper', 'barrel', 'rock']) assert.ok(!kinds.has(k)); assert.ok(kinds.size > 0); });
test('learning uses up finds, making uses up more, and both take hours of the night', () => { const g = makeRun(2); g.hour = 19; const had = g.raft.count('plastic'); assert.equal(g.tech('fins').act, 'study'); assert.ok(g.study('fins')); assert.equal(g.raft.count('plastic'), had - 2); assert.ok(g.hour > 21); assert.equal(g.make('fins'), false, 'not without the makings'); g.raft.stow({ kind: 'plastic', n: 4, x: 0 }); g.raft.stow({ kind: 'cord', n: 4, x: 0 }); assert.ok(g.make('fins')); assert.ok(g.own('fins')); });
test('a night is too short for everything', () => { const g = makeRun(2); g.hour = 19; for (const k of ['plastic', 'cord', 'rock', 'clay', 'timber', 'cloth', 'copper', 'float', 'sand']) for (let i = 0; i < 6; i++) g.raft.stow({ kind: k, n: 1, x: 0 }); let n = 0; for (const s of STEPS) if (g.tech(s.id).ok && g.study(s.id)) n++; assert.ok(n >= 2 && n <= 4, String(n)); });
test('going without food or water costs breath, never your life, and a cooked meal gives some', () => {
  const g = makeRun(6), base = g.breath(); g.raft.deck = []; g.sleep(); assert.equal(g.hunger, 2); assert.equal(g.thirst, true); assert.ok(g.breath() < base && g.breath() > 20); g.sleep(); assert.ok(g.breath() > 20);
  g.raft.stow({ kind: 'meal', n: 1, x: 0 }); g.raft.stow({ kind: 'water', n: 1, x: 0 }); g.sleep(); assert.equal(g.hunger, 0); assert.ok(g.breath() > base);
});
test('the hearth turns raw food and timber into meals, and is lost if it slides off', () => { const g = makeRun(6); g.made.add('hearth'); g.raft.stow({ kind: 'hearth', n: 1, x: 0 }); g.raft.stow({ kind: 'fish', n: 1, x: 0 }); assert.equal(g.cook(g.raft.deck.find(a => a.kind === 'fish')), false, 'not without timber'); g.raft.stow({ kind: 'timber', n: 1, x: 0 }); assert.ok(g.cook(g.raft.deck.find(a => a.kind === 'fish'))); assert.equal(g.raft.count('meal'), 1); assert.equal(g.raft.count('timber'), 0); });
test('a voyage can be put away and taken up again as it was', () => {
  const g = makeRun(8); days(8, { until: 1 }); g.look = g.wind().to; g.startSail(); for (let i = 0; i < 600 && g.phase === 'sail'; i++) g.step(1 / 60, { trim: 0 }); g.anchor(); g.hour = 19; g.study('fins'); g.note(g.signs()[0] || { id: 'x', bearing: 3, kind: 'glow' }); g.sleep();
  const d = JSON.parse(JSON.stringify(g.save())), b = makeRun(8, d); assert.deepEqual(JSON.parse(JSON.stringify(b.save())), d); assert.equal(b.day, 2); assert.ok(b.known.has('fins'));
});
test('whoever reads the sky finds more than whoever only drifts', () => { const n = reads => [1, 2, 3].reduce((t, s) => t + days(s, { until: 5, reads }).places, 0); const well = n('well'), not = n('not'); assert.ok(well > not * 1.3, `${well} ${not}`); });
test('near enough is near enough', () => assert.ok(NEAR > 0.8 && windAt({ to: 10, veer: 0, force: 1 }, 9).to === 10));
