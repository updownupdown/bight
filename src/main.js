// Ties it together: the clock, the canvas, the thumbs, the words and the two shapes of screen.
import { clamp } from './util.js';
import { THINGS } from './things.js';
import { HULL, NET } from './raft.js';
import { thing } from './site.js';
import { makeRun, PLACES, TRAITS, WORK } from './run.js';
import { makeView } from './look/view.js';
import { makeSeaView } from './seaview.js';
import { makeInput } from './input.js';
import { makeSound } from './sound.js';
import { SHOW_TREE, step as techStep } from './tech.js';
import { makeTree } from './treeview.js';
import { makeAboveView } from './aboveview.js';

export const VERSION = '0.4.0';
const STEP = 1 / 60, ask = { x: 0, y: 0, act: false, tap: false, lean: 0, hover: null }, opts = new URLSearchParams(location.search);
const cv = document.getElementById('game'), cx = cv.getContext('2d', { alpha: false }), input = makeInput(), sound = makeSound(), view = makeView((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
view.sea = makeSeaView(view);
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* no room: play on */ } };
const keep = read('bight-core') || {}, store = () => write('bight-core', keep), taught = keep.lessons || {}, tree = makeTree(), chart = makeAboveView(); if (view.above) chart.paint = view.above;
let g, W = 412, H = 915, res = 2, turned = false, last = 0, bank = 0, note = null, menu = true, begun = false, buttons = [], pressed = null, frames = 0, spent = 0, stat = '', shade = 0;
let drag = null, mark = null, look = null, trim = null, lean = null;   // one thumb each: a thing carried, a place touched, the sky, the sail, your weight
const ui = { thumb: null, hold: 0, hover: null, drag: null, feed: null };
const save = () => { if (g.phase === 'deck') write('bight-run', g.save()); };
const fresh = old => { const seed = opts.has('sea') ? +opts.get('sea') : Math.floor(Math.random() * 1e6); let made = null; if (old) try { made = makeRun(old.seed, old); } catch { made = null; } g = made || makeRun(seed); view.cam.ready = false; note = null; drag = mark = look = trim = lean = null; tree.run(g); };

// ---- the shape of the screen: as the phone is held, or fixed by the button
let held = null, back = false;   // the shape a dive began in, and which way round a turned picture goes
function resize() {
  const w = innerWidth, h = innerHeight, want = keep.shape || (g?.phase === 'dive' && !menu && held);   // the picture never turns in the middle of a dive
  turned = !!want && (want === 'side') !== (w > h) && w !== h; back = turned && w > h && (globalThis.screen?.orientation?.angle ?? 90) === 90;   // the top of the picture stays at the top of the phone
  [W, H] = turned ? [h, w] : [w, h]; res = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * res); cv.height = Math.round(h * res); view.resize(W, H); tree.resize(W, H); chart.resize(W, H); input.clear(); drag = mark = look = trim = lean = null;
}
const point = e => (!turned ? [e.clientX, e.clientY] : back ? [innerHeight - e.clientY, e.clientX] : [e.clientY, innerWidth - e.clientX]);
addEventListener('resize', resize);

// ---- thumbs
const sheet = () => (tree.open ? tree : chart.open && !chart.live ? chart : null), px = x => (x - view.cam.x) * view.px + W / 2, py = y => (y - view.cam.y) * view.px + H * view.anchor;
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); sound.start(); const [x, y] = point(e), id = e.pointerId; if (sheet()) return sheet().down(id, x, y);
  const b = buttons.find(q => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); if (b) { pressed = [id, b.id]; return; } if (menu || shade > 0.5) return;
  if (chart.live && chart.open) return chart.down(id, x, y); if (g.phase === 'dive') return input.down(id, x, y); above(id, x, y);
});
cv.addEventListener('pointermove', e => {
  const [x, y] = point(e), id = e.pointerId; if (sheet() || chart.open) return (sheet() || chart).move(id, x, y); if (g.phase === 'dive') return input.move(id, x, y);
  if (drag?.id === id) { drag.x = x; drag.y = y; } if (mark?.id === id && Math.hypot(x - mark.x, y - mark.y) > 12) { if (mark.m.id === 'sail') { trim = { id, x: mark.x, from: g.trim || 0 }; mark = null; } }
  if (look?.id === id) { const dx = x - look.x; look.far = Math.max(look.far, Math.abs(x - look.x0) + Math.abs(y - look.y0)); if (look.far > 7) { const turnBy = -dx / view.sea.perDegree(); if (g.phase === 'sail') g.sail.want = (g.sail.want + turnBy * 1.15 + 360) % 360; else g.look = (g.look + turnBy + 360) % 360; if (look.far > 40) teach('look'); } look.x = x; look.y = y; }
  if (trim?.id === id) { const t = clamp(trim.from + (x - trim.x) / 78, -1, 1); g.trim = t; if (g.sail) g.sail.trim = t; if (Math.abs(x - trim.x) > 20) teach('trim'); } if (lean?.id === id) lean.x = x;
});
const lift = e => {
  const [x, y] = point(e), id = e.pointerId, ok = e.type === 'pointerup'; if (sheet()) { const s = sheet(), did = s.up(id, x, y, !ok); if (did === 'close') close(); return; }
  if (pressed?.[0] === id) { const b = buttons.find(q => q.id === pressed[1]); pressed = null; if (ok && b && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) press(b.id); return; }
  if (chart.open) return over(chart.up(id, x, y, !ok), x, y); if (mark?.id === id) { const { m } = mark, near = Math.hypot(x - mark.x, y - mark.y) < 40; mark = null; if (ok && near) press(m.id, m); return; } if (drag?.id === id) return drop(!ok);
  if (look?.id === id) { const tap = ok && look.far <= 7; look = null; if (tap) sighted(x, y); return; } if (trim?.id === id) trim = null; if (lean?.id === id) lean = null; input.up(id, !ok);
};
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, lift);
for (const n of ['contextmenu', 'touchstart', 'touchmove']) cv.addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => {
  if (e.repeat) return; sound.start(); if (sheet()) { if (e.key === 'Escape') close(); return; } const deck = g.phase === 'deck' && !menu;
  if (e.key === 'Enter') { if (menu) press('play'); else if (deck) press('dive'); } else if (e.key === 'n' && deck) press('sail'); else if (e.key === 'n' && g.phase === 'sail') press('anchor'); else if (e.key === 'z' && deck) press('sleep'); else if (e.key === 't') openTree(); else if (e.key === 'c') openChart(); else if (e.key === 'v') press('over'); else if (e.key === '+' || e.key === '=') chart.zoom(1.25); else if (e.key === '-') chart.zoom(0.8); else if (e.key === 'l') press('line'); else if (e.key === 'h' && g.sail) g.hookAt(g.sail.drift.find(d => Math.abs(d.x) < 6)); else if (e.key === 'Escape') press('menu'); else input.press(e.key);
});
addEventListener('keyup', e => input.release(e.key));
document.addEventListener('visibilitychange', () => { sound.sleep(document.hidden); if (document.hidden) { input.clear(); save(); if (g.phase !== 'deck') menu = true; } });

// ---- the chart and the tech tree, over the paused game. The phone's own back gesture closes them.
const slide = s => { input.clear(); drag = mark = look = trim = lean = null; globalThis.history?.pushState?.({ sheet: 1 }, ''); return s; };
function openTree() { if (!SHOW_TREE || sheet() || g.phase !== 'deck') return; slide(); tree.start(); teach('tree'); }
function openChart() { if (sheet() || g.phase !== 'deck') return; slide(); chart.start(g); teach('chart'); }
function shut() { const was = tree.open; tree.stop(); if (!chart.live) chart.stop(); if (was) save(); }
/** Under sail, from above: what a tap there does. */
function over(did, x, y) {
  if (did === 'anchor') return press('anchor'); if (did !== 'raft' && did !== 'tap') return; if (g.line.bite > 0 && did === 'raft') return g.pullLine();
  const near = chart.data?.drift.map(d => { const [a, b] = chart.at(d.x, d.y); return [d.it, Math.hypot(a - x, b - y)]; }).filter(q => did === 'raft' || q[1] < 44).sort((a, b) => a[1] - b[1]).find(q => g.hookAt(q[0])); if (near) teach('hook');
}
function close() { if (!sheet()) return; shut(); if (globalThis.history?.state?.sheet) history.back(); }
addEventListener('popstate', shut);

// ---- above water: what a thumb lands on
const local = (x, y) => { const [wx, wy] = view.toWorld(x, y), r = g.raft, dy = wy - (r.low - 0.62), k = Math.cos(-r.tilt), s = Math.sin(-r.tilt); return [wx * k - dy * s, -(wx * s + dy * k)]; };
function above(id, x, y) {
  const sail = g.phase === 'sail', r = g.raft, level = view.sea.level(); if (g.line.bite > 0 && Math.hypot(x - px(-r.width / 2 - 1), y - py(r.low - 1.8)) < 62) { g.pullLine(); return; }
  if (sail) { let near = null, bd = 48; for (const it of g.sail.drift) { const q = Math.hypot(px(it.x) - x, (py(0) - y) * 0.7); if (q < bd) { bd = q; near = it; } } if (near) { if (g.hookAt(near)) teach('hook'); else tell('Too far to hook yet.', 1.2); return; } }
  const first = view.sea.marks(g).find(m => m.first && Math.abs(px(m.x) - x) < m.wide * view.px && Math.abs(py(m.y) - y) < m.high * view.px); if (first) { mark = { id, m: first, x, y }; return; }
  if (!sail) {
    let best = null, bd = 44; const near = (it, a, b) => { const q = Math.hypot(a - x, b - y); if (q < bd) { bd = q; best = it; } }; g.haul.forEach((it, i) => { const [hx, hy] = view.haulAt(i, g.haul.length); near(it, px(hx), py(hy)); });
    const [lx, ly] = local(x, y); for (const a of r.deck) { const q = Math.max(Math.abs(a.x - lx) - a.w * 0.4, Math.abs(a.y + a.h / 2 - ly) - a.h * 0.4, 0) * view.px + Math.hypot(a.x - lx, a.y + a.h / 2 - ly) * 6; if (q < Math.min(bd, 24)) { bd = q; best = a; } } for (const a of r.under) { const q = Math.hypot(a.x - lx, -(HULL + a.y + a.h / 2) - ly) * view.px; if (q < bd) { bd = q; best = a; } }
    if (best) { const from = g.haul.includes(best) ? 'haul' : r.under.includes(best) ? 'under' : 'deck'; if (from === 'haul') g.haul.splice(g.haul.indexOf(best), 1); else r.take(best); drag = { id, it: best, from, home: best.x, x, y, x0: x, y0: y, t: 0, far: 0 }; return; }
  }
  const m = view.sea.marks(g).filter(m => !m.first).map(m => [m, Math.hypot(px(m.x) - x, (py(m.y) + (m.id === 'dive' || m.id === 'anchor' ? 16 : 0)) - y)]).filter(([m, q]) => q < m.r).sort((a, b) => a[1] - b[1])[0]?.[0]; if (m) { mark = { id, m, x, y }; return; }
  if (sail && Math.abs(x - W / 2) < 1.7 * view.px && y > py(r.low - 4.2) && y < py(r.low - 0.9)) { trim = { id, x, from: g.sail.trim }; return; }
  if (y < level + (sail ? 60 : 44)) { look = { id, x, y, x0: x, y0: y, far: 0 }; return; } if (sail && y > py(0) + 20) lean = { id, x, x0: x };
}
/** You point at something in the sky or on the horizon. */
function sighted(x, y) { const s = (view.sea.signs || []).filter(s => Math.abs(s.sx - x) < 46 && Math.abs(s.sy - y) < 60).sort((a, b) => Math.hypot(a.sx - x, a.sy - y) - Math.hypot(b.sx - x, b.sy - y))[0]; if (!s) return; if (g.note(s)) { tell({ cloud: 'Cloud. Marked.', land: 'Land. Marked.', birds: 'Birds. Marked.', pale: 'Pale water. Marked.', glow: 'A glow on the water. Marked.', surf: 'Surf, somewhere there. Marked.', squall: 'A squall. Marked.' }[s.kind], 1.8); if (!taught.note) tell('Marked. Look from above to see your marks.', 2.6); teach('note'); } else tell('Already marked from here.', 1.2); }

// ---- carrying things about on the raft
const dragAt = () => [drag.x, drag.y - Math.min(62, 16 + Math.hypot(drag.x - drag.x0, drag.y - drag.y0) * 0.6)];   // it floats above the thumb, so you can see where it goes
function hover() { if (!drag || feeding()) return null; const [x, y] = dragAt(), [lx, ly] = local(x, y), s = g.raft.spot(drag.it.kind, lx, ly, drag.it.n); return s && { kind: drag.it.kind, n: drag.it.n, x: clamp(lx, -g.raft.width / 2 + 0.2, g.raft.width / 2 - 0.2), ...s }; }
/** Held over yourself, food is eaten and water drunk. Held over the hearth, raw food is cooked. */
function feeding() {
  if (!drag) return null; const [x, y] = dragAt(), k = THINGS[drag.it.kind], r = g.raft, over = (a, b, q) => Math.hypot(px(a) - x, py(b) - y) < q * view.px, hearth = r.deck.find(a => a.kind === 'hearth');
  if (hearth && ['fish', 'mussels'].includes(drag.it.kind) && over(hearth.x, r.low - 0.62 - hearth.y - 0.5, 1)) return { how: 'cook', at: [hearth.x, r.low - 0.62 - hearth.y - 0.5] }; if ((k.eat || drag.it.kind === 'water') && over(r.body, r.low - 1.7, 1)) return { how: k.eat ? 'eat' : 'drink', at: [r.body, r.low - 1.7] }; return null;
}
function drop(lost) {
  const it = drag.it, d = drag, tap = !lost && Math.hypot(d.x - d.x0, d.y - d.y0) < 9 && d.t < 0.35, feed = lost || tap ? null : feeding(), h = lost || tap ? null : hover(); drag = null; const home = () => { if (d.from === 'haul') g.haul.push(it); else if (!g.raft.put(it, d.from, d.home)) g.raft.stow(it); };
  if (feed) { home(); const on = g.raft.deck.find(a => a === it) || g.raft.deck.find(a => a.kind === it.kind); if (d.from === 'haul') { g.haul.splice(g.haul.indexOf(it), 1); g.raft.stow(it); } g[feed.how](on || it); save(); return; }
  if (tap) { if (d.from === 'haul') { g.raft.stow(it); sound.play({ type: 'place' }); teach('stow'); } else { home(); if (it.kind === 'still') { if (!g.boil()) tell(g.raft.count('timber') ? 'Too late to boil tonight.' : 'The still needs a timber to burn.', 2); } else tell(about(it), 2.6); } save(); return; }
  if (!h && it.kind === 'timber' && Math.abs(local(d.x, d.y)[0]) > g.raft.width / 2 - 0.1 && g.raft.width >= g.raft.most) tell(g.own('outrigger') ? 'The raft is as wide as it can be.' : 'Any wider and one hull will not hold it. An outrigger would.', 3);
  if (!h) { if (d.from !== 'haul' && Math.abs(local(d.x, d.y)[0]) > g.raft.width / 2 + 0.6) g.haul.push(it); else home(); return; }
  if (h.kind === 'bundle' && it.kind === 'plastic') { it.n -= NET; if (it.n > 0) home(); g.raft.put(thing('bundle', 0, 0, { pin: 0 }), 'under', h.x); tell('Six bottles in a net. It lifts more than a barrel.', 2.6); }
  else if ((h.how === 'under' || h.how === 'widen') && (it.n || 1) > 1) { it.n--; home(); g.raft.put({ ...it, n: 1 }, h.how, h.x); } else if (!g.raft.put(it, h.how, h.x)) return home();
  sound.play({ type: 'place' }); if (h.how === 'widen') tell('The raft is wider, and steadier.'); teach('stow'); save();
}
const about = it => { const k = THINGS[it.kind], many = it.n > 1 ? `${k.name} ×${it.n}` : k.name; return k.eat ? `${many}. Drag it to yourself to eat${g.own('hearth') && k.eat < 2 ? ', or to the hearth to cook' : ''}.` : it.kind === 'water' ? `${many}. Drag it to yourself to drink.` : it.kind === 'copper' ? `${many}. Holds air for your dives.` : it.kind === 'hearth' ? 'Hearth. Drag raw food onto it. Each meal burns a timber.' : k.lift ? `${many}. ${it.kind === 'timber' ? 'At an end it widens the raft, underneath it lifts.' : 'Underneath, it lifts.'}` : k.keel ? `${many}. Underneath, it steadies the raft.` : `${many}. For learning and making, in the tech tree.`; };

// ---- buttons and words
function press(id, m = {}) {
  if (id === 'play') { menu = false; if (!begun) { begun = true; const el = document.documentElement; if (!matchMedia('(display-mode: fullscreen)').matches && navigator.maxTouchPoints) el.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); } }
  if (id === 'menu') menu = !menu; if (id === 'tree') openTree(); if (id === 'chart') openChart();
  if (id === 'shape') { const to = view.tall ? 'side' : 'up'; keep.shape = (to === 'side') === (innerWidth > innerHeight) ? null : to; store(); resize(); }
  if (id === 'sound') { keep.quiet = !keep.quiet; sound.set(!keep.quiet); store(); }
  if (id === 'again') { localStorage.removeItem?.('bight-run'); fresh(); menu = false; }
  if (id === 'dive') { note = null; held = view.tall ? 'up' : 'side'; g.startDive(m.side || 1); input.clear(); }
  if (id === 'sail') { if (g.startSail()) { input.clear(); if (keep.over) chart.start(g, true); } } if (id === 'over' && g.phase === 'sail') { input.clear(); lean = trim = look = null; if (chart.live && chart.open) chart.stop(); else chart.start(g, true); keep.over = chart.open; store(); teach('over'); } if (id === 'anchor') g.anchor(); if (id === 'line') { g.toggleLine(); teach('line'); } if (id === 'fetch') g.fetch(m.kind);
  if (id === 'sleep') { shade = 1.6; g.sleep(); save(); }
}
const tell = (text, long = 3.4, hold = false) => { if (!note?.hold || hold) note = { text, t: long, hold }; }, teach = k => { if (!taught[k]) { taught[k] = 1; keep.lessons = taught; store(); } };
function hear() {
  for (const e of g.events.splice(0)) {
    if (e.type === 'anchored') chart.stop(); sound.play(e); const what = e.it && THINGS[e.it.kind].name.toLowerCase(), many = e.it?.n > 1 ? `${what} ×${e.it.n}` : what;
    if (e.type === 'take') { teach('take'); const w = THINGS[e.it.kind].wet; if (!taught['w' + e.it.kind]) { teach('w' + e.it.kind); tell(w < -0.5 ? `${THINGS[e.it.kind].name}: it lifts you.` : w > 1 ? `${THINGS[e.it.kind].name}: it drags you down.` : `${THINGS[e.it.kind].name}.`, 2.2); } }
    if (e.type === 'drop') teach(e.it.kind === 'stone' ? 'stone' : 'drop'); if (e.type === 'full') tell('The cord is full.'); if (e.type === 'glow') tell('Your jar is brighter.', 2);
    if (e.type === 'blackout') { tell(!e.gone && !e.lay ? 'You blacked out.' : !e.gone ? 'You blacked out. Your haul lies on the rocks below. You can go back for it.' : !e.lay ? 'You blacked out. Your haul went into the deep.' : 'You blacked out. Some of your haul lies on the rocks. The rest went into the deep.', 6, true); view.flash = 1; } if (e.type === 'home' && !e.n) tell('Nothing this time.');
    if (e.type === 'hunted') tell('Something has seen your light.', 2.2); if (e.type === 'bitten') tell('It took your breath.', 1.8); if (e.type === 'driven') tell('You drove it off.', 2); if (e.type === 'gone') tell(`The ${what} is gone, into the deep.`, 2.4); if (e.type === 'overboard') tell(`Overboard: ${many}.`, 2.4);
    if (e.type === 'hooked') tell(`Hooked: ${what}.`, 1.4); if (e.type === 'cast') tell('The line is out. Watch it for a bite.', 2.4); if (e.type === 'landed') tell('A fish.', 1.6); if (e.type === 'slipped') tell('It got away.', 1.6);
    if (e.type === 'near') tell(`${TRAITS[e.place.trait].says} Drop anchor?`, 4, true);
    if (e.type === 'squall') tell('A squall! It throws the raft about.', 3, true); if (e.type === 'caught') tell('Two jugs of rain in the cloth.', 2); if (e.type === 'locked') tell(taught.locked ? 'Locked.' : 'Locked. An iron bar would open it.', 2.4), teach('locked'); if (e.type === 'opened') tell(`Open: ${(e.it.holds || []).map(k => THINGS[k].name.toLowerCase()).join(', ')}.`, 3); if (e.type === 'killed') tell('It is dead. Skin and bone drift where it was.', 3); if (e.type === 'barrel') tell('Air, in the barrel.', 1.6);
    if (e.type === 'anchored' && e.why !== 'dusk') tell(e.place ? `${TRAITS[e.place.trait].name}.${e.place.kind === 'island' && !TRAITS[e.place.trait].give.water ? ' No water here.' : ''}` : 'Too deep here to reach the bottom.', 2.6, true); if (e.type === 'dusk') tell(e.type && g.place ? 'The light is gone. Time to work, eat and sleep.' : 'The light is gone. Nothing holds the anchor here, so you will drift tonight.', 4, true);
    if (e.type === 'fetched') tell(e.kind === 'water' ? `${g.own('pots') ? 'Three' : 'Two'} jugs from the spring.` : `Two loads of ${e.kind}.`, 2); if (e.type === 'nowood') tell('No timber left to burn.', 2); if (e.type === 'cooked') tell('Cooked. One of these feeds you for a day.', 2.6); if (e.type === 'boiled') tell('A jug of fresh water.', 2);
    if (e.type === 'ate') tell(g.fed >= 2 ? 'You have eaten enough for today.' : 'Half a day\'s food. One more, or one cooked.', 2.4); if (e.type === 'drank') tell('You have drunk enough for today.', 2);
    if (e.type === 'dawn') { const bits = [`Day ${g.day}.`]; if (g.sky.rain) bits.push(e.rain ? 'Rain, and two jugs in the cloth.' : 'Rain. You won\'t see far.'); if (e.still) bits.push('A jug in the sun still.'); if (e.rough) bits.push('A rough night adrift: less breath today.'); if (e.hunger > 1) bits.push('You went hungry: short breath today.'); else if (e.hunger) bits.push('Half fed: a little less breath today.'); if (e.thirst) bits.push('No water: less breath today.'); if (g.well) bits.push('Well fed: longer breath today.'); if (e.fish) bits.push('A fish on the night line.'); tell(bits.join(' '), 5.5, true); }
    if (['fetched', 'home', 'blackout', 'anchored', 'cooked', 'boiled', 'ate', 'drank'].includes(e.type)) save();
  }
}
/** The one line of advice that fits right now. */
function advice() {
  if (g.phase === 'dive') { const d = g.dive, stone = d.held.some(h => h.kind === 'stone'); if (stone && !taught.stone) return d.y < 4 ? 'The stone takes you down. Slide a thumb to steer.' : 'Tap to let go of the stone.'; if (d.near && !taught.take) return 'Tap with your other thumb to take it.'; if (view.fear > 0.35 && d.held.length && !taught.drop) return 'Too heavy to make it? Hold your other thumb to let go.'; return ''; }
  if (g.phase === 'sail') { const s = g.sail; if (s.pull && s.pull.power < 0.12) return g.own('leeboard') ? 'Too close to the wind. Turn away from it.' : 'A raft can only run with the wind. Turn the way the streamer blows.'; if (s.t > 1 && s.pull?.set < 0.6 && (!taught.trim || s.t > 7)) return chart.open ? 'Slide along the bottom to turn the sail square to the wind.' : 'Drag the sail towards the streamer until it fills.'; if (!taught.hook && s.drift.some(d => Math.abs(d.x) < g.raft.width / 2 + 4)) return chart.open ? 'Tap the raft to hook what drifts by.' : 'Tap what drifts by to hook it.'; if (!taught.steer && s.t > 5) { if (s.t > 9) teach('steer'); return chart.open ? 'Hold a thumb on the water where you want to go.' : 'Drag the sky to steer.'; } if (!taught.gusts && chart.open && s.t > 14) { teach('gusts'); tell('Long bright streaks are stronger wind.', 4); } if (Math.abs(g.raft.tilt) > 0.17 && !chart.open) return 'Slide a thumb across the water to lean against the tilt.'; return ''; }
  if (drag) { const k = THINGS[drag.it.kind], f = feeding(); if (f) return { eat: 'Let go to eat.', drink: 'Let go to drink.', cook: 'Let go to cook. It burns a timber.' }[f.how]; return drag.it.kind === 'timber' ? 'On deck, underneath, or at an end to widen the raft.' : k.eat ? 'Drag it to yourself to eat.' : drag.it.kind === 'water' ? 'Drag it to yourself to drink.' : drag.it.kind === 'plastic' && g.raft.nets ? (drag.it.n >= NET ? 'Underneath, six bottles make a float.' : 'Six bottles make a float.') : k.lift ? 'Underneath it lifts that side. On deck it is only weight.' : k.keel ? 'Low underneath, it steadies the raft.' : ''; }
  if (g.haul.length) return taught.stow ? 'Tap or drag what you keep. The rest goes back in the sea.' : 'Drag what you keep onto the raft, or tap to stow it. The rest goes back in the sea.';
  if (g.hour > 17.7) { if (!taught.tree && SHOW_TREE) return 'Open the tech tree: take finds apart to learn, then make something.'; if (g.fed < 2 && g.raft.food()) return 'Drag food to yourself, or just sleep.'; if (g.hour > 18 && !taught.glow) { teach('glow'); tell('At night, look for a glow on the water.', 4); } return ''; }
  if (!taught.look) return 'Drag the sky to look round. What might mean land?'; if (!taught.note) return 'Tap a sign on the horizon to mark it.'; if (!g.place && !taught.sailed && g.canSail()) { return 'Face the way you want to go, then tap the sail.'; } return '';
}
function hud() {
  buttons = []; const button = (id, text, x, y, w, h, bright) => { buttons.push({ id, x, y, w, h }); cx.fillStyle = bright ? '#d9e4dc' : '#ffffff14'; cx.strokeStyle = '#ffffff55'; cx.lineWidth = 1.5; cx.beginPath(); cx.roundRect(x, y, w, h, 14); cx.fill(); if (!bright) cx.stroke(); view.words(text, x + w / 2, y + h / 2 + 1, 18, bright ? '#0b1a1e' : '#e6efe9', 'center', 600); };
  if (view.flash > 0) { cx.fillStyle = `rgba(3,5,8,${Math.min(1, view.flash)})`; cx.fillRect(0, 0, W, H); }
  if (shade > 0) { cx.fillStyle = `rgba(3,5,8,${Math.min(1, shade)})`; cx.fillRect(0, 0, W, H); if (shade > 0.3) view.words(`Day ${g.day}`, W / 2, H * 0.4, 34, '#e6efe9', 'center', 600); }
  if (menu) {
    cx.fillStyle = '#04090ccc'; cx.fillRect(0, 0, W, H); const mid = W / 2, w = Math.min(300, W - 60), wide = !view.tall, y0 = wide ? H * 0.15 : H * 0.18;
    view.words('Bight', mid, y0, 40, '#e6efe9', 'center', 600); view.words('An early test', mid, y0 + 36, 15, '#c9d6cf');
    const old = g.day > 1 || g.hour > 6.2, lines = old ? [`Day ${g.day}`] : ['Read the sky, sail, dive, and work through the night.', 'What you keep tilts the raft.'], from = y0 + 72; lines.forEach((l, i) => view.words(l, mid, from + i * 23, W < 440 ? 14 : 16, '#a9bab3'));
    const list = [['play', old ? 'Go on' : 'Play', 1], ['shape', view.tall ? 'Turn it sideways' : 'Turn it upright'], ['sound', keep.quiet ? 'Sound is off' : 'Sound is on']]; if (SHOW_TREE && g.phase === 'deck') list.push(['tree', 'Tech tree']); if (old) list.push(['again', 'Start a new sea']);
    if (wide) { const gap = 10, cw = Math.min(170, (W - 40) / list.length - gap), tot = list.length * cw + (list.length - 1) * gap; list.forEach(([id, t, b], i) => button(id, t, mid - tot / 2 + i * (cw + gap), H * 0.62, cw, 52, b)); } else list.forEach(([id, t, b], i) => button(id, t, mid - w / 2, Math.min(H * 0.48, H - 52 - list.length * 70) + i * 70, w, 56, b));
    if (view.why) view.words('Plain version: this browser can\'t draw the full look.', mid, H - 46, 13, '#f0c674');
    view.words(keep.shape ? 'The shape stays as you set it.' : 'Turning the phone turns the picture too.', mid, H - 26, 13, '#8fa39b'); return;
  }
  if (view.why) view.words('Plain version', 10, H - 12, 11.5, '#f0c674', 'left');
  // On the glass during play: a small way out, and by the raft the chart and the tree.
  buttons.push({ id: 'menu', x: W - 58, y: 6, w: 52, h: 52 }); const ink = g.phase === 'deck' && g.hour < 17.5 && !g.sky.rain ? '#10252b' : '#e6efe9'; cx.fillStyle = `${ink}99`; for (const i of [0, 1, 2]) { cx.beginPath(); cx.arc(W - 38 + i * 8, 32, 2.3, 0, 6.3); cx.fill(); }
  if ((g.phase === 'deck' || g.phase === 'sail') && !drag && shade < 0.4) {
    let x = 8; const small = (id, text, draw) => { cx.font = '600 14px system-ui, sans-serif'; const w = 38 + cx.measureText(text).width; buttons.push({ id, x, y: 4, w, h: 54 }); cx.save(); cx.translate(x + 13, 32); cx.strokeStyle = cx.fillStyle = `${ink}cc`; cx.lineWidth = 1.8; draw(); cx.restore(); view.words(text, x + 28, 32, 14, `${ink}dd`, 'left', 600); x += w + 8; };
    if (g.phase === 'sail') small('over', chart.open ? 'From the deck' : 'From above', () => { cx.beginPath(); cx.arc(0, 0, 8, 0, 6.3); cx.stroke(); cx.beginPath(); cx.arc(0, 0, 2.6, 0, 6.3); cx.fill(); });
    else small('chart', 'From above', () => { cx.beginPath(); cx.arc(0, 0, 8, 0, 6.3); cx.stroke(); cx.beginPath(); cx.moveTo(4, -5); cx.lineTo(1.5, 1.5); cx.lineTo(-4, 5); cx.lineTo(-1.5, -1.5); cx.fill(); });
    if (SHOW_TREE && g.phase === 'deck') small('tree', 'Tech tree', () => { cx.beginPath(); cx.moveTo(0, -7); cx.lineTo(-6, 6); cx.moveTo(0, -7); cx.lineTo(6, 6); cx.stroke(); for (const [a, b] of [[0, -7], [-6, 7], [6, 7]]) { cx.beginPath(); cx.arc(a, b, 3.4, 0, 6.3); cx.fill(); } });
  }
  const text = note?.text || (shade > 0.4 ? '' : advice()); if (text) { const size = 16, deck = g.phase !== 'dive', room = W - (view.tall ? 56 : 330), parts = []; cx.font = `500 ${size}px system-ui, sans-serif`; let row = ''; for (const w of text.split(' ')) { if (row && cx.measureText(`${row} ${w}`).width > room) { parts.push(row); row = w; } else row = row ? `${row} ${w}` : w; } parts.push(row); const y = view.tall ? (deck ? 82 : H * 0.16) : deck && !g.haul.length && !drag && !chart.open ? H - 22 - (parts.length - 1) * 22 : 30, bw = Math.max(...parts.map(p => cx.measureText(p).width)) + 28; cx.globalAlpha = note ? Math.min(1, note.t * 2) : 1; cx.fillStyle = '#04090cb0'; cx.beginPath(); cx.roundRect(W / 2 - bw / 2, y - 17, bw, parts.length * 22 + 12, 12); cx.fill(); parts.forEach((p, i) => view.words(p, W / 2, y + i * 22, size, '#eaf2ed')); cx.globalAlpha = 1; }
}

// ---- the clock
export function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0), t0 = performance.now(); last = now;
  if (sheet()) { sound.tick(dt, null, 0); hear(); toPicture(); sheet().draw(cx, dt); return count(t0); }
  if (!menu) {
    bank += dt; while (bank >= STEP) {
      bank -= STEP; if (shade > 0) shade -= STEP; input.read(STEP, ask); if (drag) drag.t += STEP; ask.want = ask.trim = undefined;
      if (g.phase === 'sail') { teach('sailed'); ask.lean = lean ? clamp((lean.x - lean.x0) / 46, -1, 1) : 0; if (ask.x) g.sail.want = (g.sail.want + ask.x * 0.7 + 360) % 360; if (ask.y) g.trim = g.sail.trim = clamp(g.sail.trim + ask.y * 0.02, -1, 1); } else if (g.phase === 'deck' && ask.x) g.look = (g.look + ask.x + 360) % 360;
      if (g.phase === 'sail' && chart.open) { chart.ask(ask); ask.lean = -clamp(g.raft.tilt * 7, -1, 1); }
      ask.hover = g.phase === 'deck' ? hover() : null; if (ask.hover?.how === 'widen') ask.hover = null;
      g.step(STEP, ask); if (note && (note.t -= STEP) <= 0) note = null; if (view.flash > 0) view.flash -= STEP * 0.7;
    }
    const d = g.phase === 'dive' ? g.dive : null; sound.tick(dt, d?.y ?? null, d ? view.fear : 0); hear();
  }
  const h = input.hand; ui.thumb = g.phase === 'dive' ? input.stick : lean ? [lean.x0, H * 0.82, clamp(lean.x, lean.x0 - 52, lean.x0 + 52), H * 0.82] : null; ui.hold = g.dive && g.phase === 'dive' && h && g.dive.held.length ? clamp(g.dive.wait / 0.32, 0, 1) : 0; if (h) { ui.hx = h.x; ui.hy = h.y; }
  ui.drag = drag?.it || null; if (drag) [ui.dragX, ui.dragY] = dragAt(); ui.hover = hover(); ui.feed = feeding()?.at || null;
  toPicture(); if (chart.open && g.phase === 'sail') { chart.bite = g.line.bite > 0; chart.draw(cx, menu ? 0 : dt); } else view.draw(cx, g, ui, menu ? 0 : dt); hud(); count(t0);
}
function toPicture() { if (turned && back) cx.setTransform(0, -res, res, 0, 0, cv.height); else if (turned) cx.setTransform(0, res, -res, 0, cv.width, 0); else cx.setTransform(res, 0, 0, res, 0, 0); }
function count(t0) { if (opts.has('stats')) { spent += performance.now() - t0; if (++frames % 60 === 0) { stat = `${(spent / 60).toFixed(1)} ms`; spent = 0; } view.words(stat, 40, H - 20, 13, '#fff'); if (view.why) for (let i = 0; i * 60 < view.why.length; i++) view.words(view.why.slice(i * 60, i * 60 + 60), 10, H - 120 + i * 16, 12, '#fff', 'left'); } }
const loop = now => { frame(now); requestAnimationFrame(loop); };
fresh(opts.has('sea') ? null : read('bight-run')); sound.set(!keep.quiet); resize(); if (!opts.has('still')) requestAnimationFrame(loop);
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // A newer release takes over at once, unless a game is under way.
  const had = navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !begun) location.reload(); }); navigator.serviceWorker.register('sw.js').catch(() => {});
}
export { WORK, techStep };
export const peek = () => ({ g, view, input, tree, chart, W, H, turned, menu, buttons, note, drag, shade });
