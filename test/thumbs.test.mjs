import test from 'node:test';
import assert from 'node:assert/strict';
import { phone } from '../tools/phone.mjs';
import { STEPS } from '../src/tech.js';
const press = (p, id) => { const b = p.s.buttons.find(q => q.id === id); p.tap(b.x + b.w / 2, b.y + b.h / 2); }, at = (p, x, y) => { const { view: v, W, H } = p.s; return [(x - v.cam.x) * v.px + W / 2, (y - v.cam.y) * v.px + H * v.anchor]; }, mark = (p, id) => { const m = p.s.view.sea.marks(p.s.g).find(q => q.id === id), [x, y] = at(p, m.x, m.y); p.tap(x, y + (id === 'dive' || id === 'anchor' ? 16 : 0)); };
/** Starts the game lying over the first wreck. */
const moor = (p, kind = 'wreck') => { press(p, 'play'); const { g } = p.s, q = g.sea.near(0, 0, 12).find(n => n.kind === kind); g.phase = 'sail'; g.sail = { x: q.x, y: q.y, heading: 0, want: 0, trim: 0 }; g.anchor(); p.run(1); };

const dived = async (w, h, rock) => { const p = await phone(w, h); moor(p); const { g } = p.s; if (rock) { g.raft.stow({ kind: 'rock', n: 1, x: 0 }); p.run(0.5); press(p, 'chest'); p.run(0.4); const s = p.s.chest.touch.spots.filter(q => !q.rolls && q.w === q.h && q.w > 40 && q.w < 70)[3]; p.tap(s.x + s.w / 2, s.y + s.h / 2); assert.equal(g.gear.belt, 'rock'); p.run(0.1); press(p, 'chest'); p.run(0.4); } mark(p, 'dive'); assert.equal(g.phase, 'dive'); g.dive.site.fish = []; g.dive.site.jellies = []; g.dive.site.things = []; return p; };
const tapOn = (p, q, f) => { const s = q.touch.spots.find(f); assert.ok(s, 'there is something to tap'); p.tap(s.x + s.w / 2, s.y + s.h / 2); p.run(0.4); };
const put = (d, kind) => d.site.things.push({ id: Math.random() * 1e6, kind, x: d.x + 0.9, y: d.y, vx: 0, vy: 0, pin: 0, loose: false }), has = (p, id) => p.s.buttons.some(b => b.id === id);
for (const [w, h] of [[412, 915], [915, 412]]) test(`by touch alone at ${w} by ${h}: dive with a rock, drop it, steer, take, let go`, async () => {
  const p = await dived(w, h, true), { g } = p.s, d = g.dive, ax = w * 0.55, ay = h * 0.5; assert.ok(d.stone); assert.equal(g.raft.count('rock'), 0, 'it costs a rock'); p.run(1); p.tap(ax, ay, 2); assert.equal(d.stone, null, 'a tap lets the rock go'); assert.ok(d.site.things.some(t => t.kind === 'rock'), 'and it lies in the sea'); d.site.things = [];
  const x = d.x; p.down(1, w * 0.3, h * 0.7); p.run(0.05); p.move(1, w * 0.3 + 60, h * 0.7); p.run(0.7); assert.ok(d.x > x + 0.8, 'the thumb steers');
  put(d, 'copper'); p.tap(ax, ay, 2); assert.equal(d.held.length, 1, 'the other thumb takes, while the first still steers'); p.down(2, ax, ay); p.run(0.5); p.up(2, ax, ay); assert.equal(d.held.length, 0, 'a hold lets go');
});
for (const [w, h] of [[412, 915], [412, 740], [915, 412]]) test(`by the buttons at ${w} by ${h}: they change with what is near, and the bag lets go of the very thing you tap`, async () => {
  const p = await dived(w, h, true), { g } = p.s, d = g.dive; p.run(0.3); assert.ok(has(p, 'rock')); assert.ok(!has(p, 'act')); press(p, 'rock'); assert.equal(d.stone, null); d.site.things = []; p.run(0.2); assert.ok(!has(p, 'act') && !has(p, 'letgo'));
  for (const k of ['copper', 'cloth', 'bone']) { put(d, k); p.run(0.1); press(p, 'act'); p.run(0.1); } assert.deepEqual(d.held.map(q => q.kind), ['copper', 'cloth', 'bone']); press(p, 'bag1'); assert.deepEqual(d.held.map(q => q.kind), ['copper', 'bone']); p.run(0.1); press(p, 'letgo'); assert.equal(d.held.length, 1);
  while (d.held.length < d.room) d.held.push({ ...d.held[0], id: Math.random() }); d.site.things = []; put(d, 'copper'); p.run(0.1); press(p, 'act'); assert.equal(d.held.length, d.room, 'a full bag takes no more');
  for (const b of p.s.buttons) assert.ok(b.x >= -8 && b.x + b.w <= w + 8 && b.y >= 0 && b.y + b.h <= h + 8, `${b.id} is on the screen`); press(p, 'menu'); p.run(0.1); press(p, 'hands'); press(p, 'play'); p.run(0.1); assert.ok(!has(p, 'letgo'), 'the buttons can be put away');
});
for (const [w, h] of [[412, 915], [412, 740], [915, 412]]) test(`back on the raft at ${w} by ${h}, the bag is emptied into the chest`, async () => {
  const p = await dived(w, h), { g, chest } = p.s, d = g.dive; for (const k of ['iron', 'timber', 'clay', 'copper']) d.held.push({ id: Math.random(), kind: k, x: 0, y: 0, vx: 0, vy: 0, pin: 0 }); d.done = 'home'; p.run(0.5); assert.equal(g.phase, 'deck'); assert.equal(chest.open, true, 'the chest opens by itself'); assert.equal(g.bag.length, 4);
  const small = s => !s.rolls && s.w === s.h && s.w > 40 && s.w < 70 && s.y > Math.min(...chest.touch.spots.filter(q => q.w === q.h && q.w > 40 && q.w < 70).map(q => q.y)) + 10; tapOn(p, chest, small); assert.equal(g.bag.length, 3); assert.equal(g.raft.count('iron'), 1); tapOn(p, chest, s => !s.rolls && s.w === 72); assert.equal(g.bag.length, 0); assert.equal(chest.open, true); for (const s of chest.touch.spots) assert.ok(s.y + s.h <= h); p.run(1.5); assert.equal(chest.open, false, 'and shuts once the bag is empty'); for (const k of ['timber', 'clay', 'copper']) assert.equal(g.raft.count(k), 1);
});
for (const [w, h] of [[412, 915], [412, 740], [915, 412]]) test(`the chest at ${w} by ${h}: opens, shows what is in it, feeds you, and closes`, async () => {
  const p = await phone(w, h); press(p, 'play'); p.run(0.3); const { g, chest } = p.s; press(p, 'chest'); p.run(0.4); assert.equal(chest.open, true); const n = g.raft.used(); assert.equal(chest.touch.spots.filter(s => s.rolls).length, n);
  for (const s of chest.touch.spots) assert.ok(s.x >= 0 && s.x + s.w <= w && s.y >= 0 && s.y + s.h <= h, 'all of it is on the screen'); tapOn(p, chest, s => s.rolls); assert.equal(chest.chosen, 'fish'); tapOn(p, chest, s => !s.rolls && s.h === 42); assert.equal(g.fed, 1, 'eaten from the chest'); assert.equal(g.raft.count('fish'), 0);
  press(p, 'chest'); assert.equal(chest.open, false); const b = g.raft.boxes()[0]; p.run(0.5); p.tap(...at(p, b.x, g.raft.low - 0.62 - 0.4)); assert.equal(chest.open, true, 'a tap on the chest opens it too'); p.tap(w * 0.2, h * 0.2); assert.equal(chest.open, false, 'a tap beside it closes it');
});
for (const [w, h] of [[412, 915], [412, 740], [915, 412]]) test(`the build menu at ${w} by ${h}: shows where, builds, takes apart`, async () => {
  const p = await phone(w, h); press(p, 'play'); p.run(0.3); const { g, build } = p.s; for (const [k, n] of [['timber', 5], ['cord', 4], ['barrel', 1]]) for (let i = 0; i < n; i++) g.raft.stow({ kind: k, n: 1, x: 0 }); press(p, 'build'); p.run(0.5); assert.equal(build.open, true); assert.equal(build.ghost().how, 'widen');
  for (const s of build.touch.spots.filter(s => !s.rolls)) assert.ok(s.x >= 0 && s.x + s.w <= w && s.y >= 0 && s.y + s.h <= h, 'all of it is on the screen');
  const wide = g.raft.width; tapOn(p, build, s => s.h === 46); assert.ok(g.raft.width > wide, 'the raft is longer'); assert.equal(g.raft.count('timber'), 2); tapOn(p, build, s => s.rolls && s !== build.touch.spots.find(q => q.rolls)); assert.equal(build.chosen, 'barrel');
  p.tap(...at(p, 1.6, 1)); assert.ok(Math.abs(build.ghost().x - 1.6) < 0.3, 'a thumb on the raft says where'); tapOn(p, build, s => s.h === 46); assert.equal(g.raft.under.length, 1); assert.ok(Math.abs(g.raft.under[0].x - 1.6) < 0.3); p.run(1); const u = g.raft.under[0];
  const c = Math.cos(g.raft.tilt), q = Math.sin(g.raft.tilt), y = 0.8 + u.h / 2; p.tap(...at(p, u.x * c - y * q, g.raft.low - 0.62 + u.x * q + y * c)); assert.equal(build.picked, u); p.run(0.2); tapOn(p, build, s => s.h === 46); assert.equal(g.raft.under.length, 0); assert.equal(g.raft.count('barrel'), 1, 'it comes back');
  tapOn(p, build, s => s.w === 54); assert.equal(build.open, false);
});
test('a piece you have not learned leads to its place in the tree, and back', async () => { const p = await phone(); press(p, 'play'); press(p, 'build'); p.run(0.2); const { build, tree } = p.s; build.pick('bottles'); p.run(0.3); tapOn(p, build, s => s.h === 46); assert.equal(tree.open, true); assert.equal(tree.chosen, 'bundles'); tree.choose('floats'); p.run(0.3); tapOn(p, tree, s => s.h === 46 && s.w > 300); assert.equal(tree.open, false); assert.equal(build.open, true); assert.equal(build.chosen, 'barrel'); });
test('turning the phone in the middle of a dive leaves the picture as it was', async () => {
  const p = await phone(412, 915); moor(p); mark(p, 'dive'); p.run(1); p.turn(915, 412); assert.equal(p.s.W, 412); assert.equal(p.s.turned, true); assert.equal(p.s.g.phase, 'dive');
  const d = p.s.g.dive; p.tap(400, 40, 3); const y = d.x; p.down(1, 700, 200); p.run(0.05); p.move(1, 700, 140); p.run(0.8);   // up the turned screen is right in the picture
  assert.ok(d.x > y, 'thumbs turn with it');
});
test('the shape can be chosen by hand, and is kept', async () => { const p = await phone(412, 915); press(p, 'shape'); assert.equal(p.s.W, 915); assert.equal(p.s.turned, true); p.turn(915, 412); assert.equal(p.s.W, 915); assert.equal(p.s.turned, false); });

for (const [w, h] of [[412, 915], [412, 740], [915, 412]]) test(`the tech tree at ${w} by ${h}: opens from the raft, shows a path, reads, and closes`, async () => {
  const p = await phone(w, h); press(p, 'play'); p.run(0.2); const { g, tree } = p.s, before = JSON.stringify([g.phase, g.hour, g.raft.used()]); press(p, 'tree'); p.run(0.3); assert.equal(tree.open, true); assert.equal(tree.tab, 'ready'); const clock = g.raft.t;
  const tab = i => { const s = tree.touch.spots.filter(q => q.y > h - 130 && q.w < w / 5)[i]; p.tap(s.x + s.w / 2, s.y + s.h / 2); p.run(0.3); }; tab(3); assert.equal(tree.tab, 'dive'); const n = tree.peek().place.get('fins'); p.tap(n.x + 40, n.y + 30); p.run(0.8); assert.equal(tree.chosen, 'fins'); assert.equal(g.raft.t, clock, 'the game waits');
  tree.choose('hearth'); p.run(0.8); assert.equal(tree.tab, 'make'); tree.choose('kiln'); p.run(0.8); const { sheet } = tree.peek(), chip = tree.touch.spots.at(-1); assert.ok(chip.y > sheet.y); p.tap(chip.x + chip.w / 2, chip.y + chip.h / 2); assert.equal(tree.chosen, 'pots', 'what comes first can be tapped');
  p.tap(w - 26, 40); assert.equal(tree.open, false); assert.equal(JSON.stringify([g.phase, g.hour, g.raft.used()]), before);
});
test('every step of the tree is in sight when it is read, both ways up', async () => {
  for (const [w, h] of [[412, 915], [412, 740], [915, 412], [860, 360]]) { const p = await phone(w, h); press(p, 'play'); press(p, 'tree'); p.run(0.1); const { tree } = p.s; tree.go('raft'); for (const { id } of STEPS) { tree.choose(id); p.run(0.9); const { sheet, place, area } = tree.peek(), n = place.get(id); assert.ok(sheet.y > 0 && sheet.x + sheet.w <= w && sheet.y + sheet.h <= h); assert.ok(n.x >= area.x && n.x + n.w <= area.x + area.w + 1, `${id} across at ${w}`); assert.ok(n.y >= area.y && n.y + n.h <= area.y + area.h + 1, `${id} up and down at ${w}x${h}`); } }
});
test('the tree stays out of a dive', async () => { const p = await phone(); moor(p); mark(p, 'dive'); p.run(0.5); assert.ok(!p.s.buttons.some(b => b.id === 'tree')); press(p, 'menu'); p.run(0.1); assert.ok(!p.s.buttons.some(b => b.id === 'tree')); });

for (const [w, h] of [[412, 915], [915, 412]]) test(`a first day by touch at ${w} by ${h}: look, mark, sail, trim, hook, anchor, work, eat, sleep`, async () => {
  const p = await phone(w, h, 'still&sea=3&adrift'); press(p, 'play'); p.run(0.3); const { g } = p.s, a0 = g.look, sky = p.s.view.sea.level() * 0.45;
  p.down(1, w * 0.6, sky); for (let i = 1; i < 11; i++) { p.move(1, w * 0.6 - i * 8, sky); p.run(1 / 60); } p.up(1, w * 0.6 - 80, sky); p.run(0.2); assert.ok(Math.abs(g.look - a0) > 5, 'the sky turns with a thumb');
  const sign = p.s.view.sea.signs.find(s => s.true && Math.abs(s.sx - w / 2) > 70 && s.sx > 20 && s.sx < w - 20); p.tap(sign.sx, sign.sy); assert.equal(g.notes.length, 1, 'a tap marks a sign');
  g.look = (g.wind().to + 20) % 360; p.run(0.1); mark(p, 'sail'); assert.equal(g.phase, 'sail'); p.run(1.5); const [sx, sy] = at(p, 0, -2.4); p.down(2, sx, sy); p.move(2, sx - 40, sy); p.up(2, sx - 40, sy); assert.ok(g.sail.trim < -0.3, 'the sail follows a thumb');
  g.sail.trim = g.sail.pull.best; mark(p, 'line'); assert.equal(g.line.out, true); let hooked = false; for (let i = 0; i < 400 && g.phase === 'sail' && !hooked; i++) { p.run(0.1); const d = g.sail?.drift.find(q => Math.abs(q.x) < 5); if (d) { p.tap(...at(p, d.x, 0)); p.run(1); hooked = g.count.hooked > 0; } } assert.ok(hooked, 'what drifts by can be hooked');
  press(p, 'anchor'); assert.equal(g.phase, 'deck'); g.hour = 18.8; for (const [k, n] of [['plastic', 4], ['cord', 3]]) for (let i = 0; i < n; i++) g.raft.stow({ kind: k, n: 1, x: 0 }); p.run(1); press(p, 'tree'); p.run(0.2); const { tree, chest } = p.s; tree.choose('fins'); p.run(0.9);
  for (const want of ['known', 'made']) { const b = tree.touch.spots.at(-1); p.tap(b.x + b.w / 2, b.y + b.h / 2); p.run(0.3); assert.ok(g[want].has('fins'), want); } p.tap(w - 26, 40); p.run(0.4); assert.equal(tree.open, false);
  press(p, 'chest'); p.run(0.3); tapOn(p, chest, s => s.rolls); tapOn(p, chest, s => !s.rolls && s.h === 42); assert.equal(g.fed, 1, 'food is eaten from the chest'); press(p, 'chest'); p.run(0.3);
  mark(p, 'sleep'); p.run(2); assert.equal(g.day, 2); assert.equal(g.phase, 'deck');
});
test('at an island, errands bring back water and stone', async () => { const p = await phone(); press(p, 'play'); const { g } = p.s; assert.ok(g.goTo('clay')); p.run(1); g.hour = 9; p.run(0.2); const m = p.s.view.sea.marks(g).find(q => q.kind === 'water'); const had = g.raft.count('water'); p.tap(...at(p, m.x, m.y)); assert.equal(g.raft.count('water'), had + 2, 'straight into the chest'); });
for (const [w, h] of [[412, 915], [915, 412]]) test(`sailing from above by touch at ${w} by ${h}: point, set the sail, zoom, hook, anchor, and back to the deck`, async () => {
  const p = await phone(w, h); press(p, 'play'); const { g, chart: v } = p.s, q = g.sea.near(0, 0, 12).find(n => n.kind === 'wreck'); g.look = (g.wind().to + 40) % 360; p.run(0.1); mark(p, 'sail'); press(p, 'over'); assert.ok(v.open && v.live); p.run(0.5);
  const aim = () => v.at(q.x * 40, q.y * 40), hold = () => { let [x, y] = aim(); const [rx, ry] = v.at(g.x * 40, g.y * 40), far = Math.hypot(x - rx, y - ry), k = Math.min(1, 110 / far); return [rx + (x - rx) * k, ry + (y - ry) * k]; };
  p.down(1, ...hold()); p.run(1.5); const off = Math.abs(((g.sail.heading - Math.atan2(q.x - g.x, q.y - g.y) * 180 / Math.PI) % 360 + 540) % 360 - 180); assert.ok(off < 12, `points where the thumb is: ${off}`);
  const y = h - v.strip() / 2; p.down(2, w / 2, y); p.move(2, w / 2 - 60, y); p.run(0.1); p.up(2, w / 2 - 60, y); assert.ok(g.sail.trim < -0.4, 'the other thumb sets the sail'); g.trim = g.sail.trim = g.sail.pull.best;
  for (let i = 0; i < 400 && g.phase === 'sail' && !g.sail.near; i++) { p.move(1, ...hold()); p.run(0.1); if (g.sail) g.trim = g.sail.trim = g.sail.pull.best; } p.up(1, ...hold()); assert.ok(g.sail?.near, 'it gets there');
  const s = v.s; p.down(3, w * 0.4, h * 0.3); p.down(4, w * 0.6, h * 0.3); for (let i = 1; i <= 5; i++) p.move(4, w * (0.6 + i * 0.04), h * 0.3); p.up(3, w * 0.4, h * 0.3); p.up(4, w * 0.8, h * 0.3); assert.ok(v.s > s, 'two thumbs zoom'); p.run(0.2);
  press(p, 'anchor'); assert.equal(g.phase, 'deck'); assert.equal(v.open, false); assert.equal(g.place?.kind, 'wreck');
});
test('a big raft fits the screen, and every end of it can be reached', async () => { const p = await phone(412, 915); moor(p); const { g } = p.s; g.raft.width = 15.8; p.run(1.5); for (const x of [-7.9, 7.9]) { const [sx] = at(p, x, 0); assert.ok(sx > 24 && sx < 388, String(sx)); } mark(p, 'dive'); assert.equal(g.phase, 'dive'); });
