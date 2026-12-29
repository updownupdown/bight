// The tech tree, as plain data. Nothing here draws or decides anything: the game reads it.
//
// To hide the tree from players, set SHOW_TREE to false. The data stays, and the game can still use it.
// To mark a step as built, give it `now` (the thing in things.js it rests on, or true) and say `how` it is done.
// `start` means you have it from the first day.
//
// piece: what it opens in the build menu.
// side:  only for the raft seen from the side. deck: words that differ on the raft you walk on.
// coat:  it is given to one square of deck at a time.   many, gives: a thing you can make again and again, for the bag.
// needs: steps that come first.   row: how far down it sits, 0 at the surface.   col: which column of its path.
// does:  what changes for you, and nothing else: no story, no remarks.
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
  { id: 'deck', path: 'raft', row: 0, col: 0, piece: 'section', name: 'Wider deck', now: 'timber', start: true, does: 'More room, and a steadier raft.', how: 'Build a raft section, in the build menu.', deck: { name: 'More deck', does: 'More room, and a load slows it less.', how: 'Build a deck square, in the build menu.' } },
  { id: 'keel', side: true, path: 'raft', row: 0, col: 1, piece: 'iron', name: 'Iron keel', now: 'iron', start: true, does: 'Weight hung low keeps the raft level.', how: 'Build an iron keel, in the build menu.' },
  { id: 'floats', side: true, path: 'raft', row: 0, col: 2, piece: 'barrel', name: 'Lashed floats', now: 'barrel', start: true, does: 'A barrel or glass float lifts the side it is under.', how: 'Build a float, in the build menu.' },
  { id: 'lashings', path: 'raft', row: 1, col: 1, name: 'Lashed square', now: true, coat: 'l', needs: [], study: f('cord 2', 'plastic'), build: f('cord 2'), does: 'A deck square lashed down tight. It carries more, so a load slows the raft less.', how: 'Give it to as many squares as you like.' },
  { id: 'hull', path: 'raft', row: 3, col: 2, name: 'Smooth square', now: true, coat: 's', needs: ['lashings'], study: f('plastic 3', 'cord'), build: f('plastic 2', 'cord'), does: 'A deck square with a smooth skin below. The raft sails faster, a quarter if all have it.', how: 'Give it to as many squares as you like.' },
  { id: 'bundles', side: true, path: 'raft', row: 2, col: 0, piece: 'bottles', name: 'Bottle bundles', now: 'bundle', needs: ['lashings'], study: f('plastic 2', 'cord'), build: f('plastic 6', 'cord'), does: 'Netted plastic lifts more than a barrel in the same space.', how: 'Build a bottle float, in the build menu.' },
  { id: 'crates', path: 'raft', row: 2, col: 2, name: 'Big chest', now: true, needs: ['lashings'], study: f('timber', 'iron'), build: f('timber 4', 'iron 2', 'cord'), does: 'Twenty-four places, not twelve.', how: 'Build as many as you like.' },
  { id: 'leeboard', path: 'raft', row: 2, col: 1, name: 'Leeboard', now: true, needs: ['lashings'], study: f('timber', 'iron'), build: f('timber 2', 'iron', 'cord'), does: 'Sail across the wind and not only before it, so more places are in reach.', how: 'It works by itself, whenever you sail across the wind.' },
  { id: 'sail2', path: 'raft', row: 3, col: 1, name: 'Second sail', now: true, needs: ['leeboard'], study: f('cloth 2', 'timber'), build: f('cloth 3', 'timber', 'cord 2'), does: 'Faster crossings, so less food and water used on the way.', how: 'It works by itself.' },
  { id: 'outrigger', path: 'raft', row: 3, col: 0, name: 'Outrigger', now: true, needs: ['leeboard'], study: f('timber 2', 'plastic', 'cord'), build: f('timber 6', 'plastic 3', 'cord 4'), does: 'A second hull on an arm. The raft can grow far past what one hull can carry.', how: 'Build more raft sections: the raft can now grow to nearly three times its first size.', deck: { does: 'A second hull on an arm. The deck can grow to 96 squares, not 40.', how: 'Build more deck squares.' } },

  // ---- arms: first keep a hunter off, then hunt it. Or slip away.
  { id: 'spear', path: 'arms', row: 0, col: 0, name: 'Stone spear', now: true, needs: [], study: f('rock', 'cord'), build: f('timber', 'rock', 'cord'), does: 'Catches fish from five metres off, bursts jellyfish and drives a hunter away.', how: 'Slide on Spear to aim, and let go to throw. It hangs on a cord, so it always comes back.' },
  { id: 'barbs', path: 'arms', row: 1, col: 0, name: 'Bone barbs', now: true, needs: ['spear'], study: f('bone 2', 'cord'), build: f('bone 2', 'timber', 'cord'), does: 'Your spear reaches further, and what it hits stays on.', how: 'They sit on your spear.' },
  { id: 'fork', path: 'arms', row: 1, col: 1, name: 'Fork', now: true, needs: ['spear'], study: f('iron', 'cord'), build: f('iron 2', 'timber', 'cord'), does: 'Takes up to three small fish in one throw. It slides off big ones.', how: 'Put it in your hand and throw it into a shoal.' },
  { id: 'silt', path: 'arms', row: 2, col: 1, name: 'Silt jar', now: true, many: true, gives: 'siltjar', needs: ['pots'], study: f('clay', 'sand'), build: f('clay', 'sand'), does: 'Breaks into a cloud, and a hunter loses you.', how: 'Carry it in your bag. On a dive, tap Silt to break it.' },
  { id: 'harpoon', path: 'arms', row: 4, col: 0, name: 'Bronze harpoon', now: true, needs: ['barbs', 'bronze'], study: f('copper', 'bone'), build: f('copper', 'pewter', 'timber'), does: 'Goes through any plate, and can bring in a hunter.', how: 'Aim and throw it like the spear. Hold to pull a hunter in, and ease off while it runs.' },
  { id: 'lineharp', path: 'arms', row: 5, col: 0, name: 'Line and float', now: true, needs: ['harpoon', 'lashings'], study: f('cord 2', 'skin'), build: f('cord 3', 'glass', 'skin'), does: 'Tires a big fish for you while you do other things.', how: 'With a big fish on your line, tap Float. When it stops fighting, swim to the float to take it.' },
  { id: 'airgun', path: 'arms', row: 5, col: 1, name: 'Air gun', now: true, needs: ['harpoon'], study: f('copper', 'skin'), build: f('copper 2', 'iron', 'skin'), does: 'Shoots twice as far as a spear, and through any plate. Each shot takes some of your breath.', how: 'Put it in your hand. Aim it like the spear: the longer you hold, the further it shoots and the more breath it takes.' },

  { id: 'bar', path: 'arms', row: 0, col: 1, name: 'Iron bar', now: true, needs: [], study: f('iron 2', 'timber'), build: f('iron 2', 'cord'), does: 'Opens the locked chests in wrecks and on islands.', how: 'Tap a chest and stay close until it gives.' },

  // ---- diving: longer and deeper
  { id: 'stone', path: 'dive', row: 0, col: 0, name: 'Diving rock', now: 'rock', start: true, does: 'Tied to you, it takes you down fast, for almost no breath.', how: 'With a rock in the chest, switch it on beside Dive.' },
  { id: 'line', path: 'dive', row: 0, col: 1, name: 'Knotted line', now: true, start: true, does: 'A knot every five metres. Climbing it is faster, and loads pull less.', how: 'It hangs under the middle of the raft.' },
  { id: 'air', path: 'dive', row: 1, col: 0, name: 'Pots of air', now: 'copper', start: true, does: 'Each pot adds six seconds to a dive, up to three pots.', how: 'Keep copper pots in your chest.' },
  { id: 'fins', path: 'dive', row: 1, col: 1, name: 'Fins', now: true, needs: [], study: f('plastic 2', 'cord'), build: f('plastic 2', 'cord'), does: 'You swim faster, and a load slows you less.', how: 'You wear them on every dive.' },
  { id: 'bag', path: 'dive', row: 1, col: 2, name: 'Bigger bag', now: true, needs: [], study: f('cloth', 'cord'), build: f('cloth 2', 'cord 2'), does: 'Room for nine things on a dive, not six.', how: 'You take it on every dive.' },
  { id: 'goggles', path: 'dive', row: 2, col: 1, name: 'Goggles', now: true, needs: [], study: f('glass 2', 'copper'), build: f('glass 2', 'copper'), does: 'You see a third further, whatever your light.', how: 'You wear them on every dive.' },
  { id: 'bell', path: 'dive', row: 3, col: 0, name: 'Diving barrel', now: true, needs: ['lashings', 'air'], study: f('iron', 'cord 2', 'barrel'), build: f('barrel', 'iron 2', 'cord 2'), does: 'An upturned barrel, hung deep, holds a breath and a half. Breathe there without coming up.', how: 'It hangs over the shelf below the raft. Swim up to it and breathe.' },
  { id: 'hose', path: 'dive', row: 5, col: 0, name: 'Hose and bellows', now: true, needs: ['bell', 'harpoon'], study: f('skin 2', 'copper'), build: f('skin 3', 'copper', 'timber 2'), does: 'A bellows on deck feeds the barrel, and it never runs out. The deepest places open.', how: 'It works by itself. Breathe at the barrel.' },

  // ---- light: to see, and to be seen or not
  { id: 'jar', path: 'light', row: 0, col: 0, name: 'Plankton jar', now: true, start: true, does: 'Glows when you move, and grows with what you gather.', how: 'Swim through glowing things to brighten it.' },
  { id: 'shutter', path: 'light', row: 1, col: 0, name: 'Shuttered jar', needs: [], study: f('copper', 'glass'), build: f('copper'), does: 'Go dark when you choose: a hunter gives up, a fish stays.' },
  { id: 'lamps', path: 'light', row: 2, col: 0, name: 'Fungus lamps', needs: [], study: f('glow 2', 'glass'), build: f('glow 2', 'glass'), does: 'Leave one on a ledge: it marks the way back, or where a haul fell.' },
  { id: 'lure', path: 'light', row: 5, col: 0, name: 'Deep lure', needs: ['lamps', 'harpoon'], study: f('glow 2', 'bone'), build: f('glow 2', 'bone', 'cord'), does: 'A light on a rod sends a hunter elsewhere, or brings a big fish to you.' },

  // ---- food: enough to stop thinking about it
  { id: 'raw', path: 'food', row: 0, col: 0, name: 'Raw food', now: 'fish', start: true, does: 'Half a day\'s food. Eat two, or stay a little hungry.', how: 'Open the chest, choose food, and eat.' },
  { id: 'handline', path: 'food', row: 0, col: 1, name: 'Wooden pole', now: true, start: true, does: 'Fish from the raft wherever it lies. The big ones come up at dawn and dusk.', how: 'Tap Fish at the stern.' },
  { id: 'reel', path: 'food', row: 1, col: 1, name: 'Reel pole', now: true, needs: ['handline'], study: f('copper', 'cord'), build: f('copper', 'timber', 'cord 2'), does: 'Casts twice as far, and sinks to where the big ones are.', how: 'Circle your thumb to reel in.' },
  { id: 'smoked', path: 'food', row: 2, col: 0, name: 'Smoking rack', needs: ['hearth', 'lashings'], study: f('fish 2', 'cord'), build: f('timber 2', 'cord'), does: 'Fish that keeps, so you can pass poor water without stopping.' },
  { id: 'trap', path: 'food', row: 2, col: 1, name: 'Fish trap', needs: ['lashings'], study: f('cord 2', 'timber'), build: f('cord 3', 'timber', 'rock'), does: 'Leave it on a ledge and find it full on a later dive.' },
  { id: 'net', path: 'food', row: 4, col: 1, name: 'Drag net', needs: ['trap', 'bundles'], study: f('cord 3', 'plastic'), build: f('cord 5', 'plastic 2', 'rock 3'), does: 'Food for days in one crossing.' },
  { id: 'animals', path: 'food', row: 5, col: 0, name: 'Goat and hens', later: true, needs: ['crates', 'rain'], study: f('timber 2', 'cord'), build: f('timber 3', 'cord 2'), does: 'Milk and eggs, brought from an island.' },

  // ---- water: islands always have it, these let you stay away longer
  { id: 'rain', path: 'water', row: 1, col: 0, name: 'Rain catcher', now: true, needs: [], study: f('cloth', 'plastic'), build: f('cloth 2', 'barrel'), does: 'Fills up to four jugs by itself when it rains. Walk up to it to drink or take them.', how: 'Walk up to it to drink, or to take the jugs.' },
  { id: 'boil', path: 'water', row: 2, col: 0, name: 'Steam still', now: 'still', needs: ['hearth'], study: f('copper', 'clay'), build: f('copper', 'clay 2'), does: 'Boils seawater into fresh water: a piece of timber and an hour for each jug.', how: 'Walk up to it to boil.' },
  { id: 'solar', path: 'water', row: 3, col: 0, name: 'Sun still', now: true, needs: ['rain'], study: f('glass', 'clay'), build: f('glass 2', 'clay 2'), does: 'Fills a jug by itself on every dry day, up to two. Walk up to it to drink or take them.', how: 'Walk up to it to drink, or to take the jugs.' },

  // ---- fire: slow, heavy, and most things lead back to it
  { id: 'hearth', path: 'make', row: 0, col: 0, name: 'Hearth', now: 'hearth', needs: [], study: f('rock', 'clay'), build: f('rock 2', 'clay'), does: 'Cook over timber. Cooked food fills you twice as much, and gives you longer breath.', how: 'Walk up to it to cook.' },
  { id: 'pots', path: 'make', row: 1, col: 0, name: 'Clay pots', now: true, needs: ['hearth'], study: f('clay 2', 'sand'), build: f('clay 2', 'sand'), does: 'Bring three jugs of water from a spring, not two.', how: 'They work by themselves.' },
  { id: 'kiln', path: 'make', row: 2, col: 0, name: 'Kiln', now: 'kiln', needs: ['pots'], study: f('clay 2', 'rock 2'), build: f('clay 5', 'rock 4'), does: 'Hot enough to melt copper. Iron stays out of reach.', how: 'It stands on deck. Keep it from sliding off.' },
  { id: 'bronze', path: 'make', row: 3, col: 0, name: 'Bronze casting', now: true, needs: ['kiln'], study: f('copper', 'pewter'), build: f('copper', 'pewter', 'sand 2'), does: 'A bronze edge cuts things free in half the time, and makes harpoons.', how: 'It works by itself.' },

  // ---- sight: the reading is up to you, these let you read further and remember
  { id: 'log', path: 'sight', row: 0, col: 0, name: 'Knotted log', now: true, needs: [], study: f('cord', 'timber'), build: f('cord 2'), does: 'Every sign you mark is kept. Without it, all but the last day\'s fade.', how: 'Look from above.' },
  { id: 'sounding', path: 'sight', row: 0, col: 1, name: 'Sounding line', needs: [], study: f('cord', 'rock'), build: f('cord 2', 'rock'), does: 'Tells the depth, and brings up a trace of the sea bed, before you anchor.' },
  { id: 'star', path: 'sight', row: 1, col: 0, name: 'Star board', needs: ['log'], study: f('timber', 'cord'), build: f('timber', 'cord'), does: 'A board on a knotted cord, held up to a star, keeps your heading at night.' },
  { id: 'spyglass', path: 'sight', row: 1, col: 1, name: 'Spyglass', now: true, needs: [], study: f('glass 2', 'sand'), build: f('glass 2', 'copper'), does: 'Signs show from much further off, in time to steer for them.', how: 'It works by itself, whenever you look round.' },
].map(s => ({ needs: [], ...s }));

/** A step in the words that fit the raft it is on, and whether that raft has it at all. */
export const onRaft = (s, iso) => (iso && s.deck ? { ...s, ...s.deck } : s), fitsRaft = (s, iso) => !(iso && s.side);
export const step = id => STEPS.find(s => s.id === id);
export const leadsTo = id => STEPS.filter(s => s.needs.includes(id));
/** Everything that has to come before a step. */
export const before = (id, seen = new Set()) => { for (const n of step(id).needs) if (!seen.has(n)) { seen.add(n); before(n, seen); } return seen; };
export const state = s => (s.now ? 'Works now' : s.later ? 'Much later' : 'Planned');
export const list = finds => Object.entries(finds).map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', ');
