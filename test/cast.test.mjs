// The hook you throw yourself, beside the plain one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRun } from '../src/run.js';
import { FAR, HOLD } from '../src/cast.js';
import { phone } from '../tools/phone.mjs';
const O = { iso: true, land: true }, go = (g, s, ask = {}) => { for (let i = 0; i < s * 60; i++) g.step(1 / 60, ask); }, stock = g => Object.values(g.raft.stores()).reduce((n, q) => n + (q.n ?? q), 0);
const under = (seed = 5) => { const g = makeRun(seed, null, O).begin(); g.casting = true; g.startSail(); g.sail.heading = g.sail.want = g.look = g.wind().to; for (let i = 0; i < 3600 && g.inReach(); i++) g.step(1 / 60, { want: g.wind().to, trim: 0 }); g.sail.drift = []; g.sail.next = g.sail.line = 1e6; go(g, 0.1); return g; }, lay = (g, kind, x, off) => { const it = { kind, n: 1, x, off, bob: 0 }; g.sail.drift.push(it); return it; };

test('a throw goes where you point, and the sea runs on meanwhile: aimed ahead of it, the hook meets the thing', () => {
  const g = under(), it = lay(g, 'plastic', 6, 5), n = g.count.hooked, [x, y] = g.castSpot(it), to = g.lead(it); assert.ok(to[1] > y + 0.3, 'it leads'); assert.equal(g.foresee(...to).length, 1); assert.ok(g.throwHook(...to)); assert.ok(!g.throwHook(...to), 'one hook'); go(g, 1); assert.equal(g.sail.haul.held.length, 1); go(g, 4, { haul: { down: true, way: [0, 0] } }); assert.equal(g.sail.haul, null); assert.equal(g.count.hooked, n + 1);
});
test('pulled, the line comes in faster than by itself, and heavy things slow it', () => {
  const time = (kind, down) => { const g = under(), it = lay(g, kind, 7, 3); assert.ok(g.throwHook(...g.lead(it))); let t = 0; while (g.sail.haul && t < 40) { go(g, 1 / 60, { haul: { down, way: [0, 0] } }); t += 1 / 60; } return t; }; assert.ok(time('plastic', true) < time('plastic', false) - 1); assert.ok(time('timber', true) > time('plastic', true) + 0.08); assert.ok(time('timber', false) < 14);
});
test('swung to the side, the hook gathers more on its way in, up to four, and none twice', () => {
  const g = under(); g.furl(); go(g, 3); g.sail.speed = 0; const p = g.raft.person, b = g.raft.box(), my = (b[1] + b[3]) / 2, mx = (b[0] + b[2]) / 2; for (let i = 0; i < 7; i++) lay(g, 'cord', my - (p.y - 8 + i * 0.7), p.x - mx + i * 0.7); const a = g.count.hooked; assert.ok(g.throwHook(p.x, p.y - 8)); let most = 0; for (let i = 0; i < 600 && g.sail.haul; i++) { go(g, 1 / 60, { haul: { down: true, way: [1, 0] } }); most = Math.max(most, g.sail.haul?.held.length || 0); } assert.ok(most >= 3 && most <= HOLD, `${most}`); assert.equal(g.count.hooked - a, most); assert.equal(g.sail.drift.length, 7 - most);
});
test('without aiming the arm reaches only half as far', () => { const g = under(), it = lay(g, 'cord', 6, 6); assert.ok(g.lead(it)); assert.equal(g.reach(), null); assert.ok(!g.hookAt(it)); const near = lay(g, 'cord', 4, 3.5); assert.equal(g.reach(), near); assert.ok(g.hookAt(near)); });
test('out of reach stays out of reach', () => { const g = under(), it = lay(g, 'cord', 25, 0), p = g.raft.person; assert.equal(g.lead(it), null); assert.ok(!g.hookAt(it)); g.throwHook(p.x, p.y - 60); const h = g.sail.haul; assert.ok(Math.hypot(h.to[0] - p.x, h.to[1] - p.y) <= FAR + 1e-6); });
test('whatever ends the haul, what hangs on the hook is yours', () => {
  const end = { anchor: g => { const p = g.sea.near(0, 0, 20).find(q => q.key === 'isle'); g.x = p.x + 0.3; g.y = p.y; g.anchor(); go(g, 3); }, switch: g => g.bringIn() };
  for (const [name, f] of Object.entries(end)) { const g = under(); g.throwHook(...g.lead(lay(g, 'timber', 6, 4))); go(g, 0.9); assert.equal(g.sail.haul.held.length, 1, name); const n = g.raft.count('timber'); f(g); assert.equal(g.raft.count('timber'), n + 1, name); }
});
test('things turn about the raft as it turns, and none lies inside it', () => {
  const g = under(), it = lay(g, 'float', 20, 0); g.furl(); const to = (g.sail.heading + 90) % 360; go(g, 6, { want: to }); assert.ok(it.off < -8, `ahead goes to the left when you turn right: ${it.off}`); assert.ok(Math.abs(it.x) < 14);
  const h = under(); for (let i = 0; i < 9; i++) lay(h, 'cord', 8 + i * 2, (i - 4) * 0.4); const [a, b, c, d] = h.raft.box(); for (let i = 0; i < 1200; i++) { h.step(1 / 60, {}); for (const q of h.sail.drift) { const [x, y] = h.castSpot(q); assert.ok(!(x > a && x < c && y > b && y < d), 'on the raft'); } }
});
test('a line of drift comes by on a crossing, with plenty in it', () => { const g = under(), n = g.sail.drift.length; g.driftLine(); assert.ok(g.sail.drift.length >= n + 9); assert.ok(g.sail.foam.length > 10); g.sail.line = 1; g.events.length = 0; go(g, 2); assert.ok(g.events.some(e => e.type === 'driftline')); });
test('two palm leaves make a cord, offered once you have one', () => { const g = makeRun(5, null, O).begin(); assert.ok(!g.plan('palmcord').ok); g.give('frond', 3); const n = g.have('cord'); assert.ok(g.build('palmcord')); assert.equal(g.have('cord'), n + 1); assert.equal(g.have('frond'), 1); assert.ok(!g.plan('palmcord').ok); });
test('without the switch the plain hook works as before', () => { const g = under(); g.casting = false; const it = lay(g, 'cord', 3, 1); assert.ok(!g.canCast()); assert.ok(g.hookAt(it)); go(g, 1); assert.equal(g.sail.hook, null); assert.ok(!g.sail.drift.includes(it)); });

for (const [w, h] of [[412, 915], [915, 412], [360, 640]]) test(`by touch at ${w} by ${h}: press, slide, let go, then pull`, async () => {
  const p = await phone(w, h, 'still&sea=5', { 'bight-core': JSON.stringify({ dev: { on: true } }) }), press = id => { const b = p.s.buttons.find(q => q.id === id); assert.ok(b, id); p.tap(b.x + b.w / 2, b.y + b.h / 2 - 8); p.run(0.1); }; press('play'); p.run(0.5); const { g } = p.s; assert.ok(g.casting, 'on in Dev mode');
  p.s.devs.tab = 'hook'; press('devs'); assert.ok(p.s.devs.open); const A = p.s.devs.area; p.tap(A.x + A.w / 2, A.y + A.h - 30); p.run(0.3); assert.ok(!p.s.devs.open); assert.equal(g.phase, 'sail'); assert.ok(g.under && g.sail.drift.length > 8);
  g.sail.drift = [{ kind: 'timber', n: 1, x: 2, off: -4, bob: 0 }]; g.sail.next = g.sail.line = 1e6; p.run(0.05); const b = p.s.buttons.find(q => q.id === 'cast'), x = b.x + b.w / 2, y = b.y + b.h / 2, n = g.raft.count('timber'); assert.ok(b.x + b.w <= w + 8 && b.y + b.h <= h + 14);
  p.tap(x, y); assert.ok(g.sail.haul, 'a tap throws at the nearest'); p.run(0.9); assert.equal(g.sail.haul.held.length, 1); p.down(3, x, y); p.run(4); p.up(3, x, y); assert.equal(g.raft.count('timber'), n + 1);
  p.down(4, x, y); p.run(0.1); p.move(4, x - 60, y - 20); p.run(0.1); const to = p.s.casting.finger.to; assert.ok(to); p.move(4, x - 90, y - 20); p.run(0.1); assert.notDeepEqual(p.s.casting.finger.to, to, 'the ring follows'); p.move(4, x, y); p.run(0.1); p.up(4, x, y); p.run(0.1); assert.equal(g.sail.haul ?? null, null, 'slid back, it is called off');
  p.down(4, x, y); p.run(0.1); p.move(4, x - 60, y - 20); p.run(0.1); p.up(4, x - 60, y - 20); assert.ok(g.sail.haul); p.run(12); assert.equal(g.sail.haul, null, 'it comes in by itself'); press('leave'); p.run(0.3); assert.ok(p.s.buttons.some(q => q.id === 'cast'), 'on your feet too');
  const all = p.s.buttons; for (const a of all) for (const q of all) if (a !== q && a.id === 'cast') assert.ok(a.x + a.w <= q.x + 8 || q.x + q.w <= a.x + 8 || a.y + a.h <= q.y + 8 || q.y + q.h <= a.y + 8, `${a.id} over ${q.id}`);
});
