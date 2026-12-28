// What makes one place unlike the next: what it gives, and what it risks. Plain data.
//
// from:  how far out it begins to turn up (in steps of RING miles from where you set out).   odds: how common it is there.
// give:  on an island, how many errands each thing is good for.   lay: what lies about below.   stock: what the rooms of what stands there hold.
// chest: locked chests.   deep: how much deeper than its neighbours.   hunt, sting: more hunters, more jellies.
// rare:  found on purpose, not by chance: it lies here and there among the rest, and gives itself away with a sign of its own (see sea.js).
// sign:  'rust' a stain that runs downwind, 'gulls' that circle at midday, 'bell' heard from dusk to dawn, 'shimmer' seen by night.   glow: more glowing things.
// bad:   the anchor holds poorly, so a night there is a rough one when it blows.
const n = (o) => Object.entries(o).flatMap(([k, v]) => Array(v).fill(k));
export const TRAITS = {
  green:    { kind: 'island', name: 'Green island', from: 0, odds: 3, give: { water: 9, timber: 2, rock: 2, clay: 2, sand: 1 }, lay: n({ cord: 1, rock: 2, sand: 1, mussels: 1, clay: 1 }), says: 'Trees, and so water.' },
  rocky:    { kind: 'island', name: 'Bare rock', from: 0, odds: 2, give: { rock: 4, sand: 0 }, lay: n({ cord: 1, rock: 3, mussels: 4, bone: 1 }), bad: true, says: 'Bare rock. No water, and the anchor drags.' },
  clay:     { kind: 'island', name: 'Clay banks', from: 0, odds: 2, give: { water: 9, clay: 4, sand: 1 }, lay: n({ clay: 4, mussels: 1 }), says: 'Red banks of clay.' },
  sandy:    { kind: 'island', name: 'Sand island', from: 0, odds: 2, give: { sand: 4, timber: 1, float: 1 }, lay: n({ cord: 1, sand: 3, float: 2, plastic: 2 }), says: 'Sand, and what the sea throws up on it. No water.' },
  mussel:   { kind: 'shoal', name: 'Mussel beds', from: 0, odds: 2, lay: n({ cord: 2, mussels: 6, rock: 1, sand: 1 }), says: 'Dark beds of mussels.' },
  flats:    { kind: 'shoal', name: 'Clay flats', from: 0, odds: 2, lay: n({ cord: 2, clay: 3, sand: 3, mussels: 1, bone: 1 }), says: 'Pale flats, easy to work.' },
  reef:     { kind: 'shoal', name: 'Reef', from: 1, odds: 2, lay: n({ cord: 2, bone: 3, float: 2, mussels: 2 }), sting: 6, says: 'A reef, thick with stinging things.' },
  coaster:  { kind: 'wreck', name: 'Coaster', from: 0, odds: 3, lay: n({ cloth: 2, cord: 2, rock: 1 }), stock: ['barrel', 'iron', 'copper', 'iron'], chest: 1, says: 'A small coaster, on its keel.' },
  fishing:  { kind: 'wreck', name: 'Fishing boat', from: 0, odds: 2, deep: 0.85, lay: n({ cord: 5, float: 3, cloth: 2 }), stock: ['float', 'barrel', 'cord', 'iron'], says: 'A fishing boat, wrapped in its own nets.' },
  steamer:  { kind: 'wreck', name: 'Steamer', from: 1, odds: 3, rare: true, sign: 'rust', deep: 1.18, hunt: 1, lay: n({ iron: 3, cloth: 1 }), stock: ['copper', 'iron', 'copper', 'pewter'], chest: 2, says: 'A steamer, deep, and bleeding rust. Something lives in it.' },
  houses:   { kind: 'town', name: 'Drowned houses', from: 0, odds: 3, lay: n({ cord: 2, cloth: 3, float: 3, clay: 1 }), stock: ['float', 'copper', 'barrel', 'cloth'], says: 'Roofs, under the water.' },
  workshop: { kind: 'town', name: 'Workshop', from: 0, odds: 2, rare: true, sign: 'gulls', lay: n({ iron: 2, timber: 2, cord: 1 }), stock: ['iron', 'copper', 'iron', 'copper'], chest: 1, says: 'A long roof, and a chimney where gulls rest.' },
  chapel:   { kind: 'town', name: 'Chapel', from: 1, odds: 3, rare: true, sign: 'bell', deep: 1.1, hunt: 1, lay: n({ cord: 1, cloth: 2, bone: 2 }), stock: ['pewter', 'copper', 'pewter', 'float'], chest: 1, says: 'A tower, and the swell still rings its bell. Something circles it.' },
  garden:   { kind: 'shoal', name: 'Glow garden', from: 1, odds: 2, rare: true, sign: 'shimmer', glow: 16, sting: 4, lay: n({ cord: 1, bone: 2, mussels: 3, float: 2, copper: 1 }), says: 'Everything down there glows.' },
};
/** Rare creatures that live at a few ordinary places (life.js puts them there), and what gives each away from above.
 *  at: the kinds of place where they can be, from: how far out they begin, sign: 'divers' birds that drop into the water by day, 'shade' a long shadow under the surface when the sun is high, 'cold' a pale light deep down at night, which goes out as you come near. */
export const GUESTS = {
  run:       { name: 'Needle run', at: ['shoal', 'wreck', 'town'], from: 0, sign: 'divers' },
  oldglider: { name: 'Old glider', at: ['shoal', 'wreck', 'town'], from: 1, sign: 'shade' },
  pale:      { name: 'Pale hunter', at: ['wreck', 'town'], from: 1, sign: 'cold' },
};
/** Who lives there: mostly nobody. q: a number from 0 to 1. */
export function guestFor(kind, trait, out, q) {
  const all = Object.keys(GUESTS).filter(id => GUESTS[id].at.includes(kind) && GUESTS[id].from <= out), odds = 0.105; return TRAITS[trait].rare || !all.length || q >= odds ? null : all[Math.floor(q / odds * all.length)];
}
/** Every sign of something rare: what it stands for. */
export const RARE = Object.fromEntries([...Object.values(TRAITS).filter(t => t.rare), ...Object.values(GUESTS)].map(t => [t.sign, t.name]));
/** Picks what a place is, by how far out it lies and a number from 0 to 1. */
export function traitFor(kind, out, q) {
  const list = Object.entries(TRAITS).filter(([, t]) => t.kind === kind && !t.rare && t.from <= out), sum = list.reduce((s, [, t]) => s + t.odds, 0); q *= sum;
  for (const [id, t] of list) { if (q < t.odds) return id; q -= t.odds; } return list.at(-1)[0];
}
/** The same for the rare ones, of whatever kind they are. */
export function rareFor(out, q) {
  const list = Object.entries(TRAITS).filter(([, t]) => t.rare && t.from <= out); q *= list.reduce((s, [, t]) => s + t.odds, 0); for (const [id, t] of list) { if (q < t.odds) return id; q -= t.odds; } return list.at(-1)[0];
}
/** What a locked chest holds. Better further out. */
export const chestOf = (out, r) => (out < 2 ? r.pick([['copper', 'float', 'cloth'], ['float', 'float', 'cord'], ['pewter', 'cloth', 'float']]) : r.pick([['pewter', 'copper', 'float'], ['pewter', 'pewter', 'cloth'], ['copper', 'copper', 'pewter']]));
