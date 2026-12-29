// Everything that can be hauled up. Weight is the one number that matters, and
// it differs in and out of the water: a barrel is a load on deck and a lift below it.
//
// wet:  pull in the water. Above 0 it sinks and drags you down, below 0 it lifts you.
// dry:  weight on the deck.
// lift: what it adds when lashed under the raft.  keel: how much it steadies the raft there.
// bulk: how many go in one bundle on deck.   eat: how much of a day's food it is.
// pin:  seconds of work to free it.  w, h: size on deck, in metres.
export const THINGS = {
  stone:   { name: 'Weight stone',   wet: 11,   dry: 0,   w: 0.7, h: 0.5 },
  timber:  { name: 'Timber',  wet: -1,   dry: 0.9, w: 1.9, h: 0.3, lift: 1.8, pin: 0.5, bulk: 6 },
  float:   { name: 'Glass float', wet: -1.6, dry: 0.3, w: 0.6, h: 0.6, lift: 2.2, pin: 0.4, bulk: 4 },
  barrel:  { name: 'Barrel',  wet: -3,   dry: 1.2, w: 0.9, h: 1.0, lift: 4.5, pin: 0.9 },
  iron:    { name: 'Iron',    wet: 3,    dry: 3,   w: 1.1, h: 0.5, keel: 14, pin: 0.9, bulk: 3 },
  copper:  { name: 'Copper pot', wet: 1.7, dry: 1.7, w: 0.8, h: 0.7, breath: 6, bulk: 3 },
  mussels: { name: 'Mussels', wet: 0.7,  dry: 0.6, w: 0.7, h: 0.4, food: 1, eat: 1, bulk: 4, pin: 0.7 },
  fish:    { name: 'Fish',    wet: 0.2,  dry: 0.5, w: 0.8, h: 0.3, food: 1, eat: 1, bulk: 4 },
  meal:    { name: 'Cooked food', wet: 0.3, dry: 0.4, w: 0.7, h: 0.35, food: 1, eat: 2, bulk: 4 },
  water:   { name: 'Water',   wet: 0.2,  dry: 0.8, w: 0.5, h: 0.6, bulk: 4 },
  // Low things, adrift: light, and good for little on their own.
  plastic: { name: 'Plastic', wet: -0.4, dry: 0.15, w: 0.6, h: 0.35, bulk: 8 },
  cord:    { name: 'Cord',    wet: 0.1,  dry: 0.15, w: 0.6, h: 0.3, bulk: 8 },
  cloth:   { name: 'Cloth',   wet: 0.2,  dry: 0.2, w: 0.7, h: 0.25, pin: 0.4, bulk: 6 },
  frond:   { name: 'Palm leaf', wet: -0.1, dry: 0.2, w: 1.1, h: 0.25, bulk: 8 },
  // From the sea bed and from islands: heavy.
  clay:    { name: 'Clay',    wet: 0.9,  dry: 0.8, w: 0.6, h: 0.35, pin: 0.5, bulk: 5 },
  sand:    { name: 'Sand',    wet: 0.9,  dry: 0.8, w: 0.6, h: 0.35, bulk: 5 },
  rock:    { name: 'Rock',    wet: 1.6,  dry: 1.1, w: 0.7, h: 0.45, bulk: 5 },
  // From further out.
  pewter:  { name: 'Pewter',  wet: 1.5,  dry: 1.2, w: 0.6, h: 0.45, pin: 0.4, bulk: 4 },
  bone:    { name: 'Bone',    wet: 0.4,  dry: 0.4, w: 0.8, h: 0.3, pin: 0.3, bulk: 5 },
  skin:    { name: 'Hunter skin', wet: 0.4, dry: 0.6, w: 0.9, h: 0.3, bulk: 4 },
  // What you wear or hold. Made once, and never lost: it can't be dropped, and stays with you when the rest sinks.
  spear:   { name: 'Stone spear', wet: 0, dry: 0.3, w: 1.6, h: 0.3, gear: 'hand' },
  harpoon: { name: 'Harpoon', wet: 0, dry: 0.4, w: 1.7, h: 0.3, gear: 'hand' },
  fork:    { name: 'Fork', wet: 0, dry: 0.4, w: 1.6, h: 0.4, gear: 'hand' },
  airgun:  { name: 'Air gun', wet: 0, dry: 0.6, w: 1.5, h: 0.4, gear: 'hand' },
  bar:     { name: 'Iron bar', wet: 0, dry: 0.6, w: 1.2, h: 0.3, gear: 'hand' },
  goggles: { name: 'Goggles', wet: 0, dry: 0.1, w: 0.6, h: 0.4, gear: 'face' },
  fins:    { name: 'Fins', wet: 0, dry: 0.2, w: 0.8, h: 0.6, gear: 'feet' },
  // Made to be used up.
  siltjar: { name: 'Silt jar', wet: 0.3, dry: 0.5, w: 0.5, h: 0.5, bulk: 4 },
  chest:   { name: 'Locked chest', wet: 9, dry: 4, w: 1, h: 0.7, pin: 2.6 },
  // Your own chest. What you find goes into it, and weighs on the raft where the chest stands.
  box:     { name: 'Chest', wet: 3, dry: 1.2, w: 1.25, h: 0.8, stays: true },
  // Built on deck, or under it.
  bundle:  { name: 'Bottle bundle', wet: -3, dry: 0.7, w: 0.9, h: 0.7, lift: 5.2 },
  hearth:  { name: 'Hearth',  wet: 4,    dry: 2.6, w: 0.9, h: 0.5, stays: true },
  kiln:    { name: 'Kiln', wet: 7, dry: 4.4, w: 1.2, h: 1, stays: true },
  still:   { name: 'Steam still', wet: 2, dry: 1.4, w: 0.7, h: 0.8, stays: true },
  // What the raft has from the first day, and what catches rain and sun. They only stand on the deck seen from above.
  mast:    { name: 'Mast', wet: 0, dry: 0, w: 0.4, h: 3, stays: true, fixed: true },
  pole:    { name: 'Fishing pole', wet: 0, dry: 0, w: 0.4, h: 1.4, stays: true, fixed: true },
  bedroll: { name: 'Bedroll', wet: 0, dry: 0, w: 0.8, h: 0.1, stays: true, fixed: true },
  solar:   { name: 'Glass still', wet: 1, dry: 0.6, w: 0.8, h: 0.6, stays: true },
  rain:    { name: 'Rain catcher', wet: 1, dry: 0.6, w: 0.9, h: 1.2, stays: true },
};

/** How many of a kind one place holds, in the bag and in a chest alike. */
export const bulk = kind => THINGS[kind]?.bulk || 1;
/** A bag as places: things of a kind lie together. Each place is { kind, items }. What was split off on purpose carries a number of its own (s), and lies apart. */
export function stacks(list) { const out = []; for (const it of list) { const q = out.find(q => q.kind === it.kind && q.items.length < bulk(it.kind) && (it.s == null || q.s === it.s)); if (q) q.items.push(it); else out.push({ kind: it.kind, items: [it], s: it.s }); } return out; }
/** Whether one more of a kind goes into a bag with so many places. */
export const hasRoom = (list, kind, room) => { const s = stacks(list); return s.length < room || s.some(q => q.kind === kind && q.items.length < bulk(kind)); };
