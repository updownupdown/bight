import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCamera } from '../src/iso/camera.js';
import { DECK, deckMesh, hullField, SEA } from '../src/iso/deckmesh.js';
import { makeMesh } from '../src/iso/mesh.js';
import { shape, shoreField, shoreMesh } from '../src/iso/land.js';
import { MODELS } from '../src/iso/models.js';
import { makeBody, person } from '../src/iso/person.js';
import { FOOT } from '../src/deck.js';

const camera = (s = 44) => { const k = makeCamera(); k.x = 1; k.y = -2; k.z = 0.6; k.s = s; return k.aim(); };
const sound = m => { const d = m.bytes(), f = new Float32Array(d.buffer, 0, d.length / 4 | 0); for (let i = 0; i < m.n; i++) for (let q = 0; q < 3; q++) assert.ok(Math.abs(f[i * 9 + q]) < 200, 'a corner far outside'); return m.n; };

test('a place on the glass leads back to the same place on deck', () => { const k = camera(); for (const [x, y] of [[0, 0], [3.2, -4.1], [-2, 5]]) { const [px, py] = k.place(x, y, DECK), [a, b] = k.floorAt(px, py, DECK); assert.ok(Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6); } });
test('a push up goes away from you, and nearer things have the greater number', () => { const k = camera(), [x, y] = k.way(0, -1); assert.ok(x < 0 && y < 0); assert.ok(k.near(2, 2) > k.near(0, 0)); });
test('a thumb finds the square it means, and none from far away', () => { const k = camera(30), list = [[0, 0], [1, 0], [0, 1]]; for (const q of list) { const [x, y] = k.place(q[0] + 0.5, q[1] + 0.5, DECK); assert.deepEqual(k.pick(x + 5, y - 5, list, DECK), q); } assert.equal(k.pick(-300, -300, list, DECK), null); });
test('a box that is fitted stays on the glass', () => { const k = camera(); const box = [-6, -7, 6, 7]; k.x = k.y = 0; k.z = DECK; k.s = k.fit(box, 400, 700, 2.6); k.cx = 200; k.cy = 350; k.aim(); for (const [x, y] of [[-6, -7], [6, -7], [-6, 7], [6, 7]]) { const [px] = k.place(x, y, DECK); assert.ok(px >= -1 && px <= 401); } });
test('the deck, everything that can stand on it, and you, are whole shapes', () => {
  const tiles = new Set(['0,0', '1,0', '0,1']); assert.ok(sound(deckMesh(makeMesh(64), tiles)) > 500); const field = hullField(tiles); assert.equal(field.bytes.length, field.N ** 2);
  for (const [kind, M] of Object.entries(MODELS)) { const m = makeMesh(64); m.lights = []; M.still?.(m, {}); M.tall?.(m, {}); M.alive?.(m, 1.5, { night: 1, wind: [1, 0], blow: 1, open: 1, work: 1, n: 3 }); assert.ok(sound(m) > 20, kind); }
  for (const doing of [null, 'work', 'cook', 'carry', 'sit', 'sleep', 'fish', 'jump', 'climb']) { const m = makeMesh(64), b = makeBody(); for (let i = 0; i < 5; i++) { m.clear(); person(m, { x: 0, y: 0, face: 1, speed: 1, doing }, b, i / 10, 0.1, {}); } assert.ok(sound(m) > 500, String(doing)); }
});
test('everything the rules put on deck has a shape', () => { const NAME = { box: 'chest', pile: 'crate' }; for (const kind of Object.keys(FOOT)) assert.ok(MODELS[NAME[kind] || kind], kind); });
test('an island never reaches the raft', () => { for (const trait of ['green', 'rocky', 'clay', 'sandy']) for (let seed = 1; seed < 12; seed++) { const I = shape(trait, seed * 131, -2); for (let y = -30; y < 30; y += 0.5) assert.ok(I.height(-3.2, y) < SEA, `${trait} ${seed} ${y}`); assert.ok(I.height(I.cx, I.cy) > 1); } const m = makeMesh(64), I = shoreMesh(m, 'green', 5, -2); assert.ok(sound(m) > 5000); assert.equal(shoreField(I).bytes.length, 128 * 128); });
