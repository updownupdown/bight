// Whole days played by bots that read the sky well, badly, or not at all: node tools/days.mjs [days] [seeds]
import { makeRun, FOUND } from '../src/run.js';
import { makeBot } from '../src/bot.js';
import { THINGS } from '../src/things.js';
import { STEPS } from '../src/tech.js';
import { turn, pull, cross } from '../src/sea.js';

const WISH = ['solar', 'goggles', 'sail2', 'outrigger', 'fins', 'spear', 'hearth', 'lashings', 'log', 'boil', 'leeboard', 'rain', 'spyglass'];
export function days(seed, { until = 10, reads = 'well', log } = {}) {
  const g = makeRun(seed), a = { x: 0, y: 0 }, t = { places: 0, dives: 0, out: 0, hungry: 0, thirsty: 0, lost: 0, miles: 0, steps: [], secs: 0, empty: 0, kinds: {} }; let q = seed;
  const luck = () => (q = (q * 16807) % 2147483647) / 2147483647, ev = () => { for (const e of g.events.splice(0)) if (e.type === 'overboard') t.lost += e.it.n || 1; };
  const stow = () => { for (const it of g.haul.splice(0)) { const k = THINGS[it.kind], L = g.raft.load(); if (it.kind === 'timber' && g.raft.width < 6.5 && g.raft.count('timber') > 2) g.raft.put(it, 'widen', 0); else if (k.lift && it.kind === 'barrel' && L.low > 0.25 && g.raft.put(it, 'under', -Math.sign(L.turn))) continue; else if (it.kind === 'iron' && !g.raft.under.some(u => u.kind === 'iron') && g.raft.count('iron') > 1 && g.raft.put(it, 'under', 0)) continue; else if (L.low < 0.5 || k.food || it.kind === 'water') g.raft.stow(it); } };
  const dive = () => { const need = g.raft.food() < 2; g.startDive(g.dives % 2 ? -g.site.side : g.site.side); const b = makeBot(g.dive, { nerve: 6, greed: 3.5, want: need ? 'food' : null }); let i = 0; while (g.phase === 'dive') { if (i++ > 6000) { g.dive.held.length = 0; g.dive.done = 'home'; } g.step(1 / 60, b(a)); t.secs += 1 / 60; } t.dives++; if (g.last.why === 'blackout') t.out++; ev(); stow(); };
  const visited = new Set(); g.line.out = true;
  let days0 = 0; while (g.day <= until && days0++ < until) {
    const today = g.day; let stops = 0, guard = 0;
    while (g.isDay() && g.day === today && guard++ < 12) {
      if (g.place && !visited.has(g.place.key + today)) { visited.add(g.place.key + today); stops++; t.places++; t.kinds[g.place.kind] = (t.kinds[g.place.kind] || 0) + 1; if (g.place.kind === 'island') { g.fetch('water'); for (const k of ['rock', 'clay', 'timber', 'sand']) if (g.raft.count(k) < 2) g.fetch(k); stow(); } for (let i = 0; i < 3 && g.canDive(); i++) dive(); }
      if (!g.canSail()) break;
      // Look round, and choose.
      const s = g.signs().filter(s => (reads === 'well' ? s.true : true) && !(s.place && visited.has(s.place.key + today)) && s.far > 0.9), lee = g.own('leeboard'), w = g.wind(), can = b => pull(b, w, 0, lee).power;
      s.forEach(n => g.note(n)); const good = (reads === 'not' ? [] : s).map(n => [n, can(n.bearing) * (1.2 - n.far / 14) * (n.place && [...visited].some(v => v.startsWith(n.place.key)) ? 0.08 : 1) * (n.place?.kind === 'island' && !g.raft.count('water') ? 2 : 1)]).filter(([, v]) => v > 0.12).sort((a, b) => b[1] - a[1])[0]?.[0];
      g.look = good ? good.bearing : (w.to + (luck() - 0.5) * 50 + 360) % 360; g.startSail(); let i = 0; const from = [g.x, g.y];
      while (g.phase === 'sail' && i++ < 60 * 100) { const sl = g.sail, seen = good && g.signs().find(n => n.id === good.id), best = pull(sl.heading, g.wind(), 0, lee).best; g.step(1 / 60, { trim: best, want: seen ? seen.bearing : undefined, lean: -Math.sign(g.raft.tilt) * Math.min(1, Math.abs(g.raft.tilt) * 8) }); t.secs += 1 / 60; if (i % 20 === 0) { if (g.raft.load().low < 0.6) g.hookAt(sl.drift.find(d => Math.abs(d.x) < g.raft.width / 2 + 3)); if (g.line.bite > 0) g.pullLine(); } const here = g.sea.near(g.x, g.y, 1.06)[0]; if (here && here.key !== sl.from && !visited.has(here.key + today) && g.sail) g.anchor(); }
      ev(); t.miles += Math.hypot(g.x - from[0], g.y - from[1]);
    }
    if (g.phase === 'sail') g.anchor(); if (!stops) t.empty++;
    // The night.
    const h0 = g.hour; g.signs().forEach(n => (reads === 'well' ? n.true : true) && g.note(n)); if (g.own('hearth')) for (let i = 0; i < 2 && g.raft.count('meal') < 1; i++) { const f = g.raft.deck.find(d => ['fish', 'mussels'].includes(d.kind)); if (f) g.cook(f); } if (g.own('boil') && !g.raft.count('water')) g.boil();
    for (let k = 0; k < 3; k++) for (const id of WISH) { const s = g.tech(id); if (s.ok) { if (s.act === 'study') g.study(id); else { g.make(id); t.steps.push(`${id}@${g.day}`); } } }
    const r = g.raft; for (const k of ['mussels', 'fish']) while (r.food() > 5 && r.count(k)) r.use(k); log?.(`day ${g.day}: stops ${stops}, hour ${h0.toFixed(1)}→${g.hour.toFixed(1)}, at ${g.x.toFixed(0)},${g.y.toFixed(0)}, low ${r.load().low.toFixed(2)}, deck ${r.deck.map(d => d.kind + (d.n > 1 ? d.n : '')).join(' ')}`); g.sleep(); if (g.hunger > 1) t.hungry++; if (g.thirst) t.thirsty++; ev();
  }
  return t;
}
if (process.argv[1]?.endsWith('days.mjs')) {
  const D = +process.argv[2] || 10, N = +process.argv[3] || 8;
  if (process.argv[4]) days(+process.argv[4], { until: D, log: console.log }); else for (const reads of ['well', 'badly', 'not']) { const s = Array.from({ length: N }, (_, i) => days(i + 1, { until: D, reads })), avg = k => (s.reduce((n, q) => n + (Array.isArray(q[k]) ? q[k].length : q[k]), 0) / N).toFixed(1); console.log(`reads ${reads.padEnd(5)} over ${D} days: places ${avg('places')}, days with none ${avg('empty')}, dives ${avg('dives')} (blackouts ${avg('out')}), hungry ${avg('hungry')}, thirsty ${avg('thirsty')}, steps ${avg('steps')}, lost overboard ${avg('lost')}, miles ${avg('miles')}, seconds a day ${(avg('secs') / D).toFixed(0)}`); if (reads === 'well') s.slice(0, 5).forEach(q => console.log('   ', q.steps.join(' '), JSON.stringify(q.kinds))); }
}
