// The button for a newer version.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeUpdate } from '../src/update.js';
const make = ({ next = null, fail = false, can = true } = {}) => {
  const did = [], heard = []; let state = 'installing'; const sw = next && { get state() { return state; }, addEventListener: (t, f) => heard.push(f) };
  const reg = { installing: null, waiting: null, update: async () => { did.push('asked'); if (fail) throw new Error('offline'); reg.installing = sw; } }, u = makeUpdate({ nav: { serviceWorker: { getRegistration: async () => reg } }, keep: () => { did.push('kept'); return can; }, again: () => did.push('again'), now: () => 1e9 });
  return { u, did, done: to => { state = to; heard.forEach(f => f()); } };
};
const rest = () => new Promise(r => setImmediate(r));
test('with nothing newer it says so, and leaves the game alone', async () => { const { u, did } = make(); await u.press(); assert.equal(u.state, 'newest'); assert.deepEqual(did, ['asked']); });
test('a newer one is fetched whole, the voyage is put away, and only then the game starts again', async () => { const { u, did, done } = make({ next: true }), go = u.press(); await rest(); assert.equal(u.state, 'loading'); assert.deepEqual(did, ['asked']); done('activated'); await go; assert.deepEqual(did, ['asked', 'kept', 'again']); });
test('by itself it only looks, and offers what it finds', async () => { const { u, did, done } = make({ next: true }), go = u.look(true); await rest(); assert.equal(u.state, ''); done('activated'); await go; assert.equal(u.state, 'ready'); assert.deepEqual(did, ['asked']); u.press(); assert.deepEqual(did, ['asked', 'kept', 'again']); });
test('without a signal, or with half a release, nothing changes', async () => { const a = make({ fail: true }); await a.u.press(); assert.equal(a.u.state, 'offline'); const b = make({ next: true }), go = b.u.press(); await rest(); b.done('redundant'); await go; assert.equal(b.u.state, 'offline'); assert.ok(!b.did.includes('again')); });
test('in the middle of a dive it waits', () => { const { u, did } = make({ can: false }); u.came(); assert.equal(u.press(), false); assert.deepEqual(did, ['kept']); assert.equal(u.state, 'ready'); });
