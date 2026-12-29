// Ties it together: the clock, the canvas, the thumbs, the words and the two shapes of screen.
import { clamp } from './util.js';
import { THINGS, stacks } from './things.js';
import { HULL, FREE } from './raft.js';
import { piece, PIECES } from './build.js';
import { makeRun, PLACES, TRAITS } from './run.js';
import { makeView, tone } from './look/view.js';
import { makeIso } from './iso/view.js';
import { makeAngle } from './iso/angle.js';
import { makeDeep } from './iso/deep.js';
import { landAt } from './landview.js';
import { makeDeckView, drawDeckHud, deckAct, deckActs } from './deckview.js';
import { above as seen } from './above.js';
import { makeSeaView, clueMarks } from './seaview.js';
import { FAR, makeInput, REACH } from './input.js';
import { makeSound } from './sound.js';
import { SHOW_TREE, STEPS, step as techStep } from './tech.js';
import { makeTree } from './treeview.js';
import { makeChest } from './chestview.js';
import { makeBuild } from './buildview.js';
import { isStation, makeStation } from './stationview.js';
import { makeAboveView, drawMapHud, raftAbove } from './aboveview.js';
import { makeUI, inside } from './ui.js';
import { drawMenu, drawTop } from './menu.js';
import { drawBar, barHeight, fanAt } from './bar.js';
import { topBar, topWide, fan, fanPart, wheel, wheelAt as rudderAt, wheelPart } from './hud.js';
import { askName } from './namebox.js';
import { drawDive } from './divehud.js';
import { drawSail, drawSleepAsk, wayOf } from './sailview.js';
import { drawDrift, makeCast } from './castview.js';
import { METRES } from './sea.js';
import { makeHand } from './spearhand.js';
import { drawKnob, drawSilt, drawSpear, drawWarnings } from './spearview.js';
import { drawFishing, roomLow, frame as fishFrame, scene as fishScene, wheelAt } from './fishview.js';
import { makeHints } from './hints.js';
import { makeUpdate } from './update.js';
import { comeBack } from './life.js';
import { makeDev } from './devview.js';
import { drawIsle } from './isleview.js';
import { drawWalk } from './walkhud.js';
import { iconOf } from './treeview.js';
import { makePictures } from './iso/portrait.js';
import { safeArea } from './safe.js';
import { FONT, loadFont } from './type.js';

export const VERSION = '0.31.1';
const STEP = 1 / 60, ask = { x: 0, y: 0, act: false, tap: false, lean: 0, hover: null }, opts = new URLSearchParams(location.search);
const blank = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cv = document.getElementById('game'), cx = cv.getContext('2d', { alpha: false }), input = makeInput(), sound = makeSound(), view = makeView(blank);
view.sea = makeSeaView(view); const deckv = makeDeckView(() => (view.why ? null : makeIso(blank, tone)));
/** Dev mode can show a dive in solid shapes, to compare it with the painted one. */
let solid = null; const solidDive = () => { view.solid = solid === false || !deckv.iso || opts.get('dive') === 'painted' ? null : (c, S) => { try { solid ||= makeDeep(deckv.iso, blank); return solid.draw(c, S); } catch (e) { solid = false; throw e; } }; return !!view.solid; };
/** While you lie somewhere, the place below is built for the dive, in a quiet moment. */
/** Fishing in the same solid shapes. ?fish=painted shows the old look. */
let line3 = null; const solidFish = () => { view.angle = line3 === false || solid === false || !deckv.iso || opts.get('fish') === 'painted' ? null : (c, S) => { try { solid ||= makeDeep(deckv.iso, blank); line3 ||= makeAngle(deckv.iso, solid.E); return line3.draw(c, S) && line3.rod; } catch (e) { line3 = false; throw e; } }; };
let below = null; const buildBelow = () => { if (below === g.site || !g.site || g.phase !== 'deck' || solid === false || !deckv.iso || !g.canDive()) return; const site = below = g.site; const go = () => { if (g.site !== site || g.phase !== 'deck') return; try { solid ||= makeDeep(deckv.iso, blank); solid.ready(site); } catch (e) { console.warn('the dive could not be built ahead', e); } }; globalThis.requestIdleCallback ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 1500); };
/** Pictures of things for bag, chests and menus, made from the solid models. */
const pictures = makePictures((w, h) => { const q = document.createElement('canvas'); q.width = w; q.height = h; return q; }), still = opts.has('still');
pictures.warm([...Object.keys(THINGS), ...STEPS.map(s => iconOf(s.id))]);
const kit = makeUI(); kit.picture = (id, x, y, w) => { const q = still ? pictures.now(id) : pictures.ask(id); if (q) cx.drawImage(q, x - w / 2, y - w / 2, w, w); return !!q; }; kit.item = (kind, x, y, size) => { if (kind === 'glow') { for (const r of [0.42, 0.2]) { cx.fillStyle = r > 0.3 ? '#a5f0c855' : '#d8ffe9'; cx.beginPath(); cx.arc(x, y, size * r, 0, 6.3); cx.fill(); } return; } if (kit.picture(kind, x, y, size * 1.2)) return; const t = THINGS[kind] || THINGS.float; if (t.gear && !view.sheet?.at[kind]) return kit.icon(kind, x, y, size * 0.86); const n = kind === 'glass' ? 'float' : kind, q = view.sheet?.at[n], s = q ? size * 1.1 / Math.max(q.w, q.h) : size / Math.max(t.w, t.h); view.kit.use(cx); view.kit.item(n, q ? x - (q.x + q.w / 2) * s : x, q ? y - (q.y + q.h / 2) * s : y, s); cx.lineCap = cx.lineJoin = 'round'; };
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* no room: play on */ } };
const keep = read('bight-core') || {}, store = () => write('bight-core', keep), first = !keep.hints, hints = makeHints(keep.hints ||= {}, store), dev = keep.dev ||= {}, tree = makeTree(), chest = makeChest(), build = makeBuild(), station = makeStation(), chart = makeAboveView(); if (view.above) chart.paint = view.above;
let swum = 0, g, W = 412, H = 915, res = 2, turned = false, last = 0, bank = 0, note = null, gains = [], menu = true, begun = false, buttons = [], pressed = null, spent = 0, times = [], stat = '', dawn = 0;
let fished = false;   // whether the full look drew the fishing
let page = null, holdNew = 0, lastDay = null;   // which page of the menu is open (none, settings, or the one about a new sea), and how far the button for a new sea has been held
let resting = false;   // asked whether to sleep with the sail up
let drag = null, mark = null, look = null, trim = null, lean = null;   // one thumb each: a thing carried, a place touched, the sky, the sail, your weight
const ui = { thumb: null, hold: 0, hover: null, drag: null, feed: null, panel: null };
const ready = { t: 0, build: 0, tree: 0, chest: 0 };   // what waits in the bar, counted a few times a second
/** A thumb came off before the ring had closed. */
const short = () => (g.phase === 'dive' ? g.dive.near && g.dive.work : g.phase === 'ashore' && g.walk.work);
/** You are away from the raft: under water, or on land. */
let watch = false;   // up the mast, looking at the horizon
/** On the raft you walk on, seen from above: the deck itself, or under way. */
const onDeck = () => !!g.raft.iso && !watch && (g.phase === 'deck' || (g.phase === 'sail' && !chart.open));
const onLand = () => !!g.walk?.isle.land && g.phase === 'ashore';
const afoot = () => g.phase === 'dive' || g.phase === 'ashore';
/** A test voyage is kept apart, and never touches the real one. */
const log = () => (dev.on ? 'bight-dev' : 'bight-run'), keepable = () => ['deck', 'ashore', 'fish', 'sail'].includes(g.phase), save = () => { if (keepable()) write(log(), g.save()); }, before = () => `${log()}-old`;
const newer = makeUpdate({ nav: navigator, keep: () => { if (begun && !keepable()) return false; save(); }, again: () => location.reload() });
/** A new sea. The voyage so far is put away, and can be gone back to until the next one. */
function newSea() { save(); const old = read(log()); if (old && (old.day > 1 || old.hour > 6.2)) write(before(), old); fresh(); save(); menu = false; page = null; lastDay = null; holdNew = 0; pressed = null; }
function lastSea() { save(); const now = read(log()), old = read(before()); if (!old) return; fresh(old); write(before(), now); save(); page = null; lastDay = null; }
const fresh = old => { const seed = opts.has('sea') ? +opts.get('sea') : Math.floor(Math.random() * 1e6); let made = null; const iso = { iso: true, land: true }; if (old) try { made = makeRun(old.seed, old, iso); } catch { made = null; } g = made || (opts.has('adrift') ? makeRun(seed, null, iso) : makeRun(seed, null, iso).begin()); watch = false; deckv.reset(); fingers.clear(); casting.clear(); g.casting = dev.on && dev.cast !== false; g.raft.roomy = !!(dev.on && dev.roomy); view.cam.ready = false; note = null; gains = []; hints.clear(); drag = mark = look = trim = lean = null; closePanel(); tree.run(g); };
const devs = makeDev(dev, { practise: () => { if (g.phase !== 'deck') return false; if (g.place?.trait !== 'steamer' && !g.goTo('steamer')) return false; if (!g.own('spear')) g.grant('spear'); const arm = ['harpoon', 'fork', 'airgun'].includes(g.gear.hand) ? g.gear.hand : 'spear'; if (g.gear.hand !== arm) g.equip('hand', arm); g.site.fish = []; comeBack(g.site, 99); press('dive', { done: true }); const d = g.dive, s = g.site.shoals[0]; if (d) { d.stone = null; d.x = s.x - 4 * Math.sign(s.x || 1); d.y = s.y - 1; view.cam.ready = false; } return !!d; }, sounds: () => { save(); location.href = 'sounds.html'; }, adrift: () => { if (g.phase !== 'deck') return false; if (g.place) { const w = g.wind().to * Math.PI / 180, p = g.place; g.weigh(); for (let i = 0; i < 12 && g.inReach(); i++) { g.x += Math.sin(w) * 0.5; g.y += Math.cos(w) * 0.5; } } closePanel(); g.look = g.wind().to; if (g.sail) { g.sail.heading = g.sail.want = g.look; } g.trim = 0; if (g.under) { if (!g.helm()) return false; } else if (!g.startSail()) return false; g.sail.trim = 0; charted = false; chart.stop(); takeWheel(); if (g.casting) g.driftLine(12); return true; }, changed: () => { g.bringIn(); g.casting = !!(dev.on && dev.cast !== false); g.raft.roomy = !!dev.roomy; store(); save(); ready.t = 0; tree.run(g); }, copy: () => { const old = read('bight-run'); if (old) { write('bight-dev', old); fresh(old); openPanel(devs); } }, fresh: () => { localStorage.removeItem?.('bight-dev'); fresh(); save(); openPanel(devs); }, walk: () => { if (g.phase !== 'deck' || (g.place?.trait !== 'green' && !g.goTo('green'))) return false; if (g.hour > 15) g.hour = 8; press('land'); return g.phase === 'ashore'; } });
/** To the test voyage and back. The first one starts as a copy of the real one. */
function switchDev() { save(); const real = dev.on ? read('bight-run') : g.phase === 'deck' ? g.save() : read('bight-run'); dev.on = !dev.on; lastDay = null; store(); fresh(dev.on ? read('bight-dev') || real : real); }

// ---- the shape of the screen: as the phone is held, or fixed by the button
let held = null, back = false;   // the shape a dive began in, and which way round a turned picture goes
function resize() {
  const w = innerWidth, h = innerHeight, want = keep.shape || (g?.phase === 'dive' && !menu && held);   // the picture never turns in the middle of a dive
  turned = !!want && (want === 'side') !== (w > h) && w !== h; back = turned && w > h && (globalThis.screen?.orientation?.angle ?? 90) === 90;   // the top of the picture stays at the top of the phone
  [W, H] = turned ? [h, w] : [w, h]; kit.safe = chart.safe = safeArea(turned, back); res = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * res); cv.height = Math.round(h * res); view.resize(W, H); deckv.W = W; deckv.H = H; deckv.tall = view.tall; deckv.reset(); fingers.clear(); tree.resize(W, H); chart.resize(W, H); input.clear(); spearing.clear(); drag = mark = look = trim = lean = null; for (const q of [chest, build, station]) q.touch.reset();
}
const point = e => (!turned ? [e.clientX, e.clientY] : back ? [innerHeight - e.clientY, e.clientX] : [e.clientY, innerWidth - e.clientX]);
addEventListener('resize', resize);

// ---- thumbs
/** A panel leaves the raft in sight beside it. A sheet covers all. */
const panel = () => (chest.open ? chest : build.open ? build : station.open ? station : devs.open ? devs : null), sheet = () => (tree.open ? tree : null), px = x => (x - view.cam.x) * view.px + W / 2, py = y => (y - view.cam.y) * view.px + H * view.anchor;
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); sound.start(); const [x, y] = point(e), id = e.pointerId;
  if (!menu && ringDown(id, x, y)) return;
  if (!menu && !sheet() && !panel()) { const q = buttons.find(q => q.id === 'cast'); if (q && x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h) { casting.down(id, x, y, g); return; } }
  // Two fingers on the deck zoom, also when the first came down on a name.
  if (onDeck() && !menu && !sheet() && !panel() && pressed && !pressed[2] && pressed[0] !== id && y < H - barHeight(kit)) { const [was, , , , px0, py0] = pressed; pressed = null; deckDown(was, px0, py0); return deckDown(id, x, y); } if (onDeck() && !menu && !panel() && fingers.size === 1) return deckDown(id, x, y);
  const b = buttons.find(q => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); if (b?.id === 'spear') { spearing.down(id, x, y); return; } if (b?.quick) { pressed = [id, b.id, true, performance.now()]; press(b.id); sound.play({ type: 'press' }); return; } if (b) { pressed = [id, b.id, false, 0, x, y]; return; } if (menu) return; if (g.asleep) { if (!g.asleep.faint && g.asleep.long - g.asleep.left > g.asleep.rate) g.wake(); return; } if (sheet()) return sheet().down(id, x, y); if (g.phase === 'fish') { const q = wheelAt(g.fishing, W, H, kit.safe); if (q && !reel && Math.hypot(x - q.x, y - q.y) < q.grab) reel = { id, x, y }; else thumb ||= { id, x, y }; return; }
  if (steering() && !panel()) { const part = !helm && wheelPart(W, H, x, y); if (part) { helm = { id, part, x, from: g.sail.trim, at: angle(x, y), far: 0 }; input.clear(); return; } } if (panel()) return beside(id, x, y); if (chart.open) return chart.down(id, x, y); if (onLand()) return landDown(id, x, y); if (afoot()) return input.down(id, x, y); if (onDeck()) return deckDown(id, x, y); above(id, x, y);
});
cv.addEventListener('pointermove', e => {
  const [x, y] = point(e), id = e.pointerId; if (spearing.move(id, x, y) || casting.move(id, x, y)) return; if (helm?.id === id) return turnWheel(x, y); if (ring?.id === id) { const was = ring.at; ring.at = ringPart(x, y); if (ring.at !== null) ring.slid = true; if (ring.at !== was && ring.at !== null) buzz(6); return; } if (pressed?.[0] === id && !pressed[2] && onDeck() && !menu && !sheet() && !panel() && pressed[5] < H - barHeight(kit) && Math.hypot(x - pressed[4], y - pressed[5]) > 14) { const [, , , , a, b] = pressed; pressed = null; deckDown(id, a, b); return deckMove(id, x, y); }   // a push that began on a name is still a push
  if (pressed?.[0] === id && chest.open && pressed[1].startsWith('wear:') && Math.hypot(x - pressed[4], y - pressed[5]) > 9) { const slot = pressed[1].slice(5); if (g.gear[slot]) { pressed = null; return chest.unwear(id, x, y, slot); } }
  if (reel?.id === id) { reel.x = x; reel.y = y; return; } if (thumb?.id === id) { thumb.x = x; thumb.y = y; return; } if (sheet() || chart.open) { (sheet() || chart).move(id, x, y); if (g.raft.iso && chart.open && chart.pinching() && chart.s > 6.9) { press(charted ? 'leave' : 'over'); deckv.pinch = 0.6; } return; } if (panel()?.touch.held?.id === id) return panel().move(id, x, y); if (fingers.has(id)) return onLand() ? landMove(id, x, y) : deckMove(id, x, y); if (afoot()) return input.move(id, x, y);
  if (drag?.id === id) { drag.x = x; drag.y = y; } if (mark?.id === id && Math.hypot(x - mark.x, y - mark.y) > 12) { if (mark.m.id === 'sail') { trim = { id, x: mark.x, from: g.trim || 0 }; mark = null; } }
  if (look?.id === id) { const dx = x - look.x; look.far = Math.max(look.far, Math.abs(x - look.x0) + Math.abs(y - look.y0)); if (look.far > 7) { const turnBy = -dx / view.sea.perDegree(); if (g.phase === 'sail') g.sail.want = (g.sail.want + turnBy * 1.15 + 360) % 360; else g.look = (g.look + turnBy + 360) % 360; if (look.far > 40) hints.learn('look'); } look.x = x; look.y = y; }
  if (trim?.id === id) { const t = clamp(trim.from + (x - trim.x) / 78, -1, 1); g.trim = t; if (g.sail) g.sail.trim = t; if (Math.abs(x - trim.x) > 20) hints.learn('trim'); } if (lean?.id === id) lean.x = x;
});
const lift = e => {
  const [x, y] = point(e), id = e.pointerId, ok = e.type === 'pointerup'; if (spearing.up(id, ok)) return; if (casting.holds(id)) { const did = casting.up(id, g, ok); if (did === 'throw') hints.learn('throw', 'hook'); else if (did === 'none') sound.play({ type: 'no' }); return; } if (helm?.id === id) { if (ok && helm.part === 'sail' && !g.sail?.up && Math.abs(x - helm.x) < 12) press('sailset'); helm = null; return; } if (ring?.id === id) return ringUp(x, y, ok); if (thumb?.id === id) { thumb = null; return; } if (reel?.id === id) { reel = null; return; } if (sheet() && pressed?.[0] !== id) { const s = sheet(), did = s.up(id, x, y, !ok); after(did); return; }
  if (pressed?.[0] === id && pressed[2]) { if (pressed[1].startsWith('bag') && !grip.done && ok) { const i = +pressed[1].slice(3); grip.pick = grip.pick === i ? null : i; grip.t = 2.6; } if (pressed[1] === 'act' && performance.now() - pressed[3] < 260 && short()) tell('Hold', 0.9); pressed = null; return; } if (pressed?.[0] === id) { const b = buttons.find(q => q.id === pressed[1]); pressed = null; if (ok && b && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) { sound.play({ type: 'press' }, g); press(b.id, b.m); } return; }
  if (fingers.has(id)) return onLand() ? landUp(id, x, y, ok) : deckUp(id, x, y, ok); if (panel()?.touch.held?.id === id) return after(panel().up(id, x, y, !ok)); if (away === id) { away = null; if (ok) closePanel(); return; }
  if (chart.open) return over(chart.up(id, x, y, !ok), x, y); if (mark?.id === id) { const { m } = mark, near = Math.hypot(x - mark.x, y - mark.y) < 40; mark = null; if (ok && near) press(m.id, m); return; } if (drag?.id === id) return drop(!ok);
  if (look?.id === id) { const tap = ok && look.far <= 7; look = null; if (tap) sighted(x, y); return; } if (trim?.id === id) trim = null; if (lean?.id === id) lean = null; input.up(id, !ok);
};
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, lift);
cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = point(e), k = Math.exp(-e.deltaY * 0.0015); if (tree.open) tree.zoom(k, x, y); else if (chart.open) chart.zoom(k); }, { passive: false });
addEventListener('pointerup', () => sound.start());   // on a touch screen, sound may only begin once the finger lifts
for (const n of ['contextmenu', 'touchstart', 'touchmove']) cv.addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => {
  if (e.repeat) return; sound.start(); if (sheet()) { if (e.key === 'Escape') close(); return; } if (panel() && e.key === 'Escape') return closePanel(); const deck = g.phase === 'deck' && !menu;
  if (e.key === 'Enter') { if (menu) press('play'); else if (deck) press('dive'); } else if (e.key === 'g' && deck) press('land'); else if (e.key === 'n' && deck) press('sail'); else if (e.key === 'n' && g.phase === 'sail') press('anchor'); else if (e.key === 'z' && deck) press('sleep'); else if (e.key === 't') openTree(); else if (e.key === 'i') openPanel(chest); else if (e.key === 'b') openPanel(build); else if (e.key === 'c') openChart(); else if (e.key === 'v') press('over'); else if (e.key === '+' || e.key === '=') chart.zoom(1.25); else if (e.key === '-') chart.zoom(0.8); else if (e.key === 'f') press('fish'); else if (e.key === 'h' && g.sail) g.hookAt(g.sail.drift.find(d => Math.abs(d.x) < 6)); else if (e.key === 'Escape') press('menu'); else input.press(e.key);
});
addEventListener('keyup', e => input.release(e.key));
document.addEventListener('visibilitychange', () => { sound.sleep(document.hidden); if (document.hidden) { input.clear(); save(); menu = true; page = null; } else newer.look(true); });

// ---- the tech tree, over the paused game. The phone's own back gesture closes it. And the map, which is the helm seen from above.
const slide = s => { input.clear(); drag = mark = look = trim = lean = null; globalThis.history?.pushState?.({ sheet: 1 }, ''); return s; };
/** From one sheet to the other: the first makes way. */
const turnTo = q => { if (sheet()) { if (sheet() === tree) save(); sheet().stop(); } else slide(); };
function openTree(id) { if (!SHOW_TREE || g.phase !== 'deck') return; if (tree.open) return close(); closePanel(); turnTo(); tree.start(id); hints.learn('learn'); sound.play({ type: 'panel' }); }
/** The map opens at the helm, at anchor or under way, so that you can always steer and set the sail there. From the deck it closes to the deck again. */
let charted = false; function openChart() { if (g.phase === 'sail') return press('over'); if (g.phase !== 'deck' || g.asleep) return; closePanel(); close(); if (!g.helm()) return; takeWheel(); charted = true; chart.start(g); sound.play({ type: 'panel' }); }
const takeWheel = () => { watch = false; input.clear(); lean = trim = look = helm = null; if (g.raft.iso) { const [a, , c, d] = g.raft.box(); g.raft.walkTo({ x: (a + c) / 2 - 0.6, y: d - 0.6 }); } };
function shut() { const was = tree.open; tree.stop(); if (was) save(); }
/** On the map: what a tap there does. */
function over(did, x, y) {
  if (did !== 'raft' && did !== 'tap') return;
  const near = chart.data?.drift.map(d => { const [a, b] = chart.at(d.x, d.y); return [d.it, Math.hypot(a - x, b - y)]; }).filter(q => did === 'raft' || q[1] < 44).sort((a, b) => a[1] - b[1]).find(q => g.hookAt(q[0])); if (near) hints.learn('hook');
}
function close() { if (!sheet()) return; shut(); if (globalThis.history?.state?.sheet) { skip++; history.back(); } }
let skip = 0;   // steps back that we took ourselves
addEventListener('popstate', () => { if (skip) { skip--; return; } shut(); closePanel(); });
const casting = makeCast();   // the thumb that throws the hook and pulls it in
/** The floor of the raft on the glass, on deck or from high above. */
const waterAt = (x, y, z = 0) => { if (!chart.open) return deckv.at(x, y, z); const [a, b, c, d] = g.raft.box(), far = (b + d) / 2 - y, off = x - (a + c) / 2, h = g.sail.heading * Math.PI / 180, u = Math.sin(h), v = Math.cos(h); return chart.at(g.x * METRES + u * far + v * off, g.y * METRES + v * far - u * off); };
const spearing = makeHand();   // the thumb that aims a spear
let thumb = null, reel = null;   // the one that holds the rod, and the one on the wheel
let away = null;   // a thumb that landed beside the chest
/** Opens the chest or the build menu beside the raft, or closes it if it is open. */
/** The bag while you are away: a tap says what a thing is, holding on lets go of it, and holding longer of the next. pick: the place that is shown, t: for how long. */
const grip = { hold: 0, done: false, pick: null, t: 0 }, GRIP = 0.45;
function gripping(dt) { if (grip.pick != null && (grip.t -= dt) <= 0) grip.pick = null; const i = pressed?.[2] && pressed[1].startsWith('bag') ? +pressed[1].slice(3) : null; if (i == null || !afoot()) { grip.hold = 0; grip.done = false; return; } const l = g.phase === 'dive' ? g.dive.held : g.walk.held, it = stacks(l)[i]?.items.at(-1); if (!it || (grip.hold += dt) < GRIP) return; grip.hold = 0; grip.done = true; grip.pick = null; if (THINGS[it.kind].gear) { sound.play({ type: 'no' }); return; } if (g.phase === 'dive') g.dive.letGo('drop', it); else g.walk.letGo(it); buzz(20); hints.learn('drop'); }
function openPanel(q, id) { if (g.phase !== 'deck' || (q === station && !id)) return; watch = false; fingers.clear(); lifted = pinch = helm = null; if (g.raft.iso) input.clear(); close(); if (q.open && !id) return closePanel(); chest.stop(); build.stop(); station.stop(); devs.stop(); drag = mark = look = null; q.start(g, id); if (q === build) hints.learn('build'); note = null; sound.play({ type: q === chest ? 'open' : 'panel' }); }
function closePanel() { const was = panel(); if (!was) return; was.stop(); away = null; sound.play({ type: was === chest ? 'shut' : 'unpanel' }); if (g?.phase === 'deck') save(); }
/** What a tap on a sheet or a panel led to. */
function after(did) { if (!did) return; if (did === 'close') return sheet() ? close() : closePanel(); if (did.rename) { const box = did.rename; askName(box.name, name => { if (g.rename(box, name)) save(); }); return; } if (did.cook) { const it = g.raft.deck.find(q => q.kind === 'hearth'); if (it) { openPanel(station, it); station.chosen = did.cook; } return; } if (did.tree) return openTree(did.tree); if (did.build) { close(); return openPanel(build, did.build); } if (did === 'did') save(); else sound.play({ type: did === 'no' ? 'no' : 'select' }); }
/** A thumb while a panel is open: on the panel, on the raft beside it, or away from both. */
function beside(id, x, y) { const q = panel(), a = q.area; if (q === build) return build.covers(x, y) ? q.down(id, x, y) : deckDown(id, x, y); if (a && x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) return q.down(id, x, y); if (q === devs) { away = id; return; } away = id; }

// ---- on the raft you walk on. One finger walks, steers or carries, a tap goes to what it lands on, two fingers zoom.
const fingers = new Map(); let jump = 0, tick = 0, strode = 0, pinch = null, lifted = null;
let shown = null, ache = 0;
let helm = null, spun = 0;   // the thumb on the wheel, and how far the wheel has turned
// ---- all you can do, in slices round the button in the middle of the bar. A tap opens it and it stays; or hold, slide to a slice and let go. A slice you can't use now says why.
let ring = null;   // { id: the thumb on it, at: the slice, fresh: opened with this press, slid }
const ringPart = (x, y) => (ring.k ? fanPart(ring.k, ring.list.length, x, y) : null);
function ringDown(id, x, y) {
  if (ring) { if (ring.id != null) return true; Object.assign(ring, { id, at: ringPart(x, y), fresh: false, slid: false }); return true; }
  const b = buttons.find(q => q.id === 'do'); if (!b || x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) return false; if (sheet() || panel()) closePanel(); if (sheet()) close(); if (g.phase !== 'deck' || !onDeck() || jump) return true;
  watch = false; input.clear(); fingers.clear(); pinch = null; g.raft.halt?.(); ring = { id, at: null, fresh: true, slid: false, k: null, list: deckActs(g), t: 0 }; sound.play({ type: 'panel' }); return true;
}
function ringUp(x, y, ok) {
  const r = ring; r.id = null; if (!ok) return shutRing(); const at = ringPart(x, y), a = r.list[at]; if (!a) { r.at = null; if (!r.fresh || r.slid) shutRing(); return; }
  if (a.off) { r.at = at; r.fresh = false; sound.play({ type: 'no' }); return; } ring = null; hints.learn('do'); sound.play({ type: 'press' }); press(a.id, a.m);
}
function shutRing() { if (ring) { ring = null; sound.play({ type: 'unpanel' }); } }
function drawRing() { if (!ring) return; const b = buttons.find(q => q.id === 'do'); if (g.phase !== 'deck' || g.asleep || !b) { ring = null; return; } ring.k = fanAt(b)(kit); ring.list = deckActs(g); fan(kit, ring.k, ring.list, ring.at); }
// ---- the wheel under sail. To the right is to the right, and the course turns half as far again as the wheel. The middle sets the sail.
const steering = () => g?.phase === 'sail' && (chart.open || onDeck()), angle = (x, y) => { const k = rudderAt(W, H); return Math.atan2(x - k.x, k.y - y) * 180 / Math.PI; };
function turnWheel(x, y) {
  if (g.phase !== 'sail' || (helm.part === 'sail' && !g.sail.up)) return; if (helm.part === 'sail') { g.trim = g.sail.trim = clamp(helm.from + (x - helm.x) / 78, -1, 1); if (Math.abs(x - helm.x) > 20) hints.learn('trim'); return; }
  const a = angle(x, y), by = ((a - helm.at + 540) % 360) - 180; helm.at = a; spun += by; helm.far += Math.abs(by); g.sail.want = (g.sail.want + by * 1.5 + 360) % 360; if (helm.far > 8) hints.learn('steer');
}
const SIGHT = { land: 'ashore', birds: 'ashore', cloud: 'spyglass', pale: 'goggles', glow: 'goggles', surf: 'ashore', squall: 'spyglass', rust: 'goggles', gulls: 'goggles', bell: 'goggles', shimmer: 'goggles', divers: 'goggles', shade: 'goggles', cold: 'goggles' };
const CLUE = { rust: 'Rust on the water.', gulls: 'Gulls, circling over open sea.', bell: 'A bell, far off.', shimmer: 'The water shimmers, far off.', divers: 'Birds, dropping into the sea.', shade: 'A long shadow, under the water.', cold: 'A cold light, deep down.' }, clue = s => `${CLUE[s.kind]}${g.reads(s.kind) ? ` ${g.reads(s.kind)}.` : ''}`;
function drawWheel() {
  const s = g.sail, A = seen(g);
  const small = { ...A.raft, heading: 0, length: 5.4, beam: 3.2, speed: 0, outrigger: false, sails: 1, cargo: null };
  wheel(kit, { spin: spun, held: helm?.part, set: A.raft.set, up: !!s.up, raft: (c, x, y) => raftAbove(c, small, x, y, 8.4, view.clock, { to: A.wind.to - s.heading }) });
}
/** What stands under a finger, or as near as makes no difference. */
function thingAt(x, y, wide = Math.max(30, deckv.cam.s * 0.6)) { let best = null, bd = wide; const [fx, fy] = deckv.floor(x, y); for (const it of g.raft.deck) if (g.raft.gap(it, fx, fy) < 0.05) return it; for (const it of g.raft.deck) { const [a, b] = deckv.at(it.x, it.y, 0.24 + (it.kind === 'mast' ? 1 : 0.35)), [c, d] = deckv.at(it.x, it.y), q = Math.min(Math.hypot(a - x, b - y), Math.hypot(c - x, d - y) * 1.1) - (it.kind === 'bedroll' ? -8 : 0); if (q < bd) { bd = q; best = it; } } return best; }
function deckDown(id, x, y) {
  if (jump) return;
  fingers.set(id, { x, y, x0: x, y0: y, t: tick, far: 0 }); if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pinch = { d: Math.max(30, Math.hypot(a.x - b.x, a.y - b.y)), k: deckv.pinch }; input.clear(); lifted = null; return; } if (fingers.size > 2) return;
  if (build.open) { const it = thingAt(x, y, build.laying() || build.coating() || build.tiles.length ? 12 : 22); if (it) { lifted = { id, it, at: null }; build.touchPiece(it); sound.play({ type: 'select' }); return; } if (build.touchFloor(...deckv.floor(x, y), deckv.cam.pick(x, y, g.raft.edges(), 0.1))) sound.play({ type: 'select' }); return; }
  if (g.phase === 'sail') return; if (input.takes(x, y)) input.down(id, x, y);
}
function deckMove(id, x, y) {
  const f = fingers.get(id); f.x = x; f.y = y; f.far = Math.max(f.far, Math.hypot(x - f.x0, y - f.y0)); if (pinch) { const [a, b] = [...fingers.values()]; if (a && b) deckv.pinch = clamp(pinch.k * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, 0.3, 1.8); return; }
  if (lifted?.id === id) { if (f.far > 9) { const [fx, fy] = deckv.floor(x, y - 26); lifted.at = g.raft.nearest(lifted.it.kind, fx, fy, lifted.it.turn || 0, lifted.it, 2.4) || lifted.at; } return; } if (build.open) { if (f.far > 9) build.aimAt(...deckv.floor(x, y - 26)); return; }
  if (g.phase !== 'sail') input.move(id, x, y);
}
function deckUp(id, x, y, ok) {
  const f = fingers.get(id); fingers.delete(id); const tap = ok && !pinch && f.far < 9 && tick - f.t < 0.35;
  if (pinch) { if (fingers.size < 2) { const out = deckv.pinch < 0.62; pinch = null; fingers.clear(); input.clear(); if (out && ok) { if (g.phase === 'sail') press('over'); else { closePanel(); openChart(); } } } return; }
  if (lifted?.id === id) { const { it, at } = lifted; lifted = null; if (at && ok && g.shift(it, at)) { hints.learn('move'); save(); } return; } if (build.open) return; input.up(id, true); if (!tap) return;
  if (g.phase === 'sail') { let near = null, bd = 50; for (const it of g.sail.drift) { const [a, b] = deckv.at(...deckv.spot(g, it), 0), q = Math.hypot(a - x, b - y); if (q < bd) { bd = q; near = it; } } if (near) { if (g.hookAt(near)) hints.learn('hook'); else sound.play({ type: 'no' }); } return; }
  const it = thingAt(x, y), act = it && { box: 'open', hearth: 'work', still: 'work', rain: 'work', solar: 'work', mast: 'sail', pole: 'fish', bedroll: g.canSleep() ? 'sleep' : null }[it.kind]; if (it && act !== undefined) return go({ x: it.x, y: it.y, it, act }); const [fx, fy] = deckv.floor(x, y); if (g.raft.has(fx, fy) && g.raft.walkTo({ x: fx, y: fy })) sound.play({ type: 'select' });
}
// ---- on land. One finger walks, a tap goes there, and two look from nearer by or farther off. With the buttons hidden, the second finger is your hand, as in a dive.
function landDown(id, x, y) { fingers.set(id, { x, y, x0: x, y0: y, t: tick, far: 0 }); if (fingers.size === 2 && !keep.touch) { const [a, b] = [...fingers.values()]; pinch = { d: Math.max(30, Math.hypot(a.x - b.x, a.y - b.y)), k: deckv.pinch }; input.clear(); return; } if (keep.touch || input.takes(x, y)) input.down(id, x, y); }
function landMove(id, x, y) { const f = fingers.get(id); f.x = x; f.y = y; f.far = Math.max(f.far, Math.hypot(x - f.x0, y - f.y0)); if (pinch) { const [a, b] = [...fingers.values()]; if (a && b) deckv.pinch = clamp(pinch.k * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, 0.45, 1.8); return; } input.move(id, x, y); }
function landUp(id, x, y, ok) {
  const f = fingers.get(id), tap = ok && !pinch && fingers.size === 1 && f.far < 9 && tick - f.t < 0.35; fingers.delete(id); if (pinch) { if (!fingers.size) pinch = null; return; } input.up(id, tap && !keep.touch); if (!tap || g.walk.chop) return;
  const goal = landAt(deckv, g, x, y); if (!goal || (goal.it && goal.it === g.walk.near)) return; if (g.walk.walkTo(goal)) sound.play({ type: 'select' }); else sound.play({ type: 'no' });
}
/** Walks there and does it, or does it at once when you stand there already. */
function go(goal) { const n = g.raft.near, here = n && (goal.it === n || (goal.it?.kind === 'edge' && n.kind === 'edge' && n.dx === goal.it.dx && n.dy === goal.it.dy)); if (here) return perform(goal.act, goal.it); if (g.raft.walkTo(goal)) sound.play({ type: 'select' }); else perform(goal.act, goal.it); }
function perform(act, it) {
  if (!act) return; const r = g.raft; if (act === 'open') return openPanel(chest, it?.kind === 'box' ? it : null);
  if (act === 'work') return openPanel(station, it); if (act === 'dive') { if (!g.canDive() || jump) return; if (r.near?.kind === 'edge') r.person.face = Math.atan2(r.near.dy, r.near.dx); jump = deckv.iso ? 1.3 : 0.3; r.busy('jump', 3); fingers.clear(); input.clear(); return; } press(act, { done: true });
}

// ---- above water: what a thumb lands on
const local = (x, y) => { const [wx, wy] = view.toWorld(x, y), r = g.raft, dy = wy - (r.low - 0.62), k = Math.cos(-r.tilt), s = Math.sin(-r.tilt); return [wx * k - dy * s, -(wx * s + dy * k)]; };
function above(id, x, y) {
  const sail = g.phase === 'sail', r = g.raft, level = view.sea.level(); if (watch) { look = { id, x, y, x0: x, y0: y, far: 0 }; return; }   // up the mast there is nothing to pick up, only the horizon to turn and signs to mark
  if (sail) { let near = null, bd = 48; for (const it of g.sail.drift) { const q = Math.hypot(px(it.x) - x, (py(0) - y) * 0.7); if (q < bd) { bd = q; near = it; } } if (near) { if (g.hookAt(near)) hints.learn('hook'); else sound.play({ type: 'no' }); return; } }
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
function sighted(x, y) { const s = (view.sea.signs || []).filter(s => Math.abs(s.sx - x) < 46 && Math.abs(s.sy - y) < 60).sort((a, b) => Math.hypot(a.sx - x, a.sy - y) - Math.hypot(b.sx - x, b.sy - y))[0]; if (!s) return; if (g.note(s)) { hints.learn('mark'); gain(null, 1, 'map'); } tell(CLUE[s.kind] ? clue(s) : { cloud: 'Cloud', land: 'Land', birds: 'Birds', pale: 'Pale water', glow: 'Glow', surf: 'Surf', squall: 'Squall' }[s.kind], 1.4); }

// ---- carrying things about on the raft
const dragAt = () => [drag.x, drag.y - Math.min(62, 16 + Math.hypot(drag.x - drag.x0, drag.y - drag.y0) * 0.6)];   // it floats above the thumb, so you can see where it goes
function hover() {
  if (g.raft.iso) return null;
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
    { home(); if (build.open) { build.touchPiece(it); sound.play({ type: 'select' }); } else if (it.kind === 'box') openPanel(chest, it); else if (isStation(it.kind)) openPanel(station, it); else tell(THINGS[it.kind].name, 1.4); } return save();
  }
  if (!h) { if (d.from === 'deck' && !THINGS[it.kind].stays && Math.abs(local(d.x, d.y)[0]) > g.raft.width / 2 + 0.6) { g.raft.stow(it); for (let i = it.n || 1; i--;) g.toss(it.kind); } else home(); return save(); }
  if (h.into) return stow([it]); if (!g.raft.put(it, h.how, h.x)) return home(); if (build.open) build.touchPiece(it); sound.play({ type: 'place', it }); save();
}
/** Puts finds away. */
function stow(all) { for (const it of all) g.raft.stow(it); sound.play({ type: 'stow', it: all[0], n: all.length }); save(); }

// ---- buttons and words
function press(id, m = {}) {
  // Not where that can be done yet, but near enough: the raft goes in first, and then it happens.
  if ((id === 'dive' && !g.place) || (id === 'land' && !g.canLand())) { closePanel(); if (['deck', 'sail'].includes(g.phase)) { note = null; g.comeIn(id); } return; }
  if (jump && !m.done) return; if (m.goal && !m.done && onDeck()) return go(m.goal); if (id === 'here') { const a = deckAct(g); if (a) perform(a.id, g.raft.near); return; } if (id === 'watch') { watch = true; hints.learn('lookout'); view.flash = 0.6; view.cam.ready = false; input.clear(); return; }
  if (id === 'play') { menu = false; if (!begun) { begun = true; const el = document.documentElement; if (!matchMedia('(display-mode: fullscreen)').matches && navigator.maxTouchPoints) el.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); } }
  if (id === 'menu') { menu = !menu; page = null; if (menu) newer.look(true); } if (id === 'ask') page = 'voyage'; if (id === 'settings') page = id; if (id === 'unask' || id === 'unset') page = null; if (id === 'update') newer.press(); if (id.startsWith('stick:')) { keep.stick = id.slice(6); store(); input.clear(); } if (id === 'lastsea') lastSea(); if (id === 'back') { if (g.phase === 'fish') { g.stopFish(); save(); view.cam.ready = false; view.flash = 0.8; } else if (watch && !sheet()) { watch = false; view.flash = 0.6; deckv.reset(); } else close(); } if (id.startsWith('wear:')) { if (!chest.open) openPanel(chest); if (!chest.open || !chest.pickSlot(id.slice(5))) sound.play({ type: 'no' }); } if (id === 'tree') openTree(); if (id === 'chart') openChart(); if (id === 'chest') openPanel(chest); if (id === 'build') openPanel(build); if (id === 'devs') openPanel(devs); if (id === 'hands') { keep.touch = !keep.touch; store(); } if (id === 'hints') hints.on = !hints.on; if (id === 'rehint') hints.again(); if (id === 'dev') switchDev();
  if (id === 'slow' && dev.on) { dev.slow = !dev.slow; store(); if (g.dive?.sp) g.dive.sp.slow = dev.slow; return; } if (id === 'air' && dev.on) { dev.air = !dev.air; store(); return; }
  if (g.phase === 'dive') { const d = g.dive; if (id === 'act' && (!d.near || d.near.kind === 'chest')) d.act(); if (id === 'silt') d.cloud(); if (id === 'float' && d.sp) d.sp.clip(); if (id === 'rock') d.dropStone(); if (id === 'letgo') d.letGo(); }
  if (g.phase === 'ashore') { const w = g.walk; if (id === 'act' && ['board', 'locked', 'full'].includes(w.can())) w.act(); }
  if (id.startsWith('pocket')) { const i = +id.slice(6), kind = stacks(g.bag)[i]?.kind; if (g.phase !== 'deck') { grip.pick = i; grip.t = 1.6; return; } if (!chest.open) openPanel(chest); if (kind && chest.open) chest.choose({ bag: true, kind, i }); }
  if (id === 'land') { closePanel(); note = null; if (g.land()) { input.clear(); fingers.clear(); pinch = null; deckv.reset(); deckv.pinch = 1; view.cam.ready = false; view.flash = 0.8; } }
  if (id === 'hook') { const it = g.reach(); if (it && g.hookAt(it)) hints.learn('hook'); }
  if (id.startsWith('shape:')) { const to = id.slice(6); keep.shape = to === 'auto' ? null : to; store(); resize(); }
  if (id.startsWith('fps:')) { keep.fps = +id.slice(4); store(); }
  if (id === 'sound') { keep.quiet = !keep.quiet; sound.set(!keep.quiet); store(); }
  if (id === 'dive') { hints.learn('dive'); closePanel(); note = null; held = view.tall ? 'up' : 'side'; g.startDive(m.side || 1); input.clear(); spearing.clear(); if (g.dive?.sp) g.dive.sp.slow = !!(dev.on && dev.slow); }
  if (id === 'sail') { const was = g.under; if (was ? g.helm() : g.startSail()) { charted = false; takeWheel(); hints.learn('sail'); if (keep.over) chart.start(g); } }
  if (id === 'over' && g.phase === 'sail') { if (charted) return press('leave'); input.clear(); lean = trim = look = helm = null; if (chart.open) chart.stop(); else chart.start(g); keep.over = chart.open; store(); } if (id === 'centre') chart.centre();
  if (id === 'leave' && g.leave()) { chart.stop(); charted = false; helm = null; input.clear(); deckv.reset(); save(); } if (id === 'sailset' && g.phase === 'sail') { if (!g.hoist()) g.furl(); } if (id === 'anchor') { if (g.place) g.weigh(); else g.anchor(); } if (id === 'goland' || id === 'godive') g.comeIn(id.slice(2));
  if (id.startsWith('rest')) { resting = false; if (id !== 'restno') { if (id === 'restdown') g.furl(); press('sleep', { done: true, sure: true }); } return; }
  if (id === 'fish' && g.canFish()) { closePanel(); note = null; input.clear(); thumb = reel = null; if (g.startFish()) view.flash = 0.8; } if (id === 'fetch') g.fetch(m.kind);
  if (id === 'sleep' && g.canSleep() && g.under && !m.sure) { resting = true; closePanel(); input.clear(); fingers.clear(); return; }
  if (id === 'sleep' && g.canSleep()) { closePanel(); watch = false; fingers.clear(); input.clear(); note = null; g.lieDown(); }
}
/** A short shake of the phone, where it can. */
const buzz = p => { if (!menu) globalThis.navigator?.vibrate?.(p); };
chest.touch.picked = () => { sound.play({ type: 'select' }); buzz(12); hints.learn('carry'); };
const tell = (text, long = 3.4, hold = false) => { if (!note?.hold || hold) note = { text, t: long, hold }; };
/** What you gained or lost, as a picture. The same thing twice adds up. */
const gain = (kind, n = 1, icon = null) => { const q = gains.find(q => q.kind === kind && q.t > 0.4 && Math.sign(q.n) === Math.sign(n)); if (q) { q.n += n; q.t = 1.8; } else gains.push({ kind, icon, n, t: 1.8 }); };
/** News: only what nothing on the screen says already. What teaches is in hints.js. */
function hear() {
  for (const e of g.events.splice(0)) {
    if (e.type === 'anchored') { chart.stop(); charted = false; helm = null; } sound.play(e.type === 'chop' ? { ...e, type: `chop${e.how}` } : e, g); const kind = e.it?.kind, T = e.type; if (T === 'chop') buzz(e.how === 'deep' ? 22 : 8); if (T === 'falling') buzz(45);
    if (T === 'take') hints.learn('hold'); if (T === 'rock') hints.learn('rockdrop'); if (T === 'glow') { hints.poke('glow'); gain('glow'); } if (T === 'gear') { save();  hints.learn(e.slot === 'belt' ? 'rock' : e.slot === 'hand' ? 'hand' : ''); } if (T === 'climb') hints.learn('vine'); if (T === 'locked') { if (g.own('bar')) tell('Your iron bar is on the raft.', 2.4); else hints.poke('locked'); } if (['hunted', 'flare', 'rear'].includes(T)) hints.poke(T); if (T === 'pierce') hints.learn('aim'); if (T === 'buoyed') hints.learn('float'); if (T === 'speared' && e.n) gain(e.sort === 'hunter' ? 'skin' : 'fish', e.n - (e.bone || 0)); if (T === 'torn') tell('It tore loose.', 1.5);
    if (T === 'aboard') { fingers.clear(); pinch = null; input.clear(); deckv.reset(); view.cam.ready = false; view.flash = 0.8; } if (T === 'looked') { if (e.n) gain(null, e.n, 'map'); hints.poke('looked'); } if (T === 'tools' && e.id) { tell(techStep(e.id).name, 2.6, true); gain(null, 1, iconOf(e.id)); } if (T === 'newday' || T === 'dawn') { dawn = 1; save(); } if (['take', 'felled', 'looked', 'tools', 'opened', 'drop'].includes(T) && g.phase === 'ashore') save();
    if (T === 'blackout') { tell(e.lay ? 'You blacked out. Your finds are waiting down there.' : 'You blacked out.', 5, true); view.flash = 1; }
    if (T === 'hooked') gain(kind); if (T === 'snagged') buzz(18); if (T === 'driftline') tell('A line of drift ahead.', 2.6); if (T === 'nibble') buzz(12); if (T === 'bite') buzz([45, 40, 45]); if (T === 'run') buzz(60); if (T === 'strain') buzz(30); if (T === 'landed') { buzz(35); gain('fish', e.n); if (e.bones) gain('bone', e.bones); hints.learn('cast', 'bob', 'strike', g.fishing.pole === 'reel' ? 'reel' : 'lift'); save(); } if (T === 'snapped') tell('The line snapped.', 1.8); if (T === 'slipped') tell('It got away.', 1.5); if (T === 'early') tell('Too early.', 1.3); if (T === 'fled') tell('Too wild. It fled.', 1.5); if (T === 'fetched') gain(e.kind, e.kind === 'water' && g.own('pots') ? 3 : 2); if (T === 'cooked') gain('meal', e.n); if (T === 'boiled') gain('water', e.n); if (T === 'caught' && !g.raft.iso) gain('water', e.n); if (T === 'toss' && kind && !chest.open) gain(kind, -1);
    if (T === 'nowood') tell('No timber to burn.', 1.8); if (T === 'no' && e.why === 'room') tell('No room in the bag.', 1.8); if (T === 'no' && e.why === 'last') tell('You need one chest.', 1.8); if (T === 'squall') tell('Squall!', 2, true); if (T === 'near') tell(TRAITS[e.place.trait].says, 4, true);
    if (T === 'anchored') { tell(e.place ? TRAITS[e.place.trait].name : 'Too deep to dive here.', 2, true); if (e.act && e.place) press(e.act, { done: true }); }
    if (T === 'deep') tell(e.act === 'land' ? 'No island near enough.' : e.act === 'dive' ? 'Too deep to dive here.' : 'Too deep for the anchor. It holds near land, shallows and wrecks.', 3, true);
    if (T === 'weak') hints.poke('weak'); if ((T === 'clue' || T === 'tolls') && e.first) { tell(clue(e.sign), 3.4); hints.poke('clue'); } if (T === 'dawn' && e.beached) tell(`You came ashore at night: ${TRAITS[e.beached.trait].name}.`, 4, true); else if (T === 'dawn' && e.rough) tell(e.gone > 1.5 ? `You woke ${Math.round(e.gone)} miles further ${wayOf(Math.atan2(g.x - e.from[0], g.y - e.from[1]) * 180 / Math.PI)}.` : 'No anchor held you. You drifted a little.', 4, true);
    if (['fetched', 'home', 'blackout', 'anchored', 'cooked', 'boiled', 'ate', 'drank'].includes(T)) save();
  }
}
/** What the hints can see. */
const scene = () => ({ g, iso: !!g.raft.iso, watch, squares: build.laying(), d: g.phase === 'dive' ? g.dive : null, walk: g.phase === 'ashore' ? g.walk : null, sail: g.phase === 'sail' ? g.sail : null, fish: g.phase === 'fish' ? g.fishing : null, hands: !keep.touch, above: chart.open && g.phase === 'sail', panel: chest.open ? 'chest' : build.open ? 'build' : station.open ? 'station' : devs.open ? 'dev' : null, sheet: tree.open ? 'tree' : null, ghost: build.open && !!build.ghost(), picked: build.open && !!build.picked, ready });
/** What letting go would do, while something is in the hand. */
const holding = () => (drag ? { eat: 'Eat', drink: 'Drink', cook: 'Cook' }[feeding()?.how] || '' : '');
/** Words over the picture: news first, then a hint, with what you gained under them. */
function words(dt, over = false) {
  const beside = over ? null : panel(), dive = g.phase === 'dive', tall = view.tall, say = menu ? '' : note?.text || holding() || (g.asleep ? (g.asleep.faint ? 'You passed out.' : 'Tap to wake up') : ''), hint = menu || g.asleep ? null : hints.now(dt, scene(), !!say), text = say || hint?.text, e = hint ? 28 : 0;
  // Under the top bar, clear of what stands there. On its side, beside the bar. Where a panel fills all of that, at the bottom.
  const A = beside === chest && chest.area, l = A && !tall ? A.x + A.w + 8 : tall || beside ? kit.safe.left : kit.safe.left + topWide(kit) + 14, r = beside && !A && !tall ? W - beside.size - 8 : W - kit.safe.right, full = tall && !build.open && !A && beside?.area?.y < kit.top + 40, low = full || (build.open && !tall), sunk = tall && g.phase === 'fish' && !over && !beside ? roomLow(g.fishing, W, kit.safe) : 0, mid = sunk ? l + sunk / 2 : (l + r) / 2, room = (sunk || r - l) - 34 - e; let y = tall || beside ? kit.top + 24 : kit.safe.top + 22;
  if (over && tree.open) y = kit.safe.top + (tall ? 122 : 72); else if (chart.open || g.phase === 'sail') y += 46; else if (tall) y += dive ? 26 : build.open ? 48 : 0; if (low) y = H - (full ? kit.safe.bottom + 32 : 46); if (A) y = tall ? Math.min(A.y + A.h + 28, H - barHeight(kit) - 22) : kit.safe.top + 22;
  if (text) { const size = 16, parts = []; let row = ''; for (const w of text.split(' ')) { if (row && kit.wide(`${row} ${w}`, size, 600) > room) { parts.push(row); row = w; } else row = row ? `${row} ${w}` : w; } parts.push(row); if (sunk) y = H - kit.safe.bottom - 24 - (parts.length - 1) * 22 - (g.fishing.stage === 'fight' ? 54 : 0); if (low && parts.length > 1) y -= 14; kit.toast(parts, mid, y, { a: say ? (note ? Math.min(1, note.t * 2) : 1) : hint.a, hint: !!hint }); y += parts.length * 22 + 26; }
  if ((beside && beside !== station) || over) gains = []; gains = gains.filter(q => (q.t -= dt) > 0); let x = mid - (gains.length - 1) * 44; for (const q of gains) { kit.gain(q, x, y - Math.max(0, 0.4 - q.t) * 30, Math.min(1, q.t * 2.5, (1.8 - q.t) * 8 + 0.2)); x += 88; }
}
/** The bar at the bottom. It stays under the tree and the map, where time stands still. */
function lowBar() {
  if (ready.t-- <= 0) { ready.t = 20; ready.build = PIECES.filter(p => !p.gone && g.plan(p.id).ok).length; ready.tree = tree.count(); ready.chest = (g.food < 0.3 && g.raft.food() > 0) || (g.water < 0.3 && g.raft.count('water') > 0) ? '!' : 0; }
  buttons.push(...drawBar(kit, { mid: g.raft.iso ? { open: !!ring, down: false } : null, which: ['chest', 'build', ...(SHOW_TREE ? ['tree'] : []), 'chart'], on: chest.open ? 'chest' : build.open ? 'build' : tree.open ? 'tree' : chart.open ? 'chart' : null, badges: { chest: ready.chest, build: ready.build, tree: ready.tree }, down: pressed?.[1], full: tree.open && !view.tall && tree.peek().sheet ? tree.peek().sheet.x : kit.W }));
}
/** The top bar, the same wherever you are. */
function topRow() {
  // What was just taken shows for a moment, so that you see how much it was.
  if (shown === null || g.health > shown || shown - g.health < 0.02) { shown = g.health; ache = 0.9; } else if (!menu) { ache -= 1 / 60; if (ache <= 0) shown = Math.max(g.health, shown - 0.012); }
  const from0 = chest.shrink(1 / 60), d = g.phase === 'dive' && g.dive, w = g.phase === 'ashore' && g.walk, from = d || w, quick = pressed?.[2] ? pressed[1] : null;
  const q = topBar(kit, { hour: g.hour, day: g.day, dawn, health: g.health, lost: Math.max(0, shown - g.health), food: g.food, water: g.water, tired: g.tired, bag: stacks(from ? from.held : g.bag), room: from ? from.room : g.room(), id: from ? 'bag' : 'pocket', quick: !!from, down: pressed?.[1], hold: { on: quick?.startsWith('bag') ? +quick.slice(3) : null, k: grip.hold / GRIP, pick: grip.pick }, hand: d ? d.hand : g.gear.hand, paused: !!panel() || !!sheet(), open: chest.open, from: from0 });
  kit.top = q.low + 6; if (!g.asleep) buttons.push(...q.out.filter(b => b.id !== 'wear:hand' || g.phase === 'deck'));
}
/** Up the mast: a ring round each sign you can still mark, and a gold one round those on your map. */
function signRings() { clueMarks(cx, view.sea.signs, view.clock); for (const s of view.sea.signs || []) { const on = g.marked(s), r = on ? 20 : 23 + 1.5 * Math.sin(view.clock * 3); cx.strokeStyle = '#0c111980'; cx.lineWidth = 4; cx.beginPath(); cx.arc(s.sx, s.sy, r, 0, 6.3); cx.stroke(); cx.strokeStyle = on ? '#f2c46d' : '#fff'; cx.lineWidth = 2; if (!on) cx.setLineDash([5, 6]); cx.beginPath(); cx.arc(s.sx, s.sy, r, 0, 6.3); cx.stroke(); cx.setLineDash([]); if (on) kit.icon('map', s.sx + r * 0.75, s.sy - r * 0.75, 17, 'gold'); } }
function hud(dt) {
  buttons = []; kit.use(cx, { W, H, tall: view.tall });
  if (view.flash > 0) { cx.fillStyle = `rgba(3,5,8,${Math.min(1, view.flash)})`; cx.fillRect(0, 0, W, H); }
  if (g.asleep) { const q = g.asleep, k = Math.min(1, (q.long - q.left) / 1.2, q.left / 1.2); cx.fillStyle = `rgba(6,9,16,${0.34 * k})`; cx.fillRect(0, 0, W, H); }
  if (menu) { buttons = drawMenu(kit, cx, { old: g.day > 1 || g.hour > 6.2, day: g.day, sound: !keep.quiet, hands: !keep.touch, shape: keep.shape || 'auto', fps: keep.fps === 45 ? 45 : 60, hints: hints.on, seen: hints.used, dev: dev.on, stick: keep.stick || 'fixed', version: VERSION, newer: newer.state, stay: begun && !keepable(), page, tally: g.dives || g.count.fish ? [['ashore', Object.keys(g.seen).length, Object.keys(g.seen).length === 1 ? 'place' : 'places'], ['goggles', g.dives, g.dives === 1 ? 'dive' : 'dives'], ['handline', g.count.fish, 'fish']] : null, why: view.why, hold: holdNew, last: lastDay ??= read(before())?.day || 0, down: pressed?.[1] }); return; }
  for (const b of g.raft.boxes()) b.open = chest.open && (!chest.only || chest.only === b);
  const beside = panel(); if (beside?.side === 'right' && !view.tall) kit.W = W - beside.size;   // the rest moves over for a panel at the side
  const quiet = build.open, deck = g.phase === 'deck' && !watch && (!drag || !!beside) && !g.asleep, foot = deck ? barHeight(kit) : 0; kit.top = kit.safe.top; if (!quiet) topRow(); if (g.asleep) return words(dt); if (g.phase === 'fish') buttons.push(...drawFishing(view, kit, cx, g, { t: view.clock, dt, drawn: fished, thumb: thumb && [thumb.x, thumb.y], press: pressed?.[1] })); if (!quiet) buttons.push(...drawTop(kit, cx, { phase: g.phase, above: chart.open, chart: charted, why: view.why, dev: dev.on, down: pressed?.[1] }));
  if (deck && !quiet) lowBar(); if (watch) { signRings(); const b = { id: 'back', x: kit.safe.left, y: kit.top, w: 92, h: 42 }; kit.button({ ...b, text: 'Raft', icon: 'back', down: pressed?.[1] === 'back' }); buttons.push(b); }
  if (onDeck()) buttons.push(...drawDeckHud(deckv, kit, g, { foot: barHeight(kit), press: pressed?.[1], quiet: !!beside, choosing: !!ring, buttons: !keep.touch, casting: !!casting.finger }));
  const quick = pressed?.[2] ? pressed[1] : null, o = { buttons: !keep.touch, thumb: !!input.stick, home: !!input.home, down: quick, t: view.clock };
  if (input.home && !input.stick) kit.stick(...input.home, 46);
  if (g.phase === 'dive') { const d = g.dive, at = { X: q => px(q), Y: q => py(q), px: view.px, W, H, top: kit.top + 20, t: view.clock }; drawSilt(kit, d, at); drawWarnings(kit, d, at); if (d.sp) { drawSpear(kit, d, at); } buttons.push(...drawDive(kit, g, { ...o, spear: !!spearing.finger, dev: dev.on ? dev : null })); if (d.sp) drawKnob(kit, spearing); } if (g.phase === 'ashore') buttons.push(...drawWalk(kit, g, o)); if (g.phase === 'sail') { if (steering()) drawWheel(); buttons.push(...drawSail(kit, g, { ...o, casting: !!casting.finger, lift: steering() && view.tall ? 118 : 0 })); }
  if (g.casting && g.sail) { if (chart.open) drawDrift(kit, g, waterAt); casting.draw(kit, g, waterAt); }
  kit.W = W; if (chart.open) buttons.push(...drawMapHud(kit, chart, { down: pressed?.[1] }));
  if (build.open) build.marks(kit, (x, y) => deckv.at(x, y), deckv.cam.s, lifted?.at ? { ...lifted.at, kind: lifted.it.kind } : null); if (beside) { chest.press = pressed?.[1]; beside.draw(kit, dt, view.tall || beside === chest ? foot : 0); ui.panel = { side: beside.side, size: beside.size, top: beside.top, raft: beside === build }; } else ui.panel = null;
  if (resting) { if (g.phase !== 'deck' || !g.under) resting = false; else { buttons = drawSleepAsk(kit, g, { down: pressed?.[1] }); return; } }
  if (chest.open) { buttons.push(...chest.gear); chest.over(kit); } else chest.gear = [];
  drawRing(); if (!ring) words(dt);
}

// ---- the clock
export function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0), t0 = performance.now(); last = now; if (menu && page === 'voyage' && pressed?.[1] === 'again') { if ((holdNew += dt / 2.5) >= 1) newSea(); } else holdNew = 0;
  // Over the tree and the map the game waits, and the bar stays, saying so.
  if (sheet() && !menu) { sound.tick(dt, g, 0, true); hear(); if (note && (note.t -= dt) <= 0) note = null; toPicture(); kit.use(cx, { W, H, tall: view.tall }); const foot = barHeight(kit), s = sheet(); buttons = []; s.draw(kit, dt, foot); lowBar(); words(dt, true); return count(t0); }
  if (!menu) {
    bank += dt; while (bank >= STEP) {
      bank -= STEP; if (dawn > 0) dawn -= STEP / 6; tick += STEP; if (jump && (jump -= STEP) <= 0) { jump = 0; if (g.phase === 'deck' && !panel()) { g.raft.person.doing = null; view.flash = 0.5; press('dive', { done: true }); } } input.long = g.phase === 'ashore' || (onDeck() && g.phase === 'deck'); if (!pinch) deckv.pinch += (1 - deckv.pinch) * STEP * 2.5; input.read(STEP, ask); ask.way = onLand() || (onDeck() && g.phase === 'deck') ? deckv.cam.way(ask.x, ask.y) : null; if (onLand() && ask.tap && fingers.size) ask.tap = false; ask.hold = !!pressed?.[2] && pressed[1] === 'act'; ask.spear = g.phase === 'dive' && g.dive.sp ? (input.keys.has('x') ? { down: true, dir: ask.x || ask.y ? [ask.x, ask.y].map(v => v / Math.hypot(ask.x, ask.y)) : null } : spearing.read()) : null; if (g.phase === 'dive' && dev.on && dev.air) g.dive.air = g.dive.breath; if (drag) drag.t += STEP; ask.want = ask.trim = undefined; { const u = Math.min(W, H) / 4; ask.haul = casting.read(g, waterAt, W); if (ask.haul?.down && Math.hypot(...ask.haul.way) > 0.4) hints.learn('pull'); ask.thumb = thumb ? { down: true, out: -thumb.x / u, up: -thumb.y / u } : null; ask.crank = null; const q = reel && g.phase === 'fish' && wheelAt(g.fishing, W, H, kit.safe); if (q) ask.crank = Math.atan2(reel.y - q.y, reel.x - q.x); }
      if (g.phase === 'sail') { if (Math.abs(((g.sail.want - g.sail.heading + 540) % 360) - 180) > 25) hints.learn('steer'); ask.lean = lean ? clamp((lean.x - lean.x0) / 46, -1, 1) : 0; if (ask.x) { g.sail.want = (g.sail.want + ask.x * 0.7 + 360) % 360; spun += ask.x * 0.7; } if (ask.y) g.trim = g.sail.trim = clamp(g.sail.trim + ask.y * 0.02, -1, 1); } else if (g.phase === 'deck' && ask.x && !onDeck()) g.look = (g.look + ask.x + 360) % 360;
      if (g.phase === 'sail' && chart.open) ask.lean = -clamp(g.raft.tilt * 7, -1, 1);
      ask.hover = g.phase === 'deck' ? hover() : null; if (ask.hover?.how === 'widen' || ask.hover?.into) ask.hover = null;
      ask.still = !!panel(); if (!build.open && !chest.open && !station.open && !resting) g.step(STEP, ask); if (g.raft.iso && g.raft.person.speed > 1 && (strode += STEP) > 0.8) hints.learn('stroll'); if (g.raft.iso) for (const e of g.raft.events.splice(0)) if (e.type === 'arrived' && e.goal.act && g.phase === 'deck') perform(e.goal.act, e.goal.it); if (g.phase === 'dive' && Math.hypot(ask.x, ask.y) > 0.5 && (swum += STEP) > 1.2) hints.learn('swim'); gripping(STEP); if (note && (note.t -= STEP) <= 0) note = null; if (view.flash > 0) view.flash -= STEP * 0.7;
    }
    sound.tick(dt, g, g.phase === 'dive' ? view.fear : 0); hear();
  } else sound.tick(dt, g, 0, true);
  input.home = stickAt(); const h = input.hand; ui.thumb = afoot() || (onDeck() && g.phase === 'deck') ? input.stick : lean ? [lean.x0, H * 0.82, clamp(lean.x, lean.x0 - 52, lean.x0 + 52), H * 0.82] : null; ui.run = ask.run; ui.far = FAR; ui.hold = 0; if (h) { ui.hx = h.x; ui.hy = h.y; }
  ui.menu = menu; ui.drag = drag?.it || null; if (drag) [ui.dragX, ui.dragY] = dragAt(); ui.hover = hover(); ui.feed = feeding()?.at || null;
  if (g.phase === 'fish') solidFish();
  chart.turning = helm?.part === 'rim'; view.sea.hands = !keep.touch; toPicture(); if (g.phase === 'dive') solidDive(); else buildBelow(); if (chart.open && g.phase === 'sail') { chart.draw(cx, menu ? 0 : dt); } else if (onLand()) { deckv.item = (kind, x, y, s) => kit.item(kind, x, y, s); deckv.land(cx, g, ui, menu ? 0 : dt); if (ui.thumb) stick(ui.thumb); } else if (g.phase === 'ashore') drawIsle(view, cx, g, ui, menu ? 0 : dt); else if (g.phase === 'fish') { const now = menu ? 0 : dt, k = fishFrame(g.fishing, W, H, view.tall, now); fished = !!view.fishing?.(cx, g, ui, now, k); if (!fished) { view.clock += now; fishScene(view, cx, g, view.clock, k); } } else if (onDeck()) { ui.building = build.open; ui.picked = !build.open && chest.open ? chest.only : null; ui.lifted = lifted?.at ? lifted.it : null; ui.ghost = lifted?.at ? { ...lifted.at, kind: lifted.it.kind, ok: true } : build.open ? build.ghost() : null; if (build.open && ui.ghost?.kind === 'mast') ui.ghost = null; ui.foot = g.phase === 'sail' ? chart.strip() : menu || g.asleep ? 0 : barHeight(kit); { const k = ring?.k; ui.beside = k && !view.tall ? k.x + k.R : 0; if (k && view.tall && H < 760) ui.foot = H - k.y + k.R - 20; } /* the raft makes room for the slices */ deckv.item = (kind, x, y, s) => kit.item(kind, x, y, s); deckv.draw(cx, g, ui, menu ? 0 : dt); if (ui.thumb) stick(ui.thumb); } else { view.sea.bare = ui.bare = watch; view.draw(cx, g, ui, menu ? 0 : dt); } hud(dt); count(t0);
}
/** The corner the stick stays in, or null where it begins under your thumb. */
function stickAt() { if (keep.stick === 'free' || menu || g.asleep || !(afoot() || (onDeck() && g.phase === 'deck')) || (g.phase === 'deck' && (panel() || sheet() || ring))) return null; const on = g.phase === 'deck' ? barHeight(kit) + 12 : kit.safe.bottom + 14; return [kit.safe.left + (g.phase === 'dive' && !view.tall ? 124 : 74), H - on - 70]; }
/** Where the thumb went down, and which way it pushes. Far enough out it turns gold, and you run. */
function stick([x0, y0, x, y]) { const run = ask.run; cx.strokeStyle = '#f6eddc90'; cx.fillStyle = run ? '#f2c46da0' : '#f6eddc50'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x0, y0, REACH, 0, 6.3); cx.stroke(); if (run) { cx.strokeStyle = '#f2c46dc0'; cx.beginPath(); cx.arc(x0, y0, FAR, 0, 6.3); cx.stroke(); } cx.beginPath(); cx.arc(x, y, 17, 0, 6.3); cx.fill(); }
function toPicture() { if (turned && back) cx.setTransform(0, -res, res, 0, 0, cv.height); else if (turned) cx.setTransform(0, res, -res, 0, cv.width, 0); else cx.setTransform(res, 0, 0, res, 0, 0); }
/** Dev mode's frame time: how often a picture comes, the longest wait, and how much of it is our own work. */
function count(t0) {
  if (!opts.has('stats') && !(dev.on && dev.stats)) return; const now = performance.now(); spent += now - t0; times.push(now - (count.was || now)); count.was = now; if (times.length >= 60) { const all = times.reduce((a, b) => a + b, 0) / times.length; stat = `${Math.round(1000 / all)} fps   longest ${Math.max(...times).toFixed(0)} ms   work ${(spent / times.length).toFixed(1)} ms`; times = []; spent = 0; }
  const now3 = (onDeck() || onLand()) && deckv.iso?.speed ? deckv.iso : g.phase === 'dive' && view.solid && solid ? solid : view;
  kit.use(cx); kit.text(now3.speed ? `${stat}   ${now3.speed()}` : stat, W / 2, H - 8, { size: 11, weight: 600, align: 'center', tone: 'gold' }); if (opts.has('stats')) { view.words(sound.says(), W / 2, H - 24, 12, '#fff'); if (view.why) for (let i = 0; i * 60 < view.why.length; i++) view.words(view.why.slice(i * 60, i * 60 + 60), 10, H - 120 + i * 16, 12, '#fff', 'left'); }
}
/** How often a picture comes: 60 times a second at most, or 45. The rules run at their own pace either way. */
let due = 0; const loop = now => { requestAnimationFrame(loop); const gap = 1000 / (keep.fps === 45 ? 45 : 60); view.goal = gap / 1000; if (deckv.iso) deckv.iso.goal = gap / 1000; if (now < due - 2) return; due = Math.max(due + gap, now - gap * 0.5); frame(now); };
{ const old = !opts.has('sea') && read(log()); if (old && !old.floor && !read(`${log()}-side`)) write(`${log()}-side`, old); }   // a voyage from before the raft you walk on, kept as it was
fresh(opts.has('sea') ? null : read(log())); if (first) { hints.know(g, keep.lessons); delete keep.lessons; store(); } sound.set(!keep.quiet); resize(); loadFont(() => { if (!opts.has('still')) requestAnimationFrame(loop); });
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // A newer release takes over at once, unless a game is under way. Then the menu offers it.
  const had = navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; if (begun) newer.came(); else location.reload(); }); navigator.serviceWorker.register('sw.js').catch(() => {});
}
export { techStep };
export const peek = () => ({ g, view, input, tree, chest, build, station, devs, hints, dev, gains, kit, chart, W, H, turned, menu, buttons, note, drag, deckv, watch, ring, casting });
