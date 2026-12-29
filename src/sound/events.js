// What each thing that happens sounds like: [sound, dB, options]. wait: seconds. wet: how much of the space under water. pitch: higher or lower.
export const EVENTS = {
  // on foot
  ashore: [['board', -7]], aboard: [['board', -7]], stand: [['stow', -14]], chopplain: [['chop', -3]], chopdeep: [['chopwell', 1]], falling: [['cracking', -3]], felled: [['felled', 1]], dig: [['dig', -6]], reach: [['gather', -10]], looked: [['write', -14]], tools: [['pry', -8]], hop: [['stow', -15]], climb: [['climb', -11]], land: [['board', -13]], flutter: [['flutter', -13]],
  // under water
  gear: [['stow', -8]], rock: [['stone', -5], ['leak', -14, { wait: 0.1 }]], drop: [['wood', -7], ['leak', -13, { wait: 0.1 }]], pry: [['pry', -6]], locked: [['latch', -6]], opened: [['breakopen', -2]], full: [['no', -8]], glow: [['found', -10, { wet: 0.7 }], ['leak', -14]], sting: [['sting', -4]], hunted: [['growl', 1, { wet: 0.8 }]], bitten: [['bitten', 3, { wet: 0.4 }], ['burst', -5, { wait: 0.1 }]], driven: [['flee', -2, { wet: 0.6 }], ['growl', -9, { wait: 0.2, pitch: 1.2, wet: 0.7 }]], speared: [['spear', -3]], killed: [['kill', 1, { wet: 0.5 }]],
  // what swims there, and the spear
  scatter: [['scatter', -12]], flare: [['flare', -5, { wet: 0.5 }]], rear: [['rear', 0, { wet: 0.3 }]], lunge: [['lunge', -3]], rammed: [['rammed', 2, { wet: 0.3 }], ['burst', -8, { wait: 0.15 }]], eaten: [['eaten', -11, { wet: 0.8 }]],
  draw: [['draw', -14]], ripe: [['ripe', -12]], fling: [['fling', -6]], pierce: [['pierce', -3]], glance: [['glance', -7]], popped: [['popped', -7]], cloud: [['cloud', -5]], shot: [['burst', -4], ['fling', -5, { pitch: 0.7 }]], buoyed: [['hand', -9], ['float', -8, { wait: 0.15 }]], stuck: [['lodged', -7]], missed: [['missed', -13]], heave: [['hand', -10]], tow: [['tow', -9]], torn: [['torn', -7]], spentfish: [['spent', -9]],
  breathe: [['surface', -8], ['gasp', -6, { wait: 0.3 }]], barrel: [['gasp', -9, { wet: 0.4 }], ['leak', -10, { wait: 0.7 }]], home: [['surface', -4], ['gasp', -5, { wait: 0.35 }], ['slap', -10, { wait: 1.3 }]], blackout: [['burst', 0], ['dark', 3, { wait: 0.2 }]], lost: [['wood', -10]], gone: [['groan', -18, { wet: 0.9 }]],
  // the raft
  hook: [['throw', -11], ['plop', -9, { wait: 0.5 }]], hooked: [['slap', -9]], thrown: [['whip', -9]], sunk: [['plop', -8]], snagged: [['slap', -13], ['nibble', -14, { wait: 0.05 }]], empty: [['slap', -18]], driftline: [['found', -16]], sailing: [['sailup', -5]], near: [['landfall', -13]], arrive: [['landfall', -13]], anchored: [['anchor', -6]], furled: [['fold', -7]], left: [['fold', -14]], deep: [['no', -8]], squall: [['thunder', 0], ['gust', -5]], clue: [['found', -14]], tolls: [['bell', -11]], caught: [['bottle', -8]], overboard: [['over', 0]],
  // fishing. With the reel, the line runs off it as you cast, and a running fish pulls more.
  fishing: [['grip', -9]], load: [['bend', -20]], cast: [['whip', -6], ['payout', -13, { wait: 0.12, reel: true }]], splash: [['float', -8]], nibble: [['nibble', -10]], bite: [['bite', -2]], struck: [['strike', -4]], run: [['thrash', -8], ['drag', -11, { reel: true }]], turn: [['swirl', -10]], reeling: [['click', -13]],
  strain: [['bend', -8]], fraying: [['fray', -7]], snapped: [['part', -3]], slipped: [['swirl', -9], ['nibble', -14, { wait: 0.25 }]], early: [['whip', -15], ['float', -12, { wait: 0.1 }]], fled: [['dart', -14]], landed: [['haul', -6], ['flop', -6, { wait: 0.6 }]], reeled: [['lift', -9]], lift: [['lift', -8]],
  // living on it
  dusk: [['nightfall', -13]], newday: [['daybreak', -14]], dawn: [['fold', -13]], sleep: [['fold', -13]], tired: [['breath', -16]], weak: [['breath', -12]], faint: [['dark', -2]], fetched: [['stow', -7], ['wood', -10, { wait: 0.2 }]], cooked: [['sizzle', -9]], boiled: [['boil', -9]], nowood: [['no', -6]], ate: [['eat', -10]], drank: [['drink', -9]], noted: [['write', -13]], learned: [['write', -14], ['learned', -10, { wait: 0.35 }]], made: [['hammer', -7], ['made', -11, { wait: 0.75 }]],
  // the bag, the chest, the menus
  open: [['open', -7]], shut: [['shut', -6]], fill: [['stow', -7]], toss: [['throw', -15], ['over', -7, { wait: 0.35 }]], undo: [['wood', -9]], move: [['wood', -7]], back: [['fold', -11]], select: [['pick', -14]], arrived: [], no: [['no', -8]], panel: [['unfold', -14]], unpanel: [['fold', -14]], press: [['press', -13]],
};
export const BUILD = { widen: [['wood', -4], ['lash', -7, { wait: 0.18 }]], under: [['over', -7], ['lash', -7, { wait: 0.6 }]], deck: [['wood', -5], ['hammer', -7, { wait: 0.15 }]], gear: [['hammer', -7], ['made', -12, { wait: 0.75 }]] };
/** What a thing is made of, by ear. Everything else is wood. */
export const FEEL = { iron: 'metal', copper: 'metal', pewter: 'metal', float: 'clink', glass: 'clink', rock: 'stone', stone: 'stone', mussels: 'stone', sand: 'soft', clay: 'soft', cloth: 'soft', cord: 'soft', plastic: 'soft', bundle: 'soft', skin: 'soft', meal: 'soft', fish: 'fishy', water: 'bottle' };
export const BUZZ = { take: 18, locked: [12, 40, 12], opened: 50, killed: [40, 30, 120], squall: [30, 50, 60], sting: [30, 30, 30], hunted: [20, 60, 40], bitten: [60, 30, 90], rammed: [50, 30, 60], flare: [14, 60, 14], rear: [25, 40, 25, 40, 25], blackout: 300, place: 12, overboard: 40, bite: [20, 40, 20], build: 25, stow: 10, open: 14 };

/** The sounds of one event. diving: whether you are under water. */
export function heard(e, diving) {
  const feel = FEEL[e.it?.kind] || 'wood';
  if (e.type === 'build') return BUILD[e.how] || BUILD.deck; if (e.type === 'take') return diving ? [[feel, -7], ['leak', -13, { wait: 0.08 }]] : [[feel, -8], ['stow', -13, { wait: 0.12 }]];
  if (e.type === 'stow' || e.type === 'place') return [[feel, -7], ['stow', -13]]; if (e.type === 'hooked') return [['slap', -9], [feel, -8, { wait: 0.14 }]]; return EVENTS[e.type] || null;
}
