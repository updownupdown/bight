// Whole days played by bots that read the sky well, badly, or not at all: node tools/days.mjs [days] [seeds]
import { angler } from '../src/fishing.js';
import { makeRun, FOUND } from '../src/run.js';
import { trip } from './walker.mjs';
import { makeBot } from '../src/bot.js';
import { THINGS } from '../src/things.js';
import { STEPS } from '../src/tech.js';
import { turn, pull, cross } from '../src/sea.js';

const HAND = process.env.HAND;   // 'bar': always dive with the bar
const WISH = ['bar', 'fins', 'bag', 'spear', 'lashings', 'reel', 'bell', 'hearth', 'rain', 'pots', 'kiln', 'barbs', 'bronze', 'harpoon', 'hose', 'leeboard', 'goggles', 'boil', 'log', 'bundles', 'spyglass', 'sail2', 'solar', 'outrigger'];
/** What a player with a plan is after: the lacks of the next few steps within reach. */
const plan = g => { const need = {}; let n = 0; for (const id of WISH) { const s = g.tech(id); if (!s.lacks || n >= 4) continue; n++; for (const [k, q] of s.lacks) need[FOUND(k)] = Math.max(need[FOUND(k)] || 0, q); } return need; };
export function days(seed, { until = 10, reads = 'well', log, iso = false } = {}) {
  const g = makeRun(seed, null, { iso: true, land: !process.env.SIDE }).begin(), a = { x: 0, y: 0 }, t = { places: 0, dives: 0, out: 0, hungry: 0, thirsty: 0, lost: 0, miles: 0, steps: [], secs: 0, empty: 0, kinds: {}, news: {}, out10: 0, built: {}, hooked: 0 }; const met = new Set(), fresh = k => { if (!met.has(k)) { met.add(k); (t.news[g.day] ||= []).push(k); } }; let q = seed;
  const luck = () => (q = (q * 16807) % 2147483647) / 2147483647, ev = () => { for (const e of g.events.splice(0)) if (e.type === 'overboard') t.lost += e.it.n || 1; };
  // Whatever the raft needs is built as soon as it can be: length first, then lift, then another chest.
  const raise = () => { for (let i = 0; i < 6; i++) { const need = plan(g), r = g.raft, spare = o => Object.entries(o).every(([k, n]) => r.count(k) - n >= Math.min(need[k] || 0, 2) || r.load().low > 0.4), L = r.load(), x = -Math.sign(L.turn) * (r.width / 2 - 1); const id = ['section', L.low > 0.25 ? 'barrel' : '', L.low > 0.35 ? 'bottles' : '', L.low > 0.4 ? 'glass' : '', r.room4() - r.used() < 2 ? 'box' : ''].find(id => id && g.plan(id).ok && spare(g.costOf(g.plan(id).p))); if (!id) break; g.build(id, r.iso ? null : id === 'box' ? 1.6 : x); t.built[id] = (t.built[id] || 0) + 1; } };
  const stow = () => { for (const it of [...g.bag]) { fresh(`find ${it.kind}`); const L = g.raft.load(); if (L.low < 0.5 || plan(g)[it.kind] || THINGS[it.kind].food) g.unload(it); if (g.bag.includes(it)) g.empty(it); } g.equip('belt', g.raft.count('rock') > 2 ? 'rock' : null); raise(); };
  const dive = () => { const need = g.raft.food() < 2, lacks = plan(g); if (g.own('bar') && g.fits('hand').length > 1) g.equip('hand', g.seen[g.place.key]?.locked || (HAND === 'bar') ? 'bar' : g.fits('hand')[0]); g.startDive(g.dives % 2 ? -g.site.side : g.site.side); const b = makeBot(g.dive, { nerve: 6, greed: 3.5, want: need ? 'food' : null, wish: k => (lacks[k] ? 3 : 1) }); let i = 0; while (g.phase === 'dive') { if (i++ > 6000) { g.dive.held.length = 0; g.dive.done = 'home'; } g.step(1 / 60, b(a)); t.secs += 1 / 60; } t.dives++; if (g.last.why === 'blackout') t.out++; ev(); stow(); };
  const visited = new Set();
  let days0 = 0; while (g.day <= until && days0++ < until) {
    const today = g.day; let stops = 0, guard = 0;
    while (g.isDay() && g.day === today && guard++ < 12) {
      if (!g.place && g.inReach() && g.comeIn()) { for (let i = 0; i < 200 && !g.place; i++) g.step(1 / 60); ev(); }
      if (g.place && !visited.has(g.place.key + today)) { visited.add(g.place.key + today); stops++; fresh(`place ${g.place.trait}`); t.places++; t.kinds[g.place.kind] = (t.kinds[g.place.kind] || 0) + 1; if (g.place.kind === 'island') { for (let z = 0; z < 2 && g.land(); z++) { const lack = plan(g); trip(g, k => (k === 'water' ? (g.raft.count('water') < 4 ? 3 : 0) : ['look', 'tools'].includes(k) ? 5 : (lack[k] ? 5 : 0) + (g.raft.count(k) < 3 ? 2 : 0))); t.walks = (t.walks || 0) + 1; ev(); stow(); } g.fetch('water'); for (const k of ['rock', 'clay', 'timber', 'sand']) { const want = plan(g)[k] || 0; for (let z = 0; z < 2 && (g.raft.count(k) < Math.max(k === 'timber' ? 3 : 1, want + g.raft.count(k))) && g.isDay(); z++) g.fetch(k); } stow(); } for (let i = 0; i < 3 && g.canDive() && g.isDay(); i++) dive(); }
      if (!g.canSail() || !g.isDay()) break;
      // Look round, and choose.
      const s = g.signs().filter(s => (reads === 'well' ? s.true : true) && !(s.place && visited.has(s.place.key + today)) && s.far > 0.9), lee = g.own('leeboard'), w = g.wind(), can = b => pull(b, w, 0, lee).power;
      s.forEach(n => g.note(n)); const good = (reads === 'not' ? [] : s).map(n => [n, can(n.bearing) * (1.2 - n.far / 14) * (n.place && [...visited].some(v => v.startsWith(n.place.key)) ? 0.08 : 1) * (n.place?.kind === 'island' && !g.raft.count('water') ? 2 : 1)]).filter(([, v]) => v > 0.12).sort((a, b) => b[1] - a[1])[0]?.[0];
      g.look = good ? good.bearing : (w.to + (luck() - 0.5) * 50 + 360) % 360; g.startSail(); let i = 0; const from = [g.x, g.y];
      while (g.phase === 'sail' && g.isDay() && i++ < 60 * 100) { const sl = g.sail, seen = good && g.signs().find(n => n.id === good.id), best = pull(sl.heading, g.wind(), 0, lee).best; g.step(1 / 60, { trim: best, want: seen ? seen.bearing : undefined, lean: -Math.sign(g.raft.tilt) * Math.min(1, Math.abs(g.raft.tilt) * 8) }); t.secs += 1 / 60; if (i % 20 === 0) { if (g.raft.load().low < 0.6) g.hookAt(sl.drift.find(d => Math.abs(d.x) < g.raft.width / 2 + 3)); } const here = g.sea.near(g.x, g.y, 1.06)[0]; if (here && here.key !== sl.from && !visited.has(here.key + today) && g.sail) g.anchor(); }
      if (g.phase === 'sail') { g.leave(); g.furl(); } ev(); t.miles += Math.hypot(g.x - from[0], g.y - from[1]);
    }
    if (!stops) t.empty++;
    // The night.
    if (g.raft.food() < 2 && g.startFish()) { const a = angler(), h = g.hour; let i = 0; while (g.phase === 'fish' && g.raft.food() < 3 && i++ < 60 * 90) { const q = a(g.fishing, 1 / 60); g.step(1 / 60, { thumb: q, crank: q.crank }); t.secs += 1 / 60; } g.stopFish(); t.fishing = (t.fishing || 0) + g.hour - h; }
    const h0 = g.hour; g.signs().forEach(n => (reads === 'well' ? n.true : true) && g.note(n)); if (g.own('hearth')) for (let i = 0; i < 2 && g.raft.count('meal') < 1; i++) { const f = ['fish', 'mussels'].find(k => g.raft.count(k)); if (f) g.cook(f); } if (g.own('boil') && !g.raft.count('water')) g.boil();
    for (let k = 0; k < 3; k++) for (const id of WISH) { const s = g.tech(id); if (s.ok) { fresh(`${s.act} ${id}`); if (s.act === 'study') g.study(id); else { g.make(id); t.steps.push(`${id}@${g.day}`); } } }
    const r = g.raft; t.out10 = Math.max(t.out10, g.out()); { const need = plan(g); for (const [k, keep] of [['plastic', 6], ['iron', 2], ['float', 2], ['cloth', 3], ['clay', 2], ['rock', 2], ['sand', 2], ['cord', 5], ['timber', 6]]) while (r.load().low > 0.45 && r.count(k) > keep && !need[k]) r.use(k); } for (const k of ['mussels', 'fish']) while (r.food() > 5 && r.count(k)) r.use(k); log?.(`day ${g.day}: stops ${stops}, hour ${h0.toFixed(1)}→${g.hour.toFixed(1)}, at ${g.x.toFixed(0)},${g.y.toFixed(0)}, low ${r.load().low.toFixed(2)}, width ${r.width.toFixed(1)}, holds ${r.stores().map(d => d.kind + (d.n > 1 ? d.n : '') + (d.loose ? '!' : '')).join(' ')}`); g.sleep(); if (g.hunger > 1) t.hungry++; if (g.thirst > 1) t.thirsty++; ev();
  }
  t.hooked = g.count.hooked; t.width = g.raft.width; return t;
}
if (process.argv[1]?.endsWith('days.mjs')) {
  const D = +process.argv[2] || 10, N = +process.argv[3] || 8;
  if (process.argv[4]) { const t = days(+process.argv[4], { until: D, log: console.log }); for (const [d, n] of Object.entries(t.news)) console.log(`day ${d}: ${n.join(', ')}`); }
  else for (const reads of ['well', 'badly', 'not']) {
    const s = Array.from({ length: N }, (_, i) => days(i + 1, { until: D, reads })), avg = f => (s.reduce((n, q) => n + f(q), 0) / N).toFixed(1), late = q => Object.entries(q.news).filter(([d]) => +d > D - 5).length;
    console.log(`reads ${reads.padEnd(5)} over ${D} days: places ${avg(q => q.places)}, days with none ${avg(q => q.empty)}, dives ${avg(q => q.dives)} (blackouts ${avg(q => q.out)}), hungry ${avg(q => q.hungry)}, thirsty ${avg(q => q.thirsty)}, steps ${avg(q => q.steps.length)}, lost overboard ${avg(q => q.lost)}, hooked ${avg(q => q.hooked)}, width ${avg(q => q.width)}, furthest ${avg(q => q.out10 * 14)}, seconds a day ${avg(q => q.secs / D)}, of the last five days ${avg(late)} brought something new`);
    if (reads === 'well') for (const q of s.slice(0, 6)) console.log('   ', q.steps.join(' '), JSON.stringify(q.built));
  }
}
