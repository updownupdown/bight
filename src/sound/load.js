// Fetches the packs of recordings and has the browser unpack them. Each pack is one file with many takes in it; takes.js says where each lies.
// They are unpacked no finer than they need: a phone gives back little above 12 kHz, and it takes a third less room or better.
import { PACKS, TAKES } from './takes.js';

export function makeLoader({ fetch: get = u => fetch(u).then(r => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }), unpack } = {}) {
  const got = new Map(), busy = new Map(), later = new Map(), l = { failed: [] };
  unpack ||= (bytes, rate) => { const C = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext, c = new C(1, 1, rate); return new Promise((ok, no) => { const p = c.decodeAudioData(bytes, ok, no); p?.catch?.(no); }); };
  l.has = p => got.get(p) || null;
  /** A promise of the pack, or of null if it can't be had. It is fetched once; after a failure it waits a while, longer each time, before it tries again. */
  l.want = p => { if (got.has(p)) return Promise.resolve(got.get(p)); const w = later.get(p); if (w && Date.now() < w.at) return Promise.resolve(null); if (!busy.has(p)) busy.set(p, get(new URL(`./packs/${p}.ogg?${PACKS[p].sum}`, import.meta.url)).then(b => unpack(b, PACKS[p].rate)).then(b => { got.set(p, b); later.delete(p); return b; }).catch(e => { const n = (w?.n || 0) + 1; later.set(p, { n, at: Date.now() + 2000 * 2 ** Math.min(n, 6) }); if (l.failed.length < 9) l.failed.push(`${p}: ${e?.message || e}`); return null; }).finally(() => busy.delete(p))); return busy.get(p); };
  /** Lets go of a pack that is not needed for now. */
  l.drop = p => got.delete(p); l.size = () => [...got.values()].reduce((s, b) => s + (b.length || 0) * (b.numberOfChannels || 1) * 4, 0); l.packs = () => [...got.keys()];
  /** One take: { buffer, at, s }, or null while its pack is on its way. */
  l.take = (name, i) => { const t = TAKES[name], b = t && got.get(t.pack); if (!b) { if (t) l.want(t.pack); return null; } const [at, s] = t.at[i % t.at.length]; return { buffer: b, at, s }; };
  return l;
}
