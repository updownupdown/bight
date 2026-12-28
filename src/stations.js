// What stands on deck and does work: the hearth, the steam still, and what catches rain and sun. Only the rules; stationview.js is the menu you get when you tap one.
// Each works by itself. A rain catcher and a sun still keep their water in jugs of their own (it.jugs) until you take or drink it.
import { THINGS } from './things.js';
export const TANKS = { rain: { jugs: 4, hours: 6.5, when: g => g.rain > 0.3 }, solar: { jugs: 2, hours: 12.4, when: g => g.isDay() && g.rain < 0.3 } }, RAW = ['fish', 'mussels'];
const HOURS = { cook: 0.5, boil: 1 };

/** say, takes(hours), weigh and own come from the run. */
export function hangStations(g, { say, takes, weigh, own }) {
  const inBag = kind => g.bag.filter(q => q.kind === kind).length, inBox = (b, kind) => b.goods.reduce((n, q) => n + (q.kind === kind ? q.n : 0), 0);
  /** Where some kinds lie, the bag first and then the chests, nearest to a place first: [{ kind, from: 'bag' or a chest or null for the deck, n }]. */
  g.where = (kinds, at = g.raft.person) => {
    const out = [], boxes = g.raft.boxes(); if (at) boxes.sort((a, b) => Math.hypot(a.x - at.x, (a.y || 0) - (at.y || 0)) - Math.hypot(b.x - at.x, (b.y || 0) - (at.y || 0)));
    for (const kind of kinds) if (inBag(kind)) out.push({ kind, from: 'bag', n: inBag(kind) }); for (const b of boxes) for (const kind of kinds) if (inBox(b, kind)) out.push({ kind, from: b, n: inBox(b, kind) }); for (const kind of kinds) { const n = g.raft.deck.reduce((m, a) => m + (a.kind === kind && !a.goods && !THINGS[kind].stays ? a.n || 1 : 0), 0); if (n) out.push({ kind, from: null, n }); } return out;
  };
  /** Takes one of a kind from a place. */
  const pull = (kind, from) => { if (from === 'bag') { const i = g.bag.findLastIndex(q => q.kind === kind); if (i < 0) return false; g.bag.splice(i, 1); weigh(); return true; } return from ? g.raft.unpack(kind, from) : g.raft.use(kind); };
  /** Puts what was made next to what it was made from, or wherever there is room. */
  const lay = (kind, to) => { if (to === 'bag' && g.canBag(kind)) { g.give(kind, 1, 'bag'); return; } if (to && to !== 'bag' && g.raft.pack(kind, to)) return; g.raft.stow({ kind, n: 1, x: 0, y: 0 }); };
  const work = (n, hours, at, one) => { let k = 0; while (k < n) { const wood = g.where(['timber'], at)[0]; if (!wood) { if (!k) say('nowood'); break; } if (!one(() => pull('timber', wood.from))) break; k++; } if (k) { takes(hours * k); if (at?.kind) at.busy = 1.6; g.raft.settle(); } return k; };
  /** Cooks up to n of a raw kind, each over a piece of timber. from: where it lies; left out, the nearest. Says how many. */
  g.cook = (kind, from, n = 1, at = null) => { if (!own('hearth') || !RAW.includes(kind) || g.phase !== 'deck') return false; if (from === undefined) from = g.where([kind], at)[0]?.from; if (from === undefined) return false; const k = work(n, HOURS.cook, at, burn => { if (!(from === 'bag' ? inBag(kind) : from ? inBox(from, kind) : g.raft.count(kind)) || !burn()) return false; pull(kind, from); lay('meal', from); return true; }); if (k) say('cooked', { n: k }); return k || false; };
  /** Boils seawater for n jugs, each over a piece of timber. */
  g.boil = (n = 1, at = null) => { if (!own('boil') || g.phase !== 'deck') return false; const k = work(n, HOURS.boil, at, burn => { if (!burn()) return false; lay('water', g.canBag('water') ? 'bag' : null); return true; }); if (k) say('boiled', { n: k }); return k || false; };

  // ---- water that comes by itself
  const tanks = () => g.raft.deck.filter(it => TANKS[it.kind]);
  /** Lets so many hours of weather into every catcher and still. */
  g.brew = dt => { for (const it of tanks()) { const T = TANKS[it.kind]; if (!T.when(g)) continue; const was = it.jugs || 0; it.jugs = Math.min(T.jugs, was + dt / T.hours); if (Math.floor(it.jugs) > Math.floor(was)) say('caught', { n: 1, it }); } };
  /** A burst of rain: so many jugs into each rain catcher. */
  g.pour = n => { let k = 0; for (const it of tanks()) if (it.kind === 'rain') { const was = Math.floor(it.jugs || 0); it.jugs = Math.min(TANKS.rain.jugs, (it.jugs || 0) + n); k += Math.floor(it.jugs) - was; } if (k) say('caught', { n: k }); return k; };
  /** Full jugs that stand in catchers and stills. */
  g.tapped = () => tanks().reduce((n, it) => n + Math.floor(it.jugs || 0), 0);
  /** Takes up to n jugs out of one, into the bag or else a chest. Says how many. */
  g.draw = (it, n = 9) => { let k = 0; while (k < n && (it.jugs || 0) >= 1) { if (g.canBag('water')) g.give('water', 1, 'bag'); else if (!g.raft.pack('water')) break; it.jugs--; k++; } if (k) say('fill', { it: { kind: 'water' }, n: k }); else say('no', { why: 'room' }); return k; };
  /** Drinks a jug straight out of one, or out of whichever has one. */
  g.sip = (it = tanks().find(q => q.jugs >= 1)) => { if (!it || !(it.jugs >= 1) || !g.canDrink()) return false; it.jugs--; g.drank(); say('drank'); return true; };
}
