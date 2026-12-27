import test from 'node:test';
import assert from 'node:assert/strict';
import { phone } from '../tools/phone.mjs';
const press = (p, id) => { const b = p.s.buttons.find(q => q.id === id); p.tap(b.x + b.w / 2, b.y + b.h / 2); }, at = (p, x, y) => { const { view: v, W, H } = p.s; return [(x - v.cam.x) * v.px + W / 2, (y - v.cam.y) * v.px + H * v.anchor]; }, mark = (p, id) => { const m = p.s.view.marks(p.s.g).find(q => q.id === id); p.tap(...at(p, m.x, m.y)); };

for (const [w, h] of [[412, 915], [915, 412]]) test(`by touch at ${w} by ${h}: dive, steer, take, let go`, async () => {
  const p = await phone(w, h); press(p, 'play'); p.run(0.2); mark(p, 'dive'); const { g } = p.s; assert.equal(g.phase, 'dive'); const d = g.dive;
  p.run(1); p.tap(w * 0.8, h * 0.8, 2); assert.equal(d.held.length, 0, 'a tap lets the stone go');
  const x = d.x; p.down(1, w * 0.3, h * 0.8); p.run(0.05); p.move(1, w * 0.3 + 60, h * 0.8); p.run(0.7); assert.ok(d.x > x + 0.8, 'the thumb steers');
  d.site.things.push({ id: 1e6, kind: 'copper', x: d.x + 0.9, y: d.y, vx: 0, vy: 0, pin: 0, loose: false }); p.tap(w * 0.8, h * 0.8, 2); assert.equal(d.held.length, 1, 'the other thumb takes, while the first still steers');
  p.down(2, w * 0.8, h * 0.8); p.run(0.5); p.up(2, w * 0.8, h * 0.8); assert.equal(d.held.length, 0, 'a hold lets go');
});
test('things go from the water to the deck, and timber widens the raft', async () => {
  const p = await phone(); press(p, 'play'); const { g, view } = p.s; for (const [i, k] of ['iron', 'timber'].entries()) g.haul.push({ id: 2e6 + i, kind: k, x: 0, y: 0, vx: 0, vy: 0, pin: 0 }); p.run(0.3);
  const carry = (wx, wy) => { const [x, y] = at(p, ...view.haulAt(0, g.haul.length)); p.down(1, x, y); p.run(0.5); for (let i = 0; i < 2; i++) { const [a, b] = at(p, wx, wy); p.move(1, a, b + 62); p.run(0.3); } const [a, b] = at(p, wx, wy); p.up(1, a, b + 62); p.run(0.5); };
  carry(1, -1); assert.equal(g.raft.deck.length, 1); const wide = g.raft.width; carry(g.raft.width / 2 + 0.7, -0.4); assert.ok(g.raft.width > wide); assert.equal(g.haul.length, 0);
});
test('turning the phone in the middle of a dive leaves the picture as it was', async () => {
  const p = await phone(412, 915); press(p, 'play'); mark(p, 'dive'); p.run(1); p.turn(915, 412); assert.equal(p.s.W, 412); assert.equal(p.s.turned, true); assert.equal(p.s.g.phase, 'dive');
  const d = p.s.g.dive; p.tap(400, 40, 3); const y = d.x; p.down(1, 700, 200); p.run(0.05); p.move(1, 700, 140); p.run(0.8);   // up the turned screen is right in the picture
  assert.ok(d.x > y, 'thumbs turn with it');
});
test('the shape can be chosen by hand, and is kept', async () => { const p = await phone(412, 915); press(p, 'shape'); assert.equal(p.s.W, 915); assert.equal(p.s.turned, true); p.turn(915, 412); assert.equal(p.s.W, 915); assert.equal(p.s.turned, false); });

for (const [w, h] of [[412, 915], [915, 412]]) test(`the tech tree at ${w} by ${h}: opens from the raft, moves with a thumb, reads, and closes`, async () => {
  const p = await phone(w, h); press(p, 'play'); p.run(0.2); const before = JSON.stringify([p.s.g.phase, p.s.g.sun, p.s.g.raft.deck.length]); press(p, 'tree'); p.run(0.3); const { tree } = p.s; assert.equal(tree.open, true);
  const clock = p.s.g.raft.t, from = tree.peek().cam.x; p.down(1, w * 0.7, h * 0.4); for (let i = 1; i < 9; i++) { p.move(1, w * 0.7 - i * 20, h * 0.4); p.run(1 / 60); } p.up(1, w * 0.7 - 160, h * 0.4); p.run(1); assert.ok(tree.peek().cam.x > from + 100, 'it follows the thumb'); assert.equal(tree.chosen, null, 'a drag is not a tap'); assert.equal(p.s.g.raft.t, clock, 'the game waits');
  p.tap(w * 0.31, h - 20, 1); p.run(1); const { place, cam, area } = tree.peek(), n = place.get('goggles'); p.tap(n.x - cam.x + 60, n.y - cam.y + area.y0 + 30, 1); p.run(1); assert.equal(tree.chosen, 'goggles');
  const chip = tree.peek().spots[0]; p.tap(chip.x + chip.w / 2, chip.y + chip.h / 2, 1); assert.equal(tree.chosen, 'spyglass', 'what it opens can be tapped');
  p.tap(w - 28, 26, 1); assert.equal(tree.open, false); assert.equal(JSON.stringify([p.s.g.phase, p.s.g.sun, p.s.g.raft.deck.length]), before);
});
test('every step of the tree fits the screen when it is read, both ways up', async () => {
  for (const [w, h] of [[412, 915], [412, 780], [915, 412], [860, 360]]) { const p = await phone(w, h); press(p, 'play'); press(p, 'tree'); p.run(0.1); const { tree } = p.s; for (const id of tree.peek().place.keys()) { tree.choose(id); p.run(0.9); const { sheet, place, cam, area } = tree.peek(), n = place.get(id), x = n.x - cam.x, y = n.y - cam.y + area.y0 + 8; assert.ok(sheet.h < h - 95, `${id} card ${sheet.h} at ${h}`); assert.ok(x >= 0 && x + 128 <= area.x1 + 1, `${id} across at ${w}`); assert.ok(y >= area.y0 && y + 66 <= area.y1 + 1, `${id} up and down at ${w}x${h}: ${y}`); } }
});
test('the tree stays out of a dive', async () => { const p = await phone(); press(p, 'play'); mark(p, 'dive'); p.run(0.5); assert.ok(!p.s.buttons.some(b => b.id === 'tree')); press(p, 'menu'); p.run(0.1); assert.ok(!p.s.buttons.some(b => b.id === 'tree')); });
