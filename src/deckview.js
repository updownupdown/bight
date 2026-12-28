// The raft you walk on, on the screen: where the camera stands, what you can press there, and a plain drawing for a phone that can't do the full look.
// The rules are in deck.js, the full look in iso/view.js. This file only reads the game.
import { clamp, lerp } from './util.js';
import { makeCamera } from './iso/camera.js';
import { FOOT, foot } from './deck.js';
import { TRAITS } from './places.js';
import { TANKS } from './stations.js';
import { castButton, castScene } from './castview.js';
import { landFrame, landMarks, landScene, plainLand } from './landview.js';
const UP = 0.24, TAU = 6.2832;
/** What the drawing calls each thing. */
const LOOK = { box: 'chest', barrel: 'barrel', timber: 'timber' }, OWN = new Set(['mast', 'pole', 'bedroll', 'hearth', 'kiln', 'still', 'solar', 'rain']);
const wide = it => foot(it.kind, it.turn).map(q => q * 2);
export const lookOf = kind => LOOK[kind] || (OWN.has(kind) ? kind : 'crate');

/** makeIso: makes the full look, or gives null where it can't be had. */
export function makeDeckView(makeIso) {
  const v = { cam: makeCamera(), W: 412, H: 915, tall: true, clock: 0, pinch: 1, iso: undefined, frame: null }; const eye = { s: 0 };
  /** The box of floor to show, and the parts of the screen that are taken. The camera does the rest by itself. */
  v.want = (g, ui) => {
    const r = g.raft, [a, b, c, d] = r.box(), p = r.person, sail = g.phase === 'sail', P = ui.panel, free = { l: P?.side === 'left' ? P.size : ui.beside || 0, t: P?.side === 'top' ? Math.min(P.size, v.H - (ui.foot || 0) - 170) : v.tall ? 90 : 20, r: ui.panel?.side === 'right' ? ui.panel.size : 0, b: ui.panel?.side === 'bottom' ? ui.panel.size : ui.foot || 0 }, room = [free.l, free.t, free.r, free.b];
    if (sail) { const m = g.casting ? (v.tall ? 3 : 2.8) : v.tall ? 2.2 : 2.4; return { box: [a - m, b - m, c + m, d + m], near: 44, far: 11, tall: 2.6, room }; }
    if (ui.building) return { box: [a - 1.2, b - 1.2, c + 1.2, d + 1.2], near: 70, far: 12, tall: 0.2, room: [0, ui.panel?.top || free.t, free.r, free.b], top: 1, quick: 6 };
    const near = ui.panel ? 2.1 : 3.1, m = 0.7, x0 = clamp(p.x - near, a - m, Math.max(a - m, c + m - near * 2)), y0 = clamp(p.y - near, b - m, Math.max(b - m, d + m - near * 2)); return { box: [x0, y0, Math.min(c + m, x0 + near * 2), Math.min(d + m, y0 + near * 2)], near: 74, far: 14, tall: ui.panel ? 1.2 : 2.4, room };
  };
  const aim = (F, dt) => { v.cam.swing(F.top || 0, dt); const [l, t, r, b] = F.room, w = v.W - l - r, h = v.H - t - b, k = v.cam, s = clamp(k.fit(F.box, w, h, F.tall), F.far, F.near) * v.pinch, q = eye.s ? 1 - Math.exp(-dt * 3.4) : 1, x = (F.box[0] + F.box[2]) / 2, y = (F.box[1] + F.box[3]) / 2; if (!eye.s) { eye.x = x; eye.y = y; eye.z = F.z ?? UP; eye.s = s; eye.cx = l + w / 2; eye.cy = t + h / 2; } eye.x += (x - eye.x) * q; eye.y += (y - eye.y) * q; eye.z += ((F.z ?? UP) - eye.z) * q; eye.s += (s - eye.s) * q; eye.cx += (l + w / 2 - eye.cx) * q; eye.cy += (t + h / 2 - eye.cy) * q; Object.assign(k, { x: eye.x, y: eye.y, z: (eye.z ?? UP) + F.tall * 0.34, s: eye.s, cx: eye.cx, cy: eye.cy }); k.aim(); };
  v.reset = () => { eye.s = 0; v.iso?.jump?.(); }; v.at = (x, y, z = UP) => v.cam.place(x, y, z); v.floor = (px, py) => v.cam.floorAt(px, py, UP);
  v.at.back = (px, py, z) => v.cam.floorAt(px, py, z);
  /** Ashore. The full look may take over with drawLand; it gets the same frame, scene and light. */
  v.land = (cx, g, ui, dt) => {
    v.clock += dt; const F = v.frame = landFrame(g, v, [0, v.tall ? 90 : 20, 0, v.tall ? 70 : 0]), D = Object.assign(landScene(g, dt), { raft: { tiles: g.raft.tiles, skin: g.raft.skin, things: list(g, ui, dt) } }), wi = g.wind(), a = wi.to * Math.PI / 180, now = { hour: g.hour, night: g.night || 0, rain: g.rain, wind: { x: Math.sin(a), y: -Math.cos(a), force: wi.force }, blow: 0.15, speed: 0 };
    if (v.iso === undefined) load(); let drawn = false; if (v.iso?.drawLand) { v.iso.W = v.W; v.iso.H = v.H; v.iso.aim({ ...F, near: F.near * v.pinch, far: F.far * Math.min(1, v.pinch) }, dt); v.cam = v.iso.cam; try { drawn = v.iso.drawLand(cx, D, now, dt) !== false; } catch (e) { console.warn('the full look of the land stopped', e); v.why = String(e?.message || e); v.iso.drawLand = null; } } if (!drawn) { if (v.cam === v.iso?.cam) { v.cam = makeCamera(); eye.s = 0; } aim(F, dt); plainLand(cx, v, D, now); } if (!ui.menu) landMarks(cx, v, g, v.clock);
  };
  const load = () => { try { v.iso = makeIso?.() || null; } catch (e) { console.warn('no full look on deck', e); v.why = String(e?.message || e); v.iso = null; } };
  /** What stands on deck, in the words of the drawing. */
  const list = (g, ui, dt = 1 / 60) => { const n = g.night || 0, own = ui.lifted, out = []; for (const it of g.raft.deck) { if (it === own || (ui.building && it.kind === 'mast')) continue; const q = v.kept.get(it) || { id: it.id }; v.kept.set(it, q); const open = it.kind === 'box' && it.open ? 1 : 0; q.id = `${it.id}`; q.kind = it.big && v.iso?.big ? 'chest2' : lookOf(it.kind); q.jugs = it.jugs || 0; q.big = !!it.big; q.x = it.x; q.y = it.y; q.turn = it.turn || 0; q.n = it.n; q.open = (q.open || 0) + (open - (q.open || 0)) * (1 - Math.exp(-dt * 13)); q.lit = n > 0.25; q.work = it.busy > 0; if (it.kind === 'mast') { const s = g.sail; q.furled = lerp(q.furled ?? 1, s?.up ? 0 : 0.92, 1 - Math.exp(-dt * 3.7)); q.sheet = (s?.up ? s.trim : 0) * 0.9; } out.push(q); } return out; };
  v.kept = new WeakMap(); v.spot = spotOf;
  v.draw = (cx, g, ui, dt) => {
    v.clock += dt; const F = v.frame = v.want(g, ui), w = g.wind(), s = g.sail, rel = (w.to - (s ? s.heading : g.look)) * Math.PI / 180, wind = { x: Math.sin(rel), y: -Math.cos(rel), force: w.force }, things = list(g, ui, dt);
    if (v.iso === undefined) load();
    const p = g.raft.person, D = { tiles: g.raft.tiles, skin: g.raft.skin, things, person: ui.away ? null : { x: p.x, y: p.y, face: p.face, speed: p.speed, fins: !!g.gear.feet, goggles: !!g.gear.face, doing: g.phase === 'sail' && p.speed < 0.1 ? 'work' : p.doing }, show: ui.show || [], bag: g.bag.length, jar: g.jar, ghost: ui.ghost && { ...ui.ghost, kind: lookOf(ui.ghost.kind), foot: wide(ui.ghost) }, tilesOpen: ui.squares || (ui.square ? [ui.square] : null), chosen: ui.square || null, near: ui.picked ? { ...ui.picked, foot: wide(ui.picked) } : !ui.building && g.phase === 'deck' && g.raft.near?.id ? { ...g.raft.near, foot: wide(g.raft.near) } : null, drift: s ? afloat(g) : null, hook: s?.hook ? { from: { x: p.x, y: p.y }, to: spotOf(g, s.hook.it), t: s.hook.t } : null }; if (s && g.casting) { const q = castScene(g); D.hook = q.hook; D.drift = [...D.drift, ...q.held]; D.foam = (s.foam || []).map(f => { const [x, y] = g.castSpot(f); return { x, y, a: Math.atan2(-1, f.a), l: f.l }; }); }
    const now = { hour: g.hour, night: g.night || 0, rain: g.rain, wind, blow: s?.up ? clamp((s.pull?.set || 0) * (s.pull?.power || 0) * 1.4, 0.1, 1) : 0.15, place: g.place, speed: s?.speed || 0, travel: [0, -(g.ran || 0)], shallow: g.place ? 0.4 : 0 };
    if (v.iso) { v.iso.W = v.W; v.iso.H = v.H; v.iso.aim({ ...F, near: F.near * v.pinch, far: F.far * Math.min(1, v.pinch) }, dt); v.cam = v.iso.cam; let drawn = false; try { drawn = v.iso.draw(cx, D, now, dt) !== false; } catch (e) { console.warn('the full look of the deck stopped', e); v.why = String(e?.message || e); v.iso = null; v.cam = makeCamera(); eye.s = 0; } if (drawn) return true; }
    aim(F, dt); plain(cx, v, D, now); return true;
  };
  return v;
}
/** Things adrift, seen from the raft: ahead is up the screen to the right. */
export function spotOf(g, it) { if (g.casting && g.raft.iso) return g.castSpot(it); const [a, b, c, d] = g.raft.box(), side = (it.off ?? 1) < 0 ? -1 : 1; return [(a + c) / 2 + side * ((c - a) / 2 + 0.9 + Math.abs(it.off || 0) * 0.35), (b + d) / 2 - it.x]; }
const afloat = g => g.sail.drift.map(it => { const [x, y] = spotOf(g, it); return { kind: it.kind, x, y, bob: it.bob }; });

/** Everything on deck that does something, and where its name stands: { id, x, y, z, text, goal }. */
export function deckMarks(g) {
  const r = g.raft, out = [], of = kind => r.deck.find(it => it.kind === kind), put = (id, it, z, text) => it && out.push({ id, x: it.x, y: it.y, z, text, goal: { x: it.x, y: it.y, it, act: id } }); if (g.phase !== 'deck') return out;
  if (g.canSail()) put('sail', of('mast'), 1.7, 'Sail'); if (g.canFish()) put('fish', of('pole'), 1.75, 'Fish'); if (g.canSleep()) put('sleep', of('bedroll'), 0.75, 'Sleep');
  if (g.canDive()) for (const [dx, dy] of [[0, 1], [1, 0]]) { const e = shoreOf(r, dx, dy); if (e) out.push({ id: 'dive', x: e.x + dx * 0.55, y: e.y + dy * 0.55, z: -0.2, text: 'Dive', goal: { x: e.x - dx * 0.3, y: e.y - dy * 0.3, it: e, act: 'dive' } }); } return out;
}
/** The open side of the deck that faces a way, nearest to its middle. */
export function shoreOf(r, dx, dy) { const [a, b, c, d] = r.box(), mx = (a + c) / 2, my = (b + d) / 2; let best = null, bs = 1e9; for (const [i, j] of r.squares()) { if (r.tiles.has(`${i + dx},${j + dy}`)) continue; const x = i + 0.5 + dx * 0.5, y = j + 0.5 + dy * 0.5, s = Math.abs(dx ? y - my : x - mx) - (dx ? x * dx : y * dy) * 0.6; if (r.deck.some(it => it.kind !== 'bedroll' && Math.hypot(it.x - (x - dx * 0.4), it.y - (y - dy * 0.4)) < 0.6)) continue; if (s < bs) { bs = s; best = { kind: 'edge', x, y, dx, dy }; } } return best; }
/** What the button does where you stand: { id, text, icon } or null. */
export function deckAct(g) {
  const n = g.raft.near; if (!n || g.phase !== 'deck') return null; switch (n.kind) {
    case 'box': return { id: 'open', text: 'Open', icon: 'chest' }; case 'hearth': return { id: 'work', text: 'Cook', icon: 'cook' }; case 'still': return { id: 'work', text: 'Boil', icon: 'drink' }; case 'rain': case 'solar': return { id: 'work', text: 'Water', icon: 'drink' };
    case 'mast': return g.canSail() ? { id: 'sail', text: 'Sail', icon: 'sail' } : null; case 'pole': return g.canFish() ? { id: 'fish', text: 'Fish', icon: 'handline' } : null; case 'bedroll': return g.canSleep() ? { id: 'sleep', text: 'Sleep', icon: 'star' } : null; case 'edge': return g.canDive() ? { id: 'dive', text: 'Dive', icon: 'down' } : null; default: return null;
  }
}

/** All you can do from the raft, always the same six in the same order: { id, text, icon, note, off, m }. off: not now, and the note says why. */
export function deckActs(g) {
  const marks = deckMarks(g), p = g.raft.person, of = id => marks.filter(m => m.id === id).sort((a, b) => Math.hypot(a.goal.x - p.x, a.goal.y - p.y) - Math.hypot(b.goal.x - p.x, b.goal.y - p.y))[0], w = g.wind(), P = g.place, near = g.inReach(), land = g.inReach('island'), name = near && TRAITS[near.trait].name, way = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(w.to / 45) % 8], has = kind => g.raft.deck.some(q => q.kind === kind);
  const act = (id, text, icon, note, why, m = of(id)) => ({ id, text, icon, m, off: !!why, note: why || note });
  return [
    act('sleep', 'Sleep', 'moon', g.under ? 'The sail is up' : g.hour < 17.2 ? 'Eight hours' : 'Until morning', !has('bedroll') ? 'You need a bed' : !g.canSleep() ? 'You are not tired yet' : ''),
    act('fish', 'Fish', 'handline', g.own('reel') ? 'Reel pole' : 'Wooden pole', !g.own('handline') || !has('pole') ? 'You need a pole' : ''),
    act('dive', 'Dive', 'down', !g.site ? name : `${name}, ${Math.round(Math.max(...[-16, -8, 0, 8, 16].map(x => g.site.ground(x))))} m`, !near ? 'Too deep to dive here' : P && !of('dive') ? 'The edges are blocked' : ''),
    act('sail', g.under ? 'Steer' : 'Sail', 'sail', g.under ? 'Under way' : `${w.force < 0.65 ? 'Light' : w.force < 1.15 ? 'Fair' : 'Strong'} wind to the ${way}`, ''),
    act('watch', 'Look out', 'spyglass', 'Read the sky, mark what you see', '', { id: 'watch' }),
    act('land', 'Ashore', 'ashore', land && TRAITS[land.trait].name, land ? '' : 'No island near enough', { id: 'land' }),
  ];
}
/** On the raft: what the hook can reach under sail, and the round button for what you stand next to. Hands back what can be pressed. */
export function drawDeckHud(v, u, g, o) {
  const { W, H, tall, safe } = u, out = [], c = u.ctx(), p = 0.5 + 0.5 * Math.sin(v.clock * 2.4), top = tall ? u.top + 30 : safe.top + 26;
  if (g.phase === 'sail') { const reach = !g.casting && g.reach(); if (reach && !g.sail.hook) { const [x, y] = v.at(...spotOf(g, reach), 0); c.strokeStyle = '#ffffffc0'; c.lineWidth = 2; c.setLineDash([4, 5]); c.beginPath(); c.arc(x, y, 24 + 2 * p, 0, TAU); c.stroke(); c.setLineDash([]); } return out; }
  if (g.phase !== 'deck' || o.quiet || g.raft.person.doing === 'jump') return out;
  // Over each catcher and still, how many jugs wait in it.
  for (const it of g.raft.deck) { const n = TANKS[it.kind] ? Math.floor(it.jugs || 0) : 0; if (!n) continue; const [x, y] = v.at(it.x, it.y, 1.5); c.fillStyle = 'rgba(26,32,42,.92)'; c.beginPath(); c.roundRect(x - 20, y - 12, 40, 24, 6); c.fill(); u.icon('drop', x - 8, y, 15, '#74b0d8'); u.text(String(n), x + 9, y + 1, { size: 14, weight: 700, align: 'center' }); }
  const a = deckAct(g), R = 34, bx = W - safe.right - R - 6, by = H - o.foot - R - 26; if (a && !o.choosing) { u.round({ x: bx, y: by, r: R, ...a, down: o.press === 'here' }); out.push({ id: 'here', x: bx - R - 6, y: by - R - 6, w: R * 2 + 12, h: R * 2 + 26 }); }
  // The hook, while the raft is under way and you are on your feet.
  if (g.canCast?.() && o.buttons && !o.choosing) { const cy = by - R * 2 - 44; u.round({ x: bx, y: cy, r: R, ...castButton(g, o.casting) }); if (g.sail.haul?.held.length) u.badge(g.sail.haul.held.length, bx + R * 0.72, cy - R * 0.72); out.push({ id: 'cast', x: bx - R - 6, y: cy - R - 6, w: R * 2 + 12, h: R * 2 + 26 }); }
  return out;
}

// ---- the plain drawing
const COL = { chest: ['#a9764a', 0.5], crate: ['#9a7350', 0.45], timber: ['#b08a5c', 0.3], barrel: ['#7c5148', 0.8], hearth: ['#77706f', 0.25], kiln: ['#9b5f4a', 1.1], still: ['#c4704e', 0.75], solar: ['#8fc7c5', 0.35], rain: ['#cdbba0', 1.2], bedroll: ['#62749a', 0.12], mast: ['#6f5a3f', 0.2], pole: ['#6f5a3f', 0.25] };
const shade = (h, k) => { const q = [1, 3, 5].map(i => clamp(Math.round(parseInt(h.slice(i, i + 2), 16) * k), 0, 255)); return `rgb(${q})`; };
function plain(c, v, D, now) {
  const k = v.cam, { W, H } = v, day = 1 - 0.68 * now.night, P = (x, y, z = UP) => k.place(x, y, z), quad = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); c.fill(); };
  const sea = c.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, shade('#4f8a8c', day)); sea.addColorStop(1, shade('#1d4a55', day)); c.fillStyle = sea; c.fillRect(0, 0, W, H);
  if (now.place?.kind === 'island') { const q = { rocky: '#7f888a', clay: '#9c705c', sandy: '#c4b68c' }[now.place.trait] || '#64806f'; c.fillStyle = shade('#d9c58f', day); c.beginPath(); c.ellipse(W * 0.32, -20, W * 0.95, H * 0.2, -0.16, 0, TAU); c.fill(); c.fillStyle = shade(q, day); c.beginPath(); c.ellipse(W * 0.28, -40, W * 0.9, H * 0.17, -0.16, 0, TAU); c.fill(); }
  c.strokeStyle = '#e3f1ea'; c.lineWidth = 1.5; for (let i = 0; i < 46; i++) { const a = (i * 0.618) % 1, b = (i * 0.377 + v.clock * (0.012 + 0.04 * now.speed)) % 1, x = a * W * 1.2 - W * 0.1 - b * 60 * now.speed, y = b * H; c.globalAlpha = 0.18 * day + 0.05; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 4, x + 26 + 10 * a, y + 3); c.stroke(); } c.globalAlpha = 1;
  const T = [...D.tiles].map(q => q.split(',').map(Number)).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  const squaresOver = under => { for (const [i, j] of D.tilesOpen || []) { if (D.tiles.has(`${i},${j}`) === under) continue; const on = D.chosen && D.chosen[0] === i && D.chosen[1] === j; c.globalAlpha = on ? 0.9 : 0.3; quad([P(i + 0.05, j + 0.05), P(i + 0.95, j + 0.05), P(i + 0.95, j + 0.95), P(i + 0.05, j + 0.95)], on ? '#f2c46d' : '#f6eddc'); } c.globalAlpha = 1; }; squaresOver(true);
  for (const [i, j] of T) { for (const [dx, dy, l] of [[1, 0, 0.62], [0, 1, 0.78]]) if (!D.tiles.has(`${i + dx},${j + dy}`)) quad(dx ? [P(i + 1, j), P(i + 1, j + 1), P(i + 1, j + 1, -0.2), P(i + 1, j, -0.2)] : [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j + 1, -0.2), P(i, j + 1, -0.2)], shade('#8d6440', l * day)); quad([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], shade((i * 7 + j * 3) % 4 ? '#b98a60' : '#a97c55', day)); c.strokeStyle = '#1a140f55'; c.lineWidth = 1; for (const q of [0.33, 0.67, 1]) { c.beginPath(); c.moveTo(...P(i, j + q)); c.lineTo(...P(i + 1, j + q)); c.stroke(); } const f = D.skin?.get(`${i},${j}`) || ''; if (f.includes('l')) { c.strokeStyle = shade('#e0cfa0', day); c.lineWidth = Math.max(1.5, k.s * 0.035); c.beginPath(); for (const [a, b, e, h] of [[0.14, 0, 0.14, 1], [0.86, 0, 0.86, 1]]) { c.moveTo(...P(i + a, j + b)); c.lineTo(...P(i + e, j + h)); } c.stroke(); } if (f.includes('s')) { c.strokeStyle = shade('#8fd0cc', day); c.lineWidth = Math.max(2, k.s * 0.05); c.beginPath(); for (const q of [0.33, 0.67]) { c.moveTo(...P(i + 0.03, j + q)); c.lineTo(...P(i + 0.97, j + q)); } c.stroke(); } }
  squaresOver(false); const box = (x, y, w, d, z0, h, col, a = 1) => { c.globalAlpha = a; const z = UP + z0, t = z + h; quad([P(x - w, y + d, z), P(x + w, y + d, z), P(x + w, y + d, t), P(x - w, y + d, t)], shade(col, 0.82 * day)); quad([P(x + w, y - d, z), P(x + w, y + d, z), P(x + w, y + d, t), P(x + w, y - d, t)], shade(col, 0.62 * day)); quad([P(x - w, y - d, t), P(x + w, y - d, t), P(x + w, y + d, t), P(x - w, y + d, t)], shade(col, 1.05 * day)); c.globalAlpha = 1; };
  const you = p => { const [x, y] = P(p.x, p.y), s = k.s, step = Math.sin(v.clock * 11) * Math.min(1, p.speed); if (k.over > 0.5) { c.fillStyle = '#0b161c50'; c.beginPath(); c.arc(x + s * 0.05, y + s * 0.06, s * 0.27, 0, TAU); c.fill(); c.fillStyle = shade('#e4e8dc', day); c.beginPath(); c.ellipse(x, y, s * 0.14, s * 0.27, Math.atan2(Math.sin(p.face), Math.cos(p.face)), 0, TAU); c.fill(); c.fillStyle = shade('#d8574a', day); c.beginPath(); c.arc(x, y, s * 0.13, 0, TAU); c.fill(); return; } if (p.doing === 'sleep') { c.strokeStyle = shade('#e4e8dc', day); c.lineWidth = s * 0.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(...P(p.x, p.y - 0.6, UP + 0.2)); c.lineTo(...P(p.x, p.y + 0.5, UP + 0.2)); c.stroke(); return; } c.fillStyle = '#0b161c50'; c.beginPath(); c.ellipse(x, y, s * 0.24, s * 0.14, 0, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle = shade('#e4e8dc', day); c.lineCap = 'round'; c.lineWidth = s * 0.13; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(x, y - s * 0.62); c.lineTo(x + q * s * (0.07 + 0.12 * step), y); c.stroke(); } c.lineWidth = s * 0.3; c.beginPath(); c.moveTo(x, y - s * 0.66); c.lineTo(x, y - s * 1.0); c.stroke(); c.beginPath(); c.arc(x, y - s * 1.32, s * 0.17, 0, TAU); c.fill(); const [fx, fy] = k.place(p.x + Math.cos(p.face) * 0.2, p.y + Math.sin(p.face) * 0.2, UP); c.fillStyle = shade('#d8574a', day); c.beginPath(); c.arc(x + (fx - x) * 0.7, y - s * 1.12 + (fy - y) * 0.7, s * 0.07, 0, TAU); c.fill(); };
  const all = [...D.things.map(q => ({ q, n: k.near(q.x, q.y) })), ...(D.person ? [{ p: D.person, n: k.near(D.person.x, D.person.y) + 0.05 }] : []), ...(D.ghost?.kind ? [{ q: D.ghost, ghost: true, n: k.near(D.ghost.x, D.ghost.y) }] : [])].sort((a, b) => a.n - b.n);
  for (const { q, p, ghost } of all) {
    if (p) { you(p); continue; } const f = SIZE[q.kind], [w, d] = q.turn % 2 ? [f[1], f[0]] : f, [col, h] = COL[q.kind], tint = ghost ? (q.ok === false ? '#e0806a' : '#f2c46d') : col; box(q.x, q.y, w, d, 0, q.kind === 'timber' ? 0.1 + 0.06 * (q.n || 1) : h, tint, ghost ? 0.75 : 1); if (q.kind === 'chest' && !ghost) box(q.x, q.y, w * 0.98, d * 0.98, h, 0.05 + 0.25 * (q.open || 0), '#d8a35c');
    const s = k.s, [x, y] = P(q.x, q.y); if (q.kind === 'hearth') { const [a, b] = P(q.x, q.y, UP + 0.3); c.fillStyle = '#ff9c42'; c.beginPath(); c.moveTo(a - s * 0.16, b); c.quadraticCurveTo(a, b - s * (0.6 + 0.08 * Math.sin(v.clock * 11)), a + s * 0.16, b); c.fill(); }
    if (q.kind === 'mast') { const fade = D.person && k.near(q.x, q.y) > k.near(D.person.x, D.person.y) && Math.abs(P(D.person.x, D.person.y)[0] - x) < s * 1.4 ? 0.3 : 1; c.strokeStyle = shade('#6f5a3f', day); c.lineWidth = s * 0.12; c.beginPath(); c.moveTo(x, y); c.lineTo(...P(q.x, q.y, UP + 3.4)); c.stroke(); if (k.over > 0.5) { c.strokeStyle = shade('#dccfb2', day); c.beginPath(); c.moveTo(...P(q.x - 1.5, q.y)); c.lineTo(...P(q.x + 1.5, q.y)); c.stroke(); c.fillStyle = shade('#6f5a3f', day); c.beginPath(); c.arc(x, y, s * 0.13, 0, TAU); c.fill(); continue; } const a = q.sheet || 0, ux = Math.cos(a) * 1.5, uy = Math.sin(a) * 1.5, z1 = UP + 3.1, z0 = lerp(UP + 1.2, UP + 2.8, q.furled ?? 1); c.globalAlpha = fade * 0.95; quad([P(q.x - ux, q.y - uy, z1), P(q.x + ux, q.y + uy, z1), P(q.x + ux, q.y + uy, z0), P(q.x - ux, q.y - uy, z0)], shade('#dccfb2', day)); c.globalAlpha = 1; }
    if (q.kind === 'pole') { c.strokeStyle = shade('#d9c79c', day); c.lineWidth = Math.max(2, s * 0.05); const e = [Math.sign(q.x) * 0.3, 1.2]; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(...P(q.x + e[0] * 0.4, q.y + 0.4, UP + 1.4), ...P(q.x + e[0], q.y + e[1], UP + 1.5)); c.stroke(); }
  }
  { const q = D.near, f = q?.foot; if (f) { const [w, d] = [f[0] / 2 + 0.09, f[1] / 2 + 0.09]; c.strokeStyle = '#f2c46d'; c.lineWidth = 3; c.beginPath(); for (const [a, b] of [[-w, -d], [w, -d], [w, d], [-w, d]]) c.lineTo(...P(q.x + a, q.y + b)); c.closePath(); c.stroke(); } }
  for (const f of D.drift || []) { const [x, y] = P(f.x, f.y, -0.1 + 0.05 * Math.sin(v.clock * 1.6 + f.bob)); if (x > -40 && x < W + 40 && y > -40 && y < H + 40) v.item?.(f.kind, x, y, k.s * 0.8); }
  if (D.hook) { const [x0, y0] = D.person ? P(D.person.x, D.person.y, UP + 1) : [W / 2, H / 2], [x1, y1] = P(...D.hook.to, 0), q = Math.min(1, D.hook.t / 0.35); c.strokeStyle = '#d9c79c'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 30 * (1 - q), lerp(x0, x1, q), lerp(y0, y1, q)); c.stroke(); }
  if (now.rain) { c.strokeStyle = '#c9d6d655'; c.lineWidth = 1; for (let i = 0; i < 50; i++) { const a = (i * 97.3 + v.clock * 640) % (H + 40), b = (i * 61.7 + a * 0.16) % W; c.beginPath(); c.moveTo(b, a - 14); c.lineTo(b - 2.5, a); c.stroke(); } }
}
const SIZE = { chest: FOOT.box, crate: FOOT.pile, timber: [0.7, 0.3], barrel: [0.28, 0.28], hearth: FOOT.hearth, kiln: FOOT.kiln, still: FOOT.still, solar: FOOT.solar, rain: FOOT.rain, bedroll: FOOT.bedroll, mast: [0.12, 0.12], pole: FOOT.pole };
