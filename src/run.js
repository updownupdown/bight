// Day after day: read the sky, sail, gather, dive, and work through the night. Ties the sea, the raft and the dive together.
// Phases: 'deck' (lying still), 'sail', 'dive', 'ashore', 'fish'. The clock runs in all of them, slowly while you are just there, and stands still in menus.
import { clamp, ramp, seeded } from './util.js';
import { THINGS, bulk, hasRoom, stacks } from './things.js';
import { step as techStep, STEPS } from './tech.js';
import { piece, PIECES } from './build.js';
import { makeSite, rest, thing } from './site.js';
import { comeBack, keepOnly, left } from './life.js';
import { makeIsle, LAYOUT } from './isle.js';
import { makeWalk, WALKING } from './walk.js';
import { makeLand, LAID } from './land.js';
import { makeRoam } from './roam.js';
import { makeFishing } from './fishing.js';
import { makeDive, sink, BREATH, BAG } from './dive.js';
import { makeRaft, ONE_HULL, WIDEST, PLACES as PLACES_IN } from './raft.js';
import { makeDeck, settle, fromSide, MOST, WIDE } from './deck.js';
import { TRAITS, GUESTS, RARE } from './places.js';
import { DAWN, DUSK, RESTING, hang } from './clock.js';
import { hangStations } from './stations.js';
import { makeSea, squallAt, signsAt, windOver, sail as sailOn, adrift, HOURS, NEAR, SHORE, RING, PLACES } from './sea.js';

export { DAWN, DUSK }; export const DIVING = 0.04, FISHING = 1 / 20;      // hours that pass in a second
export const WORK = { cook: 0.5, boil: 1, ashore: 0.75, water: 0.5 }, ROUGH = 5, HURTS = { sting: 0.1, rammed: 0.1, bitten: 0.25 };
export const FOUND = k => (k === 'glass' ? 'float' : k);  // what a step calls it, and what it is on deck
export const hookReach = raft => raft.width / 2 + 4.4;   // metres from the middle of the raft
const DRIFT = [8, 14];   // how long between things adrift: at a fair speed, about as many seconds
/** Which slot each piece of gear goes in. */
export const GEAR = { spear: 'hand', harpoon: 'hand', bar: 'hand', goggles: 'face', fins: 'feet', rock: 'belt' };
/** Steps that put something on the deck: on the raft seen from above, these catch sun and rain in plain sight. */
const CATCH = { solar: 'solar', rain: 'rain' };
const STANDS = { hearth: 'hearth', boil: 'still', kiln: 'kiln' };
/** The game always passes land: true, and then you walk over every island yourself. Without it (some tests) there is the older side view: these are walked, the others are errands. */
export const WALKED = ['green'];
const SQUARE = { timber: 2, cord: 1 };
const ERRANDS = ['water', 'timber', 'rock', 'sand', 'clay', 'float'], LAND = 2;

/** iso: the raft as a floor you walk on. A voyage that has one keeps it, and an older one is given one to match. */
export function makeRun(seed = 1, saved = null, { iso = false, land = false } = {}) {
  const g = {
    seed, phase: 'deck', day: 1, hour: DAWN, sea: makeSea(seed, saved?.seen), x: 0, y: 0, look: 0, clock: 0, sky: null,
    raft: iso && !saved ? settle(makeDeck()) : makeRaft(5.8), bag: [], gear: { hand: null, face: null, feet: null, belt: null }, dive: null, walk: null, isle: null, sail: null, place: null, site: null, sites: new Map(), isles: new Map(), jar: 1, dives: 0,
    fishing: null,
    known: new Set(), made: new Set(STEPS.filter(s => s.start).map(s => s.id)), notes: [], track: [[0, 0]], seen: {}, events: [], last: null, count: { studied: 0, made: 0, fish: 0, hooked: 0 },
  };
  const standing = id => STANDS[id] || (g.raft.iso ? CATCH[id] : undefined); g.standing = standing;
  let luck = seeded(seed * 31 + 7); const say = (type, more) => g.events.push({ type, ...more }), own = id => g.made.has(id);
  g.own = own; g.out = () => Math.min(8, Math.hypot(g.x, g.y) / RING); g.squall = (x = g.x, y = g.y) => { const lit = ramp(g.hour, 6, 7) * (1 - ramp(g.hour, 18, 19)); return lit > 0 ? lit * squallAt(g.sky, x, y, g.hour, g.clock) : 0; };
  /** It blows harder the further out you are, and hardest under a squall. */
  g.windOver = (x, y) => { let w = windOver(g.sky, Math.min(g.hour, 19), x, y); const k = g.turning(); if (k > 0) { const e = windOver(g.eve, 19, x, y), a = e.to * Math.PI / 180, b = w.to * Math.PI / 180, sx = Math.sin(a) * k + Math.sin(b) * (1 - k), cy = Math.cos(a) * k + Math.cos(b) * (1 - k); w = { to: (Math.atan2(sx, cy) * 180 / Math.PI + 360) % 360, force: e.force * k + w.force * (1 - k) }; } const q = g.squall(x, y); return { to: (w.to + 25 * q + 360) % 360, force: w.force * (1 + 0.035 * Math.min(8, Math.hypot(x, y) / RING)) * (1 + 0.8 * Math.min(1, q * 2)) }; }; g.wind = () => g.windOver(g.x, g.y); g.sight = () => (own('spyglass') ? 1.6 : 1);
  g.signs = () => signsAt(g.sea, g.x, g.y, g.hour, { ...g.sky, rain: g.rain > 0.4 }, g.sight(), g.clock);
  /** How low the sun is: 0 in the morning and at noon, 1 when it is down. */
  g.sinking = () => (g.hour > 24 ? 1 - ramp(g.hour, 28.6, 30) : ramp(g.hour, 12.5, DUSK));
  Object.defineProperty(g, 'sun', { get: g.sinking });
  /** The time of day, 0 to 1 from midnight, and how dark it is. Both hold in every phase. */
  Object.defineProperty(g, 'time', { get: () => (g.hour % 24) / 24 }); Object.defineProperty(g, 'night', { get: () => clamp(ramp(g.hour, 18.4, 19.8) - ramp(g.hour, 28.4, 29.6), 0, 1) });
  g.breath = () => BREATH + (g.well ? 4 : 0) - Math.round(10 * g.weak) - (g.rough ? ROUGH : 0) - Math.round(5 * g.tired) + Math.min(3, g.raft.pots()) * 6;

  // ---- places
  const siteOf = p => { if (!g.sites.has(p.key)) g.sites.set(p.key, makeSite(p.seed, p.n, p.kind, p.trait, p.guest)); return g.sites.get(p.key); };
  const here = () => { const p = g.sea.near(g.x, g.y, NEAR)[0] || null; g.place = p; g.site = p ? siteOf(p) : null; if (p) { g.seen[p.key] ||= { kind: p.kind, x: p.x, y: p.y, trait: p.trait, ...(p.guest && { guest: p.guest }), left: { ...TRAITS[p.trait].give } }; stock(p); } return p; };
  /** Fish come back to a place, two for each day you leave it alone, until there are a few again. */
  const stock = p => { const s = siteOf(p), q = g.seen[p.key]; if (s.fish.length < s.roster.length || s.popped?.length) comeBack(s, Math.min(2, g.day - (q.fish ?? g.day)) * 2); q.fish = g.day; };
  /** A new voyage begins over the nearest wreck, with one rock to dive with, so there is something to do at once. */
  g.begin = () => { const p = g.sea.near(0, 0, 12).filter(q => q.kind === 'wreck').sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0]; if (!p) return g; g.x = p.x; g.y = p.y; g.track = [[p.x, p.y]]; here(); g.raft.stow(thing('rock', 0, 0, { pin: 0 })); return g; };
  const walked = p => land === true || WALKED.includes(p.trait);
  g.ashore = () => (g.place?.kind === 'island' && g.phase === 'deck' && g.isDay() && !walked(g.place) ? ERRANDS.filter(k => (k === 'water' ? TRAITS[g.place.trait].give.water : g.seen[g.place.key].left[k] > 0)) : []);
  /** An errand on land. It takes an hour, and what you bring waits by the raft like any haul. */
  g.fetch = kind => { if (!g.ashore().includes(kind)) return false; const cost = kind === 'water' ? WORK.water : WORK.ashore; g.pass(cost); if (kind !== 'water') g.seen[g.place.key].left[kind]--; for (let i = 0; i < LAND + (kind === 'water' && own('pots') ? 1 : 0); i++) g.raft.stow(thing(kind, 0, 0, { pin: 0 })); say('fetched', { kind }); return true; };

  // ---- ashore on foot
  /** The island here, if it is one you can walk over. What you cut, dug and took stays gone, and the sea brings a little more each day. */
  const isleOf = p => {
    let s = g.isles.get(p.key); if (!s) {
      s = (land ? makeLand : makeIsle)(p.seed, p.n, p.trait); s.day = g.day; const was = g.seen[p.key]?.isle; g.isles.set(p.key, s);
      if (s.land) { if (was?.v === `land${LAID}`) { s.day = was.day; s.restore(was); } }
      else if (was?.v === LAYOUT) { s.day = was.day; s.spots.forEach((q, i) => { if (was.spots[i] != null) q.left = was.spots[i] < 0 ? Infinity : was.spots[i]; }); s.things = was.things.map(([k, x, y, holds]) => thing(k, x, y, { pin: k === 'chest' ? THINGS.chest.pin : 0, ...(holds ? { holds } : {}) })); }
    }
    for (let i = Math.min(3, g.day - s.day); i > 0; i--) if (s.land) s.wash(luck); else if (s.things.filter(t => t.x < 11 && t.y > -1.6).length < 4) { const x = luck.range(3, 9); s.things.push(thing(luck.pick(['timber', 'timber', 'plastic', 'cord', 'cloth', 'float']), x, s.ground(x) - 0.2, { pin: 0 })); } s.day = g.day; return s;
  };
  g.canLand = () => g.phase === 'deck' && g.place?.kind === 'island' && walked(g.place);
  g.land = () => { if (!g.canLand()) return false; g.isle = isleOf(g.place); g.walk = (g.isle.land ? makeRoam : makeWalk)(g.isle, { bag: g.room(), bar: g.gear.hand === 'bar', carried: g.bag.splice(0), bronze: own('bronze'), jar: g.jar }); weigh(); g.phase = 'ashore'; g.count.landed = (g.count.landed || 0) + 1; say('ashore'); return true; };
  function afoot(dt, ask) {
    const w = g.walk; g.pass(dt * WALKING); w.tired = g.tired; w.step(dt, ask);
    for (const e of w.events.splice(0)) {
      g.events.push(e); if (e.type === 'looked') { const all = signsAt(g.sea, g.x, g.y, g.hour, g.sky, g.sight() * 2.2, g.clock).filter(s => s.true && s.place.key !== g.place.key && !['birds'].includes(s.kind)).sort((a, b) => a.far - b.far), by = new Map(); for (const s of all) if (!by.has(s.place.key)) by.set(s.place.key, s); let n = 0; for (const s of [...by.values()].slice(0, 5)) if (g.note(s)) n++; e.n = n; }
      if (e.type === 'tools') { const id = lesson(); if (id) { g.known.add(id); g.count.studied++; if (id === 'bundles') { g.made.add(id); fit(); } e.id = id; } else if (w.lay) for (let i = 0; i < 2; i++) w.lay('iron', i); else for (let i = 0; i < 2; i++) g.isle.things.push(thing('iron', e.it.x - 0.5 - i * 0.6, e.it.y - 0.2, { pin: 0 })); }
    }
    if (w.done) { g.phase = 'deck'; g.bag = w.held; g.walk = null; weigh(); say('aboard', { n: g.bag.length }); }
  }
  /** What the tools in the old house teach: the cheapest thing you could learn next. */
  const lesson = () => STEPS.filter(s => s.now && !s.start && !g.known.has(s.id) && !own(s.id) && s.needs.every(own)).sort((a, b) => a.row - b.row)[0]?.id;

  // ---- diving
  g.canDive = () => g.phase === 'deck' && !!g.site;
  g.startDive = (side = 1) => {
    if (!g.canDive()) return; const stone = g.gear.belt === 'rock', G = g.gear, bar = G.hand === 'bar'; G.belt = null; g.belted = stone; g.dives++; g.phase = 'dive';
    g.dive = makeDive(g.site, { stone, bag: g.room(), carried: g.bag.splice(0), breath: g.breath(), jar: g.jar, half: g.raft.width / 2, side, fins: G.feet === 'fins', spear: G.hand === 'spear', glass: G.face === 'goggles', bar, barbs: own('barbs'), bronze: own('bronze'), harpoon: G.hand === 'harpoon', night: g.night, bell: own('hose') ? Infinity : own('bell') ? BREATH * 1.5 : 0 });
  };
  /** How much the bag holds. */
  g.room = () => (own('bag') ? 9 : BAG);
  // ---- gear: one thing in the hand, on the face, on the feet and at the belt. What you wear takes no room in the bag; the rest lies in the bag or a chest like anything else.
  /** What could go in a slot now. A harpoon does all that a spear does. */
  g.fits = slot => ({ hand: ['harpoon', 'spear', 'bar'], face: ['goggles'], feet: ['fins'], belt: ['rock'] })[slot].filter(id => g.gear[slot] === id || inBag(id) || g.raft.count(id) > 0);
  const inBag = kind => g.bag.findLast(q => q.kind === kind);
  /** Puts one of a kind away: into the bag, or else a chest. to: only there. Says whether it found a place. */
  const away = (kind, to = null) => { if (to !== null && to !== 'bag') return g.raft.pack(kind, to); if (hasRoom(g.bag, kind, g.room())) { g.bag.push(thing(kind, 0, 0, { pin: 0, n: 1 })); return true; } return to === null && g.raft.pack(kind); };
  /** Puts something in its slot, or empties the slot. */
  g.equip = (slot, id = null, to = null) => {
    const was = g.gear[slot]; if (id === was) return !!id; if (id && !g.fits(slot).includes(id)) return false; const q = id && inBag(id); if (q) g.bag.splice(g.bag.indexOf(q), 1); else if (id) g.raft.use(id);
    if (was && !away(was, to)) { if (id) away(id); weigh(); say('no', { why: 'room' }); return false; } g.gear[slot] = id; weigh(); say('gear', { slot, id, was }); return true;
  };
  /** The next thing that fits. With only one, it goes on and off. */
  g.swap = slot => { const all = g.fits(slot); if (!all.length) return false; const i = all.indexOf(g.gear[slot]); return g.equip(slot, all.length > 1 ? all[(i + 1) % all.length] : i < 0 ? all[0] : null); };
  /** New gear goes where it belongs, if there is nothing there yet, or only what it replaces. */
  const wear = (on = true) => {
    for (const [id, slot] of Object.entries(GEAR)) {
      if (id === 'rock') continue; const has = own(id) && !(id === 'spear' && own('harpoon')), there = g.gear[slot] === id || inBag(id) || g.raft.count(id) > 0; if (has === there || (has && there)) continue;
      if (has) { if (on && (!g.gear[slot] || (id === 'harpoon' && g.gear.hand === 'spear'))) g.gear[slot] = id; else if (!away(id)) g.raft.stow(thing(id, 0, 0, { pin: 0 })); } else { if (g.gear[slot] === id) g.gear[slot] = id === 'spear' && own('harpoon') ? 'harpoon' : null; const q = inBag(id); if (q) g.bag.splice(g.bag.indexOf(q), 1); g.raft.use(id, g.raft.count(id)); }
    }
  };
  const weigh = () => { g.raft.load0 = g.bag.reduce((m, it) => m + THINGS[it.kind].dry, 0); };
  /** Moves things from the bag to a chest: these, or all of them. into: which chest, or whichever has room. Says how many moved: what has no room stays in the bag. */
  g.unload = (it, into = null) => { let n = 0; for (const q of it ? [it].flat() : [...g.bag]) if (g.raft.pack(q.kind, into)) { g.bag.splice(g.bag.indexOf(q), 1); n++; } weigh(); if (n) say('stow', { it: [it].flat()[0] || { kind: 'timber' }, n }); return n; };
  /** Carries up to n of a kind from one place to another: 'bag', a chest, or null for what lies loose on deck. pile: the very one it comes from, a pile in a chest or a list of things in the bag. Says how many went. */
  g.carry = (kind, n, from, to, pile = null) => {
    if (from === to) return 0; let k = 0; const out = () => { if (from === 'bag') { const it = Array.isArray(pile) && pile.findLast(q => g.bag.includes(q)), i = it ? g.bag.indexOf(it) : g.bag.findLastIndex(q => q.kind === kind); if (i < 0) return false; g.bag.splice(i, 1); return true; } if (from) return g.raft.unpack(kind, from, pile); const a = g.raft.deck.find(q => q.kind === kind && !q.goods && !THINGS[kind].stays); if (!a) return false; if ((a.n || 1) > 1) { a.n--; g.raft.size(a); } else g.raft.deck.splice(g.raft.deck.indexOf(a), 1); return true; }, fits = () => (to === 'bag' ? hasRoom(g.bag, kind, g.room()) : g.raft.fits4(kind, to));
    while (k < n && fits() && out()) { if (to === 'bag') g.bag.push(thing(kind, 0, 0, { pin: 0, n: 1 })); else g.raft.pack(kind, to); k++; } g.raft.settle(); weigh(); if (k) say(to === 'bag' ? 'fill' : 'stow', { it: { kind }, n: k }); return k;
  };
  /** From now on the piles of a kind in the bag keep apart, each under a number. */
  const apart = kind => { let s = 1 + Math.max(0, ...g.bag.map(q => q.s || 0)); for (const q of stacks(g.bag)) if (q.kind === kind) { for (const it of q.items) it.s = s; s++; } return s; };
  /** Halves a pile where it lies, in the bag or in a chest: half of it takes a place of its own. */
  g.halve = (from, pile) => {
    if (from !== 'bag') { const ok = !!from && g.raft.split(from, pile); if (ok) say('fill', { it: { kind: pile.kind }, n: 1 }); return ok; }
    if (pile.length < 2 || stacks(g.bag).length >= g.room()) return false; const s = apart(pile[0].kind); for (const q of pile.slice(Math.ceil(pile.length / 2))) q.s = s; say('fill', { it: pile[0], n: 1 }); return true;
  };
  /** Puts a pile onto another of its kind, where they lie. */
  g.merge = (from, a, b) => { if (from !== 'bag') return from ? g.raft.merge(from, a, b) : 0; if (a[0] === b[0] || a[0].kind !== b[0].kind) return 0; const n = Math.min(a.length, bulk(a[0].kind) - b.length); if (n < 1) return 0; apart(a[0].kind); for (const q of a.slice(-n)) q.s = b[0].s; say('fill', { it: a[0], n: 1 }); return n; };
  g.canBag = kind => hasRoom(g.bag, kind, g.room());
  /** The other way: up to n of a kind out of a chest and into the bag. */
  g.fill = (kind, from, n = 1) => { let k = 0; while (k < n && hasRoom(g.bag, kind, g.room()) && g.raft.unpack(kind, from)) { g.bag.push(thing(kind, 0, 0, { pin: 0, n: 1 })); k++; } weigh(); if (k) say('fill', { it: { kind }, n: k }); return k; };
  g.rename = (box, name) => { name = String(name || '').trim().slice(0, 16); if (!name) return false; box.name = name; return true; };
  /** Throws one thing out of the bag. */
  g.empty = it => { const i = g.bag.indexOf(it); if (i < 0 || THINGS[it.kind].gear) return false; g.bag.splice(i, 1); weigh(); if (g.site) g.site.things.push(thing(it.kind, g.raft.width / 2 + 0.8, 0.8, { pin: 0, loose: true })); say('toss', { it }); return true; };
  function climbOut() {
    const d = g.dive, S = g.site, q = g.seen[g.place.key]; q.locked = S.things.some(t => t.kind === 'chest') && (q.locked || S.locked);  g.jar = d.jar; g.last = { why: d.done, deepest: d.deepest, t: d.t }; g.phase = 'deck';
    for (let i = 0; i < 60 * 60 && (i < 60 || S.things.some(t => t.loose && t.y > 0.2 && Math.abs(t.y - t.was) > 1e-3)); i++) { for (const t of S.things) t.was = t.y; sink(S, 1 / 60); }   // whatever is still falling comes to rest
    // What floats up again waits beside the raft until you come for it: nothing you had is ever gone. Climbing out, you hook it in as far as the bag has room.
    const up = S.things.filter(t => t.loose && t.y < 0.6), edge = g.raft.width / 2 + 0.8; for (const t of up) t.x = clamp(t.x, -edge - 5, edge + 5);
    if (g.belted && ((d.stone && d.done === 'home') || g.raft.use('rock'))) g.gear.belt = 'rock';   // the rock came up again with you, or the next one is tied on
    g.bag = [...d.held]; if (d.done === 'home') for (const t of up) if (hasRoom(g.bag, t.kind, g.room())) { g.bag.push(t); S.things.splice(S.things.indexOf(t), 1); } for (const it of g.bag) { it.n = 1; it.pin = 0; } weigh();
    const lay = d.dropped.filter(it => S.things.includes(it)); say(d.done, { n: g.bag.length, gone: d.dropped.length - lay.length, lay: lay.length });
  }

  // ---- sailing
  g.canSail = () => g.phase === 'deck' && !g.asleep;
  g.startSail = () => {
    if (!g.canSail()) return false; g.phase = 'sail'; g.place = g.site = null;
    g.sail = { x: g.x, y: g.y, heading: g.look, want: g.look, trim: g.trim ?? 0, speed: 0, t: 0, gone: 0, lean: 0, pull: null, drift: [], next: 6, hook: null, from: g.sea.near(g.x, g.y, NEAR)[0]?.key || null, near: null }; say('sailing'); return true;
  };
  g.anchor = why => { if (g.phase !== 'sail') return; const s = g.sail; g.x = s.x; g.y = s.y; g.look = s.heading; g.trim = s.trim; g.phase = 'deck'; g.sail = null; g.track.push([g.x, g.y]); const p = here(); say('anchored', { why, place: p }); };
  /** The nearest thing adrift that the hook would reach. */
  g.reach = () => g.sail?.drift.filter(it => Math.abs(it.x) <= hookReach(g.raft)).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0] || null;
  /** Throws the hook at something adrift. */
  g.hookAt = it => { const s = g.sail; if (!s || s.hook || !it || Math.abs(it.x) > hookReach(g.raft)) return false; s.hook = { it, t: 0 }; say('hook'); return true; };
  function underSail(dt, ask) {
    const s = g.sail, r = g.raft, w = g.wind(); s.t += dt; g.pass(dt * HOURS); if (ask.trim != null) s.trim = clamp(ask.trim, -1, 1); if (ask.want != null) s.want = ask.want;
    const p = g.sea.near(s.x, s.y, NEAR + 0.5)[0], fresh = p && p.key !== s.from && Math.hypot(p.x - s.x, p.y - s.y) < NEAR; if (s.from && !g.sea.near(s.x, s.y, NEAR).some(q => q.key === s.from)) s.from = null;
    sailOn(s, w, dt, { leeboard: own('leeboard'), load: r.heavy() * (own('lashings') && !r.iso ? 0.6 : 1), slow: (fresh ? 0.42 : 1) * (own('sail2') ? 1.3 : 1) * (r.iso ? r.drag() : 1 - 0.022 * (r.width - 5.8)), stiff: own('outrigger') ? 0.6 : 1 });
    if (p?.kind === 'island') { const ox = s.x - p.x, oy = s.y - p.y, q = Math.hypot(ox, oy) || 1e-6; if (q < SHORE) { s.x = p.x + ox / q * SHORE; s.y = p.y + oy / q * SHORE; s.speed *= 0.96; } }   // the shore turns you aside
    g.x = s.x; g.y = s.y; g.look = s.heading; if (fresh && s.near !== p.key) { s.near = p.key; say('near', { place: p }); } if (!fresh) s.near = null;
    // The swell, and leaning against it.
    const wet = g.squall(); if (wet > 0 && !s.wet) { s.wet = true; say('squall'); if (r.iso) g.pour(2); else if (own('rain')) { for (let i = 0; i < 2; i++) r.stow(thing('water', 0, 0)); say('caught'); } } else if (!wet) s.wet = false;
    const a = ((0.022 + 0.034 * w.force + 0.025 * s.pull.slide) * (own('sail2') ? 1.2 : 1) * (1 + 0.05 * g.out()) + 0.05 * wet) * ramp(s.t, 0, 2); s.lean = clamp(ask.lean ?? 0, -1, 1); const to = s.lean * (r.width / 2 - 0.3), run = 3.4 * dt; r.body += clamp(to - r.body, -run, run);
    if (r.iso) r.step(dt, { way: ask.way }); else r.step(dt, { swell: a * (Math.sin(s.t * 1.25) + 0.5 * Math.sin(s.t * 2.05 + g.day)), heave: a * 0.7 * Math.sin(s.t * 1.7) });
    // Things adrift come up on the bow and fall behind. There is more of it down the wind from something broken.
    const past = (0.55 + s.speed * 0.95) * dt; g.ran = ((g.ran || 0) + past) % 256; for (const it of s.drift) it.x -= past; s.drift = s.drift.filter(it => it.x > -12 - r.width / 2); s.next -= dt * (0.45 + s.speed * 0.35);
    if (s.next < 0) { const rich = g.sea.near(s.x, s.y, 7).some(q => q.kind === 'wreck' || q.kind === 'town'); s.next = luck.range(...DRIFT) * (rich ? 0.6 : 1); s.drift.push(thing(adrift(luck.next()), 10 + r.width / 2, 0, { bob: luck.range(0, 6), off: luck.range(-3, 3) })); }
    if (s.hook) { s.hook.t += dt; const it = s.hook.it; if (s.hook.t > 0.75) { s.hook = null; if (s.drift.includes(it)) { s.drift.splice(s.drift.indexOf(it), 1); r.stow({ ...it, x: 0, y: 0 }); g.count.hooked++; say('hooked', { it }); } } }
  }
  // ---- fishing off the raft, wherever it lies
  g.canFish = () => g.phase === 'deck' && own('handline') && !g.asleep;
  g.startFish = () => { if (!g.canFish()) return false; g.phase = 'fish'; g.fishing = makeFishing({ luck, pole: own('reel') ? 'reel' : 'wood', rich: g.place?.trait === 'fishing', deep: g.site?.deep ?? 40, dim: g.hour < 8 || (g.hour > 16.8 && g.hour < 20) }); say('fishing'); return true; };
  g.stopFish = () => { if (g.phase !== 'fish') return false; g.phase = 'deck'; g.fishing = null; say('reeled'); return true; };
  function fishing(dt, ask) {
    const f = g.fishing; if (f.stage !== 'ready' && f.stage !== 'load') g.pass(dt * FISHING); f.step(dt, ask.thumb, ask.crank ?? null);
    for (const e of f.events.splice(0)) { if (e.type === 'landed') { for (let i = 0; i < e.n; i++) g.raft.stow(thing('fish', 0, 0)); g.count.fish += e.n; for (let i = 0; i < e.bones; i++) g.raft.stow(thing('bone', 0, 0)); } say(e.type, e); }
  }

  g.step = (dt, ask = {}) => {
    if (g.frail) ask.run = false; g.clock += dt; if (!g.asleep && (g.phase === 'deck' || g.phase === 'sail')) listen(dt); if (g.asleep) { g.dream(dt * g.asleep.rate); if (g.raft.iso) { g.raft.halt(); g.raft.step(dt); if (g.asleep) g.raft.person.doing = 'sleep'; } return; } g.raft.tired = g.tired;
    if (g.phase === 'dive') { g.pass(dt * DIVING); g.dive.step(dt, ask); for (const e of g.dive.events.splice(0)) { g.events.push(e); const n = HURTS[e.type]; if (n && g.harm(n)) g.dive.done ||= 'faint'; } if (g.dive.done) { const out = g.dive.done === 'blackout' && g.harm(1 / 3); climbOut(); if (out || g.last.why === 'faint') g.swoon(); } }
    else if (g.phase === 'ashore') afoot(dt, ask);
    else if (g.phase === 'sail') underSail(dt, ask);
    else if (g.raft.iso) { if (g.phase === 'fish') fishing(dt, ask); else { if (!ask.still) g.pass(owed > 0 ? Math.min(owed, dt * 1.2) : dt * RESTING); owed = Math.max(0, owed - dt * 1.2); g.raft.step(dt, ask); } }
    else { if (g.phase === 'fish') fishing(dt, ask); const lean = g.raft.load().turn - 1.5 * g.raft.body, far = g.raft.width / 2 - 0.9, to = Math.abs(lean) < 1 ? 0 : clamp(-lean / 1.5, -far, far); g.raft.body += (to - g.raft.body) * Math.min(1, dt * 2); g.raft.step(dt, { swell: 0.012 * Math.sin(g.raft.t * 1.1), hover: ask.hover }); }
  };

  // ---- eating, drinking and the fire
  let owed = 0; const takes = h => { owed += h; };   // work takes a while: the clock catches up as you do it
  const spend = (kind, from = null) => { const q = inBag(kind); if (q && (from === 'bag' || !g.raft.count(kind))) { g.bag.splice(g.bag.indexOf(q), 1); weigh(); return true; } return g.raft.use(kind); };   // out of the bag, or a chest
  g.eat = (kind, from) => { const k = THINGS[kind]; if (!k?.eat || !g.canEat(kind) || !spend(kind, from)) return false; g.ate(kind); say('ate', { it: { kind } }); return true; };
  g.drink = from => { if (!g.canDrink()) return false; if (!spend('water', from)) return !from && g.sip(); g.drank(); say('drank'); return true; };
  hangStations(g, { say, takes, weigh, own });

  // ---- learning and making. Finds are taken from the deck.
  /** How many of a kind you have, in the chests, on deck and in the bag, and taking so many of them, out of the chests first. */
  g.have = kind => g.raft.count(kind) + g.bag.reduce((n, q) => n + (q.kind === kind ? 1 : 0), 0);
  const pay = finds => { for (const [k, n] of Object.entries(finds)) { const kind = FOUND(k), q = Math.min(n, g.raft.count(kind)); g.raft.use(kind, q); for (let i = q; i < n; i++) g.bag.splice(g.bag.findLastIndex(b => b.kind === kind), 1); } weigh(); };
  const short = finds => Object.entries(finds).map(([k, n]) => [k, n - g.have(FOUND(k))]).filter(([, n]) => n > 0);
  /** What can be done about a step: { state, act, ok, lacks, before, why }. It is learned once what comes before it is known, and made once that stands or is worn. */
  g.tech = id => {
    const s = techStep(id); if (s.side && g.raft.iso) return { state: 'gone' }; if (!s.now) return { state: 'planned' }; if (own(id)) return { state: 'yours' };
    const knows = g.known.has(id), before = s.needs.filter(n => !own(n) && !(g.known.has(n) && !knows)); if (before.length && !knows) return { state: 'locked', before };
    const act = knows ? 'make' : 'study', lacks = short(knows ? s.build : s.study), ok = !lacks.length && !before.length && g.phase === 'deck';
    return { state: knows ? 'known' : 'open', act, ok, lacks, before, why: before.length ? 'first' : lacks.length ? 'lacks' : ok ? '' : 'busy' };
  };
  g.study = id => { const t = g.tech(id); if (t.act !== 'study' || !t.ok) return false; pay(techStep(id).study); g.known.add(id); g.count.studied++; if (id === 'bundles') { g.made.add(id); fit(); } say('learned', { id }); return true; };
  g.make = (id, x = null) => {
    const t = g.tech(id); if (t.act !== 'make' || !t.ok) return false; pay(techStep(id).build); g.made.add(id); g.count.made++; if (techStep(id).coat) { if (g.raft.iso) g.raft.coat(...g.raft.squares()[0], techStep(id).coat); } else if (techStep(id).gives) g.raft.stow(thing(techStep(id).gives, 0, 0, { pin: 0 })); else if (id === 'crates') g.raft.put(thing('box', 0, 0, { pin: 0, big: true }), 'deck', x); else if (standing(id)) { const it = thing(standing(id), 0, 0, { pin: 0 }); if (x == null) g.raft.stow(it); else g.raft.put(it, 'deck', x); } fit(); wear(); say('made', { id }); return true;
  };
  /** A square of deck is about half of what a whole section used to be. */
  const costOf = p => (p.id === 'section' && g.raft.iso ? SQUARE : p.cost); g.costOf = costOf;
  /** How things stand with something in the build menu: { ok, done, locked, lacks, full, first: what has to stand before it }. */
  g.plan = id => {
    const p = piece(id), done = !!p.once && own(p.step), locked = !!p.step && !g.known.has(p.step) && !own(p.step), lacks = short(costOf(p)), full = p.how === 'widen' ? (g.raft.iso ? g.raft.tiles.size : g.raft.width) >= g.raft.most : p.how === 'under' ? g.raft.room(p.kind, 0, 99) == null : p.coat ? !!g.raft.iso && !g.raft.bare(p.coat).length : false, first = !locked && !done && p.step && p.id !== 'bottles' ? g.tech(p.step).before || [] : [];
    return { p, done, locked, lacks, full, first, n: p.kind && g.raft.iso && p.how === 'deck' ? g.raft.deck.filter(it => it.kind === p.kind && !it.big === !p.big).length : 0, gone: g.raft.iso && p.how === 'under', ok: g.phase === 'deck' && !(g.raft.iso && p.how === 'under') && !done && !locked && !lacks.length && !full && !first.length };
  };
  /** Builds it, at x where that matters. */
  g.build = (id, x = 0) => {
    const { p, ok } = g.plan(id); if (!ok) return false; if (g.raft.iso && x && typeof x === 'object' && (p.how === 'widen' ? !g.raft.edges().some(q => q[0] === x.x && q[1] === x.y) : p.kind && g.raft.fits(p.kind, x.x, x.y, x.turn))) return false; if (p.once || !g.raft.iso && p.step && !own(p.step)) { const did = g.make(id, x); if (did) say('build', { id, how: p.how }); return did; }
    if (p.coat) { const at = x && typeof x === 'object' ? x : null, [i, j] = at ? [at.x, at.y] : g.raft.bare(p.coat)[0]; if (!g.raft.iso || !g.raft.coat(i, j, p.coat)) return false; pay(p.cost); if (!own(p.step)) { g.made.add(p.step); g.count.made++; } say('build', { id, how: p.how }); return true; }
    if (p.how === 'under' && (x = g.raft.room(p.kind, x, 99)) == null) return false; pay(costOf(p)); if (p.gives) { if (!away(p.gives)) g.raft.stow(thing(p.gives, 0, 0, { pin: 0 })); } else g.raft.put(thing(p.kind, 0, 0, { pin: 0, ...(p.big && { big: true }) }), p.how, x); if (p.step && !own(p.step)) { g.made.add(p.step); g.count.made++; fit(); } g.raft.tidy(); say('build', { id, how: p.how }); return true;
  };
  /** What a placed thing was made of, or null for what the raft can't do without and for loose finds. */
  const madeOf = it => { const p = PIECES.find(q => q.kind === it.kind && q.how !== 'widen' && !q.big === !it.big); return p ? { p, finds: p.cost } : null; };
  /** What you get back for it. */
  g.worth = it => madeOf(it)?.finds || {};
  /** Why it can't be taken off the raft, or '' if it can: 'needed' (mast, bed and pole), 'loose', 'last' (the only chest) or 'goods' (what is in it fits nowhere else). */
  g.fast = it => { if (!madeOf(it)) return THINGS[it.kind].stays ? 'needed' : 'loose'; if (it.kind !== 'box') return ''; const r = g.raft; if (r.boxes().length < 2) return 'last'; return r.boxes().reduce((n, b) => n + (b === it ? 0 : r.placesOf(b) - b.goods.length), 0) < it.goods.length && r.iso ? 'goods' : ''; };
  /** Takes something off the raft again, and gives back all it was made of. What is in a chest moves to the others. */
  g.undo = it => {
    const m = madeOf(it), why = g.phase === 'deck' && g.fast(it); if (g.phase !== 'deck') return false; if (why) { say('no', { why }); return false; }
    g.raft.take(it); if (m.p.step && !g.raft.deck.some(q => q.kind === it.kind && !q.big === !it.big)) g.made.delete(m.p.step); for (let i = Math.floor(it.jugs || 0); i > 0; i--) g.raft.stow(thing('water', 0, 0)); for (const q of it.goods || []) g.raft.stow(thing(q.kind, 0, 0, { n: q.n, pin: 0 })); for (const [k, n] of Object.entries(m.finds)) g.raft.stow(thing(FOUND(k), 0, 0, { n, pin: 0 })); say('undo', { it }); return true;
  };
  /** Takes squares of deck away, [[i, j], ...], and gives back what they were made of. */
  g.undoTiles = all => { const coats = all.flatMap(([i, j]) => [...g.raft.coats(i, j)]); if (g.phase !== 'deck' || !g.raft.iso || !g.raft.dropTiles(all)) return false; for (const f of coats) for (const [k, n] of Object.entries(PIECES.find(p => p.coat === f).cost)) g.raft.stow(thing(k, 0, 0, { n, pin: 0 })); for (const [k, n] of Object.entries(costOf(piece('section')))) g.raft.stow(thing(k, 0, 0, { n: n * all.length, pin: 0 })); say('undo', { it: { kind: 'timber' } }); return true; };
  /** Moves something that stands on the raft you walk on. at: { x, y, turn }. */
  g.shift = (it, at) => { if (g.phase !== 'deck' || !g.raft.move(it, at)) return false; say('move', { it }); return true; };

  // ---- one step back, for as long as you are building: the raft, its goods and what you know, as they were before the last change
  let past = null; const shot = () => ({ tiles: new Set(g.raft.tiles), skin: new Map(g.raft.skin), deck: g.raft.deck.map(it => [it, { ...it, goods: it.goods?.map(q => ({ ...q })) }]), known: new Set(g.known), made: new Set(g.made), bag: [...g.bag], gear: { ...g.gear }, count: { ...g.count }, at: [g.raft.person?.x, g.raft.person?.y] });
  for (const k of ['build', 'undo', 'undoTiles', 'shift', 'study']) { const act = g[k]; g[k] = (...a) => { const was = g.raft.iso ? shot() : null, did = act(...a); if (did && was) past = was; return did; }; }
  g.forget = () => { past = null; }; g.canBack = () => !!past;
  g.back = () => { const w = past, r = g.raft; if (!w || g.phase !== 'deck') return false; past = null; r.tiles = w.tiles; r.skin = w.skin; r.deck.splice(0, r.deck.length, ...w.deck.map(([it, was]) => Object.assign(it, was))); g.known = w.known; g.made = w.made; g.bag = w.bag; g.gear = w.gear; g.count = w.count; [r.person.x, r.person.y] = w.at; r.settle(); fit(); weigh(); say('back'); return true; };
  /** Throws one of a kind over the side. Where there is a bottom, it can be fetched again. */
  g.toss = (kind, from) => { if (THINGS[kind].gear) return false; if (from === 'bag') { const q = inBag(kind); return !!q && g.empty(q); } if (from ? !g.raft.unpack(kind, from) : !g.raft.use(kind)) return false; if (g.site && g.phase === 'deck') g.site.things.push(thing(kind, g.raft.width / 2 + 0.8, 0.8, { pin: 0, loose: true })); say('toss', { it: { kind } }); return true; };
  const fit = () => { if (!g.raft.iso) g.raft.places = own('crates') ? 18 : PLACES_IN; if (g.raft.iso) { g.raft.most = own('outrigger') ? WIDE : MOST; return; } g.raft.most = own('outrigger') ? WIDEST : ONE_HULL; g.raft.arm = own('outrigger') ? 26 : 0; };

  // ---- what you make of the sky
  /** Marks a sign on the chart: a line from here, the way it was seen. Whether it means anything is for you to say. */
  /** The signs of rare places, by what gives them away. */
  const told = new Map(); let ears = 0;
  /** Whether you have found a place that gives itself away like this before, and which it was. */
  g.reads = kind => Object.values(g.seen).some(p => TRAITS[p.trait]?.sign === kind || GUESTS[p.guest]?.sign === kind) ? RARE[kind] : null;
  /** Now and then you look up: a sign of a rare place is told once a day, and a bell goes on tolling while you are near enough. */
  function listen(dt) {
    if ((ears -= dt) > 0) return; ears = 1; for (const s of g.signs()) { if (!RARE[s.kind] || s.place === g.place) continue; const t = g.clock, bell = s.kind === 'bell', was = told.get(s.id), side = Math.sin((s.bearing - (g.sail ? g.sail.heading : g.look)) * Math.PI / 180) * 5; if (was?.day !== g.day) { told.set(s.id, { day: g.day, at: t }); say(bell ? 'tolls' : 'clue', { sign: s, first: true, it: { x: side } }); } else if (bell && t - was.at > 24 - 12 * s.near) { was.at = t; say('tolls', { sign: s, it: { x: side } }); } }
  }
  g.marked = sign => g.notes.some(n => n.day === g.day && n.id === sign.id && Math.hypot(n.x - g.x, n.y - g.y) < 1.5);
  g.note = sign => { if (g.marked(sign)) return false; g.notes.push({ day: g.day, hour: g.hour, x: g.x, y: g.y, bearing: sign.bearing, kind: sign.kind, id: sign.id }); say('noted', { sign }); return true; };
  g.lines = () => g.notes.filter(n => own('log') || n.day >= g.day - 1);

  /** Whether the anchor holds here tonight. In open water it finds no bottom, and off bare rock it drags in a wind. */
  g.holds = () => !!g.place && !(TRAITS[g.place.trait].bad && g.wind().force > 0.95);
  hang(g, {
    own, say, here, stow: kind => g.raft.stow(thing(kind, 0, 0)), newDay: () => { g.dives = 0; g.sky = g.sea.day(g.day); if (g.place) stock(g.place); },
    /** Onto the bedroll, and up again beside it. */
    bed: down => { const r = g.raft, b = r.iso && r.deck.find(q => q.kind === 'bedroll'); if (!b) return; r.halt(); if (down) Object.assign(r.person, { x: b.x, y: b.y, face: (b.turn || 0) * Math.PI / 2 - Math.PI / 2, speed: 0, doing: 'sleep' }); else r.person.doing = null; },
  });

  // ---- dev mode: out of nowhere
  /** Puts n of a kind in the chest or the bag. Says how many found a place. */
  g.give = (kind, n = 1, to = 'chest') => { let k = 0; for (; k < n; k++) { if (to === 'bag') { if (!hasRoom(g.bag, kind, g.room())) break; g.bag.push(thing(kind, 0, 0, { pin: 0, n: 1 })); } else if (!g.raft.pack(kind)) break; } weigh(); return k; };
  g.clearOut = to => { if (to === 'bag') g.bag.length = 0; else { for (const b of g.raft.boxes()) b.goods.length = 0; for (const a of g.raft.deck.filter(a => !THINGS[a.kind].stays)) g.raft.take(a); } weigh(); };
  /** Learns and makes a step, or takes it back. */
  g.grant = (id, yes = true) => { const kind = standing(id), there = g.raft.deck.find(a => a.kind === kind); if (yes) { g.known.add(id); g.made.add(id); if (kind && !there) g.raft.stow(thing(kind, 0, 0, { pin: 0 })); } else { g.known.delete(id); g.made.delete(id); if (there) g.raft.take(there); } fit(); wear(); };
  /** Moves the raft to the nearest place of a sort. */
  g.goTo = trait => { if (g.phase !== 'deck') return false; for (const far of [12, 40, 120]) { const p = g.sea.near(g.x, g.y, far).filter(q => q.trait === trait).sort((a, b) => Math.hypot(a.x - g.x, a.y - g.y) - Math.hypot(b.x - g.x, b.y - g.y))[0]; if (p) { g.x = p.x; g.y = p.y + (p.kind === 'island' ? -SHORE : 0); here(); g.track.push([g.x, g.y]); return !!g.place; } } return false; };

  // ---- keeping it
  g.save = () => { for (const [k, s] of g.isles) if (g.seen[k]) g.seen[k].isle = { v: s.land ? `land${LAID}` : LAYOUT, day: s.day, spots: s.spots.map(q => (q.left === Infinity ? -1 : q.left)), things: s.things.map(t => [t.kind, +t.x.toFixed(2), +t.y.toFixed(2), ...(t.holds ? [t.holds] : [])]) }; return {
    v: 2, seed, day: g.day, hour: g.hour, x: g.x, y: g.y, look: g.look, trim: g.trim, jar: g.jar, ...g.clockSave(), known: [...g.known], made: [...g.made], notes: g.notes.slice(-60), track: g.track.slice(-80), seen: g.seen, count: g.count,
    width: g.raft.width, ...(g.raft.iso && { coats: 1 }), deck: g.raft.deck.map(a => { const more = { ...(a.jugs && { jugs: +a.jugs.toFixed(3) }), ...(a.big && { big: true }), ...(a.more && { more: a.more }) }, any = Object.keys(more).length; return [a.kind, a.x, a.n, ...(a.goods ? [a.goods.map(q => [q.kind, q.n]), a.name] : any ? [null, null] : []), ...(any ? [more] : [])]; }), ...(g.raft.iso ? { floor: g.raft.squares().map(([i, j]) => { const f = g.raft.coats(i, j); return f ? [i, j, f] : [i, j]; }), lay: g.raft.deck.map(a => [a.y, a.turn || 0]), stand: [+g.raft.person.x.toFixed(2), +g.raft.person.y.toFixed(2)] } : {}), under: g.raft.under.map(a => [a.kind, a.x]), bag: (g.walk?.held || g.bag).map(h => (h.s == null ? h.kind : [h.kind, h.s])), gear: { ...g.gear }, geared: 1,
    sites: [...g.sites].map(([k, s]) => [k, s.things.map(t => [t.kind, +t.x.toFixed(2), +t.y.toFixed(2), +t.pin.toFixed(1), t.loose ? 1 : 0, ...(t.holds ? [t.holds] : [])]), s.glows.map(q => (q.taken ? 1 : 0)), left(s), s.hunters.length]),
  }; };
  let old = 0;   // a voyage from before gear was a thing among others: 2, before there were slots
  /** Voyages from before the sea bed was reshaped: nothing is left inside a slope, or hanging over one. */
  function restore(d) {
    for (const k of ['day', 'hour', 'x', 'y', 'look', 'trim', 'jar', 'notes', 'track', 'seen', 'count']) if (d[k] !== undefined) g[k] = d[k];
    g.clockLoad(d); g.known = new Set(d.known); g.made = new Set(d.made); if (g.known.has('bundles')) g.made.add('bundles'); const aboard = ([k, , n, goods, name, more]) => ({ kind: k, n: n || 1, ...more, ...(goods ? { goods: goods.map(([kind, m]) => ({ kind, n: m })), ...(name ? { name } : {}) } : {}) }); if (d.floor) { g.raft = makeDeck(d.floor.map(([i, j]) => `${i},${j}`)); for (const [i, j, f] of d.floor) for (const q of f || '') g.raft.coat(i, j, q); d.deck.forEach((a, i) => g.raft.lay(aboard(a), { x: a[1], y: d.lay[i][0], turn: d.lay[i][1] })); [g.raft.person.x, g.raft.person.y] = d.stand; } else g.raft = makeRaft(d.width); if (!d.floor) for (const [k, x, n, goods, name] of d.deck) g.raft.put(thing(k, 0, 0, { n, pin: 0, ...(goods ? { goods: goods.map(([kind, m]) => ({ kind, n: m })), ...(name ? { name } : {}) } : {}) }), 'deck', x); for (const [k, x] of d.under) g.raft.put(thing(k, 0, 0), 'under', x); g.bag = (d.bag || (d.haul || []).flatMap(([k, n]) => Array(n).fill(k))).map(k => (Array.isArray(k) ? thing(k[0], 0, 0, { pin: 0, n: 1, s: k[1] }) : thing(k, 0, 0, { pin: 0, n: 1 }))); if (d.gear) Object.assign(g.gear, d.gear); else g.gear.belt = d.rock ? 'rock' : null; if (!d.geared) old = d.gear ? 1 : 2; weigh();
    for (const [key, things, glows, fish, hunters] of d.sites) { const s = g.seen[key], p = s && g.sea.near(s.x, s.y, 0.5).find(q => q.key === key); if (!p) continue; const site = siteOf(p); site.things = things.map(([k, x, y, pin, loose, holds]) => thing(k, x, rest(site, k, x, y), { pin, loose: !!loose, ...(holds ? { holds } : {}) })); glows.forEach((t, i) => { if (site.glows[i]) site.glows[i].taken = !!t; }); keepOnly(site, fish); if (hunters != null) site.hunters.length = Math.min(site.hunters.length, hunters); }
    luck = seeded(seed * 31 + g.day * 101 + 7);
  }
  /** The chest you set out with. A voyage from before there were chests is given as many as its goods need. */
  const chest = x => g.raft.put(thing('box', 0, 0, { pin: 0 }), 'deck', x);
  if (saved) { restore(saved); fit(); if (g.raft.iso) { /* it is all there */ } else if (!g.raft.boxes().length) { chest(-0.85); g.raft.tidy(); if (g.raft.deck.some(a => !THINGS[a.kind].stays)) { chest(1.4); g.raft.tidy(); } } if (iso && !g.raft.iso) { g.raft = fromSide(g.raft, own); fit(); for (const [id, kind] of Object.entries(CATCH)) if (own(id)) g.raft.put(thing(kind, 0, 0), 'deck'); weigh(); } } else { if (!g.raft.iso) chest(-0.85); g.look = g.sea.blows; for (const k of ['water', 'fish', 'cord', 'cord', 'plastic', 'plastic', 'plastic']) g.raft.stow(thing(k, 0, 0, { pin: 0 })); }
  // A voyage from when cord lashed all of the raft at once, and racks stood in every chest, keeps both.
  if (saved && !saved.coats && g.raft.iso) { if (own('lashings')) for (const [i, j] of g.raft.squares()) g.raft.coat(i, j, 'l'); if (own('crates')) for (const b of g.raft.boxes()) b.more = 6; }
  if (old) { if (g.gear.belt && !g.raft.use('rock')) g.gear.belt = null; wear(old > 1); weigh(); }
  g.sky = g.sea.day(g.day); g.eve = g.day > 1 ? g.sea.day(g.day - 1) : null; fit(); here(); return g;
}
export { PLACES, TRAITS };
