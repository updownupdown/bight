// Ties it together: the clock, the canvas, the thumbs, the words and the two shapes of screen.
import { clamp } from './util.js';
import { THINGS } from './things.js';
import { HULL, FREE } from './raft.js';
import { piece, PIECES } from './build.js';
import { makeRun, PLACES, TRAITS, WORK } from './run.js';
import { makeView } from './look/view.js';
import { makeSeaView } from './seaview.js';
import { makeInput } from './input.js';
import { makeSound } from './sound.js';
import { SHOW_TREE, step as techStep } from './tech.js';
import { makeTree } from './treeview.js';
import { makeChest } from './chestview.js';
import { makeBuild } from './buildview.js';
import { makeAboveView } from './aboveview.js';
import { makeUI, inside } from './ui.js';
import { drawMenu, drawTop } from './menu.js';
import { drawBar, barHeight } from './bar.js';
import { drawDive, drawSail } from './divehud.js';
import { safeArea } from './safe.js';
import { FONT, loadFont } from './type.js';

export const VERSION = '0.6.1';
const STEP = 1 / 60, ask = { x: 0, y: 0, act: false, tap: false, lean: 0, hover: null }, opts = new URLSearchParams(location.search);
const cv = document.getElementById('game'), cx = cv.getContext('2d', { alpha: false }), input = makeInput(), sound = makeSound(), view = makeView((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
view.sea = makeSeaView(view);
const kit = makeUI(); kit.item = (kind, x, y, size) => { if (kind === 'glow') { for (const r of [0.42, 0.2]) { cx.fillStyle = r > 0.3 ? '#a5f0c855' : '#d8ffe9'; cx.beginPath(); cx.arc(x, y, size * r, 0, 6.3); cx.fill(); } return; } const t = THINGS[kind] || THINGS.float; const n = kind === 'glass' ? 'float' : kind, q = view.sheet?.at[n], s = q ? size * 1.1 / Math.max(q.w, q.h) : size / Math.max(t.w, t.h); view.kit.use(cx); view.kit.item(n, q ? x - (q.x + q.w / 2) * s : x, q ? y - (q.y + q.h / 2) * s : y, s); cx.lineCap = cx.lineJoin = 'round'; };
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* no room: play on */ } };
const keep = read('bight-core') || {}, store = () => write('bight-core', keep), taught = keep.lessons || {}, tree = makeTree(), chest = makeChest(), build = makeBuild(), chart = makeAboveView(); if (view.above) chart.paint = view.above;
let airT = 0, lineT = 0, g, W = 412, H = 915, res = 2, turned = false, last = 0, bank = 0, note = null, menu = true, begun = false, buttons = [], pressed = null, frames = 0, spent = 0, stat = '', shade = 0;
let drag = null, mark = null, look = null, trim = null, lean = null;   // one thumb each: a thing carried, a place touched, the sky, the sail, your weight
const ui = { thumb: null, hold: 0, hover: null, drag: null, feed: null, panel: null };
const ready = { t: 0, build: 0, tree: 0, chest: 0 };   // what waits in the bar, counted a few times a second
const save = () => { if (g.phase === 'deck') write('bight-run', g.save()); };
const fresh = old => { const seed = opts.has('sea') ? +opts.get('sea') : Math.floor(Math.random() * 1e6); let made = null; if (old) try { made = makeRun(old.seed, old); } catch { made = null; } g = made || (opts.has('adrift') ? makeRun(seed) : makeRun(seed).begin()); view.cam.ready = false; note = null; drag = mark = look = trim = lean = null; closePanel(); tree.run(g); };

// ---- the shape of the screen: as the phone is held, or fixed by the button
let held = null, back = false;   // the shape a dive began in, and which way round a turned picture goes
function resize() {
  const w = innerWidth, h = innerHeight, want = keep.shape || (g?.phase === 'dive' && !menu && held);   // the picture never turns in the middle of a dive
  turned = !!want && (want === 'side') !== (w > h) && w !== h; back = turned && w > h && (globalThis.screen?.orientation?.angle ?? 90) === 90;   // the top of the picture stays at the top of the phone
  [W, H] = turned ? [h, w] : [w, h]; kit.safe = chart.safe = safeArea(turned, back); res = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * res); cv.height = Math.round(h * res); view.resize(W, H); tree.resize(W, H); chart.resize(W, H); input.clear(); drag = mark = look = trim = lean = null; for (const q of [chest, build]) q.touch.reset();
}
const point = e => (!turned ? [e.clientX, e.clientY] : back ? [innerHeight - e.clientY, e.clientX] : [e.clientY, innerWidth - e.clientX]);
addEventListener('resize', resize);

// ---- thumbs
/** A panel leaves the raft in sight beside it. A sheet covers all. */
const panel = () => (chest.open ? chest : build.open ? build : null), sheet = () => (tree.open ? tree : chart.open && !chart.live ? chart : null), px = x => (x - view.cam.x) * view.px + W / 2, py = y => (y - view.cam.y) * view.px + H * view.anchor;
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); sound.start(); const [x, y] = point(e), id = e.pointerId; if (sheet()) return sheet().down(id, x, y);
  const b = buttons.find(q => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); if (b?.quick) { pressed = [id, b.id, true]; press(b.id); sound.play({ type: 'press' }); return; } if (b) { pressed = [id, b.id]; return; } if (menu || shade > 0.5) return;
  if (panel()) return beside(id, x, y); if (chart.live && chart.open) return chart.down(id, x, y); if (g.phase === 'dive') return input.down(id, x, y); above(id, x, y);
});
cv.addEventListener('pointermove', e => {
  const [x, y] = point(e), id = e.pointerId; if (sheet() || chart.open) return (sheet() || chart).move(id, x, y); if (panel()?.touch.held?.id === id) return panel().move(id, x, y); if (aim === id) return build.aim(local(x, y)[0]); if (g.phase === 'dive') return input.move(id, x, y);
  if (drag?.id === id) { drag.x = x; drag.y = y; } if (mark?.id === id && Math.hypot(x - mark.x, y - mark.y) > 12) { if (mark.m.id === 'sail') { trim = { id, x: mark.x, from: g.trim || 0 }; mark = null; } }
  if (look?.id === id) { const dx = x - look.x; look.far = Math.max(look.far, Math.abs(x - look.x0) + Math.abs(y - look.y0)); if (look.far > 7) { const turnBy = -dx / view.sea.perDegree(); if (g.phase === 'sail') g.sail.want = (g.sail.want + turnBy * 1.15 + 360) % 360; else g.look = (g.look + turnBy + 360) % 360; if (look.far > 40) teach('look'); } look.x = x; look.y = y; }
  if (trim?.id === id) { const t = clamp(trim.from + (x - trim.x) / 78, -1, 1); g.trim = t; if (g.sail) g.sail.trim = t; if (Math.abs(x - trim.x) > 20) teach('trim'); } if (lean?.id === id) lean.x = x;
});
const lift = e => {
  const [x, y] = point(e), id = e.pointerId, ok = e.type === 'pointerup'; if (sheet()) { const s = sheet(), did = s.up(id, x, y, !ok); after(did); return; }
  if (pressed?.[0] === id && pressed[2]) { pressed = null; return; } if (pressed?.[0] === id) { const b = buttons.find(q => q.id === pressed[1]); pressed = null; if (ok && b && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) { sound.play({ type: 'press' }, g); press(b.id); } return; }
  if (panel()?.touch.held?.id === id) return after(panel().up(id, x, y, !ok)); if (aim === id) { aim = null; return; } if (away === id) { away = null; if (ok) closePanel(); return; }
  if (chart.open) return over(chart.up(id, x, y, !ok), x, y); if (mark?.id === id) { const { m } = mark, near = Math.hypot(x - mark.x, y - mark.y) < 40; mark = null; if (ok && near) press(m.id, m); return; } if (drag?.id === id) return drop(!ok);
  if (look?.id === id) { const tap = ok && look.far <= 7; look = null; if (tap) sighted(x, y); return; } if (trim?.id === id) trim = null; if (lean?.id === id) lean = null; input.up(id, !ok);
};
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, lift);
addEventListener('pointerup', () => sound.start());   // on a touch screen, sound may only begin once the finger lifts
for (const n of ['contextmenu', 'touchstart', 'touchmove']) cv.addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => {
  if (e.repeat) return; sound.start(); if (sheet()) { if (e.key === 'Escape') close(); return; } if (panel() && e.key === 'Escape') return closePanel(); const deck = g.phase === 'deck' && !menu;
  if (e.key === 'Enter') { if (menu) press('play'); else if (deck) press('dive'); } else if (e.key === 'n' && deck) press('sail'); else if (e.key === 'n' && g.phase === 'sail') press('anchor'); else if (e.key === 'z' && deck) press('sleep'); else if (e.key === 't') openTree(); else if (e.key === 'i') openPanel(chest); else if (e.key === 'b') openPanel(build); else if (e.key === 'c') openChart(); else if (e.key === 'v') press('over'); else if (e.key === '+' || e.key === '=') chart.zoom(1.25); else if (e.key === '-') chart.zoom(0.8); else if (e.key === 'l') press('line'); else if (e.key === 'h' && g.sail) g.hookAt(g.sail.drift.find(d => Math.abs(d.x) < 6)); else if (e.key === 'Escape') press('menu'); else input.press(e.key);
});
addEventListener('keyup', e => input.release(e.key));
document.addEventListener('visibilitychange', () => { sound.sleep(document.hidden); if (document.hidden) { input.clear(); save(); if (g.phase !== 'deck') menu = true; } });

// ---- the chart and the tech tree, over the paused game. The phone's own back gesture closes them.
const slide = s => { input.clear(); drag = mark = look = trim = lean = null; globalThis.history?.pushState?.({ sheet: 1 }, ''); return s; };
function openTree(id) { if (!SHOW_TREE || sheet() || g.phase !== 'deck') return; closePanel(); slide(); tree.start(id); teach('tree'); sound.play({ type: 'panel' }); }
function openChart() { if (sheet() || g.phase !== 'deck') return; closePanel(); slide(); chart.start(g); teach('chart'); }
function shut() { const was = tree.open; tree.stop(); if (!chart.live) chart.stop(); if (was) save(); }
/** Under sail, from above: what a tap there does. */
function over(did, x, y) {
  if (did === 'anchor') return press('anchor'); if (did !== 'raft' && did !== 'tap') return; if (g.line.bite > 0 && did === 'raft') return g.pullLine();
  const near = chart.data?.drift.map(d => { const [a, b] = chart.at(d.x, d.y); return [d.it, Math.hypot(a - x, b - y)]; }).filter(q => did === 'raft' || q[1] < 44).sort((a, b) => a[1] - b[1]).find(q => g.hookAt(q[0])); if (near) teach('hook');
}
function close() { if (!sheet()) return; shut(); if (globalThis.history?.state?.sheet) history.back(); }
addEventListener('popstate', () => { shut(); closePanel(); });
let aim = null, away = null;   // a thumb that says where a new piece goes, and one that landed beside the chest
/** Opens the chest or the build menu beside the raft, or closes it if it is open. */
// The chest opens by itself after a dive, and shuts by itself once the bag is empty, unless you stay to look at something.
let unpack = 0;
function closeBag() { if (!unpack) return; if (!chest.open || chest.chosen) { unpack = 0; return; } if (g.bag.length || chest.busy()) return; if ((unpack -= STEP) <= 0) { unpack = 0; closePanel(); } }
function openPanel(q, id) { if (g.phase !== 'deck' || sheet()) return; if (q.open && !id) return closePanel(); chest.stop(); build.stop(); drag = mark = look = null; q.start(g, id); teach(q === chest ? 'chest' : 'build'); note = null; sound.play({ type: q === chest ? 'open' : 'panel' }); }
function closePanel() { const was = panel(); if (!was) return; was.stop(); aim = away = null; sound.play({ type: was === chest ? 'shut' : 'unpanel' }); if (g?.phase === 'deck') save(); }
/** What a tap on a sheet or a panel led to. */
function after(did) { if (!did) return; if (did === 'close') return sheet() ? close() : closePanel(); if (did.tree) return openTree(did.tree); if (did.build) { close(); return openPanel(build, did.build); } if (did === 'did') save(); else sound.play({ type: did === 'no' ? 'no' : 'select' }); }
/** A thumb while a panel is open: on the panel, on the raft beside it, or away from both. */
function beside(id, x, y) { const q = panel(), a = q.area; if (a && x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) return q.down(id, x, y); if (q === chest) { away = id; return; } if (piecesAt(id, x, y)) return; if (Math.abs(local(x, y)[0]) < g.raft.width / 2 + 1.5) { aim = id; build.aim(local(x, y)[0]); } }

// ---- above water: what a thumb lands on
const local = (x, y) => { const [wx, wy] = view.toWorld(x, y), r = g.raft, dy = wy - (r.low - 0.62), k = Math.cos(-r.tilt), s = Math.sin(-r.tilt); return [wx * k - dy * s, -(wx * s + dy * k)]; };
function above(id, x, y) {
  const sail = g.phase === 'sail', r = g.raft, level = view.sea.level(); if (g.line.bite > 0 && Math.hypot(x - px(-r.width / 2 - 1), y - py(r.low - 1.8)) < 62) { g.pullLine(); return; }
  if (sail) { let near = null, bd = 48; for (const it of g.sail.drift) { const q = Math.hypot(px(it.x) - x, (py(0) - y) * 0.7); if (q < bd) { bd = q; near = it; } } if (near) { if (g.hookAt(near)) teach('hook'); else tell('Too far to hook yet.', 1.2); return; } }
  const first = view.sea.marks(g).find(m => m.first && Math.abs(px(m.x) - x) < m.wide * view.px && Math.abs(py(m.y) - y) < m.high * view.px); if (first) { mark = { id, m: first, x, y }; return; }
  if (!sail && piecesAt(id, x, y)) return;
  const m = view.sea.marks(g).filter(m => !m.first).map(m => [m, Math.hypot(px(m.x) - x, (py(m.y) + (m.id === 'dive' || m.id === 'anchor' ? 16 : 0)) - y)]).filter(([m, q]) => q < m.r).sort((a, b) => a[1] - b[1])[0]?.[0]; if (m) { mark = { id, m, x, y }; return; }
  if (sail && Math.abs(x - W / 2) < 1.7 * view.px && y > py(r.low - 4.2) && y < py(r.low - 0.9)) { trim = { id, x, from: g.sail.trim }; return; }
  if (y < level + (sail ? 60 : 44)) { look = { id, x, y, x0: x, y0: y, far: 0 }; return; } if (sail && y > py(0) + 20) lean = { id, x, x0: x };
}
/** Whatever lies under the thumb on the raft, or waits beside it, is picked up. */
function piecesAt(id, x, y) {
  const r = g.raft; let best = null, bd = 44; const near = (it, a, b) => { const q = Math.hypot(a - x, b - y); if (q < bd) { bd = q; best = it; } };
  const [lx, ly] = local(x, y); for (const a of r.deck) { const q = Math.max(Math.abs(a.x - lx) - a.w * 0.4, Math.abs(a.y + a.h / 2 - ly) - a.h * 0.4, 0) * view.px + Math.hypot(a.x - lx, a.y + a.h / 2 - ly) * 6; if (q < Math.min(bd, 24)) { bd = q; best = a; } } for (const a of r.under) { const q = Math.hypot(a.x - lx, -(HULL + a.y + a.h / 2) - ly) * view.px; if (q < bd) { bd = q; best = a; } }
  if (best) { const from = r.under.includes(best) ? 'under' : 'deck'; r.take(best); drag = { id, it: best, from, home: best.x, x, y, x0: x, y0: y, t: 0, far: 0 }; return true; } return false;
}
/** You point at something in the sky or on the horizon. */
function sighted(x, y) { const s = (view.sea.signs || []).filter(s => Math.abs(s.sx - x) < 46 && Math.abs(s.sy - y) < 60).sort((a, b) => Math.hypot(a.sx - x, a.sy - y) - Math.hypot(b.sx - x, b.sy - y))[0]; if (!s) return; if (g.note(s)) { tell({ cloud: 'Cloud. Marked.', land: 'Land. Marked.', birds: 'Birds. Marked.', pale: 'Pale water. Marked.', glow: 'A glow on the water. Marked.', surf: 'Surf, somewhere there. Marked.', squall: 'A squall. Marked.' }[s.kind], 1.8); if (!taught.note) tell('Marked. Look from above to see your marks.', 2.6); teach('note'); } else tell('Already marked from here.', 1.2); }

// ---- carrying things about on the raft
const dragAt = () => [drag.x, drag.y - Math.min(62, 16 + Math.hypot(drag.x - drag.x0, drag.y - drag.y0) * 0.6)];   // it floats above the thumb, so you can see where it goes
function hover() {
  if (!drag) return build.ghost() && { ...build.ghost(), ghost: true }; if (feeding()) return null; const [lx, ly] = local(...dragAt()), r = g.raft, e = r.width / 2, k = drag.it.kind, x = clamp(lx, -e + 0.2, e - 0.2); if (Math.abs(lx) > e + 0.6 || ly < -3.6 || ly > 4.5) return null;
  if (drag.from === 'under') { const at = r.room(k, clamp(lx, -e, e), 99); return at == null ? null : { kind: k, how: 'under', x: at }; } if (THINGS[k].stays || !r.boxes().length) return { kind: k, n: drag.it.n, how: 'deck', x };
  const b = r.boxes().sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0]; return { kind: 'box', how: 'deck', x: b.x, into: true };   // finds go into the chest
}
/** Held over yourself, food is eaten and water drunk. Held over the hearth, raw food is cooked. */
function feeding() {
  if (!drag) return null; const [x, y] = dragAt(), k = THINGS[drag.it.kind], r = g.raft, over = (a, b, q) => Math.hypot(px(a) - x, py(b) - y) < q * view.px, hearth = r.deck.find(a => a.kind === 'hearth');
  if (hearth && ['fish', 'mussels'].includes(drag.it.kind) && over(hearth.x, r.low - 0.62 - hearth.y - 0.5, 1)) return { how: 'cook', at: [hearth.x, r.low - 0.62 - hearth.y - 0.5] }; if ((k.eat || drag.it.kind === 'water') && over(r.body, r.low - 1.7, 1)) return { how: k.eat ? 'eat' : 'drink', at: [r.body, r.low - 1.7] }; return null;
}
function drop(lost) {
  const it = drag.it, d = drag, tap = !lost && Math.hypot(d.x - d.x0, d.y - d.y0) < 9 && d.t < 0.35, feed = lost || tap ? null : feeding(), h = lost || tap ? null : hover(); drag = null; const home = () => { if (!g.raft.put(it, d.from, d.home)) g.raft.stow(it); };
  if (feed) { g.raft.stow(it); if (!g[feed.how](it.kind)) sound.play({ type: 'no' }); return save(); }
  if (tap) {
    { home(); if (build.open) { build.touchPiece(it); sound.play({ type: 'select' }); } else if (it.kind === 'box') openPanel(chest); else if (it.kind === 'still') { if (!g.boil()) tell(g.raft.count('timber') ? 'Too late to boil tonight.' : 'The still needs a timber to burn.', 2); } else tell(about(it), 2.6); } return save();
  }
  if (!h) { if (d.from === 'deck' && !THINGS[it.kind].stays && Math.abs(local(d.x, d.y)[0]) > g.raft.width / 2 + 0.6) { g.raft.stow(it); for (let i = it.n || 1; i--;) g.toss(it.kind); } else home(); return save(); }
  if (h.into) return stow([it]); if (!g.raft.put(it, h.how, h.x)) return home(); if (build.open) build.touchPiece(it); sound.play({ type: 'place', it }); save();
}
/** Puts finds away, and says so if the chests are full. */
function stow(all) { const loose = () => g.raft.stores().reduce((n, q) => n + q.loose, 0), was = loose(); for (const it of all) g.raft.stow(it); const left = loose() - was; sound.play({ type: 'stow', it: all[0], n: all.length }); if (g.raft.load().low > FREE) tell('Too heavy: the sea comes over the deck. Build it longer, add a float, or throw something out.', 5, true); else if (left > 0) tell(`The chest is full, so ${left > 1 ? `${left} things lie` : 'it lies'} on deck. Build another chest.`, 4, true); else if (all.length > 1) tell('All of it is in the chest.', 2); teach('stow'); save(); }
const about = it => { const k = THINGS[it.kind], many = it.n > 1 ? `${k.name} ×${it.n}` : k.name; return it.kind === 'hearth' ? 'Hearth. Open the chest and choose raw food to cook it. Each meal burns a timber.' : it.kind === 'kiln' ? 'Kiln. It works by itself when you make bronze.' : k.lift && g.raft.under.includes(it) ? `${many}. It lifts the side it is on.` : k.keel && g.raft.under.includes(it) ? `${many}. It steadies the raft.` : `${many}. It lies loose on deck: there was no room in the chest.`; };

// ---- buttons and words
function press(id, m = {}) {
  if (id === 'play') { menu = false; if (!begun) { begun = true; const el = document.documentElement; if (!matchMedia('(display-mode: fullscreen)').matches && navigator.maxTouchPoints) el.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); } }
  if (id === 'menu') menu = !menu; if (id === 'tree') openTree(); if (id === 'chart') openChart(); if (id === 'chest') openPanel(chest); if (id === 'build') openPanel(build); if (id === 'rocks') { g.rock = !g.rock; teach('rocks'); sound.play({ type: 'select' }); save(); } if (id === 'hands') { keep.touch = !keep.touch; store(); }
  if (g.phase === 'dive') { const d = g.dive; if (id === 'act') d.act(); if (id === 'rock') d.dropStone(); if (id === 'letgo') d.letGo(); if (id.startsWith('bag')) d.letGo('drop', d.held[+id.slice(3)]); }
  if (id === 'hook') { const it = g.reach(); if (it && g.hookAt(it)) teach('hook'); }
  if (id === 'shape') { const to = view.tall ? 'side' : 'up'; keep.shape = (to === 'side') === (innerWidth > innerHeight) ? null : to; store(); resize(); }
  if (id === 'sound') { keep.quiet = !keep.quiet; sound.set(!keep.quiet); store(); }
  if (id === 'again') { localStorage.removeItem?.('bight-run'); fresh(); menu = false; }
  if (id === 'dive') { airT = lineT = 0; if (g.dives) teach('rocks'); closePanel(); note = null; held = view.tall ? 'up' : 'side'; g.startDive(m.side || 1); input.clear(); }
  if (id === 'sail') { if (g.startSail()) { input.clear(); if (keep.over) chart.start(g, true); } } if (id === 'over' && g.phase === 'sail') { input.clear(); lean = trim = look = null; if (chart.live && chart.open) chart.stop(); else chart.start(g, true); keep.over = chart.open; store(); teach('over'); } if (id === 'anchor') g.anchor(); if (id === 'line') { g.toggleLine(); teach('line'); } if (id === 'fetch') g.fetch(m.kind);
  if (id === 'sleep') { shade = 1.6; g.sleep(); save(); }
}
const tell = (text, long = 3.4, hold = false) => { if (!note?.hold || hold) note = { text, t: long, hold }; }, teach = k => { if (!taught[k]) { taught[k] = 1; keep.lessons = taught; store(); } };
function hear() {
  for (const e of g.events.splice(0)) {
    if (e.type === 'anchored') chart.stop(); sound.play(e, g); const what = e.it && THINGS[e.it.kind].name.toLowerCase(), many = e.it?.n > 1 ? `${what} ×${e.it.n}` : what;
    if (e.type === 'take') { teach('take'); const w = THINGS[e.it.kind].wet; if (!taught['w' + e.it.kind]) { teach('w' + e.it.kind); tell(w < -0.5 ? `${THINGS[e.it.kind].name}: it lifts you.` : w > 1 ? `${THINGS[e.it.kind].name}: it drags you down.` : `${THINGS[e.it.kind].name}.`, 2.2); } }
    if (e.type === 'drop') teach('drop'); if (e.type === 'rock') teach('rock'); if (e.type === 'full') (teach('full'), tell('The bag is full. Let something go, or swim up.', 2.4)); if (e.type === 'no' && e.why === 'last') tell('You need one chest.', 2); if (e.type === 'build') tell(e.how === 'widen' ? 'The raft is longer, and steadier.' : e.how === 'under' ? 'Lashed under the raft.' : `${piece(e.id).name}: done.`, 2.2); if (e.type === 'toss' && e.it) tell(`One ${what} over the side.`, 1.6); if (e.type === 'glow') tell('Your jar is brighter.', 2);
    if (e.type === 'blackout') { tell(!e.gone && !e.lay ? 'You blacked out.' : !e.gone ? 'You blacked out. What was in your bag lies on the sea bed. You can go back for it.' : !e.lay ? 'You blacked out. What was in your bag sank into the deep.' : 'You blacked out. Some of what you had lies on the sea bed. The rest sank into the deep.', 6, true); view.flash = 1; } if (e.type === 'home') { if (!e.n) tell('Nothing this time.'); else { openPanel(chest); unpack = 0.35; } }
    if (e.type === 'hunted') tell('Something has seen your light.', 2.2); if (e.type === 'bitten') tell('It took your breath.', 1.8); if (e.type === 'driven') tell('You drove it off.', 2); if (e.type === 'gone') tell(`The ${what} is gone, into the deep.`, 2.4); if (e.type === 'overboard') tell(`The sea runs over the deck and takes: ${many}.`, 3);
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
  const hands = !keep.touch;
  if (g.phase === 'dive') {
    const d = g.dive; if (!taught.steer2) { if (d.t > 5 || Math.hypot(d.vx, d.vy) > 1.4) teach('steer2'); return 'Hold a thumb anywhere and slide to swim.'; } if (d.stone && !taught.rock) return d.y < 5 ? 'The rock takes you down.' : hands ? 'Drop the rock before you reach the bottom.' : 'Tap to drop the rock.';
    if (d.near && !taught.take) return hands ? 'In reach. Press the button at the bottom right.' : 'Tap with your other thumb to take it.'; if (d.way > 4 && !taught.air) { if (!airT) airT = d.t; if (d.t - airT > 6) teach('air'); return 'The mark on the air bar is what you need to get back up.'; }
    if (d.onLine && d.y > 3 && d.vy < -0.5) teach('line'); if (d.y > 5 && !taught.line && (d.way > d.air * 0.4 || d.held.length > 3)) { if (!lineT) lineT = d.t; if (d.t - lineT > 6) teach('line'); return 'Climb along the anchor line. It is quicker with a load.'; } if (d.air - d.way < 6 && d.held.length && !taught.drop) return hands ? 'Too heavy to make it? Tap a thing in the bag to let it go.' : 'Too heavy to make it? Hold your other thumb to let go.'; if (d.held.length >= d.room && !taught.full) { return 'The bag is full. Swim up to the raft to empty it.'; } return '';
  }
  if (g.phase === 'sail') { const s = g.sail; if (s.pull && s.pull.power < 0.12) return g.own('leeboard') ? 'Too close to the wind. Turn away from it.' : 'A raft can only run with the wind. Turn the way the streamer blows.'; if (s.t > 1 && s.pull?.set < 0.6 && (!taught.trim || s.t > 7)) return chart.open ? 'Slide along the bottom to turn the sail square to the wind.' : 'Drag the sail towards the streamer until it fills.'; if (!taught.hook && s.drift.some(d => Math.abs(d.x) < g.raft.width / 2 + 4)) return hands ? 'Something drifts by. Hook it with the button.' : chart.open ? 'Tap the raft to hook what drifts by.' : 'Tap what drifts by to hook it.'; if (!taught.steer && s.t > 5) { if (s.t > 9) teach('steer'); return chart.open ? 'Hold a thumb on the water where you want to go.' : 'Drag the sky to steer.'; } if (!taught.gusts && chart.open && s.t > 14) { teach('gusts'); tell('Long bright streaks are stronger wind.', 4); } if (Math.abs(g.raft.tilt) > 0.17 && !chart.open) return 'Slide a thumb across the water to lean against the tilt.'; return ''; }
  if (panel()) return ''; if (drag) { const k = THINGS[drag.it.kind], f = feeding(); if (f) return { eat: 'Let go to eat.', drink: 'Let go to drink.', cook: 'Let go to cook. It burns a timber.' }[f.how]; return k.stays || drag.from === 'under' ? 'Let go where you want it.' : ''; }
  if (!g.dives && g.canDive()) return ({ wreck: 'A wreck lies below.', town: 'Drowned houses lie below.' }[g.place.kind] || 'Finds lie below.') + ' Press Dive.';
  if (g.bag.length) return 'Your bag is not empty. Open the chest to put things away.';
  if (!taught.rocks && g.canDive() && g.raft.count('rock')) return 'A rock takes you down fast. Tap to dive with one.';
  if (g.hour > 17.7) { if (!taught.tree && SHOW_TREE && tree.count()) return 'You can learn something. Open the tech tree.'; if (g.fed < 2 && g.raft.food()) return 'Open the chest to eat, or just sleep.'; if (g.hour > 18 && !taught.glow) { teach('glow'); tell('At night, look for a glow on the water.', 4); } return ''; }
  if (!taught.build && ready.build && g.day + g.dives > 1) return 'You have enough to build something. Open Build.';
  if (!taught.look) return 'Drag the sky to look round. What might mean land?'; if (!taught.note) return 'Tap a sign on the horizon to mark it.'; if (!g.place && !taught.sailed && g.canSail()) { return 'Face the way you want to go, then tap the sail.'; } return '';
}
function hud() {
  buttons = []; kit.use(cx, { W, H, tall: view.tall });
  if (view.flash > 0) { cx.fillStyle = `rgba(3,5,8,${Math.min(1, view.flash)})`; cx.fillRect(0, 0, W, H); }
  if (shade > 0) { cx.fillStyle = `rgba(3,5,8,${Math.min(1, shade)})`; cx.fillRect(0, 0, W, H); if (shade > 0.3) view.words(`Day ${g.day}`, W / 2, H * 0.4, 34, '#e6efe9', 'center', 600); }
  if (menu) { buttons = drawMenu(kit, cx, { old: g.day > 1 || g.hour > 6.2, day: g.day, deck: g.phase === 'deck', quiet: keep.quiet, hands: !keep.touch, shape: keep.shape, why: view.why }); return; }
  for (const b of g.raft.boxes()) b.open = chest.open;
  const beside = panel(); if (beside?.side === 'right' && !view.tall) kit.W = W - beside.size;   // the rest moves over for a panel at the side
  const deck = g.phase === 'deck' && (!drag || !!beside) && shade < 0.4, foot = deck ? barHeight(kit) : 0; buttons.push(...drawTop(kit, cx, { phase: g.phase, above: chart.open, why: view.why }));
  if (deck) { if (ready.t-- <= 0) { ready.t = 20; ready.build = PIECES.filter(p => g.plan(p.id).ok).length; ready.tree = tree.count(); ready.chest = g.hour > 17.7 && ((g.fed < 2 && g.raft.food() > 0) || (!g.drunk && g.raft.count('water') > 0)) ? '!' : g.bag.length || 0; } buttons.push(...drawBar(kit, { which: ['chest', 'build', ...(SHOW_TREE ? ['tree'] : []), 'chart'], on: chest.open ? 'chest' : build.open ? 'build' : null, badges: { chest: ready.chest, build: ready.build, tree: ready.tree }, down: pressed?.[1] })); }
  const thumb = pressed?.[2] ? pressed[1] : null, o = { buttons: !keep.touch, thumb: !!input.stick, down: thumb, t: view.clock };
  if (g.phase === 'dive') buttons.push(...drawDive(kit, g, o)); if (g.phase === 'sail') buttons.push(...drawSail(kit, g, { ...o, lift: chart.open ? chart.strip() + (view.tall ? 0 : 4) : 0 }));
  // A rock to dive with, if there is one and you want it.
  if (deck && !beside && g.canDive() && g.raft.count('rock')) { const n = g.raft.count('rock'), text = g.rock ? 'Dive with a rock: on' : 'Dive with a rock: off', w = kit.wide(text, 15, 600) + 66, b = { id: 'rocks', x: view.tall ? W / 2 - w / 2 : W - kit.safe.right - w, y: view.tall ? H - foot - 58 : H - foot - 52, w, h: 46 }; buttons.push(b); kit.button({ ...b, text: '', kind: 'plain', down: pressed?.[1] === 'rocks' }); kit.find('rock', b.x + 26, b.y + 23, 26); kit.text(text, b.x + 46, b.y + 24, { weight: 600, tone: g.rock ? 'gold' : 'ink' }); kit.badge(n, b.x + b.w - 4, b.y + 4); }
  kit.W = W; if (beside) { beside.draw(kit, 1 / 60, view.tall ? foot : 0); ui.panel = { side: beside.side, size: beside.size, raft: beside === build }; } else ui.panel = null;
  const text = note?.text || (shade > 0.4 ? '' : advice()); if (text) { const size = 16, dive = g.phase === 'dive', free = view.tall || !beside ? W : W - beside.size, l = kit.safe.left + Math.min(330, W * 0.36) + 14, r = W - kit.safe.right - 62, mid = dive && !view.tall ? (l + r) / 2 : free / 2, room = dive && !view.tall ? r - l - 28 : free - (view.tall ? 56 : beside ? 90 : 330), parts = []; cx.font = `600 ${size}px ${FONT}`; let row = ''; for (const w of text.split(' ')) { if (row && cx.measureText(`${row} ${w}`).width > room) { parts.push(row); row = w; } else row = row ? `${row} ${w}` : w; } parts.push(row); const y = dive ? (view.tall ? kit.safe.top + 152 : kit.safe.top + 22) : view.tall ? kit.safe.top + 76 : kit.safe.top + (beside ? 66 : 22); kit.toast(parts, mid, y, { a: note ? Math.min(1, note.t * 2) : 1 }); }
}

// ---- the clock
export function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0), t0 = performance.now(); last = now;
  if (sheet()) { sound.tick(dt, g, 0, true); hear(); toPicture(); if (sheet() === tree) { kit.use(cx, { W, H, tall: view.tall }); tree.draw(kit, dt); } else sheet().draw(cx, dt); return count(t0); }
  if (!menu) {
    bank += dt; while (bank >= STEP) {
      bank -= STEP; if (shade > 0) shade -= STEP; input.read(STEP, ask); if (drag) drag.t += STEP; ask.want = ask.trim = undefined;
      if (g.phase === 'sail') { teach('sailed'); ask.lean = lean ? clamp((lean.x - lean.x0) / 46, -1, 1) : 0; if (ask.x) g.sail.want = (g.sail.want + ask.x * 0.7 + 360) % 360; if (ask.y) g.trim = g.sail.trim = clamp(g.sail.trim + ask.y * 0.02, -1, 1); } else if (g.phase === 'deck' && ask.x) g.look = (g.look + ask.x + 360) % 360;
      if (g.phase === 'sail' && chart.open) { chart.ask(ask); ask.lean = -clamp(g.raft.tilt * 7, -1, 1); }
      ask.hover = g.phase === 'deck' ? hover() : null; if (ask.hover?.how === 'widen' || ask.hover?.into) ask.hover = null;
      g.step(STEP, ask); closeBag(); if (note && (note.t -= STEP) <= 0) note = null; if (view.flash > 0) view.flash -= STEP * 0.7;
    }
    sound.tick(dt, g, g.phase === 'dive' ? view.fear : 0); hear();
  } else sound.tick(dt, g, 0, true);
  const h = input.hand; ui.thumb = g.phase === 'dive' ? input.stick : lean ? [lean.x0, H * 0.82, clamp(lean.x, lean.x0 - 52, lean.x0 + 52), H * 0.82] : null; ui.hold = g.dive && g.phase === 'dive' && h && g.dive.held.length ? clamp(g.dive.wait / 0.32, 0, 1) : 0; if (h) { ui.hx = h.x; ui.hy = h.y; }
  ui.menu = menu; ui.drag = drag?.it || null; if (drag) [ui.dragX, ui.dragY] = dragAt(); ui.hover = hover(); ui.feed = feeding()?.at || null;
  view.sea.hands = !keep.touch; toPicture(); if (chart.open && g.phase === 'sail') { chart.bite = g.line.bite > 0; chart.hands = !keep.touch; chart.menu = menu; chart.draw(cx, menu ? 0 : dt); } else view.draw(cx, g, ui, menu ? 0 : dt); hud(); count(t0);
}
function toPicture() { if (turned && back) cx.setTransform(0, -res, res, 0, 0, cv.height); else if (turned) cx.setTransform(0, res, -res, 0, cv.width, 0); else cx.setTransform(res, 0, 0, res, 0, 0); }
function count(t0) { if (opts.has('stats')) { spent += performance.now() - t0; if (++frames % 60 === 0) { stat = `${(spent / 60).toFixed(1)} ms`; spent = 0; } view.words(stat, 40, H - 20, 13, '#fff'); view.words(sound.says(), W / 2, H - 20, 12, '#fff'); if (view.why) for (let i = 0; i * 60 < view.why.length; i++) view.words(view.why.slice(i * 60, i * 60 + 60), 10, H - 120 + i * 16, 12, '#fff', 'left'); } }
const loop = now => { frame(now); requestAnimationFrame(loop); };
fresh(opts.has('sea') ? null : read('bight-run')); sound.set(!keep.quiet); resize(); loadFont(() => { if (!opts.has('still')) requestAnimationFrame(loop); });
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // A newer release takes over at once, unless a game is under way.
  const had = navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !begun) location.reload(); }); navigator.serviceWorker.register('sw.js').catch(() => {});
}
export { WORK, techStep };
export const peek = () => ({ g, view, input, tree, chest, build, kit, chart, W, H, turned, menu, buttons, note, drag, shade });
