// First-time hints: one short line, the first time you do or meet something, and then never again.
// This file only holds the words and when they fit. main.js shows them, and the menu switches them off.
//
// when:  whether it fits just now. s: { g, d (the dive), sail, hands (buttons shown), above, panel, sheet, ready }.
//        Without it, the hint waits for something to happen: see poke.
// times: how often it may come back, for things that are easy to get stuck on. Once, if left out.
import { THINGS } from './things.js';

const pull = d => d.held.reduce((n, h) => n + THINGS[h.kind].wet, 0), deck = s => s.g.phase === 'deck' && !s.panel && !s.sheet, night = s => s.g.hour > 17.7, low = (g, k) => g[k] < 0.35;
export const HINTS = [
  // ---- under water
  { id: 'swim', when: s => s.d && s.d.t < 8, text: () => 'Slide a thumb to swim.' },
  { id: 'rockdrop', when: s => s.d?.stone && s.d.y > 4, text: s => (s.hands ? 'Drop the rock when you are deep enough.' : 'Tap to drop the rock.') },
  { id: 'aim', times: 2, when: s => s.d?.sp?.stage === 'ready' && !s.d.stone && s.d.site.fish.some(q => !(q.hidden > 0.5) && Math.hypot(q.x - s.d.x, q.y - s.d.y) < 6), text: () => 'Slide on Spear to aim, and let go to throw.' },
  { id: 'haul', times: 3, when: s => s.d?.sp?.stage === 'fight', text: () => 'Hold to pull it in. Ease off while it runs.' },
  { id: 'float', times: 2, when: s => !!s.d?.sp?.canFloat(), text: () => 'Tap Float to let it tire by itself.' },
  { id: 'fetchfloat', when: s => !!s.d?.sp?.buoy?.q.spent, text: () => 'It has given up. Swim to the float to take it.' },
  { id: 'hunted', text: () => 'Something saw your light. The less you move, the less you shine.' },
  { id: 'flare', text: () => 'It warns you. Back away, and it leaves you alone.' },
  { id: 'rear', times: 2, text: () => 'It is about to lunge. Swim across its way.' },
  { id: 'locked', text: () => 'An iron bar would open this.' },
  { id: 'glow', text: () => 'Glowing things brighten your jar.' },
  { id: 'chop', times: 2, when: s => s.walk?.chop && !s.walk.chop.down, text: () => 'Hold to chop. Let go when the rings meet, and it bites deeper.' },
  { id: 'hold', when: s => (s.d?.near && s.d.near.kind !== 'chest') || (s.walk?.near && !['raft', 'tree'].includes(s.walk.near.kind)), text: s => (s.hands ? 'Hold the button until the ring closes.' : 'Hold your other thumb down until the ring closes.') },
  { id: 'air', when: s => s.d && s.d.way > 4, text: () => 'At the white mark, you have just enough air to get back up.' },
  { id: 'heavy', when: s => s.d && pull(s.d) > 3, text: () => 'Heavy things drag you down. Hold one in your bag to drop it.' },
  { id: 'light', when: s => s.d && pull(s.d) < -2.5, text: () => 'Barrels and floats lift you.' },
  { id: 'climb', when: s => s.d && s.d.y > 5 && !s.d.onLine && (s.d.way > s.d.air * 0.4 || s.d.held.length > 3), text: () => 'The anchor line is the quickest way up.' },
  { id: 'barrel', when: s => s.d?.bell && !s.d.inBell && s.d.air < s.d.breath * 0.6, text: () => 'There is air in the barrel under the raft.' },
  // ---- ashore on foot
  { id: 'walk', when: s => s.walk && s.walk.far < 4, text: () => 'Slide a thumb to walk.' },
  { id: 'run', when: s => s.walk && s.walk.far > 6 && !s.walk.chop, text: () => 'Push your thumb further out to run.' },
  { id: 'vine', when: s => s.walk?.on === 'ground' && s.walk.isle.climbs.some(c => Math.abs(c.x - s.walk.x) < 1.2 && Math.abs(c.foot - s.walk.y) < 0.8), text: () => 'Push up to climb.' },
  { id: 'vineon', when: s => s.walk?.isle.land && !s.walk.climb && s.walk.isle.climbs.some(c => Math.hypot(c.x - s.walk.x, c.y - s.walk.y) < 1.6 && Math.abs(c.z - s.walk.z) < 0.6), text: () => 'Push at the wall to climb.' },
  { id: 'looked', text: () => 'The lines on your map point to what you saw from up here.' },
  // ---- at the helm
  { id: 'afoot', when: s => s.sail?.up && s.sail.t > 25, text: () => 'Go back to the raft when you like. It sails on.' },
  { id: 'wind', times: 3, when: s => s.sail?.up && s.sail.pull && !s.g.place && s.sail.t > 0.6 && s.sail.pull.power < 0.12, text: s => (s.g.own('leeboard') ? 'Too close to the wind. Turn away from it.' : 'A raft can\'t sail into the wind. Turn the way the streamer blows.') },
  { id: 'trim', times: 3, when: s => s.sail?.up && s.sail.pull && !s.g.place && s.sail.t > 1 && s.sail.pull.set < 0.6, text: s => (s.above || s.iso ? 'Slide the sail in the middle of the wheel until it fills.' : 'Drag the sail until it fills.') },
  { id: 'near', when: s => s.sail?.near, text: () => 'Near enough. Anchor, and the raft goes in by itself.' },
  { id: 'throw', times: 2, when: s => s.sail && s.g.casting && !s.sail.haul && s.g.reach(), text: s => (!s.hands ? 'Tap what drifts by to throw the hook at it.' : s.above ? 'Tap Hook to throw at what is nearest. On the raft you can aim.' : 'Press Hook and slide to aim. Let go to throw.') },
  { id: 'pull', times: 2, when: s => s.hands && s.sail?.haul && !s.sail.haul.fly, text: () => 'Hold Pull to bring it in. Slide to swing the line.' },
  { id: 'hook', when: s => s.sail && !s.g.casting && s.g.reach(), text: s => (s.hands ? 'Hook what drifts by.' : s.above ? 'Tap the raft to hook what drifts by.' : 'Tap what drifts by to hook it.') },
  { id: 'steer', when: s => s.sail && s.sail.t > 4, text: s => (s.above || (s.iso && !s.watch) ? 'Turn the wheel to steer.' : 'Drag the sky to steer.') },
  { id: 'clue', text: () => 'Rare places give themselves away. Follow the sign, or mark it from the mast.' },
  { id: 'weak', times: 3, text: () => 'You are weak. Eat, drink and sleep.' },
  // ---- fishing
  { id: 'cast', when: s => ['ready', 'load'].includes(s.fish?.stage), text: () => 'Your thumb tips the rod. Bring it back, then swing it forward to cast.' },
  { id: 'strike', times: 3, when: s => s.fish && ['look', 'come'].includes(s.fish.fish.find(q => q.mood === 'come')?.mood), text: () => 'Small tugs are nibbles. Raise the rod quickly when it bends hard.' },
  { id: 'bob', times: 2, when: s => s.fish?.stage === 'bait' && s.fish.pole === 'wood', text: () => 'Raise and lower the rod gently. The bait moves with it, and fish come to look.' },
  { id: 'lure', times: 2, when: s => s.fish?.stage === 'bait' && s.fish.pole === 'reel', text: () => 'Let it sink, then turn the wheel to draw it past them.' },
  { id: 'lift', times: 3, when: s => s.fish?.stage === 'fight' && s.fish.pole === 'wood', text: () => 'Lower the rod while it runs or the line frays, raise it when it turns.' },
  { id: 'reel', times: 3, when: s => s.fish?.stage === 'fight' && s.fish.pole === 'reel', text: () => 'Raise the rod to draw it in. Wind as you lower it, but not while it runs.' },
  // ---- on the map
  { id: 'cross', when: s => s.above && s.g.lines().length > 1, text: () => 'Where two of your lines cross, there may be something.' },
  // ---- on the raft
  { id: 'place', when: s => s.panel === 'build' && (s.ghost || s.squares), text: () => 'Tap the raft to choose where it goes.' },
  { id: 'apart', when: s => s.panel === 'build' && s.picked, text: () => 'Drag it to move it. Removed, it gives back all it was made of.' },
  { id: 'drop', when: s => s.walk && s.walk.held.length >= s.walk.room - 1 && !s.walk.chop, text: () => 'Hold a thing in your bag to put it down.' },
  { id: 'carry', when: s => s.panel === 'chest', text: () => 'Tap a thing to see it. Hold and drag to move it.' },
  { id: 'loose', when: s => s.panel === 'chest' && s.g.raft.stores().some(q => q.loose), text: () => 'What does not fit lies loose on deck. Build another chest.' },
  { id: 'low', when: s => s.panel === 'chest' && s.g.raft.heavy() > 0.9, text: s => (s.iso ? 'A heavy raft sails slower. More deck carries more.' : 'A heavy raft sails slower. Build it longer, or lash floats under it.') },
  { id: 'stroll', when: s => deck(s) && s.iso && !s.watch, text: () => 'Slide a thumb to walk, or tap what you want to use.' },
  { id: 'do', times: 2, when: s => deck(s) && s.iso && !s.watch, text: () => 'Hold Do, slide to what you want, and let go.' },
  { id: 'lookout', when: s => deck(s) && s.iso && !s.watch && !night(s) && (s.g.dives > 1 || !s.g.place), text: () => 'Look out from the mast to read the sky.' },
  { id: 'dive', when: s => deck(s) && !s.watch && !s.g.dives && s.g.canDive(), text: () => 'Dive, and see what lies below.' },
  { id: 'errand', when: s => deck(s) && s.g.ashore().length, text: () => 'Each trip ashore takes part of the day.' },
  { id: 'hand', when: s => s.panel === 'chest' && s.g.fits('hand').length > 1, text: () => 'One hand, one tool: a spear for hunters, a bar for locked chests.' },
  { id: 'rock', when: s => s.panel === 'chest' && s.g.dives && s.g.raft.count('rock') && !s.g.gear.belt, text: () => 'A rock at your belt sinks you fast. Each dive leaves it below.' },
  { id: 'drift', when: s => deck(s) && night(s) && !s.g.holds() && !s.g.under, text: () => 'No anchor holds here. Asleep, you drift, and wake with less breath.' },
  { id: 'eat', when: s => deck(s) && ((low(s.g, 'food') && s.g.raft.food()) || (low(s.g, 'water') && s.g.raft.count('water'))), text: () => 'Tap food or water in the inventory to eat or drink.' },
  { id: 'weary', when: s => s.g.tired > 0.1, text: () => 'You have been up too long. Sleep, and you are quick again.' },
  { id: 'learn', when: s => deck(s) && s.g.dives && s.ready.tree, text: () => 'You have enough to learn something new.' },
  { id: 'glows', when: s => deck(s) && s.g.hour > 19.6, text: () => 'At night, look for a glow on the water.' },
  { id: 'build', when: s => deck(s) && !night(s) && s.g.dives > 1 && s.ready.build, text: () => 'You have enough to build something.' },
  { id: 'look', when: s => deck(s) && (!s.iso || s.watch) && !night(s) && (s.g.dives > 1 || !s.g.place), text: () => 'Drag the sky to look round.' },
  { id: 'mark', when: s => deck(s) && (!s.iso || s.watch) && !night(s) && (s.g.dives > 1 || !s.g.place), text: () => 'Tap a cloud or a bird to mark it on your map.' },
  { id: 'sail', when: s => deck(s) && s.g.canSail() && !s.g.under && (s.g.dives > 1 || !s.g.place), text: () => 'Face the way you want to go, then sail.' },
];
const byId = new Map(HINTS.map(h => [h.id, h])), LONG = 5.5, DONE = 99, REST = 20, FRESH = 2.5;
/** Where your hands are full, or you have just opened something, the next one may come soon. On the raft and under sail there is a good while between two. */
const brisk = s => !!(s.d || s.fish || s.walk || s.panel || s.sheet);

/** One at a time, and never in a row: what doesn't fit any more, or comes while another shows, is dropped. It may come back when it is true again.
 * keep: { seen, off }, which is saved with the settings. save: called when it changes. */
export function makeHints(keep, save = () => {}) {
  keep.seen ||= {}; let cur = null, gap = 0.8, rest = 0, news = null, phase = null;
  const over = h => (keep.seen[h.id] || 0) >= (h.times || 1), shown = h => { keep.seen[h.id] = (keep.seen[h.id] || 0) + 1; save(); };
  const v = {
    get on() { return !keep.off; }, set on(yes) { keep.off = !yes; cur = news = null; save(); }, get cur() { return cur?.h.id || null; }, get used() { return Object.keys(keep.seen).length > 0; },
    /** You have done it, so there is nothing left to say about it. */
    learn: (...ids) => { for (const id of ids) if (byId.has(id) && (keep.seen[id] || 0) < DONE) { keep.seen[id] = DONE; if (cur?.h.id === id) cur.t = Math.max(cur.t, LONG - 0.4); save(); } },
    /** Something happened that has a hint of its own. It is news for a moment only. */
    poke: id => { const h = byId.get(id); if (h && v.on && !over(h) && cur?.h !== h) news = { h, t: 0 }; },
    again: () => { for (const k of Object.keys(keep.seen)) delete keep.seen[k]; news = cur = null; rest = 0; save(); },
    clear: () => { cur = news = null; rest = 0; },
    /** The line to show just now, or null: { id, text, a (how clear) }. busy: other words are up, so it waits. */
    now: (dt, s, busy = false) => {
      if (!v.on) return null; const is = `${s.g?.phase}${s.panel || ''}${s.sheet || ''}`; if (is !== phase) { if (phase !== null) { cur = news = null; gap = 1; } phase = is; } rest -= dt;   // somewhere else, what was said there is old
      if (news && (news.t += dt) > FRESH) news = null;
      if (cur) { const { h } = cur; cur.t += dt; const fits = !h.when || h.when(s); if (fits) cur.text = h.text(s); if (cur.t >= LONG || (!fits && cur.t > 1.6)) { if (!over(h)) shown(h); cur = null; gap = 3; if (!brisk(s)) rest = REST; } else if (!fits) { cur = null; gap = Math.max(gap, 1.4); } }
      else { gap -= dt; if (busy) gap = Math.max(gap, 0.5); else if (news && gap < 1.6) { cur = { h: news.h, t: 0, text: news.h.text(s) }; news = null; } else if (gap <= 0 && (brisk(s) || rest <= 0)) { const h = HINTS.find(q => q.when && !over(q) && q.when(s)); if (h) cur = { h, t: 0, text: h.text(s) }; } }
      return cur && !busy ? { id: cur.h.id, text: cur.text, a: Math.min(1, cur.t * 4, (LONG - cur.t) * 2.5) } : null;
    },
    /** A voyage from before there were hints: whatever it shows you have done is known already. */
    know: (g, old = {}) => {
      const has = (yes, ...ids) => yes && v.learn(...ids), far = g.day > 1 || g.count.hooked > 0 || g.track.length > 1;
      has(old.steer2 || g.day > 1, 'swim', 'dive'); has(old.take || g.day > 1, 'air', 'climb', 'heavy', 'light'); has(old.rock, 'rockdrop'); has(old.rocks, 'rock'); has(old.air, 'air'); has(old.locked, 'locked'); has(g.jar > 1, 'glow');
      has(old.sailed || far, 'sail', 'look', 'near'); has(old.steer, 'steer'); has(old.trim, 'trim', 'wind'); has(old.hook || g.count.hooked, 'hook'); has(old.gusts, 'gusts'); has(old.note || g.notes.length, 'mark'); has(old.look, 'look'); 
      has(old.build || g.raft.width > 5.9 || g.raft.under.length, 'build', 'place'); has(old.tree || g.count.studied, 'learn'); has(g.day > 1, 'eat', 'glows'); has(Object.values(g.seen).some(p => p.kind === 'island'), 'errand');
    },
  }; return v;
}
