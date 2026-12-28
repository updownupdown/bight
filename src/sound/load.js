// Fetches the packs of recordings and has the browser unpack them. Each pack is one file with many takes in it; takes.js says where each lies.
// They are unpacked at 32 kHz: a phone gives back nothing above that, and it takes a third less room.
import { PACKS, TAKES } from './takes.js';
export const RATE = 32000;

export function makeLoader({ fetch: get = u => fetch(u).then(r => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }), unpack } = {}) {
  const got = new Map(), busy = new Map(), l = { failed: [] };
  unpack ||= bytes => { const C = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext, c = new C(1, 1, RATE); return new Promise((ok, no) => { const p = c.decodeAudioData(bytes, ok, no); p?.catch?.(no); }); };
  /** The pack if it is here. If not, it is on its way: ask again later, or wait for the promise of `want`. */
  l.has = p => got.get(p) || null;
  l.want = p => { if (got.has(p)) return Promise.resolve(got.get(p)); if (!busy.has(p)) busy.set(p, get(new URL(`./packs/${p}.ogg?${PACKS[p].sum}`, import.meta.url)).then(unpack).then(b => { got.set(p, b); return b; }).catch(e => { l.failed.push(`${p}: ${e?.message || e}`); return null; }).finally(() => busy.delete(p))); return busy.get(p); };
  /** Forgets a pack that has not been heard for a while. */
  l.drop = p => got.delete(p); l.size = () => [...got.values()].reduce((s, b) => s + b.length * b.numberOfChannels * 4, 0); l.packs = () => [...got.keys()];
  /** One take: { buffer, at, s }, or null while its pack is on its way. */
  l.take = (name, i) => { const t = TAKES[name], b = t && got.get(t.pack); if (!b) { if (t) l.want(t.pack); return null; } const [at, s] = t.at[i % t.at.length]; return { buffer: b, at, s }; };
  return l;
}
