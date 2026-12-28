// The listening page: every sound by name, a mark for the ones that sound wrong, and a list of those to copy.
import { makeSound } from '../sound.js';
import { TAKES } from './takes.js';
import { NAMES } from './names.js';

const GROUPS = { fish: 'Fishing' }, $ = id => document.getElementById(id), s = makeSound(), list = $('list'), KEY = 'bight-sound-marks';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
let bad = new Set(), run = 0; try { bad = new Set(JSON.parse(localStorage.getItem(KEY) || '[]').filter(n => NAMES[n])); } catch { /* starts with no marks */ }
const make = (tag, set = {}, ...kids) => { const e = Object.assign(document.createElement(tag), set); e.append(...kids); return e; };

/** Rows of what belongs together, as it follows in the game: [seconds, event, more about it]. */
const reel = { phase: 'fish', fishing: { pole: 'reel', wheel: null } }, pole = { phase: 'fish', fishing: { pole: 'wood', wheel: null } };
const TALES = {
  fish: [
    ['A catch, wooden pole', 'From taking up the pole to a fish on the deck', pole, [[0, 'fishing'], [1.1, 'load'], [1.6, 'cast'], [2.2, 'splash'], [4.2, 'nibble'], [4.9, 'nibble'], [5.7, 'bite'], [6.2, 'struck'], [7, 'run'], [8.1, 'turn'], [9.4, 'run'], [9.8, 'strain'], [10.8, 'turn'], [12, 'landed']]],
    ['A big one, reel pole', 'Line running off the reel, and won back', reel, [[0, 'load'], [0.5, 'cast'], [1.5, 'splash'], [3.4, 'nibble'], [4.2, 'bite'], [4.6, 'struck'], [5.2, 'run'], ...Array.from({ length: 26 }, (_, i) => [6.4 + i * 0.075, 'reeling']), [8.6, 'run'], ...Array.from({ length: 22 }, (_, i) => [9.8 + i * 0.085, 'reeling']), [11.8, 'landed']]],
    ['It got away', 'The line snaps', pole, [[0, 'run'], [0.5, 'strain'], [1.2, 'fraying'], [2, 'snapped']]],
    ['No luck', 'Bringing the line in without a fish', pole, [[0, 'nibble'], [1.2, 'reeled']]],
  ],
};
const stats = new URLSearchParams(location.search).has('stats'), say = t => { $('count').textContent = t; };
const lit = (b, on) => b.classList.toggle('on', on);
function row(title, when, act, name) {
  const b = make('button', { className: 'play' }); b.innerHTML = `<i>${PLAY}</i>`; b.append(make('span', {}, title, make('small', { textContent: when }))); b.onclick = () => act(b); const r = make('div', { className: 'row' }, b);
  if (name) { const m = make('button', { className: 'bad', textContent: 'Bad' }); m.setAttribute('aria-label', `${title} sounds wrong`); const show = () => m.setAttribute('aria-pressed', bad.has(name)); show(); m.onclick = () => { bad.has(name) ? bad.delete(name) : bad.add(name); show(); keep(); }; r.append(m); } return r;
}
function tale(b, g, steps) { s.start(); const mine = ++run; document.querySelectorAll('.play.on').forEach(q => lit(q, false)); lit(b, true); s.ready([...new Set(Object.values(TAKES).filter(t => !t.loop).map(t => t.pack))]).then(got => { if (got.includes(null)) say('Some sounds could not be loaded'); else if (stats) say(s.says()); const t0 = performance.now(); const next = i => { if (mine !== run) return; if (i >= steps.length) { setTimeout(() => lit(b, false), 1500); return; } const [at, type, more] = steps[i]; setTimeout(() => { if (mine !== run) return; s.play({ type, ...more }, g); next(i + 1); }, Math.max(0, at * 1000 - (performance.now() - t0))); }; next(0); }); }

for (const [id, title] of Object.entries(GROUPS)) {
  const all = Object.entries(NAMES).filter(([n, [g]]) => g === id && TAKES[n]); if (!all.length) continue; list.append(make('h2', { textContent: title }));
  for (const [name, when, g, steps] of TALES[id] || []) list.append(row(name, when, b => tale(b, g, steps)));
  for (const [n, [, name, when]] of all) { let i = 0; const k = TAKES[n].at.length; list.append(row(name, `${when}. ${k} version${k > 1 ? 's' : ''}`, async b => { run++; document.querySelectorAll('.play.on').forEach(q => lit(q, false)); lit(b, true); const mine = run, long = await s.hear(n, i++ % k); if (!long) say('That one could not be loaded'); else if (stats) say(s.says()); setTimeout(() => { if (mine === run) lit(b, false); }, long * 1000 + 150); }, n)); }
}
function keep() { try { localStorage.setItem(KEY, JSON.stringify([...bad])); } catch { /* not kept on this phone */ } $('count').textContent = bad.size ? `${bad.size} marked` : 'Nothing marked yet'; $('copy').disabled = !bad.size; $('copy').textContent = 'Copy the list'; }
$('copy').onclick = async () => {
  const text = `Bight sounds that sound wrong:\n${[...bad].map(n => `- ${NAMES[n][1]} (${n})`).join('\n')}`; try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; } catch { let t = document.querySelector('textarea'); if (!t) { t = make('textarea', { readOnly: true }); list.append(t); } t.value = text; t.focus(); t.select(); t.scrollIntoView(); }
};
keep(); document.addEventListener('visibilitychange', () => s.sleep(document.hidden));
