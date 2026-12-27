// Ties the test together: the clock, the canvas, the thumbs, the words and the two shapes of screen.
import { clamp } from './util.js';
import { THINGS } from './things.js';
import { HULL } from './raft.js';
import { makeRun } from './run.js';
import { makeView } from './draw.js';
import { makeInput } from './input.js';
import { makeSound } from './sound.js';
import { SHOW_TREE } from './tech.js';
import { makeTree } from './treeview.js';

export const VERSION = '0.2.0';
const STEP = 1 / 60, ask = { x: 0, y: 0, act: false, tap: false, lean: 0, hover: null }, opts = new URLSearchParams(location.search);
const cv = document.getElementById('game'), cx = cv.getContext('2d', { alpha: false }), input = makeInput(), sound = makeSound(), view = makeView((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
const keep = JSON.parse(localStorage.getItem('bight-core') || '{}'), store = () => localStorage.setItem('bight-core', JSON.stringify(keep));
const tree = makeTree();
let g, W = 412, H = 915, css = 1, res = 2, turned = false, last = 0, bank = 0, drag = null, mark = null, note = null, menu = true, begun = false, buttons = [], pressed = null, taught = keep.taught || {}, frames = 0, spent = 0, stat = '';
const ui = { thumb: null, hold: 0, hover: null, drag: null };
const fresh = () => { g = makeRun(opts.has('sea') ? +opts.get('sea') : Math.floor(Math.random() * 1e6)); view.cam.ready = false; note = null; };

// ---- the shape of the screen: as the phone is held, or fixed by the button
function resize() {
  const w = innerWidth, h = innerHeight, want = keep.shape || (g?.phase === 'dive' && !menu && held);   // the picture never turns in the middle of a dive
  turned = !!want && (want === 'side') !== (w > h) && w !== h;
  back = turned && w > h && (globalThis.screen?.orientation?.angle ?? 90) === 90;   // the top of the picture stays at the top of the phone
  [W, H] = turned ? [h, w] : [w, h]; css = 1; res = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * res); cv.height = Math.round(h * res); view.resize(W, H); tree.resize(W, H); input.clear(); drag = null;
}
let held = null, back = false;   // the shape a dive began in, and which way round a turned picture goes
const point = e => (!turned ? [e.clientX, e.clientY] : back ? [innerHeight - e.clientY, e.clientX] : [e.clientY, innerWidth - e.clientX]);
addEventListener('resize', resize);

// ---- thumbs
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); sound.start(); const [x, y] = point(e); if (tree.open) return tree.down(e.pointerId, x, y); const b = buttons.find(q => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); if (b) { pressed = [e.pointerId, b.id]; return; } if (menu) return;
  if (g.phase === 'deck') return pick(e.pointerId, x, y); input.down(e.pointerId, x, y);
});
cv.addEventListener('pointermove', e => { const [x, y] = point(e); if (tree.open) return tree.move(e.pointerId, x, y); if (drag?.id === e.pointerId) { drag.x = x; drag.y = y; } input.move(e.pointerId, x, y); });
const lift = e => { const [x, y] = point(e); if (tree.open) { if (tree.up(e.pointerId, x, y, e.type !== 'pointerup') === 'close') closeTree(); return; } if (pressed?.[0] === e.pointerId) { const b = buttons.find(q => q.id === pressed[1]); pressed = null; if (b && e.type === 'pointerup' && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) press(b.id); return; } if (mark?.id === e.pointerId) { const m = mark.m, ok = e.type === 'pointerup' && Math.hypot(x - mark.x, y - mark.y) < 40; mark = null; if (ok) press(m.id, m.side); return; } if (drag?.id === e.pointerId) drop(e.type !== 'pointerup'); input.up(e.pointerId, e.type !== 'pointerup'); };
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, lift);
for (const n of ['contextmenu', 'touchstart', 'touchmove']) cv.addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => { if (e.repeat) return; sound.start(); if (tree.open) { if (e.key === 'Escape') closeTree(); return; } if (e.key === 'Enter') { if (menu) press('play'); else if (g.phase === 'deck') press('dive'); } else if (e.key === 'n' && g.phase === 'deck') press('sail'); else if (e.key === 't') openTree(); else if (e.key === 'Escape') press('menu'); else input.press(e.key); });
addEventListener('keyup', e => input.release(e.key));
document.addEventListener('visibilitychange', () => { sound.sleep(document.hidden); if (document.hidden) { input.clear(); if (g.phase === 'dive' || g.phase === 'sail') menu = true; } });

// ---- the tech tree, over the paused game. The phone's own back gesture closes it.
function openTree() { if (!SHOW_TREE || tree.open || g.phase === 'dive' || g.phase === 'sail') return; input.clear(); tree.start(); globalThis.history?.pushState?.({ tree: 1 }, ''); }
function closeTree() { if (!tree.open) return; tree.stop(); if (globalThis.history?.state?.tree) history.back(); }
addEventListener('popstate', () => tree.stop());

// ---- moving things about on the raft
const local = (x, y) => { const [wx, wy] = view.toWorld(x, y), r = g.raft, dy = wy - (r.low - 0.62), k = Math.cos(-r.tilt), s = Math.sin(-r.tilt); return [wx * k - dy * s, -(wx * s + dy * k)]; };
function pick(id, x, y) {
  let best = null, bd = 46; const near = (it, px, py) => { const q = Math.hypot(px - x, py - y); if (q < bd) { bd = q; best = it; } }, r = g.raft;
  g.haul.forEach((it, i) => { const [hx, hy] = view.haulAt(i, g.haul.length); near(it, (hx - view.cam.x) * view.px + W / 2, (hy - view.cam.y) * view.px + H * view.anchor); });
  const [lx, ly] = local(x, y), px = view.px; for (const a of r.deck) { const q = Math.hypot(a.x - lx, a.y + a.h / 2 - ly) * px; if (q < bd) { bd = q; best = a; } } for (const a of r.under) { const q = Math.hypot(a.x - lx, -(HULL + a.y + a.h / 2) - ly) * px; if (q < bd) { bd = q; best = a; } }
  if (!best) { const m = view.marks(g).find(m => Math.abs((m.x - view.cam.x) * view.px + W / 2 - x) < (m.id === 'dive' ? 58 : 46) && Math.abs((m.y - view.cam.y) * view.px + H * view.anchor - y) < 62); if (m) mark = { id, m, x, y }; return; }
  const from = g.haul.includes(best) ? 'haul' : 'raft'; if (from === 'haul') g.haul.splice(g.haul.indexOf(best), 1); else r.take(best); drag = { id, it: best, x, y, y0: y };
}
/** The thing floats above the thumb, so you can see where it goes. */
const dragAt = () => [drag.x, drag.y - Math.min(62, 20 + Math.abs(drag.y - drag.y0) * 0.5)];
function hover() { if (!drag) return null; const [x, y] = dragAt(), [lx, ly] = local(x, y), s = g.raft.spot(drag.it.kind, lx, ly); return s && { kind: drag.it.kind, x: clamp(lx, -g.raft.width / 2 + 0.2, g.raft.width / 2 - 0.2), ...s }; }
function drop(lost) { const h = lost ? null : hover(), it = drag.it; drag = null; if (h && g.raft.put(it, h.how, h.x)) { sound.play({ type: 'place' }); if (h.how === 'widen') tell('The raft is wider, and steadier.'); teach('stow'); } else g.haul.push(it); }

// ---- buttons and words
function press(id, side = 1) {
  if (id === 'play') { menu = false; if (!begun) { begun = true; const el = document.documentElement; if (!matchMedia('(display-mode: fullscreen)').matches && navigator.maxTouchPoints) el.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); } }
  if (id === 'menu') menu = !menu;
  if (id === 'tree') openTree();
  if (id === 'shape') { const to = view.tall ? 'side' : 'up'; keep.shape = (to === 'side') === (innerWidth > innerHeight) ? null : to; store(); resize(); }
  if (id === 'sound') { keep.quiet = !keep.quiet; sound.set(!keep.quiet); store(); }
  if (id === 'again') { fresh(); menu = false; }
  if (id === 'dive') { held = view.tall ? 'up' : 'side'; g.startDive(side); input.clear(); }
  if (id === 'sail') { g.startSail(); input.clear(); }
}
const tell = (text, long = 3.4, keep = false) => { if (!note?.keep || keep) note = { text, t: long, keep }; }, teach = k => { if (!taught[k]) { taught[k] = 1; keep.taught = taught; store(); } };
function hear() {
  for (const e of g.events.splice(0)) {
    sound.play(e); const what = e.it && THINGS[e.it.kind].name.toLowerCase();
    if (e.type === 'take') { teach('take'); const w = THINGS[e.it.kind].wet; if (!taught['w' + e.it.kind]) { teach('w' + e.it.kind); tell(w < -0.5 ? `${THINGS[e.it.kind].name}: it lifts you.` : w > 1 ? `${THINGS[e.it.kind].name}: it drags you down.` : `${THINGS[e.it.kind].name}: food for the crossing.`, 2.6); } }
    if (e.type === 'drop') teach(e.it.kind === 'stone' ? 'stone' : 'drop'); if (e.type === 'full') tell('The cord is full.'); if (e.type === 'glow') tell('Your jar is brighter.', 2);
    if (e.type === 'blackout') { tell(!e.gone && !e.lay ? 'You blacked out.' : !e.gone ? 'You blacked out. Your haul lies on the rocks below. You can go back for it.' : !e.lay ? 'You blacked out. Your haul went into the deep.' : 'You blacked out. Some of your haul lies on the rocks. The rest went into the deep.', 6, true); view.flash = 1; } if (e.type === 'home') { if (!e.n) tell('Nothing this time.'); }
    if (e.type === 'hunted') tell('Something has seen your light.', 2.2); if (e.type === 'bitten') tell('It took your breath.', 1.8); if (e.type === 'gone') tell(`The ${what} is gone, into the deep.`, 2.4); if (e.type === 'overboard') tell(`The ${what} went overboard.`, 2.4); if (e.type === 'arrive') { const f = e.ate && THINGS[e.ate.kind].name.toLowerCase(); tell(`${f ? `You ate the ${f}.` : 'No food. Your breath is shorter today.'} The sea is deeper here.`, 5); }
  }
}
/** The one line of advice that fits right now. */
function advice() {
  if (g.phase === 'dive') { const d = g.dive, stone = d.held.some(h => h.kind === 'stone'); if (stone && !taught.stone) return d.y < 4 ? 'The stone takes you down. Slide a thumb to steer.' : 'Tap to let go of the stone.'; if (d.near && !taught.take) return 'Tap with your other thumb to take it.'; if (view.fear > 0.35 && d.held.length && !taught.drop) return 'Too heavy to make it? Hold your other thumb to let go.'; if (view.fear > 0.25) return ''; }
  if (g.phase === 'sail' && g.sail.t < 6) return 'Slide a thumb left and right to lean against the swell.';
  if (g.phase === 'deck' && !drag && !g.canDive()) return 'It is dark now. Time to sail on.'; if (g.phase === 'deck' && !drag && g.haul.length) return 'Drag what you keep onto the raft. The rest goes back in the sea.';
  if (g.phase === 'deck' && drag) { const k = THINGS[drag.it.kind]; return drag.it.kind === 'timber' ? 'On deck, underneath, or at an end to widen the raft.' : k.lift ? 'Underneath it lifts that side. On deck it is only weight.' : k.keel ? 'Low underneath, it steadies the raft.' : k.breath ? 'On deck, you take its air down with you: a longer dive.' : 'Keep food for the crossing.'; }
  return '';
}
function hud() {
  buttons = []; 
  const button = (id, text, x, y, w, h, bright) => { buttons.push({ id, x, y, w, h }); cx.fillStyle = bright ? '#d9e4dc' : '#ffffff14'; cx.strokeStyle = '#ffffff55'; cx.lineWidth = 1.5; cx.beginPath(); cx.roundRect(x, y, w, h, 14); cx.fill(); if (!bright) cx.stroke(); view.words(text, x + w / 2, y + h / 2 + 1, 18, bright ? '#0b1a1e' : '#e6efe9', 'center', 600); };
  if (view.flash > 0) { cx.fillStyle = `rgba(3,5,8,${Math.min(1, view.flash)})`; cx.fillRect(0, 0, W, H); }
  if (menu) {
    cx.fillStyle = '#04090ccc'; cx.fillRect(0, 0, W, H); const mid = W / 2, w = Math.min(300, W - 60), wide = !view.tall, y0 = wide ? H * 0.15 : H * 0.2;
    view.words('Bight', mid, y0, 40, '#e6efe9', 'center', 600); view.words('A rough test of the core, in plain shapes', mid, y0 + 36, 15, '#c9d6cf');
    const lines = begun ? [] : ['Dive on one breath and haul up what you need.', 'What you carry weighs on you. What you keep tilts the raft.'], from = y0 + 72; lines.forEach((l, i) => view.words(l, mid, from + i * 23, W < 440 ? 14 : 16, '#a9bab3'));
    const list = [['play', begun ? 'Go on' : 'Play', 1], ['shape', view.tall ? 'Turn it sideways' : 'Turn it upright'], ['sound', keep.quiet ? 'Sound is off' : 'Sound is on']]; if (SHOW_TREE && g.phase === 'deck') list.push(['tree', 'Tech tree']); if (begun) list.push(['again', 'Start again']);
    if (wide) { const cw = Math.min(170, (W - 40) / list.length - 12), gap = 12, tot = list.length * cw + (list.length - 1) * gap; list.forEach(([id, t, b], i) => button(id, t, mid - tot / 2 + i * (cw + gap), H * 0.62, cw, 52, b)); } else list.forEach(([id, t, b], i) => button(id, t, mid - w / 2, Math.min(H * 0.52, H - 52 - list.length * 70) + i * 70, w, 56, b));
    view.words(keep.shape ? 'The shape stays as you set it.' : 'Turning the phone turns the picture too.', mid, H - 26, 13, '#8fa39b'); return;
  }
  // The only thing on the glass during play: a small way out.
  buttons.push({ id: 'menu', x: W - 58, y: 6, w: 52, h: 52 }); cx.fillStyle = '#ffffff66'; for (const i of [0, 1, 2]) { cx.beginPath(); cx.arc(W - 38 + i * 8, 32, 2.3, 0, 6.3); cx.fill(); }
  // On the raft, a way into the tech tree, up in the sky where nothing else is touched.
  if (SHOW_TREE && g.phase === 'deck' && !drag) { buttons.push({ id: 'tree', x: 0, y: 4, w: 124, h: 54 }); cx.strokeStyle = cx.fillStyle = '#10252bb0'; cx.lineWidth = 1.8; cx.beginPath(); cx.moveTo(24, 25); cx.lineTo(18, 38); cx.moveTo(24, 25); cx.lineTo(30, 38); cx.stroke(); for (const [a, b] of [[24, 24], [18, 39], [30, 39]]) { cx.beginPath(); cx.arc(a, b, 3.6, 0, 6.3); cx.fill(); } view.words('Tech tree', 42, 32, 14, '#10252bd0', 'left', 600); }
  const text = note?.text || advice(); if (text) { const size = view.tall ? 16 : 16, y = view.tall ? (g.phase === 'deck' ? H * 0.12 : H * 0.16) : 30; cx.font = `500 ${size}px system-ui, sans-serif`; const room = W - (view.tall ? 60 : 190), parts = []; let row = ''; for (const w of text.split(' ')) { if (row && cx.measureText(`${row} ${w}`).width > room) { parts.push(row); row = w; } else row = row ? `${row} ${w}` : w; } parts.push(row); const bw = Math.max(...parts.map(p => cx.measureText(p).width)) + 28; cx.globalAlpha = note ? Math.min(1, note.t * 2) : 1; cx.fillStyle = '#04090cb0'; cx.beginPath(); cx.roundRect(W / 2 - bw / 2, y - 17, bw, parts.length * 22 + 12, 12); cx.fill(); parts.forEach((p, i) => view.words(p, W / 2, y + i * 22, size, '#eaf2ed')); cx.globalAlpha = 1; }
}

// ---- the clock
export function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0), t0 = performance.now(); last = now;
  if (tree.open) { sound.tick(dt, null, 0); toPicture(); tree.draw(cx, dt); return count(t0); }
  if (!menu) {
    bank += dt; while (bank >= STEP) {
      bank -= STEP; input.read(STEP, ask);
      if (g.phase === 'sail') { const s = input.stick; ask.lean = s ? clamp((s[2] - s[0]) / 46, -1, 1) : ask.x; } ask.hover = g.phase === 'deck' ? hover() : null; if (ask.hover?.how === 'widen') ask.hover = null;
      g.step(STEP, ask); if (note && (note.t -= STEP) <= 0) note = null; if (view.flash > 0) view.flash -= STEP * 0.7;
    }
    const d = g.phase === 'dive' ? g.dive : null; sound.tick(dt, d?.y ?? null, d ? view.fear : 0); hear();
  }
  const h = input.hand; ui.thumb = g.phase === 'dive' || g.phase === 'sail' ? input.stick : null; ui.hold = g.dive && g.phase === 'dive' && h && g.dive.held.length ? clamp(g.dive.wait / 0.32, 0, 1) : 0; if (h) { ui.hx = h.x; ui.hy = h.y; }
  ui.drag = drag?.it || null; if (drag) [ui.dragX, ui.dragY] = dragAt(); ui.hover = hover();
  toPicture(); view.draw(cx, g, ui, menu ? 0 : dt); hud(); count(t0);
}
function toPicture() { if (turned && back) cx.setTransform(0, -res, res, 0, 0, cv.height); else if (turned) cx.setTransform(0, res, -res, 0, cv.width, 0); else cx.setTransform(res, 0, 0, res, 0, 0); }
function count(t0) {
  if (opts.has('stats')) { spent += performance.now() - t0; if (++frames % 60 === 0) { stat = `${(spent / 60).toFixed(1)} ms`; spent = 0; } view.words(stat, 40, 20, 13, '#fff'); }
}
const loop = now => { frame(now); requestAnimationFrame(loop); };
fresh(); sound.set(!keep.quiet); resize(); if (!opts.has('still')) requestAnimationFrame(loop);
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // A newer release takes over at once, unless a game is under way.
  const had = navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !begun) location.reload(); }); navigator.serviceWorker.register('sw.js').catch(() => {});
}
export const peek = () => ({ g, view, input, tree, W, H, turned, menu, buttons });
