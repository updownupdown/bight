// Whole voyages by bots that stow sensibly or carelessly: node tools/voyage.mjs
import { makeRun } from '../src/run.js';
import { makeBot } from '../src/bot.js';
import { THINGS } from '../src/things.js';
export function voyage(seed, { crossings = 6, nerve = 5, neat = true, log } = {}) {
  const g = makeRun(seed), a = { x: 0, y: 0 }, r = g.raft, tally = { dives: 0, blackouts: 0, lost: 0, hungry: 0, breath: [], width: 0, m: 0 }; let guard = 0;
  while (g.n < crossings && guard++ < 60) {
    while (g.canDive()) {
      const need = r.food() < 1; g.startDive(g.site.side * (g.dives === 1 && g.n ? -1 : 1)); const bot = makeBot(g.dive, { nerve, greed: 3.5, want: need ? 'food' : null }); let i = 0;
      while (g.phase === 'dive' && i++ < 60 * 120) g.step(1 / 60, bot(a)); tally.dives++; if (g.last.why === 'blackout') tally.blackouts++;
      for (const it of [...g.haul]) {
        const k = THINGS[it.kind], L = r.load(), side = neat ? -Math.sign(L.turn || 1) : 1, x = side * Math.min(r.width / 2 - 0.5, 0.4 + Math.abs(L.turn) / Math.max(0.5, k.lift || k.dry));
        if (L.low > 0.5 && !k.lift && !k.food) continue; g.haul.splice(g.haul.indexOf(it), 1);
        if (it.kind === 'timber' && r.width < 8) r.put(it, 'widen', 0); else if (neat && k.lift && r.put(it, 'under', -x)) continue; else if (neat && k.keel && r.under.filter(u => THINGS[u.kind].keel).length < 1 && r.put(it, 'under', 0)) continue; else if (!neat || !k.keel) r.put(it, 'deck', x);
      }
    }
    tally.breath.push(Math.round(g.breath())); g.startSail(); const had = r.deck.length;
    while (g.phase === 'sail') { g.step(1 / 60, { lean: neat ? -Math.sign(r.tilt) * Math.min(1, Math.abs(r.tilt) * 8) : 0 }); tally.lost += g.events.splice(0).filter(e => e.type === 'overboard').length; } if (g.hungry) tally.hungry++;
    log?.(`crossing ${g.n}: had ${had} on deck, width ${r.width.toFixed(1)}, low ${r.load().low.toFixed(2)}, tilt ${(r.load().rest * 57).toFixed(0)}deg, breath ${tally.breath.at(-1)}`);
  }
  tally.width = r.width; tally.deck = r.deck.map(d => d.kind).join(','); tally.under = r.under.map(d => d.kind).join(','); return tally;
}
if (process.argv[1]?.endsWith('voyage.mjs')) for (const neat of [true, false]) for (let s = 1; s <= 4; s++) console.log(neat ? 'neat    ' : 'careless', JSON.stringify(voyage(s, { neat })));
