// What lies aboard, whichever way the raft is drawn: the chests, their places and names, and what lies loose beside them.
// The raft gives it r.deck and r.under, r.size(it) for a bundle that grew, and r.settle() for when something came or went.
import { THINGS } from './things.js';

export function makeStore(r) {
  // ---- the chests. They count as one store: each kind is packed in bundles, and a bundle takes a place.
  /** How many places a chest has: a big one twice as many, and an old one with racks keeps those. */
  r.placesOf = b => (b.big ? r.places * 2 : r.places) + (b.more || 0);
  r.boxes = () => r.deck.filter(a => a.kind === 'box').sort((a, b) => (a.no || 0) - (b.no || 0));
  r.room4 = () => (r.roomy ? Infinity : r.boxes().reduce((n, b) => n + r.placesOf(b), 0)); r.used = () => r.boxes().reduce((n, b) => n + b.goods.length, 0);
  /** Packs one of a kind into a chest: into this one if given, or else where more of the same lies, or into the first with a free place. Says whether it fitted. */
  r.pack = (kind, into = null) => pack(kind, into) && (r.settle(), true);
  const pack = (kind, into = null) => {
    const most = THINGS[kind].bulk || 1, all = into ? [into] : r.boxes(); for (const b of all) { const q = b.goods.find(q => q.kind === kind && q.n < most); if (q) { q.n++; return true; } }
    const b = all.find(b => b.goods.length < r.placesOf(b) || r.roomy); if (!b) return false; b.goods.push({ kind, n: 1 }); return true;
  };
  /** Whether one more of a kind goes into a certain chest. */
  r.fits4 = (kind, b) => r.roomy || b.goods.length < r.placesOf(b) || b.goods.some(q => q.kind === kind && q.n < (THINGS[kind].bulk || 1));
  /** Takes one of a kind out of a certain chest, from the pile that was picked if there is one. */
  r.unpack = (kind, from, pile = null) => { const q = pile?.n > 0 && from.goods.includes(pile) ? pile : from.goods.findLast(q => q.kind === kind); if (!q) return false; if (!--q.n) from.goods.splice(from.goods.indexOf(q), 1); return true; };
  /** Half of a pile goes to a place of its own in the same chest. */
  r.split = (b, pile) => { if (!b.goods.includes(pile) || pile.n < 2 || !(b.goods.length < r.placesOf(b) || r.roomy)) return false; const n = Math.floor(pile.n / 2); pile.n -= n; b.goods.push({ kind: pile.kind, n }); r.settle(); return true; };
  /** One pile onto another of its kind, as far as it goes. */
  r.merge = (b, from, to) => { const n = Math.min(from.n, (THINGS[to.kind].bulk || 1) - to.n); if (from === to || from.kind !== to.kind || n < 1) return 0; to.n += n; from.n -= n; if (!from.n) b.goods.splice(b.goods.indexOf(from), 1); r.settle(); return n; };
  /** Every chest has a name of its own: yours, or a number. */
  r.christen = () => { for (const b of r.boxes()) if (!b.name) { let n = 1; while (r.boxes().some(o => o.name === `Chest ${n}`)) n++; b.name = `Chest ${n}`; } };
  /** Everything put away or lying loose, one entry for each kind: { kind, n, loose }. */
  r.stores = () => { const m = new Map(), add = (k, n, loose) => { const q = m.get(k) || { kind: k, n: 0, loose: 0 }; q.n += n; if (loose) q.loose += n; m.set(k, q); }; for (const a of r.deck) if (a.goods) a.goods.forEach(q => add(q.kind, q.n)); else if (!THINGS[a.kind].stays) add(a.kind, a.n || 1, true); return [...m.values()]; };
  /** Loose things go into the chests as far as there is room. Says how many are left lying about. */
  r.tidy = () => { let left = 0; for (const a of [...r.deck]) { if (a.goods || THINGS[a.kind].stays) continue; a.n ||= 1; while (a.n > 0 && pack(a.kind)) a.n--; if (a.n > 0) { r.size(a); left += a.n; } else r.deck.splice(r.deck.indexOf(a), 1); } r.settle(); return left; };
  r.count = kind => r.deck.reduce((n, a) => n + (a.kind === kind ? a.n || 1 : 0) + (a.goods ? a.goods.reduce((m, q) => m + (q.kind === kind ? q.n : 0), 0) : 0), 0);
  /** Uses up n of a kind. Says whether there was enough. */
  r.use = (kind, n = 1) => { if (r.count(kind) < n) return false; for (const a of [...r.deck].reverse()) { if (a.kind !== kind || !n) continue; const q = Math.min(n, a.n || 1); n -= q; if (q >= (a.n || 1)) r.deck.splice(r.deck.indexOf(a), 1); else { a.n -= q; r.size(a); } } for (const b of r.boxes().reverse()) for (const q of [...b.goods].reverse()) { if (q.kind !== kind || !n) continue; const m = Math.min(n, q.n); n -= m; q.n -= m; if (!q.n) b.goods.splice(b.goods.indexOf(q), 1); } r.settle(); return true; };
  r.one = it => { if ((it.n || 1) < 2) return null; it.n--; r.size(it); r.settle(); return { ...it, n: 1 }; };
  r.take = it => { for (const l of [r.deck, r.under]) { const i = l.indexOf(it); if (i >= 0) l.splice(i, 1); } r.settle(); };
  r.food = () => r.stores().reduce((n, a) => n + (THINGS[a.kind].food ? a.n : 0), 0);
  r.pots = () => r.count('copper');
  return r;
}
