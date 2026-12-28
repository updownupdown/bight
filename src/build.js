// Everything that can be built, as plain data. The build menu shows it, and run.js does it.
//
// tab:   raft (the hull itself, and what makes it better), deck (things that stand on it), gear (things you carry or wear).
// cost:  finds it takes.   how: where it goes: 'widen' at an end, 'under' the hull, 'deck' on top.   kind: the thing it puts there.
// coat:  what it gives a square of deck.   gives: a thing for the bag.   once: a second one would do nothing, so you build only one.
// only:  it is offered while you have one of these.
// step:  it has to be learned in the tech tree first. Deck pieces and gear come straight from the tree, with its cost.
import { STEPS } from './tech.js';

export const TABS = [{ id: 'raft', name: 'Raft', icon: 'raft' }, { id: 'deck', name: 'Deck', icon: 'deck' }, { id: 'gear', name: 'Gear', icon: 'gear' }];
const KIND = { hearth: 'hearth', boil: 'still', kiln: 'kiln', solar: 'solar', rain: 'rain', crates: 'box' };
export const PIECES = [
  { id: 'section', tab: 'raft', icon: 'deckstep', name: 'Raft section', how: 'widen', kind: 'timber', cost: { timber: 3, cord: 1 }, does: 'More room, and a load slows it less.', deck: { name: 'Deck square', does: 'More room to build on, and a load slows it less.' } },
  { id: 'barrel', tab: 'raft', name: 'Barrel float', how: 'under', kind: 'barrel', cost: { barrel: 1, cord: 1 }, does: 'Lashed under the raft, it carries weight, so you sail faster.' },
  { id: 'glass', tab: 'raft', name: 'Glass float', how: 'under', kind: 'float', cost: { float: 1, cord: 1 }, does: 'Carries a little weight, so you sail faster.' },
  { id: 'bottles', tab: 'raft', name: 'Bottle float', how: 'under', kind: 'bundle', cost: { plastic: 6, cord: 1 }, step: 'bundles', does: 'Six bottles in a net. It carries more than a barrel.' },
  // gone: no longer built, but an old voyage may have one, and can take it apart.
  { id: 'iron', tab: 'raft', name: 'Iron keel', how: 'under', kind: 'iron', cost: { iron: 1, cord: 1 }, gone: true, does: 'Weight hung low. The raft sits deeper, and leans less.' },
  { id: 'box', tab: 'deck', name: 'Chest', how: 'deck', kind: 'box', cost: { timber: 3, cord: 1 }, does: 'Twelve places for what you find.' },
  // Only offered once you have some of what it is made of.
  { id: 'palmcord', tab: 'gear', icon: 'cord', name: 'Cord', how: 'gear', gives: 'cord', cost: { frond: 2 }, only: 'frond', does: 'Two palm leaves, twisted into cord.' },
  ...STEPS.filter(s => s.now && !s.start && s.id !== 'bundles').map(s => ({ id: s.id, step: s.id, tab: KIND[s.id] ? 'deck' : s.path === 'raft' ? 'raft' : 'gear', icon: s.id === 'lashings' ? 'lashed' : s.id, name: s.name, how: s.coat ? 'coat' : KIND[s.id] ? 'deck' : 'gear', kind: KIND[s.id], ...(s.id === 'crates' && { big: true }), ...(s.coat && { coat: s.coat }), ...(s.gives && { gives: s.gives }), cost: Object.fromEntries(Object.entries(s.build).map(([k, n]) => [k === 'glass' ? 'float' : k, n])), does: s.does, once: !KIND[s.id] && !s.coat && !s.many })),
];
export const piece = id => PIECES.find(p => p.id === id);
