import test from 'node:test';
import assert from 'node:assert/strict';
import { TRAITS, traitFor } from '../src/places.js';
import { makeSite, thing } from '../src/site.js';
import { makeDive } from '../src/dive.js';
import { makeSea, squallAt, RING } from '../src/sea.js';
import { makeRun } from '../src/run.js';
import { THINGS } from '../src/things.js';
const still = { x: 0, y: 0, act: false, tap: false }, step = (d, ask, n = 1) => { for (let i = 0; i < n && !d.done; i++) d.step(1 / 60, { ...still, ...ask }); };
const calm = o => { const site = makeSite(5, 2, 'wreck', 'steamer'); site.things = []; site.fish = []; site.jellies = []; site.hunters = []; site.flow = null; const d = makeDive(site, { stone: false, ...o }); d.x = 0; d.y = 8; return d; };

test('no two kinds of place give the same, and far ones hold what near ones never do', () => {
  const gives = new Set(); for (const t of Object.values(TRAITS)) { const k = JSON.stringify([t.lay, t.stock, t.give]); assert.ok(!gives.has(k)); gives.add(k); assert.ok(t.name && t.says); for (const q of [...t.lay, ...(t.stock || []), ...Object.keys(t.give || {})]) assert.ok(THINGS[q], q); }
  for (let q = 0; q < 1; q += 0.05) for (const kind of ['island', 'shoal', 'wreck', 'town']) assert.equal(TRAITS[traitFor(kind, 0, q)].from, 0); assert.ok(TRAITS.chapel.stock.includes('pewter') && TRAITS.chapel.from >= 2);
});
test('a chest stays shut without a bar, says so, and spills what it holds with one', () => {
  for (const bar of [false, true]) { const d = calm({ bar }); d.site.things.push(thing('chest', 0.6, 8, { holds: ['pewter', 'float'] })); step(d, {}, 2); step(d, { tap: true }); step(d, { hold: true }, 160); step(d, {}, 10); const kinds = d.site.things.map(t => t.kind); if (bar) { assert.ok(kinds.includes('pewter') && !kinds.includes('chest')); } else { assert.ok(kinds.includes('chest')); assert.ok(d.events.some(e => e.type === 'locked')); } assert.ok(!d.held.some(h => h.kind === 'chest')); }
});
test('the barrel gives breath back until it is empty, and with a hose it never is', () => { const d = calm({ bell: 30 }); d.x = d.bell.x; d.y = d.bell.y; d.air = 10; step(d, {}, 120); assert.ok(d.air > 30); assert.ok(d.bell.air < 30); d.air = 5; d.bell.air = 0; const was = d.air; step(d, {}, 30); assert.ok(d.air < was); const h = calm({ bell: Infinity }); h.x = 0; h.y = h.bell.y; h.air = 5; step(h, {}, 200); assert.ok(h.air > h.breath * 0.9 && h.bell.air === Infinity); });
test('a harpoon kills one hunter a dive and leaves skin, and a spear only drives it off', () => { for (const harpoon of [false, true]) { const d = calm({ spear: true, harpoon }); d.site.hunters.push({ x: 2, y: 8, vx: 0, vy: 0, homeX: 2, homeY: 8, turn: 0, mood: 1, full: 0 }); step(d, {}); step(d, { tap: true }); assert.equal(d.site.hunters.length, harpoon ? 0 : 1); assert.equal(d.site.things.some(t => t.kind === 'skin'), harpoon); assert.equal(d.harpoon, false); } });
test('the sea is rougher far out: more wind, and squalls that come and go', () => {
  const g = makeRun(4), f = (x, y) => g.windOver(x, y).force; let near = 0, far = 0; for (let i = 0; i < 40; i++) { near += f(i * 0.2, 0); far += f(100 + i * 0.2, 0); } assert.ok(far > near * 1.1);
  const sea = makeSea(4), hit = r => { let n = 0; for (let d = 3; d < 60; d++) for (let h = 7; h < 18; h++) if (squallAt(sea.day(d), r, 0, h, 0) > 0) n++; return n; }; assert.ok(hit(RING * 8) > hit(0)); let first = 0; for (let h = 7; h < 18; h++) first += squallAt(sea.day(1), 0, 0, h, 0); assert.equal(first, 0);
});
test('a night in open water carries you off and costs breath; at a good anchorage it does not', () => { const g = makeRun(4), p = g.sea.near(0, 0, 20).find(q => q.key === 'isle'); assert.equal(g.place, null); const at = [g.x, g.y]; g.sleep(); assert.ok(g.rough && Math.hypot(g.x - at[0], g.y - at[1]) > 0.8); g.x = p.x - 1.02; g.y = p.y; g.look = 90; g.phase = 'sail'; g.sail = { x: g.x, y: g.y, heading: 0, trim: 0 }; g.anchor(); assert.equal(g.place.key, 'isle'); g.sleep(); assert.equal(g.rough, false); assert.ok(g.canLand() || g.ashore().includes('water')); });
test('a locked chest and a dead hunter are remembered', () => { const g = makeRun(4), p = g.sea.near(0, 0, 9).find(q => q.key === 'first'); g.phase = 'sail'; g.sail = { x: p.x, y: p.y, heading: 0, trim: 0 }; g.anchor(); g.site.hunters.length = 0; const had = g.site.things.find(t => t.kind === 'chest'); assert.ok(had.holds.length); const b = makeRun(4, JSON.parse(JSON.stringify(g.save()))); assert.equal(b.site.hunters.length, 0); assert.deepEqual(b.site.things.find(t => t.kind === 'chest').holds, had.holds); });
