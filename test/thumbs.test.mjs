import test from 'node:test';
import assert from 'node:assert/strict';
import { phone } from '../tools/phone.mjs';
const press = (p, id) => { const b = p.s.buttons.find(q => q.id === id); p.tap(b.x + b.w / 2, b.y + b.h / 2); }, at = (p, x, y) => { const { view: v, W, H } = p.s; return [(x - v.cam.x) * v.px + W / 2, (y - v.cam.y) * v.px + H * v.anchor]; }, mark = (p, id) => { const m = p.s.view.sea.marks(p.s.g).find(q => q.id === id), [x, y] = at(p, m.x, m.y); p.tap(x, y + (id === 'dive' || id === 'anchor' ? 16 : 0)); };
/** Starts the game lying over the first wreck. */
const moor = (p, kind = 'wreck') => { press(p, 'play'); const { g } = p.s, q = g.sea.near(0, 0, 12).find(n => n.kind === kind); g.phase = 'sail'; g.sail = { x: q.x, y: q.y, heading: 0, want: 0, trim: 0 }; g.anchor(); p.run(1); };

for (const [w, h] of [[412, 915], [915, 412]]) test(`by touch at ${w} by ${h}: dive, steer, take, let go`, async () => {
  const p = await phone(w, h); moor(p); mark(p, 'dive'); const { g } = p.s; assert.equal(g.phase, 'dive'); const d = g.dive;
  p.run(1); p.tap(w * 0.8, h * 0.8, 2); assert.equal(d.held.length, 0, 'a tap lets the stone go');
  const x = d.x; p.down(1, w * 0.3, h * 0.8); p.run(0.05); p.move(1, w * 0.3 + 60, h * 0.8); p.run(0.7); assert.ok(d.x > x + 0.8, 'the thumb steers');
  d.site.things.push({ id: 1e6, kind: 'copper', x: d.x + 0.9, y: d.y, vx: 0, vy: 0, pin: 0, loose: false }); p.tap(w * 0.8, h * 0.8, 2); assert.equal(d.held.length, 1, 'the other thumb takes, while the first still steers');
  p.down(2, w * 0.8, h * 0.8); p.run(0.5); p.up(2, w * 0.8, h * 0.8); assert.equal(d.held.length, 0, 'a hold lets go');
});
test('things go from the water to the deck, and timber widens the raft', async () => {
  const p = await phone(); moor(p); const { g, view } = p.s; g.raft.deck = []; for (const [i, k] of ['iron', 'timber'].entries()) g.haul.push({ id: 2e6 + i, kind: k, x: 0, y: 0, vx: 0, vy: 0, pin: 0 }); p.run(0.3);
  const carry = (wx, wy) => { const [x, y] = at(p, ...view.haulAt(0, g.haul.length)); p.down(1, x, y); p.run(0.5); for (let i = 0; i < 2; i++) { const [a, b] = at(p, wx, wy); p.move(1, a, b + 62); p.run(0.3); } const [a, b] = at(p, wx, wy); p.up(1, a, b + 62); p.run(0.5); };
  carry(1, -1); assert.equal(g.raft.deck.length, 1); const wide = g.raft.width; carry(g.raft.width / 2 + 0.7, -0.4); assert.ok(g.raft.width > wide); assert.equal(g.haul.length, 0);
});
test('turning the phone in the middle of a dive leaves the picture as it was', async () => {
  const p = await phone(412, 915); moor(p); mark(p, 'dive'); p.run(1); p.turn(915, 412); assert.equal(p.s.W, 412); assert.equal(p.s.turned, true); assert.equal(p.s.g.phase, 'dive');
  const d = p.s.g.dive; p.tap(400, 40, 3); const y = d.x; p.down(1, 700, 200); p.run(0.05); p.move(1, 700, 140); p.run(0.8);   // up the turned screen is right in the picture
  assert.ok(d.x > y, 'thumbs turn with it');
});
test('the shape can be chosen by hand, and is kept', async () => { const p = await phone(412, 915); press(p, 'shape'); assert.equal(p.s.W, 915); assert.equal(p.s.turned, true); p.turn(915, 412); assert.equal(p.s.W, 915); assert.equal(p.s.turned, false); });

for (const [w, h] of [[412, 915], [915, 412]]) test(`the tech tree at ${w} by ${h}: opens from the raft, moves with a thumb, reads, and closes`, async () => {
  const p = await phone(w, h); press(p, 'play'); p.run(0.2); const before = JSON.stringify([p.s.g.phase, p.s.g.hour, p.s.g.raft.deck.length]); press(p, 'tree'); p.run(0.3); const { tree } = p.s; assert.equal(tree.open, true);
  const clock = p.s.g.raft.t, from = tree.peek().cam.x; p.down(1, w * 0.7, h * 0.4); for (let i = 1; i < 9; i++) { p.move(1, w * 0.7 - i * 20, h * 0.4); p.run(1 / 60); } p.up(1, w * 0.7 - 160, h * 0.4); p.run(1); assert.ok(tree.peek().cam.x > from + 100, 'it follows the thumb'); assert.equal(tree.chosen, null, 'a drag is not a tap'); assert.equal(p.s.g.raft.t, clock, 'the game waits');
  p.tap(w * 0.31, h - 20, 1); p.run(1); const { place, cam, area } = tree.peek(), n = place.get('fins'); p.tap(n.x - cam.x + 60, n.y - cam.y + area.y0 + 30, 1); p.run(1); assert.equal(tree.chosen, 'fins'); tree.choose('hearth'); p.run(1);
  const chip = tree.peek().spots.find(q => q.h === 42 || q.w < 160); p.tap(chip.x + chip.w / 2, chip.y + chip.h / 2, 1); assert.ok(['smoked', 'boil', 'pots'].includes(tree.chosen), 'what it opens can be tapped');
  p.tap(w - 28, 26, 1); assert.equal(tree.open, false); assert.equal(JSON.stringify([p.s.g.phase, p.s.g.hour, p.s.g.raft.deck.length]), before);
});
test('every step of the tree fits the screen when it is read, both ways up', async () => {
  for (const [w, h] of [[412, 915], [412, 780], [915, 412], [860, 360]]) { const p = await phone(w, h); press(p, 'play'); press(p, 'tree'); p.run(0.1); const { tree } = p.s; for (const id of tree.peek().place.keys()) { tree.choose(id); p.run(0.9); const { sheet, place, cam, area } = tree.peek(), n = place.get(id), x = n.x - cam.x, y = n.y - cam.y + area.y0 + 8; assert.ok(sheet.h < h - 95, `${id} card ${sheet.h} at ${h}`); assert.ok(x >= 0 && x + 128 <= area.x1 + 1, `${id} across at ${w}`); assert.ok(y >= area.y0 && y + 66 <= area.y1 + 1, `${id} up and down at ${w}x${h}: ${y}`); } }
});
test('the tree stays out of a dive', async () => { const p = await phone(); moor(p); mark(p, 'dive'); p.run(0.5); assert.ok(!p.s.buttons.some(b => b.id === 'tree')); press(p, 'menu'); p.run(0.1); assert.ok(!p.s.buttons.some(b => b.id === 'tree')); });

for (const [w, h] of [[412, 915], [915, 412]]) test(`a first day by touch at ${w} by ${h}: look, mark, sail, trim, hook, anchor, work, eat, sleep`, async () => {
  const p = await phone(w, h, 'still&sea=3'); press(p, 'play'); p.run(0.3); const { g } = p.s, a0 = g.look, sky = p.s.view.sea.level() * 0.45;
  p.down(1, w * 0.6, sky); for (let i = 1; i < 11; i++) { p.move(1, w * 0.6 - i * 8, sky); p.run(1 / 60); } p.up(1, w * 0.6 - 80, sky); p.run(0.2); assert.ok(Math.abs(g.look - a0) > 5, 'the sky turns with a thumb');
  const sign = p.s.view.sea.signs.find(s => s.true && Math.abs(s.sx - w / 2) > 70 && s.sx > 20 && s.sx < w - 20); p.tap(sign.sx, sign.sy); assert.equal(g.notes.length, 1, 'a tap marks a sign');
  g.look = (g.wind().to + 20) % 360; p.run(0.1); mark(p, 'sail'); assert.equal(g.phase, 'sail'); p.run(1.5); const [sx, sy] = at(p, 0, -2.4); p.down(2, sx, sy); p.move(2, sx - 40, sy); p.up(2, sx - 40, sy); assert.ok(g.sail.trim < -0.3, 'the sail follows a thumb');
  g.sail.trim = g.sail.pull.best; mark(p, 'line'); assert.equal(g.line.out, true); let hooked = false; for (let i = 0; i < 120 && g.phase === 'sail' && !hooked; i++) { p.run(0.1); const d = g.sail?.drift.find(q => Math.abs(q.x) < 5); if (d) { p.tap(...at(p, d.x, 0)); p.run(1); hooked = g.count.hooked > 0; } } assert.ok(hooked, 'what drifts by can be hooked');
  mark(p, 'anchor'); assert.equal(g.phase, 'deck'); g.hour = 18.8; g.raft.stow({ ...g.raft.deck[0], kind: 'plastic', n: 4 }); g.raft.stow({ ...g.raft.deck[0], kind: 'cord', n: 2 }); p.run(1); press(p, 'tree'); p.run(0.2); const { tree } = p.s; tree.choose('fins'); p.run(0.9);
  for (const want of ['known', 'made']) { const b = tree.peek().spots.find(q => q.w > 220 && q.h > 30 && q.h < 50 && q.y > 100); p.tap(b.x + b.w / 2, b.y + b.h / 2); p.run(0.3); assert.ok(g[want].has('fins'), want); } p.tap(w - 28, 26); p.run(0.4);
  const f = g.raft.deck.find(d => d.kind === 'fish'); f.x = -2; p.run(0.1); p.down(3, ...at(p, f.x, g.raft.low - 0.62 - f.y - f.h / 2)); p.run(0.4); for (let i = 0; i < 3; i++) { const [x, y] = at(p, g.raft.body, g.raft.low - 1.7); p.move(3, x, y + 62); p.run(0.25); } p.up(3, 0, 0); p.run(0.2); assert.equal(g.fed, 1, 'food dragged to yourself is eaten');
  mark(p, 'sleep'); p.run(2); assert.equal(g.day, 2); assert.equal(g.phase, 'deck');
});
test('at an island, errands bring back water and stone', async () => { const p = await phone(); moor(p, 'island'); const { g } = p.s; g.hour = 9; p.run(0.2); const m = p.s.view.sea.marks(g).find(q => q.kind === 'water'); p.tap(...at(p, m.x, m.y)); assert.equal(g.haul.filter(h => h.kind === 'water').length, 2); const [x, y] = at(p, ...p.s.view.haulAt(0, 2)); const had = g.raft.count('water'); p.tap(x, y); assert.equal(g.raft.count('water'), had + 1, 'a tap stows it'); });
for (const [w, h] of [[412, 915], [915, 412]]) test(`sailing from above by touch at ${w} by ${h}: point, set the sail, zoom, hook, anchor, and back to the deck`, async () => {
  const p = await phone(w, h); press(p, 'play'); const { g, chart: v } = p.s, q = g.sea.near(0, 0, 12).find(n => n.kind === 'wreck'); g.look = (g.wind().to + 40) % 360; p.run(0.1); mark(p, 'sail'); press(p, 'over'); assert.ok(v.open && v.live); p.run(0.5);
  const aim = () => v.at(q.x * 40, q.y * 40), hold = () => { let [x, y] = aim(); const [rx, ry] = v.at(g.x * 40, g.y * 40), far = Math.hypot(x - rx, y - ry), k = Math.min(1, 110 / far); return [rx + (x - rx) * k, ry + (y - ry) * k]; };
  p.down(1, ...hold()); p.run(1.5); const off = Math.abs(((g.sail.heading - Math.atan2(q.x - g.x, q.y - g.y) * 180 / Math.PI) % 360 + 540) % 360 - 180); assert.ok(off < 12, `points where the thumb is: ${off}`);
  const y = h - v.strip() / 2; p.down(2, w / 2, y); p.move(2, w / 2 - 60, y); p.run(0.1); p.up(2, w / 2 - 60, y); assert.ok(g.sail.trim < -0.4, 'the other thumb sets the sail'); g.trim = g.sail.trim = g.sail.pull.best;
  for (let i = 0; i < 400 && g.phase === 'sail' && !g.sail.near; i++) { p.move(1, ...hold()); p.run(0.1); if (g.sail) g.trim = g.sail.trim = g.sail.pull.best; } p.up(1, ...hold()); assert.ok(g.sail?.near, 'it gets there');
  const s = v.s; p.down(3, w * 0.4, h * 0.3); p.down(4, w * 0.6, h * 0.3); for (let i = 1; i <= 5; i++) p.move(4, w * (0.6 + i * 0.04), h * 0.3); p.up(3, w * 0.4, h * 0.3); p.up(4, w * 0.8, h * 0.3); assert.ok(v.s > s, 'two thumbs zoom'); p.run(0.2);
  p.tap(...v.anchorAt()); assert.equal(g.phase, 'deck'); assert.equal(v.open, false); assert.equal(g.place?.kind, 'wreck');
});
test('a big raft fits the screen, and every end of it can be reached', async () => { const p = await phone(412, 915); moor(p); const { g } = p.s; g.raft.width = 15.8; p.run(1.5); for (const x of [-7.9, 7.9]) { const [sx] = at(p, x, 0); assert.ok(sx > 24 && sx < 388, String(sx)); } mark(p, 'dive'); assert.equal(g.phase, 'dive'); });
