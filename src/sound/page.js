// The listening page: every sound by name, a mark for the ones that sound wrong, and a list of those to copy.
import { makeSound } from '../sound.js';
import { TAKES } from './takes.js';
import { NAMES } from './names.js';

const GROUPS = { fish: 'Fishing', raft: 'The raft', sea: 'Sea and weather', land: 'Islands', dive: 'Under water', work: 'Work and food', items: 'Things and chests', ui: 'Menus and notes' }, $ = id => document.getElementById(id), s = makeSound(), list = $('list'), KEY = 'bight-sound-marks';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
let bad = new Set(), run = 0; try { bad = new Set(JSON.parse(localStorage.getItem(KEY) || '[]').filter(n => NAMES[n])); } catch { /* starts with no marks */ }
const make = (tag, set = {}, ...kids) => { const e = Object.assign(document.createElement(tag), set); e.append(...kids); return e; };

/** Rows of what belongs together, as it follows in the game: [seconds, event, more about it]. */
const reel = { phase: 'fish', fishing: { pole: 'reel', wheel: null } }, pole = { phase: 'fish', fishing: { pole: 'wood', wheel: null } };
const deck = { phase: 'deck' }, isle = { phase: 'ashore' }, dive = { phase: 'dive', dive: { x: 0 } }, it = kind => ({ it: { kind, x: 0 } });
const TALES = {
  fish: [
    ['A catch, wooden pole', 'From taking up the pole to a fish on the deck', pole, [[0, 'fishing'], [1.1, 'load'], [1.6, 'cast'], [2.2, 'splash'], [4.2, 'nibble'], [4.9, 'nibble'], [5.7, 'bite'], [6.2, 'struck'], [7, 'run'], [8.1, 'turn'], [9.4, 'run'], [9.8, 'strain'], [10.8, 'turn'], [12, 'landed']]],
    ['A big one, reel pole', 'Line running off the reel, and won back', reel, [[0, 'load'], [0.5, 'cast'], [1.5, 'splash'], [3.4, 'nibble'], [4.2, 'bite'], [4.6, 'struck'], [5.2, 'run'], ...Array.from({ length: 26 }, (_, i) => [6.4 + i * 0.075, 'reeling']), [8.6, 'run'], ...Array.from({ length: 22 }, (_, i) => [9.8 + i * 0.085, 'reeling']), [11.8, 'landed']]],
    ['It got away', 'The line snaps', pole, [[0, 'run'], [0.5, 'strain'], [1.2, 'fraying'], [2, 'snapped']]],
    ['No luck', 'Bringing the line in without a fish', pole, [[0, 'nibble'], [1.2, 'reeled']]],
  ],
  raft: [['Setting off', 'Sail up, land ahead, anchor down', deck, [[0, 'sailing'], [4, 'near'], [8, 'anchored']]], ['A catch with the hook', 'Thrown, caught, put away', deck, [[0, 'hook'], [1.3, 'hooked', it('timber')], [2.4, 'stow', it('timber')]]]],
  work: [['Felling a tree', 'Six good cuts in rhythm, and down it comes', isle, [...Array.from({ length: 6 }, (_, i) => [i * 0.75, i === 1 ? 'chopplain' : 'chopdeep']), [4.6, 'falling'], [6.6, 'felled']]], ['Building', 'A new piece of deck, then something new', deck, [[0, 'build', { how: 'widen' }], [2, 'build', { how: 'deck' }], [4, 'learned'], [7, 'made']]], ['Supper', 'Water boiled, food cooked and eaten', deck, [[0, 'boiled'], [2.4, 'drank'], [4.2, 'cooked'], [6.4, 'ate', it('meal')]]]],
  dive: [['A good throw', 'Drawn, let go at the right moment, fought and pulled in', dive, [[0, 'draw'], [0.6, 'ripe'], [0.9, 'fling'], [1.3, 'pierce'], [1.9, 'tow'], [3.3, 'heave'], [4, 'heave'], [4.7, 'heave'], [5.4, 'spentfish']]], ['A bad day', 'It slides off, and the hunter strikes', dive, [[0, 'flare'], [1.6, 'draw'], [2.3, 'fling'], [2.7, 'glance'], [4.4, 'rear'], [5.2, 'lunge'], [5.6, 'rammed']]], ['Hunted', 'It sees you, bites, and is driven off', dive, [[0, 'hunted'], [3.5, 'bitten'], [5.5, 'speared'], [6, 'driven']]], ['A locked chest', 'Tried, then broken open, and up for air', dive, [[0, 'locked'], [1.4, 'pry'], [2, 'pry'], [2.7, 'opened'], [4, 'take', it('copper')], [5.6, 'home']]]],
  items: [['Moving things', 'Iron, glass, stone, cloth, water, a fish', deck, ['iron', 'glass', 'rock', 'cloth', 'water', 'fish'].map((k, i) => [0.4 + i * 0.9, 'place', it(k)])], ['The chest', 'Opened, looked through, closed', deck, [[0, 'open'], [1.5, 'select'], [2, 'fill'], [2.8, 'stow', it('timber')], [4, 'shut']]]],
};
/** Whole moments of the game, as it would mix them: [name, when, what the game says about itself, how afraid you are]. */
const day = (more = {}) => ({ phase: 'deck', hour: 12, night: 0, wind: () => ({ force: 0.7 }), squall: () => 0, place: { kind: 'open' }, raft: { deck: [], tilt: 0.02 }, ...more }), trees = { phase: 'ashore', place: { kind: 'island', trait: 'green' }, isle: { spots: [{ kind: 'spring', x: 5, y: 0 }] }, walk: { isle: { land: true, at: () => ({ kind: 'grass' }) }, x: 0, y: 0, z: 2, inland: 14, stride: 0 } };
const dark = { hour: 23, night: 1 }, down = (y, place, more = {}) => day({ phase: 'dive', place, dive: { x: 0, y, vx: 1, vy: 0.4, slack: 20, ...more } }), SCENES = [
  ['A calm day', 'On the raft, at anchor', day()], ['Night on the raft', 'With a fire in the hearth', day({ ...dark, raft: { deck: [{ kind: 'hearth' }], tilt: 0.02 } })], ['Under sail', 'Good speed, fair wind', day({ phase: 'sail', wind: () => ({ force: 1.1 }), sail: { speed: 1.9, pull: { set: 0.9 } }, raft: { deck: [], tilt: 0.06 } })], ['A squall', 'Rain, hard wind and thunder', day({ phase: 'sail', wind: () => ({ force: 1.7 }), squall: () => 0.8, sail: { speed: 2, pull: { set: 0.4 } }, raft: { deck: [], tilt: 0.12 } })],
  ['Green island by day', 'Among the trees, near a stream', day(trees), 0, true], ['Green island by night', 'The same place', day({ ...trees, ...dark }), 0, true], ['On the beach', 'At the water', day({ ...trees, place: { kind: 'island', trait: 'sandy' }, isle: { spots: [] }, walk: { ...trees.walk, inland: 1, z: 0.3, isle: { land: true, at: () => ({ kind: 'sand' }) } } }), 0, true],
  ['Just under the surface', 'Over a reef', down(3, { kind: 'shoal', trait: 'reef' })], ['Deep, at a wreck', 'Far down, near old timbers', down(20, { kind: 'wreck', trait: 'coaster' })], ['Hunted, with little air', 'Deep and afraid', down(18, { kind: 'wreck', trait: 'steamer' }, { slack: 4 }), 0.8]];
const stats = new URLSearchParams(location.search).has('stats'), say = t => { $('count').textContent = t; };
const lit = (b, on) => b.classList.toggle('on', on);
function row(title, when, act, name) {
  const b = make('button', { className: 'play' }); b.innerHTML = `<i>${PLAY}</i>`; b.append(make('span', {}, title, make('small', { textContent: when }))); b.onclick = () => act(b); const r = make('div', { className: 'row' }, b);
  if (name) { const m = make('button', { className: 'bad', textContent: 'Bad' }); m.setAttribute('aria-label', `${title} sounds wrong`); const show = () => m.setAttribute('aria-pressed', bad.has(name)); show(); m.onclick = () => { bad.has(name) ? bad.delete(name) : bad.add(name); show(); keep(); }; r.append(m); } return r;
}
const only = b => { document.querySelectorAll('.play.on').forEach(q => lit(q, false)); if (b) lit(b, true); return ++run; };
/** The mixer runs as in the game for as long as the button is lit. */
function show(b, g, fear = 0, walks = false) {
  if (b.classList.contains('on')) { only(null); s.quiet(); return; } s.start(); s.quiet(); const mine = only(b), t0 = performance.now(); let t = t0; if (stats) say(s.says());
  const frame = () => { if (mine !== run) return; const n = performance.now(), dt = Math.min(0.1, (n - t) / 1000); t = n; if (n - t0 > 30000) { only(null); s.quiet(); return; } if (walks) g.walk.stride += dt * 1.3; s.tick(dt, g, fear); if (stats) say(s.says()); setTimeout(frame, 33); }; frame();
}
function tale(b, g, steps) { s.start(); s.quiet(); const mine = only(b); s.ready(['fish', 'raft', 'items', 'work', 'sea', 'dive', 'ui']).then(got => { if (got.includes(null)) say('Some sounds could not be loaded'); else if (stats) say(s.says()); const t0 = performance.now(); const next = i => { if (mine !== run) return; if (i >= steps.length) { setTimeout(() => lit(b, false), 1500); return; } const [at, type, more] = steps[i]; setTimeout(() => { if (mine !== run) return; s.play({ type, ...more }, g); next(i + 1); }, Math.max(0, at * 1000 - (performance.now() - t0))); }; next(0); }); }

list.append(make('h2', { textContent: 'Whole moments' }), make('p', { textContent: 'Half a minute each, as the game mixes it. Tap again to stop.' }));
for (const [name, when, g, fear, walks] of SCENES) list.append(row(name, when, b => show(b, g, fear, walks)));
for (const [id, title] of Object.entries(GROUPS)) {
  const all = Object.entries(NAMES).filter(([n, [g]]) => g === id && TAKES[n]); if (!all.length) continue; list.append(make('h2', { textContent: title }));
  for (const [name, when, g, steps] of TALES[id] || []) list.append(row(name, when, b => tale(b, g, steps)));
  for (const [n, [, name, when]] of all) { let i = 0; const k = TAKES[n].at.length; list.append(row(name, TAKES[n].loop ? `${when}. Runs without end` : `${when}. ${k} version${k > 1 ? 's' : ''}`, async b => { if (TAKES[n].loop && b.classList.contains('on')) { only(null); s.quiet(); return; } const mine = only(b), long = await s.hear(n, i++ % k); if (!long) say('That one could not be loaded'); else if (stats) say(s.says()); setTimeout(() => { if (mine === run) { lit(b, false); if (TAKES[n].loop) s.quiet(); } }, long * 1000 + 150); }, n)); }
}
function keep() { try { localStorage.setItem(KEY, JSON.stringify([...bad])); } catch { /* not kept on this phone */ } $('count').textContent = bad.size ? `${bad.size} marked` : 'Nothing marked yet'; $('copy').disabled = !bad.size; $('copy').textContent = 'Copy the list'; }
$('copy').onclick = async () => {
  const text = `Bight sounds that sound wrong:\n${[...bad].map(n => `- ${NAMES[n][1]} (${n})`).join('\n')}`; try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; } catch { let t = document.querySelector('textarea'); if (!t) { t = make('textarea', { readOnly: true }); list.append(t); } t.value = text; t.focus(); t.select(); t.scrollIntoView(); }
};
keep(); document.addEventListener('visibilitychange', () => s.sleep(document.hidden));
