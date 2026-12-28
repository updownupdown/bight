// The clock, and all that goes by it: day and night, the weather's turn, hunger and thirst, how long you have been up, sleep, and the water that rain and sun bring.
// Nothing is cut in two at dawn: one day runs on into the next, whatever you are doing. Hours run from 6 to 30, where 30 is 6 again.
import { clamp, ramp } from './util.js';
import { THINGS } from './things.js';
export const DAWN = 6, DUSK = 18.6, LASTS = 30, RESTING = 1 / 60;   // hours; how long a full meal or a full jug lasts; hours in a second while you are just there
const WEAR = 0.02, DRY = 0.04, MEND = 0.04, FLOOR = 0.15, FRAIL = 0.3, THIRD = 1 / 3;   // health: what an hour without food or without water takes, what a good hour gives, how far hunger alone can bring you down, when you are weak, and what you wake with
const LATE = 20, WORN = 32, NIGHTFALL = 17.2;   // hours awake until it begins to tell, and until it tells fully; from when you can lie down whatever you did

/** Gives a voyage its clock. own(step), stow(kind), say(type, more), newDay(): what the rest of the game does when a day begins, ashore: the raft's own word on whether the anchor holds. */
export function hang(g, { own, stow, say, newDay, here, bed }) {
  Object.assign(g, { food: 0.8, water: 0.8, awake: 0, wellTill: 0, soaked: 0, stilled: 0, rough: false, asleep: null, eve: null, health: 1 });
  const now = () => g.day * 24 + g.hour, prop = (k, get) => Object.defineProperty(g, k, { get });
  /** How hard it rains: it comes up in the morning and thins out in the evening. */
  prop('rain', () => (g.sky?.rain ? ramp(g.hour, 6.4, 8) * (1 - ramp(g.hour, 19, 20.6)) : 0));
  /** 0 while you are fresh, 1 when you have been up for far too long. */
  prop('tired', () => (g.asleep ? 0 : ramp(g.awake, LATE, WORN)));
  /** What the body says: 0 fine, 1 low, 2 empty. */
  prop('hunger', () => (g.food <= 0 ? 2 : g.food < 0.2 ? 1 : 0)); prop('thirst', () => (g.water <= 0 ? 2 : g.water < 0.2 ? 1 : 0)); prop('well', () => g.wellTill > now() && !g.hunger);
  /** 0 while you are well enough, 1 when you are as weak as you can be. Weak, you hold your breath less long and can't run. */
  prop('weak', () => 1 - ramp(g.health, 0.05, FRAIL)); prop('frail', () => g.health < FRAIL);
  /** Something hurt you. At nothing left you pass out, wherever the caller finds you. */
  g.harm = n => { const was = g.health; g.health = Math.max(0, was - n); if (was >= FRAIL && g.health < FRAIL && g.health > 0) say('weak'); return g.health <= 0; };
  /** Body and hours: with food and water in you it mends, three times as fast asleep. Going without wears you down, but never by itself to the point of passing out. */
  const body = dt => { const less = (g.food <= 0 ? WEAR : 0) + (g.water <= 0 ? DRY : 0), was = g.health; if (less) { g.health = Math.min(g.health, Math.max(FLOOR, g.health - less * dt)); if (was >= FRAIL && g.health < FRAIL) say('weak'); } else if (!g.hunger && !g.thirst) g.health = Math.min(1, g.health + MEND * dt * (g.asleep ? 3 : 1)); };
  g.isDay = () => g.hour >= 29.5 || g.hour < DUSK;

  function tick(dt) {
    const was = g.hour; g.hour += dt; g.food = Math.max(0, g.food - dt / LASTS); g.water = Math.max(0, g.water - dt / LASTS); body(dt); if (!g.asleep) { const t = g.awake; g.awake += dt; if (t < LATE + 2 && g.awake >= LATE + 2) say('tired'); }
    if (g.raft.iso) g.brew(dt); else {
    if (own('rain') && g.rain > 0.3 && (g.soaked += dt / 6.5) >= 1) { g.soaked = 0; stow('water'); say('caught', { n: 1 }); }
    if (own('solar') && g.isDay() && g.rain < 0.3 && (g.stilled += dt / 12.4) >= 1) { g.stilled = 0; stow('water'); say('caught', { n: 1 }); } }
    if (was < DUSK && g.hour >= DUSK) say('dusk'); if (g.hour >= 30 - 1e-9) { g.hour -= 24; g.day++; g.eve = g.sky; newDay(); if (!g.asleep) say('newday', { day: g.day }); }
  }
  /** Lets so many hours go by. */
  g.pass = h => { while (h > 1e-9) { const dt = Math.min(h, 0.25); h -= dt; tick(dt); } };

  // ---- eating and drinking
  const FILLS = 0.4;   // what one raw fish is worth; a cooked one is two
  g.canEat = kind => !!THINGS[kind]?.eat && g.food < 0.95; g.canDrink = () => g.water < 0.95;
  g.ate = kind => { const n = THINGS[kind].eat; g.food = Math.min(1, g.food + n * FILLS); if (n > 1) g.wellTill = now() + 24; }; g.drank = () => { g.water = Math.min(1, g.water + 0.8); };

  // ---- sleep
  /** You can lie down once evening comes, or at any hour when you have been up too long. */
  g.canSleep = () => g.phase === 'deck' && !g.asleep && (g.hour >= NIGHTFALL || g.awake >= LATE);
  /** Lies down until morning, or for eight hours by day. Whoever is hungry or thirsty eats and drinks first, raw if need be. Without a hold for the anchor the raft drifts through the night. */
  g.lieDown = (faint = false) => {
    if (g.phase !== 'deck' || g.asleep) return false; const r = g.raft, at = k => r.count(k) > 0; while (g.food <= 0.6) { const k = ['meal', 'fish', 'mussels'].find(at); if (!k || !g.eat(k)) break; } if (g.water <= 0.4) g.drink();
    const long = faint || (g.hour < NIGHTFALL && g.awake >= LATE) ? 8 : 30 - g.hour, held = g.holds(), w = g.wind(), a = w.to * Math.PI / 180; g.asleep = { left: long, long, rate: Math.max(1.4, long / 6.5), rough: !held, faint, by: held ? [0, 0] : [Math.sin(a) * 2.4 * w.force, Math.cos(a) * 2.4 * w.force] }; if (!held) g.place = g.site = null; bed(true); say(faint ? 'faint' : 'sleep'); return true;
  };
  /** You passed out: eight hours on the raft. You wake with a third of your health and something in you, so that it can't go round and round. */
  g.swoon = () => { if (!g.lieDown(true)) return false; g.health = Math.max(g.health, 0.02); return true; };
  g.dream = h => { const s = g.asleep, q = Math.min(h, s.left); g.pass(q); g.x += s.by[0] * q / s.long; g.y += s.by[1] * q / s.long; s.left -= q; if (s.left <= 1e-6) g.wake(); };
  g.wake = () => { const s = g.asleep; if (!s) return false; const slept = s.long - s.left; g.asleep = null; if (s.faint) { g.health = THIRD; g.food = Math.max(g.food, 0.5); g.water = Math.max(g.water, 0.5); } g.awake = Math.max(0, g.awake - slept * 2.4); if (g.hour < DAWN + 0.01 || g.awake < 3) g.awake = 0; g.rough = s.rough; bed(false); if (s.rough) { g.track.push([g.x, g.y]); here(); } say('dawn', { rough: s.rough, faint: s.faint, hunger: g.hunger, thirst: g.thirst }); return true; };
  /** All of the night at once. */
  g.sleep = () => { if (!g.lieDown()) return false; while (g.asleep) g.dream(1); return true; };
  /** The wind of the evening goes over into the wind of the new day. */
  g.turning = () => (g.eve ? 1 - ramp(g.hour, 6, 9) : 0);
  const KEEP = ['health', 'food', 'water', 'awake', 'wellTill', 'soaked', 'stilled', 'rough'];
  g.clockSave = () => Object.fromEntries(KEEP.map(k => [k, typeof g[k] === 'number' ? +g[k].toFixed(3) : g[k]]));
  /** Voyages from before the clock ran through: what was eaten that day, as bars. */
  g.clockLoad = d => { for (const k of KEEP) if (d[k] !== undefined) g[k] = d[k]; if (d.food === undefined) { g.food = clamp(0.45 + 0.25 * (d.fed || 0) - 0.2 * (d.hunger || 0), 0.1, 1); g.water = d.drunk ? 0.9 : d.thirst ? 0.2 : 0.5; g.awake = clamp(d.hour - DAWN, 0, 20); if (d.well || d.cooked) g.wellTill = d.day * 24 + d.hour + 12; } };
}
