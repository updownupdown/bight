// How different divers get on, over many places: node tools/people.mjs [crossings]
import { makeSite } from '../src/site.js';
import { makeDive } from '../src/dive.js';
import { makeBot, worth } from '../src/bot.js';
const who = { careful: { nerve: 13, greed: 2 }, steady: { nerve: 7, greed: 3.5 }, bold: { nerve: 3, greed: 5 }, reckless: { nerve: -1, greed: 8, most: 6 } };
const N = 30, places = process.argv[2] ? [+process.argv[2]] : [0, 1, 3, 6];
for (const n of places) for (const [name, o] of Object.entries(who)) {
  let time = 0, haul = 0, things = 0, out = 0, deep = 0, spare = 0; const kinds = {};
  for (let s = 0; s < N; s++) {
    const d = makeDive(makeSite(s + 1, n)), bot = makeBot(d, o), ask = { x: 0, y: 0, act: false }; let low = 99;
    for (let i = 0; i < 60 * 90 && !d.done; i++) { d.step(1 / 60, bot(ask)); low = Math.min(low, d.air); }
    time += d.t; deep += d.deepest; if (d.done === 'home') { haul += worth(d.held); things += d.held.length; spare += low; for (const h of d.held) kinds[h.kind] = (kinds[h.kind] || 0) + 1; } else out++;
  }
  console.log(`place ${n} ${name.padEnd(9)} ${(time / N).toFixed(0)}s deepest ${(deep / N).toFixed(0)}m things ${(things / N).toFixed(1)} worth ${(haul / N).toFixed(1)} blackouts ${Math.round(out / N * 100)}% air left ${(spare / Math.max(1, N - out)).toFixed(0)}s`, JSON.stringify(kinds).replace(/["{}]/g, ''));
}
