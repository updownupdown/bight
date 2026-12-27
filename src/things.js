// Everything that can be hauled up. Weight is the one number that matters, and
// it differs in and out of the water: a barrel is a load on deck and a lift below it.
//
// wet:  pull in the water. Above 0 it sinks and drags you down, below 0 it lifts you.
// dry:  weight on the deck.
// lift: what it adds when lashed under the raft.  keel: how much it steadies the raft there.
// pin:  seconds of work to free it.  w, h: size on deck, in metres.
export const THINGS = {
  stone:   { name: 'Stone',   wet: 11,   dry: 0,   w: 0.7, h: 0.5 },
  timber:  { name: 'Timber',  wet: -1,   dry: 0.9, w: 1.9, h: 0.3, lift: 1.8, pin: 0.5 },
  float:   { name: 'Glass float', wet: -1.6, dry: 0.3, w: 0.6, h: 0.6, lift: 2.2, pin: 0.4 },
  barrel:  { name: 'Barrel',  wet: -3,   dry: 1.2, w: 0.9, h: 1.0, lift: 4.5, pin: 0.9 },
  iron:    { name: 'Iron',    wet: 3,    dry: 3,   w: 1.1, h: 0.5, keel: 14, pin: 0.9 },
  copper:  { name: 'Copper pot', wet: 1.7, dry: 1.7, w: 0.8, h: 0.7, breath: 6 },
  mussels: { name: 'Mussels', wet: 0.7,  dry: 0.6, w: 0.7, h: 0.4, food: 1, pin: 0.7 },
  fish:    { name: 'Fish',    wet: 0.2,  dry: 0.5, w: 0.8, h: 0.3, food: 1 },
};
