import test from 'node:test';
import assert from 'node:assert/strict';
import { portrait, solid } from '../src/iso/portrait.js';
import { THINGS } from '../src/things.js';
import { STEPS } from '../src/tech.js';
import { iconOf } from '../src/treeview.js';
const canvas = (width, height) => { const q = { width, height, getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: i => { q.data = i.data; } }) }; return q; };
test('everything you can carry, build or learn has a solid model for its picture', () => { for (const k of [...Object.keys(THINGS), ...STEPS.map(s => iconOf(s.id))]) assert.ok(solid(k)?.m.n > 20, k); });
test('a picture fills its place and is clear around', () => { for (const k of ['timber', 'spear', 'sail2', 'hearth']) { const d = portrait(k, 32, canvas).data; let full = 0; for (let i = 3; i < d.length; i += 4) full += d[i] > 128; assert.ok(full > 60 && full < 1000, `${k} ${full}`); assert.equal(d[3], 0); } });
