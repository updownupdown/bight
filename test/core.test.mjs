import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSite } from '../src/site.js';
import { stacks, hasRoom } from '../src/things.js';
import { makeDive, sink } from '../src/dive.js';
import { makeRaft, FREE } from '../src/raft.js';
import { thing } from '../src/site.js';
import { makeBot, routes } from '../src/bot.js';
import { makeRun } from '../src/run.js';
import { sail } from '../src/sea.js';
import { THINGS } from '../src/things.js';

const still = { x: 0, y: 0, act: false }, go = (d, sec, ask) => { for (let i = 0; i < sec * 60 && !d.done; i++) d.step(1 / 60, ask); return d; };
const fit = (kinds, y = 8) => { const d = makeDive(makeSite(1, 0), { stone: false }); d.x = 3; d.y = y; d.site.jellies = []; d.site.hunters = []; d.site.fish = []; for (const k of kinds) d.held.push(thing(k, 3, y)); return d; };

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
test('letting go of weight wins breath back at once', () => { const d = fit(Array(5).fill('iron'), 12); const heavy = d.slack = d.air - d.need(); d.letGo(); assert.ok(d.air - d.need() > heavy + 5); });
test('a hold collects, a tap does not, and letting off halfway keeps what you did', () => {
  const d = fit([], 8); d.site.things = [thing('copper', 3.8, 8)]; d.step(1 / 60, { ...still, tap: true }); go(d, 0.5, still); assert.equal(d.held.length, 0); go(d, 0.6, { ...still, hold: true }); assert.equal(d.held.length, 1);
  const it = thing('iron', 3.6, d.y); d.site.things.push(it); go(d, 0.6, { ...still, hold: true }); const left = it.pin; assert.ok(left > 0 && left < THINGS.iron.pin); go(d, 0.2, still); assert.equal(d.work, null); assert.equal(it.pin, left); go(d, 0.6, { ...still, hold: true }); assert.equal(d.held.length, 2);
});
test('one long hold collects one thing after another', () => { const d = fit([], 8); d.site.things = ['copper', 'cord', 'cloth'].map((k, i) => thing(k, 3.6 + i * 0.2, 8)); go(d, 3, { ...still, hold: true }); assert.equal(d.held.length, 3); });
test('things of a kind lie together in one place of the bag', () => { const d = fit([], 8); d.room = 2; for (let i = 0; i < THINGS.cord.bulk; i++) d.held.push(thing('cord', 0, 0)); d.held.push(thing('sand', 0, 0)); assert.equal(stacks(d.held).length, 2); assert.equal(hasRoom(d.held, 'sand', 2), true); assert.equal(hasRoom(d.held, 'cord', 2), false); assert.equal(hasRoom(d.held, 'iron', 2), false); d.site.things = [thing('cord', 3.6, 8)]; go(d, 1, { ...still, hold: true }); assert.equal(d.site.things.length, 1); });
test('out of air, a haul comes to rest on a bench of the slope, or far below it on the floor of the trench', () => {
  const site = makeSite(3, 0), l = site.ledges[0], over = l.x + l.w / 2, mid = -12.8 * site.side; const fall = x => { const it = thing('copper', x, 5, { loose: true }); site.things.push(it); let gone = false; for (let i = 0; i < 60 * 45; i++) sink(site, 1 / 60, () => { gone = true; }); return { it, gone }; };
  const a = fall(over), b = fall(mid); assert.equal(a.gone, false); assert.ok(Math.abs(a.it.y - l.y) < 0.6); assert.equal(b.gone, false); assert.ok(b.it.y > a.it.y + 4 && b.it.y < site.ground(b.it.x));
});
const moored = seed => { const g = makeRun(seed), p = g.sea.near(0, 0, 9).find(q => q.kind === 'wreck'); g.phase = 'sail'; g.sail = { x: p.x, y: p.y, heading: 0, want: 0, trim: 0 }; g.anchor(); g.events.length = 0; return g; };
test('blacking out costs the whole haul', () => { const g = moored(4); g.startDive(); const d = g.dive; d.held = [thing('iron', 3, 8), thing('barrel', 3, 8)]; d.y = 9; d.air = 0.01; g.step(1 / 60, still); assert.equal(g.phase, 'deck'); assert.equal(g.bag.length, 0); const e = g.events.find(q => q.type === 'blackout'); assert.equal(e.lay, 2, 'all of it waits down there'); });
test('what is still falling when you black out comes to rest before the next dive', () => { for (const [u, lost] of [[-12.8, 0], [3, 0]]) { const g = moored(3); g.startDive(); const d = g.dive; d.held = [thing('copper', u * g.site.side, 8)]; d.x = u * g.site.side; d.y = 7; d.air = 0.01; const n = g.site.things.length; g.step(1 / 60, still); assert.equal(g.events.find(q => q.type === 'blackout').gone, lost); assert.equal(g.site.things.length, n + 1 - lost); } });
test('the sea bed goes on from edge to edge, with no cliff to fall off, and rises to a beach at an island', () => {
  for (const [kind, trait] of [['island', 'green'], ['shoal', 'flats'], ['wreck', 'coaster'], ['town', 'houses']]) for (let seed = 1; seed < 9; seed++) { const s = makeSite(seed, seed % 4, kind, trait); let most = 0; for (let i = 1; i < s.bed.length; i++) most = Math.max(most, Math.abs(s.bed[i] - s.bed[i - 1]) / s.step); assert.ok(most < 2.6, `${trait} ${seed}: ${most.toFixed(1)}`); assert.ok(Math.max(...s.bed) < s.deep * 1.5 + 18); for (const l of s.ledges) assert.ok(Math.abs(s.ground(l.x + l.w / 2) - l.y) < 0.4, `${trait} ${seed}: a ledge hangs in the water`); if (kind === 'island') assert.ok(Math.min(s.bed[0], s.bed.at(-1)) < 0); for (const t of s.things) assert.ok(t.y < s.ground(t.x) + 0.2, t.kind); }
});
test('however it is laden, the raft floats, hardly leans and loses nothing: it only gets slower', () => {
  const g = makeRun(4), r = g.raft, run = () => { for (let i = 0; i < 60 * 20; i++) r.step(1 / 60, { swell: 0.1 * Math.sin(i / 30) }); }; run(); const light = r.low, easy = r.heavy();
  for (let i = 0; i < 40; i++) r.put(thing('iron', 0, 0), 'deck', 2.6); const n = r.count('iron'); run(); assert.equal(r.count('iron'), n); assert.ok(r.low > light); assert.ok(FREE - r.low > 0.1, 'the deck stays above the water'); assert.ok(Math.abs(r.tilt) <= 0.2); assert.ok(r.heavy() > easy + 1);
  const far = load => { const s = { x: 0, y: 0, heading: 0, want: 0, trim: 0, speed: 0 }; for (let i = 0; i < 1200; i++) sail(s, { to: 0, force: 1 }, 1 / 60, { load }); return s.y; }; assert.ok(far(1) < far(0) * 0.8); assert.ok(far(9) > far(0) * 0.4, 'and never stops');
});
test('things of a kind go in one bundle, and stowing keeps the raft level', () => { const r = makeRaft(5.8); for (const k of ['rock', 'rock', 'clay', 'iron', 'plastic', 'plastic', 'plastic']) r.stow(thing(k, 0, 0)); assert.equal(r.count('plastic'), 3); assert.equal(r.deck.filter(a => a.kind === 'plastic').length, 1); assert.ok(Math.abs(r.load().rest) < 0.05); assert.equal(r.use('plastic', 2), true); assert.equal(r.use('plastic', 2), false); assert.equal(r.count('plastic'), 1); });
test('a wider raft is steadier, and only one row fits below it', () => { const lean = w => { const r = makeRaft(w); r.put(thing('iron', 0, 0), 'deck', 1.5); return r.load().rest; }; assert.ok(lean(7) < lean(5) * 0.55); const r = makeRaft(); let n = 0; while (r.put(thing('barrel', 0, 0), 'under', (n % 5) - 2) && n < 20) n++; assert.ok(n >= 3 && n <= 5, String(n)); });
test('hours pass in the water, and you may stay down, dive and sail on after dark', () => { const g = moored(1); g.startDive(); for (let i = 0; i < 60 * 330 && g.phase === 'dive'; i++) { g.dive.air = 20; g.step(1 / 60, { ...still, y: 0.2 }); } assert.ok(g.hour > 18.6); g.dive.done = 'home'; g.step(1 / 60, still); assert.ok(g.canDive() && g.canSail()); g.hour = 22; g.startDive(); assert.ok(g.dive.night > 0.9, 'the dive knows it is night'); });
test('going slowly and dimly lets you near a fish, speed scares it', () => { const near = speed => { const d = fit([], 8); d.site.fish = [Object.assign(thing('fish', 8, 8), { home: 8, dir: 1, scare: 0 })]; go(d, 6, { ...still, x: speed, y: 0 }); return d.near?.kind; }; assert.equal(near(1), undefined); });
test('a bold diver does better than a reckless one', () => { const run = o => { let n = 0; for (let s = 1; s <= 16; s++) { const d = makeDive(makeSite(s, 3)), b = makeBot(d, o), a = { ...still }; for (let i = 0; i < 5400 && !d.done; i++) d.step(1 / 60, b(a)); if (d.done === 'home') n += d.held.length; } return n; }; assert.ok(run({ nerve: 4, greed: 4 }) >= run({ nerve: -4, greed: 9, most: 6 })); });
test('the names of things are known everywhere', () => { for (let s = 1; s < 6; s++) for (const t of makeSite(s, s).things) assert.ok(THINGS[t.kind]); });
test('no single find turns an easy climb into a hopeless one, and air runs alike at every depth', () => {
  const kinds = Object.keys(THINGS).filter(k => THINGS[k].wet > 0 && !['chest', 'stone'].includes(k)); for (const k of kinds) { const a = fit(['copper', 'iron'], 14), before = a.need(); a.held.push(thing(k, 3, 14)); assert.ok(a.need() - before < 11, `${k} adds ${(a.need() - before).toFixed(1)} s`); }
  const spent = y => { const d = fit([], y); d.site.things = []; const was = d.air; for (let i = 0; i < 120; i++) { d.y = y; d.step(1 / 60, still); } return was - d.air; }; assert.ok(Math.abs(spent(4) - spent(13)) < 0.05); assert.ok(Math.abs(spent(13) - 2) < 0.05);
});
test('the dark never closes in while there is plenty of air', () => { const d = fit(Array(6).fill('iron'), 14); d.step(1 / 60, still); d.way = 40; d.air = 36; assert.equal(d.fear(), 0); d.air = 12; assert.ok(d.fear() > 0.6); });
test('a new voyage begins over a wreck, with a rock to dive with', () => { for (let s = 1; s < 12; s++) { const g = makeRun(s).begin(); assert.equal(g.place?.kind, 'wreck'); assert.ok(g.canDive()); assert.equal(g.raft.count('rock'), 1); assert.equal(makeRun(s, JSON.parse(JSON.stringify(g.save()))).place?.key, g.place.key); } });
