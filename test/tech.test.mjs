import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, PATHS, FINDS, step, leadsTo, before } from '../src/tech.js';
import { THINGS } from '../src/things.js';
const planned = STEPS.filter(s => !s.start);

test('every step has its own place, a known path and words that say what it does and costs', () => {
  const spots = new Set(), ids = new Set(); for (const s of STEPS) { const k = `${s.path} ${s.row} ${s.col}`; assert.ok(!spots.has(k), k); spots.add(k); assert.ok(!ids.has(s.id), s.id); ids.add(s.id); assert.ok(PATHS.some(p => p.id === s.path)); assert.ok(s.does && s.cost, s.id); }
});
test('what comes first sits higher up, and nothing needs itself', () => { for (const s of STEPS) for (const n of s.needs) { assert.ok(step(n), `${s.id} needs ${n}`); assert.ok(step(n).row < s.row, `${n} above ${s.id}`); } for (const s of STEPS) assert.ok(!before(s.id).has(s.id)); });
test('learning takes more than one find, of more than one kind', () => { for (const s of planned) { assert.ok(Object.keys(s.study).length >= 2, s.id); assert.ok(Object.keys(s.build).length, s.id); } });
test('every find is known, and wanted by more than one step', () => { const uses = {}; for (const s of planned) for (const k of new Set([...Object.keys(s.study), ...Object.keys(s.build)])) { assert.ok(FINDS[k], `${k} in ${s.id}`); uses[k] = (uses[k] || 0) + 1; } for (const k of Object.keys(FINDS)) assert.ok(uses[k] >= 2 || THINGS[k]?.eat, `${k}: ${uses[k]}`); });
test('hunter skin is only asked for after something that can kill a hunter', () => { for (const s of planned) if (s.study.skin || s.build.skin) assert.ok(before(s.id).has('harpoon'), s.id); });
test('what is marked as working rests on something in the build, and says how to do it', () => {
  const now = STEPS.filter(s => s.now); assert.ok(now.length); for (const s of now) { assert.ok(s.how, s.id); assert.ok(s.start || (s.study && s.build), s.id); if (s.now !== true) assert.ok(THINGS[s.now], s.id); }
  assert.ok(THINGS.barrel.lift && THINGS.float.lift && THINGS.iron.keel && THINGS.fish.food); assert.equal(THINGS.copper.breath, 6);
});
test('nothing planned is a thing the build already does', () => { for (const s of STEPS) if (!s.now) assert.ok(!s.how, s.id); assert.ok(leadsTo('hearth').length >= 2); });
