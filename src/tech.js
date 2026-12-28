// The tech tree, as plain data. Nothing here draws or decides anything: the game reads it.
//
// To hide the tree from players, set SHOW_TREE to false. The data stays, and the game can still use it.
// To mark a step as built, give it `now` (the thing in things.js it rests on, or true) and say `how` it is done.
// `start` means you have it from the first day.
//
// piece: what it opens in the build menu.
// side:  only for the raft seen from the side. deck: words that differ on the raft you walk on.
// needs: steps that come first.   row: how far down it sits, 0 at the surface.   col: which column of its path.
// does:  what changes for you.    cost: what you give up for it. A step with no cost is no choice.
// study: finds taken apart to learn it: always more than one, and of more than one kind.
// build: what one of it is made from.   later: wanted, but a long way off.
export const SHOW_TREE = true;

export const PATHS = [
  { id: 'raft', name: 'Raft', color: '#c99a63' }, { id: 'arms', name: 'Arms', color: '#e0806a' }, { id: 'dive', name: 'Dive', color: '#6fc0cf' }, { id: 'light', name: 'Light', color: '#a5f0c8' },
  { id: 'food', name: 'Food', color: '#d9cf8f' }, { id: 'water', name: 'Water', color: '#8fb4e8' }, { id: 'make', name: 'Fire', color: '#e6a45a' }, { id: 'sight', name: 'Sight', color: '#c7b3e6' },
];

/** What things are made of, and where each will come from. */
export const FINDS = {
  timber: 'adrift, and on the shelves', plastic: 'adrift', cord: 'weed, and old rope', cloth: 'wrecks and houses', glass: 'floats, jars and windows', iron: 'wrecks', copper: 'wrecks and houses', pewter: 'houses, and rare', barrel: 'wrecks',
  clay: 'soft beds between rocks', sand: 'shallows and islands', rock: 'ledges and islands', bone: 'the sea bed, and big fish', skin: 'hunters', glow: 'growths on deep rock', fish: 'your own catch',
};

const f = (...pairs) => Object.fromEntries(pairs.map(p => { const [name, n] = p.split(' '); return [name, +n || 1]; }));
export const STEPS = [
  // ---- the raft: more room and more lift, paid for in balance and speed
  { id: 'deck', path: 'raft', row: 0, col: 0, piece: 'section', name: 'Wider deck', now: 'timber', start: true, does: 'More room, and a steadier raft.', cost: 'A wide raft takes longer to cross.', how: 'Build a raft section, in the build menu.', deck: { name: 'More deck', does: 'More room, and a load slows it less.', cost: 'A big raft is a slow raft.', how: 'Build a deck square, in the build menu.' } },
  { id: 'keel', side: true, path: 'raft', row: 0, col: 1, piece: 'iron', name: 'Iron keel', now: 'iron', start: true, does: 'Weight hung low keeps the raft level.', cost: 'It sinks you lower, and takes up room for floats.', how: 'Build an iron keel, in the build menu.' },
  { id: 'floats', side: true, path: 'raft', row: 0, col: 2, piece: 'barrel', name: 'Lashed floats', now: 'barrel', start: true, does: 'A barrel or glass float lifts the side it is under.', cost: 'Only one row fits under the hull.', how: 'Build a float, in the build menu.' },
  { id: 'lashings', path: 'raft', row: 1, col: 1, name: 'Twisted cord', now: true, needs: [], study: f('cord 2', 'plastic'), build: f('cord 3'), does: 'Everything lashed down tight. A heavy load slows the raft much less.', cost: 'Three cords gone into knots.', how: 'It works by itself.' },
  { id: 'bundles', side: true, path: 'raft', row: 2, col: 0, piece: 'bottles', name: 'Bottle bundles', now: 'bundle', needs: ['lashings'], study: f('plastic 2', 'cord'), build: f('plastic 6', 'cord'), does: 'Netted plastic lifts more than a barrel in the same space.', cost: 'Six bottles for each one.', how: 'Build a bottle float, in the build menu.' },
  { id: 'crates', path: 'raft', row: 2, col: 2, name: 'Chest racks', now: true, needs: ['lashings'], study: f('timber', 'iron'), build: f('timber 2', 'iron'), does: 'Racks inside every chest: eighteen places, not twelve.', cost: 'Iron that could have been a bar.', how: 'It works by itself.' },
  { id: 'leeboard', path: 'raft', row: 2, col: 1, name: 'Leeboard', now: true, needs: ['lashings'], study: f('timber', 'iron'), build: f('timber 2', 'iron', 'cord'), does: 'Sail across the wind and not only before it, so more places are in reach.', cost: 'Iron and timber that could have been deck.', how: 'It works by itself, whenever you sail across the wind.' },
  { id: 'sail2', path: 'raft', row: 3, col: 1, name: 'Second sail', now: true, needs: ['leeboard'], study: f('cloth 2', 'timber'), build: f('cloth 3', 'timber', 'cord 2'), does: 'Faster crossings, so less food and water used on the way.', cost: 'It leans the raft, and things slide sooner.', how: 'It works by itself. Lean a little more.' },
  { id: 'outrigger', path: 'raft', row: 3, col: 0, name: 'Outrigger', now: true, needs: ['leeboard'], study: f('timber 2', 'plastic', 'cord'), build: f('timber 6', 'plastic 3', 'cord 4'), does: 'A second hull on an arm. The raft can grow far past what one hull can carry.', cost: 'Most of your timber, and slow to turn.', how: 'Build more raft sections: the raft can now grow to nearly three times its first size.', deck: { does: 'A second hull on an arm. The deck can grow to 96 squares, not 40.', how: 'Build more deck squares.' } },

  // ---- arms: first keep a hunter off, then hunt it. Or slip away.
  { id: 'spear', path: 'arms', row: 0, col: 0, name: 'Stone spear', now: true, needs: [], study: f('rock', 'cord'), build: f('timber', 'rock', 'cord'), does: 'Takes fish from twice as far, and drives a hunter off when it comes close.', cost: 'The tip chips: three strikes a dive.', how: 'When a fish or a hunter is ringed in red, tap to strike.' },
  { id: 'barbs', path: 'arms', row: 1, col: 0, name: 'Bone barbs', now: true, needs: ['spear'], study: f('bone 2', 'cord'), build: f('bone 2', 'timber', 'cord'), does: 'Your spear reaches further and lasts five strikes a dive.', cost: 'Bone lies in deep water, or on a reef among stinging things.', how: 'They sit on your spear.' },
  { id: 'silt', path: 'arms', row: 2, col: 1, name: 'Silt jar', needs: ['pots'], study: f('clay', 'sand'), build: f('clay', 'sand'), does: 'Breaks into a cloud, and a hunter loses you. For those who would rather not fight.', cost: 'You can\'t see through it either.' },
  { id: 'harpoon', path: 'arms', row: 4, col: 0, name: 'Bronze harpoon', now: true, needs: ['barbs', 'bronze'], study: f('copper', 'bone'), build: f('copper', 'pewter', 'timber'), does: 'Kills a hunter. Its skin and bone open the last steps.', cost: 'Pewter you could have kept, and one throw a dive.', how: 'When a hunter is ringed in red, tap to throw. One throw a dive.' },
  { id: 'lineharp', path: 'arms', row: 5, col: 0, name: 'Line and float', needs: ['harpoon', 'lashings'], study: f('cord 2', 'skin'), build: f('cord 3', 'skin'), does: 'Strike from further off. The float tires what you hit, and nothing is lost to the deep.', cost: 'Until it tires, it pulls you too.' },

  { id: 'bar', path: 'arms', row: 0, col: 1, name: 'Iron bar', now: true, needs: [], study: f('iron 2', 'timber'), build: f('iron 2', 'cord'), does: 'Opens the locked chests in wrecks and houses.', cost: 'Iron that would have steadied the raft.', how: 'Tap a chest and stay close until it gives.' },

  // ---- diving: longer and deeper
  { id: 'stone', path: 'dive', row: 0, col: 0, name: 'Diving rock', now: 'rock', start: true, does: 'Tied to you, it takes you down fast, for almost no breath.', cost: 'A rock each time. It lies where you drop it, if you want it back.', how: 'With a rock in the chest, switch it on beside Dive.' },
  { id: 'line', path: 'dive', row: 0, col: 1, name: 'Knotted line', now: true, start: true, does: 'A knot every five metres. Climbing it is faster, and loads pull less.', cost: 'You have to swim back to it.', how: 'It hangs under the middle of the raft.' },
  { id: 'air', path: 'dive', row: 1, col: 0, name: 'Pots of air', now: 'copper', start: true, does: 'Each pot adds six seconds to a dive, up to three pots.', cost: 'Copper is heavy, and takes up room.', how: 'Keep copper pots in your chest.' },
  { id: 'fins', path: 'dive', row: 1, col: 1, name: 'Fins', now: true, needs: [], study: f('plastic 2', 'cord'), build: f('plastic 2', 'cord'), does: 'You swim faster, and a load slows you less.', cost: 'More speed is more light. Fish bolt, and hunters look up.', how: 'You wear them on every dive.' },
  { id: 'bag', path: 'dive', row: 1, col: 2, name: 'Bigger bag', now: true, needs: [], study: f('cloth', 'cord'), build: f('cloth 2', 'cord 2'), does: 'Room for nine things on a dive, not six.', cost: 'The more you carry, the harder it is to get home.', how: 'You take it on every dive.' },
  { id: 'goggles', path: 'dive', row: 2, col: 1, name: 'Goggles', now: true, needs: [], study: f('glass 2', 'copper'), build: f('glass 2', 'copper'), does: 'You see a third further, whatever your light.', cost: 'The glass could have been a still.', how: 'You wear them on every dive.' },
  { id: 'bell', path: 'dive', row: 3, col: 0, name: 'Diving barrel', now: true, needs: ['lashings', 'air'], study: f('iron', 'cord 2', 'barrel'), build: f('barrel', 'iron 2', 'cord 2'), does: 'An upturned barrel, hung deep, holds a breath and a half. Breathe there without coming up.', cost: 'A barrel and two irons that could have steadied the raft.', how: 'It hangs over the shelf below the raft. Swim up to it and breathe.' },
  { id: 'hose', path: 'dive', row: 5, col: 0, name: 'Hose and bellows', now: true, needs: ['bell', 'harpoon'], study: f('skin 2', 'copper'), build: f('skin 3', 'copper', 'timber 2'), does: 'A bellows on deck feeds the barrel, and it never runs out. The deepest places open.', cost: 'Three hunter skins.', how: 'It works by itself. Breathe at the barrel.' },

  // ---- light: to see, and to be seen or not
  { id: 'jar', path: 'light', row: 0, col: 0, name: 'Plankton jar', now: true, start: true, does: 'Glows when you move, and grows with what you gather.', cost: 'Fish shy from it, and hunters come to it.', how: 'Swim through glowing things to brighten it.' },
  { id: 'shutter', path: 'light', row: 1, col: 0, name: 'Shuttered jar', needs: [], study: f('copper', 'glass'), build: f('copper'), does: 'Go dark when you choose: a hunter gives up, a fish stays.', cost: 'You are blind too.' },
  { id: 'lamps', path: 'light', row: 2, col: 0, name: 'Fungus lamps', needs: [], study: f('glow 2', 'glass'), build: f('glow 2', 'glass'), does: 'Leave one on a ledge: it marks the way back, or where a haul fell.', cost: 'What glows there no longer glows in your jar.' },
  { id: 'lure', path: 'light', row: 5, col: 0, name: 'Deep lure', needs: ['lamps', 'harpoon'], study: f('glow 2', 'bone'), build: f('glow 2', 'bone', 'cord'), does: 'A light on a rod sends a hunter elsewhere, or brings a big fish to you.', cost: 'You don\'t choose what comes.' },

  // ---- food: enough to stop thinking about it
  { id: 'raw', path: 'food', row: 0, col: 0, name: 'Raw food', now: 'fish', start: true, does: 'Half a day\'s food. Eat two, or stay a little hungry.', cost: 'Hunger shortens your breath the next day.', how: 'Open the chest, choose food, and eat.' },
  { id: 'handline', path: 'food', row: 0, col: 1, name: 'Wooden pole', now: true, start: true, does: 'Fish from the raft wherever it lies. The big ones come up at dawn and dusk.', cost: 'It takes a part of the day. A short line, so the biggest stay out of reach.', how: 'Tap Fish at the stern.' },
  { id: 'reel', path: 'food', row: 1, col: 1, name: 'Reel pole', now: true, needs: ['handline'], study: f('copper', 'cord'), build: f('copper', 'timber', 'cord 2'), does: 'Casts twice as far, and sinks to where the big ones are.', cost: 'It gives a strong fish line to run with, so you have to watch the strain.', how: 'Circle your thumb to reel in.' },
  { id: 'smoked', path: 'food', row: 2, col: 0, name: 'Smoking rack', needs: ['hearth', 'lashings'], study: f('fish 2', 'cord'), build: f('timber 2', 'cord'), does: 'Fish that keeps, so you can pass poor water without stopping.', cost: 'A tall rack makes the raft top-heavy.' },
  { id: 'trap', path: 'food', row: 2, col: 1, name: 'Fish trap', needs: ['lashings'], study: f('cord 2', 'timber'), build: f('cord 3', 'timber', 'rock'), does: 'Leave it on a ledge and find it full on a later dive.', cost: 'Only pays if you stay, and must be hauled up.' },
  { id: 'net', path: 'food', row: 4, col: 1, name: 'Drag net', needs: ['trap', 'bundles'], study: f('cord 3', 'plastic'), build: f('cord 5', 'plastic 2', 'rock 3'), does: 'Food for days in one crossing.', cost: 'It slows you, and a full net can tip the raft.' },
  { id: 'animals', path: 'food', row: 5, col: 0, name: 'Goat and hens', later: true, needs: ['crates', 'rain'], study: f('timber 2', 'cord'), build: f('timber 3', 'cord 2'), does: 'Milk and eggs, brought from an island.', cost: 'They wander about the deck, and they drink.' },

  // ---- water: islands always have it, these let you stay away longer
  { id: 'rain', path: 'water', row: 1, col: 0, name: 'Rain cloth', now: true, needs: [], study: f('cloth', 'plastic'), build: f('cloth 2', 'barrel'), does: 'Two jugs of fresh water every rainy morning.', cost: 'A barrel that could have been a float.', how: 'It works by itself, when it rains.' },
  { id: 'boil', path: 'water', row: 2, col: 0, name: 'Steam still', now: 'still', needs: ['hearth'], study: f('copper', 'clay'), build: f('copper', 'clay 2'), does: 'Boils seawater and catches the steam: a jug of fresh water in an hour.', cost: 'Burns timber every time, and it is heavy.', how: 'Tap the still.' },
  { id: 'solar', path: 'water', row: 3, col: 0, name: 'Sun still', now: true, needs: ['rain'], study: f('glass', 'clay'), build: f('glass 2', 'clay 2'), does: 'A jug of fresh water every dry morning, for nothing.', cost: 'Glass that would have lifted the raft or read the horizon.', how: 'It works by itself, on dry days.' },

  // ---- fire: slow, heavy, and most things lead back to it
  { id: 'hearth', path: 'make', row: 0, col: 0, name: 'Hearth', now: 'hearth', needs: [], study: f('rock', 'clay'), build: f('rock 2', 'clay'), does: 'A fire on deck. Cooked food is a whole day\'s food, and gives you longer breath.', cost: 'Heavy, and it burns timber you could build with.', how: 'Open the chest, choose raw food, and cook.' },
  { id: 'pots', path: 'make', row: 1, col: 0, name: 'Clay pots', now: true, needs: ['hearth'], study: f('clay 2', 'sand'), build: f('clay 2', 'sand'), does: 'Bring three jugs of water from a spring, not two.', cost: 'Clay that a kiln will want.', how: 'They work by themselves.' },
  { id: 'kiln', path: 'make', row: 2, col: 0, name: 'Kiln', now: 'kiln', needs: ['pots'], study: f('clay 2', 'rock 2'), build: f('clay 5', 'rock 4'), does: 'Hot enough to melt copper. Iron stays out of reach.', cost: 'The heaviest thing aboard. The raft must be built around it.', how: 'It stands on deck. Keep it from sliding off.' },
  { id: 'bronze', path: 'make', row: 3, col: 0, name: 'Bronze casting', now: true, needs: ['kiln'], study: f('copper', 'pewter'), build: f('copper', 'pewter', 'sand 2'), does: 'A bronze edge cuts things free in half the time, and makes harpoons.', cost: 'Pewter is rare, so every casting is a choice.', how: 'It works by itself.' },

  // ---- sight: the reading is up to you, these let you read further and remember
  { id: 'log', path: 'sight', row: 0, col: 0, name: 'Knotted log', now: true, needs: [], study: f('cord', 'timber'), build: f('cord 2'), does: 'Every sign you mark is kept. Without it, all but the last day\'s fade.', cost: 'It holds only what you noticed.', how: 'Look from above.' },
  { id: 'sounding', path: 'sight', row: 0, col: 1, name: 'Sounding line', needs: [], study: f('cord', 'rock'), build: f('cord 2', 'rock'), does: 'Tells the depth, and brings up a trace of the sea bed, before you anchor.', cost: 'You have to stop to use it.' },
  { id: 'star', path: 'sight', row: 1, col: 0, name: 'Star board', needs: ['log'], study: f('timber', 'cord'), build: f('timber', 'cord'), does: 'A board on a knotted cord, held up to a star, keeps your heading at night.', cost: 'Useless under cloud.' },
  { id: 'spyglass', path: 'sight', row: 1, col: 1, name: 'Spyglass', now: true, needs: [], study: f('glass 2', 'sand'), build: f('glass 2', 'copper'), does: 'Signs show from much further off, in time to steer for them.', cost: 'Glass and copper that would have been floats and air.', how: 'It works by itself, whenever you look round.' },
].map(s => ({ needs: [], ...s }));

/** A step in the words that fit the raft it is on, and whether that raft has it at all. */
export const onRaft = (s, iso) => (iso && s.deck ? { ...s, ...s.deck } : s), fitsRaft = (s, iso) => !(iso && s.side);
export const step = id => STEPS.find(s => s.id === id);
export const leadsTo = id => STEPS.filter(s => s.needs.includes(id));
/** Everything that has to come before a step. */
export const before = (id, seen = new Set()) => { for (const n of step(id).needs) if (!seen.has(n)) { seen.add(n); before(n, seen); } return seen; };
export const state = s => (s.now ? 'Works now' : s.later ? 'Much later' : 'Planned');
export const list = finds => Object.entries(finds).map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', ');
