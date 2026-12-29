// Bight's look: the same picture for lying still, sailing and diving, so one runs into the next.
// It reads the game and never changes it. Where a phone can't do this, the plain drawing takes over.
import { clamp, lerp, ramp, seeded } from '../util.js';
import { THINGS } from '../things.js';
import { FREE, HULL } from '../raft.js';
import { turn } from '../sea.js';
import { makeView as makePlain } from '../draw.js';
import { hour, INK } from './hours.js';
import { makeSheet, makeNoise, makeFar } from './paint.js';
import { makeGround, SIDE } from './ground.js';
import { makeGL } from './gl.js';
import { makeLand } from './land.js';
import { makeAshore } from './ashore.js';
import { makeClues } from './clues.js';
import { makeAngling } from './angling.js';
import { catches } from './fishes.js';

const WHITE = [255, 255, 255, 255], ROPE = [222, 192, 156, 255], DARK = [70, 52, 56, 255], GLOW = [0.62, 0.95, 0.60], FIRE = [1.0, 0.56, 0.22], byte = v => Math.max(0, Math.min(255, v * 255)) | 0;
/** Where in the colours of the day an hour of the clock falls. */
const DAY = [[5, 1.3], [6, 1.45], [6.001, 0], [12, 0.35], [15.5, 0.5], [17.2, 0.7], [18.5, 0.9], [19.6, 1.05], [28.2, 1.05], [29.5, 1.3], [30, 1.45]];
export const tone = h => { let i = 0; while (i < DAY.length - 2 && h > DAY[i + 1][0]) i++; const [a, x] = DAY[i], [b, y] = DAY[i + 1]; return lerp(x, y, ramp(h, a, b)); };
const HUES = { shoal: [0.62, 1.22, 1.06], island: [0.50, 1.04, 1.24], wreck: [1.22, 1.00, 0.66], town: [1.06, 0.80, 1.50] }, OPEN = [0.62, 0.98, 1.22];
// Some places have a colour of their own.
const OWN = { mussel: [0.50, 0.90, 1.34], flats: [1.02, 1.16, 0.82], reef: [1.24, 0.90, 1.06], rocky: [0.72, 0.92, 1.22], clay: [1.26, 0.92, 0.78], sandy: [0.86, 1.18, 0.98], fishing: [0.82, 1.12, 0.84], steamer: [1.34, 0.88, 0.62], workshop: [1.22, 0.94, 0.92], chapel: [0.86, 0.74, 1.62] }, SOIL = { green: 0, rocky: 0.1, clay: 0.2, sandy: 0.3 }, LAND = { rocky: 'isleRock', clay: 'isleClay', sandy: 'isleSand' };

export function makeView(newCanvas) {
  const v = makePlain(newCanvas), plain = { draw: v.draw, resize: v.resize }; let E = null, S = null, ground = null, lost = false, glass = null, slow = 0, res = 1;
  try {
    glass = newCanvas(4, 4); S = makeSheet(newCanvas); E = makeGL(glass, newCanvas, { sheet: S, noise: makeNoise(newCanvas), far: makeFar(newCanvas) });
    glass.addEventListener?.('webglcontextlost', e => { e.preventDefault(); lost = true; }); glass.addEventListener?.('webglcontextrestored', () => { S = makeSheet(newCanvas); E = makeGL(glass, newCanvas, { sheet: S, noise: makeNoise(newCanvas), far: makeFar(newCanvas) }); ground = E && makeGround(newCanvas, c => E.tex(c), t => E.free(t)); lost = !E; v.renew?.(); });
    if (!E) v.why = 'no WebGL here';
  } catch (e) { E = null; v.why = String(e?.message || e).slice(0, 300); if (globalThis.console && globalThis.WebGLRenderingContext) console.warn('The full look could not start:', e); }
  if (!E) return v;
  ground = makeGround(newCanvas, c => E.tex(c), t => E.free(t)); v.look = E; v.sheet = S;

  // ---------------------------------------------------------------- laying shapes down
  const X = x => (x - v.cam.x) * v.px + v.W / 2, Y = y => (y - v.cam.y) * v.px + v.H * v.anchor, m = [0, 0, 0, 0], P = new Float32Array(8);
  /** One painted shape about a point. o: a turn, sx sy stretch, haze, shine, far (on the horizon), al, col. */
  function put(name, x, y, o = {}) {
    const q = S.at[name]; if (!q) return; const a = o.a || 0, c = Math.cos(a), s = Math.sin(a), sx = o.sx ?? 1, sy = o.sy ?? 1, x0 = q.x * sx, x1 = (q.x + q.w) * sx, y0 = q.y * sy, y1 = (q.y + q.h) * sy; m[0] = byte(o.haze || 0); m[1] = byte(o.shine || 0); m[2] = byte((o.far || 0) / 2); const C = o.col || WHITE; let K = C; if (o.al !== undefined) K = [C[0], C[1], C[2], (C[3] ?? 255) * o.al];
    P[0] = x + x0 * c - y0 * s; P[1] = y + x0 * s + y0 * c; P[2] = x + x1 * c - y0 * s; P[3] = y + x1 * s + y0 * c; P[4] = x + x0 * c - y1 * s; P[5] = y + x0 * s + y1 * c; P[6] = x + x1 * c - y1 * s; P[7] = y + x1 * s + y1 * c;
    E.use('spr', q.tex || E.T.sheet); const big = y > 0.5 || y1 > 0.5 ? Math.max((x1 - x0) * (sx < 0 ? -1 : 1), y1 - y0) : 0; if (big > 2.6 && !o.far) E.quads(P, q.u0, q.v0, q.u1, q.v1, m, K, Math.min(6, Math.ceil(Math.abs(x1 - x0) / 2)), Math.min(6, Math.ceil(Math.abs(y1 - y0) / 1.5))); else E.quad(P, q.u0, q.v0, q.u1, q.v1, m, K);
    if (S.at[name + '*'] && !o.dull) { const h = S.at[name + '*']; m[1] = 255; E.quad(P, h.u0, h.v0, h.u1, h.v1, m, [255, 255, 255, 255 * (o.al ?? 1) * (o.hot ?? 0.92)]); }
  }
  /** Another sheet of shapes, painted when it is first needed. */
  function more(shapes, size, thick) { const s = makeSheet(newCanvas, shapes, size, thick), tex = E.tex(s.canvas, E.gl.CLAMP_TO_EDGE, true); for (const k in s.at) S.at[k] = Object.assign(s.at[k], { tex }); return s; }
  /** A shape cut into a net and bent: at(u, v) says where each knot goes. */
  function bend(name, nu, nv, at, o = {}) { const q = S.at[name]; m[0] = byte(o.haze || 0); m[1] = 0; m[2] = 0; E.use('spr', q.tex || E.T.sheet); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv; P.set([...at(u0, v0), ...at(u1, v0), ...at(u0, v1), ...at(u1, v1)]); const k = o.shade ? o.shade((u0 + u1) / 2, (v0 + v1) / 2) : 1; E.quad(P, lerp(q.u0, q.u1, u0), lerp(q.v0, q.v1, v0), lerp(q.u0, q.u1, u1), lerp(q.v0, q.v1, v1), m, [255 * k, 255 * k, 255 * k, 255 * (o.al ?? 1)]); } }
  const W0 = S.at.white, wu = (W0.u0 + W0.u1) / 2, wv = (W0.v0 + W0.v1) / 2;
  /** A line through points, w metres thick, thinning towards `tip`. */
  function rope(pts, w, col = ROPE, o = {}) { m[0] = byte(o.haze || 0); m[1] = byte(o.shine || 0); m[2] = byte((o.far || 0) / 2); E.use('spr', E.T.sheet); let L = null; const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = lerp(w, w * (o.tip ?? 1), i / (n - 1)) / 2, x = -(b[1] - a[1]) / l * k, y = (b[0] - a[0]) / l * k, Q = [pts[i][0] + x, pts[i][1] + y, pts[i][0] - x, pts[i][1] - y]; if (L) { P.set([L[0], L[1], L[2], L[3], Q[0], Q[1], Q[2], Q[3]]); E.quad(P, wu, wv, wu, wv, m, col); } L = Q; } }
  const curve = (a, b, c, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = 1 - t; return [q * q * a[0] + 2 * q * t * b[0] + t * t * c[0], q * q * a[1] + 2 * q * t * b[1] + t * t * c[1]]; });
  const block = (x, y, w, h, col, o = {}) => { m[0] = byte(o.haze || 0); m[1] = byte(o.shine ?? 1); m[2] = 0; E.use('spr', E.T.sheet); P.set([x, y, x + w, y, x, y + h, x + w, y + h]); E.quad(P, wu, wv, wu, wv, m, col); };
  /** Light, laid into the small picture of light. r is how far it reaches. */
  const lamps = []; const shine = (x, y, r, c, k = 1) => lamps.push([x, y, r, c, k]);
  function layLamps() { E.use('lite'); m[0] = m[1] = m[2] = 0; for (const [x, y, r, c, k] of lamps) { P.set([x - r, y - r, x + r, y - r, x - r, y + r, x + r, y + r]); E.quad(P, -1, -1, 1, 1, m, [byte(c[0] * k / 2), byte(c[1] * k / 2), byte(c[2] * k / 2), 255]); } lamps.length = 0; }
  const bloom = (x, y, r, col, al) => put('soft', x, y, { sx: r / 0.4, sy: r / 0.4, col, al, shine: 1 });

  const plainItem = v.kit.item;
  /** One thing from the game, about its middle. Kinds this look has no shape for are drawn plainly, once. */
  function item(kind, x, y, a = 0, s = 1, o = {}) {
    const k = THINGS[kind]; if (!S.at[kind]) { if (!S.add('plain ' + kind, k.w * 1.2, k.h * 1.5, c => { use0(c); plainItem(kind, 0, 0, 1); })) return; E.gl.activeTexture(E.gl.TEXTURE0); E.gl.deleteTexture(E.T.sheet); E.T.sheet = E.tex(S.canvas, E.gl.CLAMP_TO_EDGE, true); S.at[kind] = S.at['plain ' + kind]; }
    put(o.open && kind === 'box' ? 'boxOpen' : kind, x, y, { a, sx: s, sy: Math.abs(s), ...o });
    if (kind === 'hearth') { const f = 0.9 + 0.14 * Math.sin(v.clock * 11) + 0.06 * Math.sin(v.clock * 17); put('fire', x - Math.sin(a) * -0.16, y - 0.16 * Math.cos(a), { a, sx: 0.95, sy: f }); shine(x, y - 0.5, 4.6 * f, FIRE, 0.85); }
  }
  // The same painted shapes, for the glass: buttons, panels, what is carried in the hand. s is px to the metre.
  let glassy = null; const use0 = v.kit.use; v.kit.use = ctx => { glassy = ctx; use0(ctx); };
  v.kit.item = (kind, x, y, s, a = 0) => { const q = S.at[kind]; if (!q || !E) return plainItem(kind, x, y, s, a); const n = S.canvas.width; glassy.save(); glassy.translate(x, y); if (a) glassy.rotate(a); glassy.drawImage(S.canvas, q.u0 * n, q.v0 * n, (q.u1 - q.u0) * n, (q.v1 - q.v0) * n, q.x * s, q.y * s, q.w * s, q.h * s); glassy.restore(); };
  const wave = v.kit.wave; let t = 0, night = 0, H = null, swell = 0.08, run = 0;

  // ---------------------------------------------------------------- the raft, whatever its size
  function raft(g, low, tilt, berth = 0) {
    const r = g.raft.side?.() || g.raft, w = r.width, c = Math.cos(tilt), s = Math.sin(tilt), oy = -FREE + low, at = (x, y) => [berth + x * c - y * s, oy + x * s + y * c], T = (n, x, y, o = {}) => { const [a, b] = at(x, y); put(n, a, b, { ...o, a: tilt + (o.a || 0) }); }, dive = g.phase === 'dive', sail = g.phase === 'sail', logs = Math.max(4, Math.round(w / 0.8)), step = w / logs;
    if (w > 7.2) T('shelter', w / 2 - 1.75, -0.02, { sx: 1.05, sy: 1.05 });
    for (const a of r.under) { const [x, y] = at(a.x, HULL + 0.02 + a.y + a.h / 2); item(a.kind, x, y, tilt); }
    // Mast, then the sail in front of it, then the deck in front of both.
    const under = sail && g.sail.pull, full = under ? g.sail.pull.set * Math.min(1, g.sail.pull.power * 1.6) : 0.12, trim = (sail ? g.sail.trim : g.trim || 0) * 1.15, cx = Math.cos(trim), flap = sail ? (1 - full) * 0.1 : 0.015, side = Math.sin(trim) * full * 0.5;
    const rig = (mx, z) => { const dy = Math.sin(trim) * 0.34, half = 1.5, top = -3.42, foot = sail ? -1.18 : lerp(-2.95, -2.3, dive ? 0 : 1); T('mast', mx, 0, { sx: 0.92 * z, sy: 0.92 * z });
      bend('sheet', 6, 4, (u, q) => { const e = u * 2 - 1, x = e * half * cx * (1 - 0.05 * q) + side * Math.sin(q * 3.1) * (1 - e * e * 0.4) + flap * Math.sin(t * 13 + q * 4 + e * 2 + mx) * q, y = lerp(top, foot, q) + dy * e + full * 0.22 * q * q * (1 - e * e); return at(mx + x * z, y * z); }, { shade: (u, q) => 0.80 + 0.24 * full * Math.sin(q * 3.14) + 0.12 * Math.cos((u - 0.42) * 3) - (sail ? 0 : 0.10) });
      T('yard', mx, top * z, { a: Math.atan2(dy, half * cx), sx: cx * z, sy: z }); };
    if (g.own('sail2')) rig(-w * 0.3, 0.74); rig(0, 1);
    // The streamer: which way the wind goes, seen from where you look.
    { const wd = g.wind(), rel = turn(wd.to - g.look) * Math.PI / 180, sx = Math.sin(rel), sy = -Math.cos(rel) * 0.5, pts = []; for (let i = 0; i <= 10; i++) { const q = i / 10 * 1.45, wob = Math.sin(t * 8 - i * 0.75) * 0.055 * i / 4; pts.push(at(0.06 + sx * q + wob * sy, -3.66 + sy * q + wob * (Math.abs(sx) + 0.3))); } rope(pts, 0.15, [226, 66, 58, 255], { tip: 0.35, shine: 0.25 }); }
    for (let i = 0; i < logs; i++) T('log' + (i * 7 + 1) % 3, -w / 2 + (i + 0.5) * step, 0.02, { sx: step / 0.8, a: 0 });
    for (let i = 0; i < logs; i++) T('board' + (i * 5) % 3, -w / 2 + (i + 0.5) * step, 0, { sx: step / 0.8 }); for (let i = 1; i < logs; i += 2) T('strap', -w / 2 + i * step, 0.02); T('deckEnd', w / 2 - 0.03, 0.01); T('deckEnd', -w / 2 + 0.03, 0.01, { sx: -1 });
    if (g.own('outrigger')) { rope([at(-w * 0.34, 0.5), at(0, 0.56), at(w * 0.34, 0.5)], 0.34, [128, 92, 78, 255], { tip: 0.8 }); rope([at(-w * 0.34, 0.42), at(0, 0.48), at(w * 0.34, 0.42)], 0.09, [196, 150, 116, 255]); for (const q of [-0.22, 0.22]) rope([at(w * q, 0), at(w * q, 0.6)], 0.13, [150, 108, 86, 255]); }
    // A lamp at the bow. It is lit when the day goes.
    T('pole', w / 2 - 0.35, 0, { sx: -0.62, sy: 0.62 }); { const [x, y] = at(w / 2 + 0.41, -0.74), sw = Math.sin(t * 1.3) * 0.09, lit = clamp(night * 1.6 + ramp(g.hour, 17, 18.6), 0, 1); put('lamp', x, y, { a: sw, sx: 0.8, sy: 0.8, dull: lit < 0.05, hot: lit }); if (lit > 0.05) { const f = 0.94 + 0.06 * Math.sin(t * 7); bloom(x, y + 0.3, 1.1, [255, 170, 80, 255], 0.30 * lit); shine(x, y + 0.3, 4.4 * f, FIRE, 0.95 * lit); } }
    for (const a of r.deck) { const h0 = THINGS[a.kind].h, n = a.n || 1, some = Math.min(n, 4); for (let i = 0; i < some; i++) { const [x, y] = at(a.x + (some > 1 ? (i % 2 ? 0.06 : -0.06) : 0), -(a.y + h0 / 2 + (a.h - h0) * (some > 1 ? i / (some - 1) : 0))); item(a.kind, x, y, tilt, 1, { open: a.open }); } }
    if (!dive && !berth) { const [x, y] = at(r.body, 0.03); put('person', x, y, { a: tilt * 0.3 + Math.sin(t * 0.9) * 0.012, sx: (r.body < -0.2 || !sail ? 1 : -1) * 0.86, sy: 0.86 + Math.sin(t * 1.7) * 0.008 }); }
    return at;
  }

  // ---------------------------------------------------------------- the horizon, and what can be read on it
  const rs = seeded(11), stars = Array.from({ length: 170 }, () => [rs.range(0, 360), Math.pow(rs.next(), 0.8), rs.range(0.5, 1.5)]), DIPPER = [[-34, 0.46], [-27, 0.52], [-21, 0.5], [-15, 0.45], [-13, 0.34], [-4, 0.31], [-3, 0.42]];
  function horizon(g, sun, moon) {
    const q = v.sea, W = v.W, y = q.level(), h = g.hour, mt = 1 / v.px, rng = v.H * (v.tall ? 0.26 : 0.32), M = (x, yy) => [(x - W / 2) * mt + v.cam.x, (yy - v.H * v.anchor) * mt + v.cam.y], ppd = q.perDegree(), rain = g.rain > 0.4, signs = g.signs();
    if (night > 0.05 && !rain) {
      const star = (x, yy, r, al, c = [226, 240, 232, 255]) => { const [a, b] = M(x, yy); put('dot', a, b, { sx: r * mt / 0.12, sy: r * mt / 0.12, col: c, al, shine: 1, far: 1 }); };
      for (const [b, a, z] of stars) { const x = q.at(b, g); if (x > -5 && x < W + 5) star(x, y - 14 - a * (y - 10), z, night * (0.35 + 0.3 * z) * (0.8 + 0.2 * Math.sin(t * 2 + b))); }
      for (const [b, a] of DIPPER) { const x = q.at(b, g); if (Math.abs(x - W / 2) < W) star(x, y - a * rng * 1.9, 2.1, night * 0.95); }
      const nx = q.at(0, g), ny = y - rng * 0.62; if (nx > -20 && nx < W + 20) { const [a, b] = M(nx, ny); bloom(a, b, 15 * mt, [190, 226, 210, 255], 0.5 * night); star(nx, ny, 3, night, [255, 255, 240, 255]); const k = 10 * mt; rope([[a - k, b], [a, b], [a + k, b]], 1.2 * mt, [236, 246, 232, 200 * night], { shine: 1 }); rope([[a, b - k], [a, b], [a, b + k]], 1.2 * mt, [236, 246, 232, 200 * night], { shine: 1 }); }
    }
    if (moon) { const [a, b] = M(moon.x, moon.y); put('dot', a, b, { sx: 11 * mt / 0.12, sy: 11 * mt / 0.12, col: [236, 238, 222, 255], shine: 1, far: 1, al: 0.96 }); put('dot', a + 5 * mt, b - 3 * mt, { sx: 9.6 * mt / 0.12, sy: 9.6 * mt / 0.12, col: [...H.top.map(k => Math.min(255, k * 255 * 1.25)), 255], shine: 1, far: 1 }); }
    if (sun) { const [a, b] = M(sun.x, sun.y); put('dot', a, b, { sx: 19 * mt / 0.12, sy: 19 * mt / 0.12, col: [...H.sun.map(k => Math.min(255, k * 268)), 255], shine: 1, far: 1 }); }
    for (const s of signs) if (s.kind === 'cloud') { const x = q.at(s.bearing, g), size = s.true ? 30 + 40 * s.near : 28 + 32 * s.near; if (x < -160 || x > W + 160) continue; s.sx = x; s.sy = y - (s.true ? 20 + 26 * s.near : 30 + 14 * s.near); const [a, b] = M(x, s.sy + size * 0.25), k = size * mt / 1.5; put(s.true || s.heap ? 'heap' : 'flat', a, b, { sx: k * (s.bearing % 2 > 1 ? 1 : -1), sy: k, haze: 0.30, far: 2, al: rain ? 0.4 : lerp(0.95, 0.6, night) }); }
    // A squall: dark and low, with rain under it.
    for (const s of signs) if (s.kind === 'squall') { const x = q.at(s.bearing, g), z = 26 + 74 * s.near; if (x < -170 || x > W + 170) continue; s.sx = x; s.sy = y - z * 0.6; const [a, b] = M(x, y), k = z * mt, dark = [58, 62, 82, 255], sf = S.at.soft; m[0] = byte(0.12); m[1] = 0; m[2] = 255; E.use('spr', E.T.sheet); for (let i = 0; i < 5; i++) { const u = (i - 2) * 0.30 * k; P.set([a + u - k * 0.34, b - k * 0.75, a + u + k * 0.34, b - k * 0.75, a + u - k * 0.52, b, a + u + k * 0.16, b]); E.quad(P, sf.u0, (sf.v0 + sf.v1) / 2, sf.u1, sf.v1, m, [58, 62, 82, 190]); } for (const [u, w, h2] of [[0, 1.25, 0.62], [-0.3, 0.95, 0.80], [0.28, 0.9, 0.74]]) put('flat', a + u * k, b - h2 * k + k * 0.16, { sx: k * w / 1.3, sy: k * w / 1.5, col: dark, far: 1, haze: 0.10, al: 0.96 }); }
    // The sea hides the feet of everything beyond it.
    const signsOn = []; for (const s of signs) {
      const x = q.at(s.bearing, g); if (s.kind === 'cloud' || s.kind === 'squall' || x < -240 || x > W + 240) continue; s.sx = x; s.sy = y; const [a, b] = M(x, y), mark = signsOf.far(s, a, b, mt, t, night); if (mark != null) { s.sy = y + mark; s.told = true; }
      if (s.kind === 'pale' || s.kind === 'glow') { const gl = s.kind === 'glow', w = (gl ? 11 : 14) * ppd * (0.35 + s.near) * mt, hh = (6 + 20 * s.near) * mt, al = gl ? (0.42 + 0.5 * s.near) * (0.8 + 0.2 * Math.sin(t * 1.7 + s.bearing)) : 0.4 + 0.5 * s.near, k = S.at.soft; m[0] = 0; m[1] = 255; m[2] = 128; E.use('spr', E.T.sheet); P.set([a - w, b, a + w, b, a - w, b + hh, a + w, b + hh]); E.quad(P, k.u0, (k.v0 + k.v1) / 2, k.u1, k.v1, m, gl ? [140, 255, 190, 255 * al] : [176, 240, 214, 255 * al]); if (gl) { P.set([a - w * 0.8, b - hh * 0.9, a + w * 0.8, b - hh * 0.9, a - w * 0.8, b, a + w * 0.8, b]); E.quad(P, k.u0, k.v0, k.u1, (k.v0 + k.v1) / 2, m, [140, 255, 190, 110 * al]); } s.sy = y + 6; }
      if (s.kind === 'land' && !(v.foot && s.place === g.place)) { const size = clamp(74 / Math.max(0.55, s.far), 16, v.tall ? 120 : 110); island(s.place, a, b + 2 * mt, size * mt / 1.95, 0.72 - 0.42 * s.near); s.sy = y - size * 0.3; }
      if (s.kind === 'surf') { const w = 26 * (0.5 + s.near) * mt; put('crest', a, b + 2 * mt, { sx: w / 0.48, sy: 1.2 * mt / 0.02 / 2, al: 0.3 + 0.45 * Math.max(0, Math.sin(t * 1.3)), far: 1, shine: 0.5 }); }
      if (s.kind === 'birds') { const way = s.place.seed % 2 ? 1 : -1, p = (t * 0.085 + s.place.seed * 0.37) % 1, u = s.way === 'from' ? p : 1 - p, bx = q.at(s.bearing + way * u * 58, g), by = y - 12 - u * rng * 0.5, z = 2.4 + 6 * u, al = Math.min(1, u * 9, (1 - u) * 9); for (let i = 0; i < 5; i++) { const [px, py] = M(bx + (i - 2) * z * 2.6, by + Math.abs(i - 2) * z * 0.8); put('bird', px, py, { sx: z * mt / 0.3, sy: z * mt / 0.3 * (0.7 + 0.6 * Math.sin(t * 9 + i)), al, far: 1, haze: 0.1, col: h > 16.5 || h < 8 ? [96, 78, 92, 255] : [104, 112, 116, 255] }); } s.sx = bx; s.sy = by; }
    }
    if (g.place?.kind === 'island' && (g.phase === 'deck' || g.phase === 'dive')) { const z = Math.min(W * 0.3, 190, v.H * 0.37) * mt / 1.95, [a, b] = M(W / 2, y + 15); put('soft', a, b + 1 * mt, { sx: z * 9.5, sy: 0.26 * z, col: [232, 206, 156, 255], al: 0.8, far: 1, haze: 0.3 }); island(g.place, a, b, z, 0.34); }
    const wet = g.phase === 'sail' && g.squall ? g.squall() : 0; if (wet > 0) for (let i = 0; i < 80; i++) { const a = (i * 97.3 + t * 900) % (Y(0) + 40), b = (i * 61.7 + a * 0.4) % W; rope([M(b + 8, a - 20), M(b, a)], 1.2 * mt, [206, 222, 226, 40 + 90 * Math.min(1, wet * 2)], { shine: 1 }); }
    if (rain) for (let i = 0; i < 46; i++) { const a = (i * 97.3 + t * 640) % (Y(0) + 40), b = (i * 61.7 + a * 0.16) % W, p = M(b, a - 16), r = M(b - 2.6, a); rope([p, r], 1 * mt, [206, 222, 222, 80], { shine: 1 }); }
    v.sea.signs = signs.filter(s => s.sx > -10 && s.sx < W + 10);
  }
  /** Land, standing in its own reflection, with the sea breaking along its foot. */
  const island = (p, x, y, k, haze) => {
    const f = p.seed % 4 < 2 ? 1 : -1, n = LAND[p.trait] || (p.seed % 3 ? 'island' : 'isle'), near = clamp((k * v.px - 12) / 50, 0, 1); if (near > 0.05) put(n, x, y + 0.05 * k, { sx: k * f, sy: -k * 0.42, haze: Math.min(1, haze + 0.15), far: 1, al: 0.24 * near, col: [120, 134, 150, 255] });
    put(n, x, y, { sx: k * f, sy: k, haze, far: 1 }); if (near > 0.05) for (let i = 0; i < 7; i++) { const u = (i - 3) * 0.92, s = 0.5 + 0.5 * Math.sin(t * 0.9 + i * 1.9); put('crest', x + (u + 0.08 * Math.sin(t * 0.5 + i)) * k, y + (0.07 + 0.05 * s) * k, { sx: k * (0.7 + 0.35 * s), sy: k * 0.5, al: (0.25 + 0.5 * s) * near, far: 1, shine: 0.35 }); }
  };

  // ---------------------------------------------------------------- under water
  const seen = (x, y, q = 2) => x > v.x0 - q && x < v.x1 + q && y > v.y0 - q && y < v.y1 + q;
  function below(g, dt) {
    const d = g.dive, site = g.site, px = 1 / v.px;
    for (const h of site.hunters) if (h.y < v.y1 + 3 && h.mood < 0.05 && seen(h.x, h.y)) hunter(h, 0.35);
    site.built.forEach((b, i) => { if (!seen(b.x, b.y - 3, 9)) return; const f = b.flip, T = site.trait; if (b.kind === 'ship') { put('shipBack', b.x, b.y, { sx: f, haze: 0.36 }); if (T === 'steamer') put('funnel', b.x - 0.6 * f, b.y - 4.3, { sx: f * 0.9, sy: 0.9, haze: 0.24 }); else put('shipMast', b.x - 2.5 * f, b.y - 4.3, { sx: f, haze: 0.26 }); if (T === 'fishing') put('nets', b.x - 1.2 * f, b.y - 4.4, { sx: f, haze: 0.2 }); }
      else { if (T === 'workshop' && !i) put('chimneyTall', b.x + 2.1 * f, b.y - 4.6, { sx: f, haze: 0.3 }); put('houseBack', b.x, b.y, { sx: f, haze: 0.3 }); if (T === 'chapel' && !i) put('belfry', b.x + 0.1, b.y - 5.4, { sx: f * 1.05, sy: 1.05, haze: 0.16, a: Math.sin(t * 0.4) * 0.004 }); else if (T !== 'workshop') put('stackPot', b.x - 2.2 * f, b.y - 6.6, { sx: f, haze: 0.14 }); put('houseRoof', b.x, b.y - 5.5, { sx: f, haze: 0.12 }); } });
    for (const f of site.fry) for (const q of f.all) { const x = f.x + q[0] + q[2], y = f.y + q[1] + q[3]; if (seen(x, y)) put('fry', x, y + Math.sin(t * 5 + q[0] * 9) * 0.02, { sx: f.way * 0.8, sy: 0.8, haze: 0.22 }); }
    const foot = site.ground(0), knot = d.onLine ? 1.25 : 1; if (v.x0 < 0.5 && v.x1 > -0.5) { rope([[0, 0.2], [0, foot * 0.5], [0, foot + 0.1]], 0.055 * knot, d.onLine ? [255, 232, 188, 255] : ROPE, { shine: d.onLine ? 0.42 : 0.16 }); for (let k = 5; k < foot; k += 5) for (const o of k % 10 ? [0] : [-0.14, 0.14]) put('dot', 0, k + o, { sx: 1.05 * knot, sy: 0.9 * knot, col: k % 10 ? ROPE : [226, 74, 62, 255], shine: 0.3 }); }
    if (ground.site !== site) ground.start(site);
    for (const w of site.weed) if (seen(w.x, w.y, 4)) { const k = w.tall / 1.96, i = (w.lean * 7 | 0) % 3, q = S.at['weed' + i], sway = Math.sin(t * 0.8 + w.lean) * 0.34 + (site.flow && w.y - w.tall < site.flow.bottom && w.y > site.flow.top ? site.flow.speed * 0.8 : 0); bend('weed' + i, 1, 4, (u, r) => { const up = 1 - r; return [w.x + (q.x + u * q.w) * Math.min(1.1, 0.5 + k * 0.5) + sway * up * up + Math.sin(t * 1.5 + w.lean + up * 4) * 0.06 * up, w.y + 0.08 + (q.y + r * q.h) * k]; }, { haze: 0.10 }); }
    const made = ground.pieces(v.x0, v.y0, v.x1, v.y1 + 0.1, v.fresh ? 40 : 2); for (const [x, y, p] of made) if (p.black) block(x, y, SIDE, SIDE, [12, 14, 22, 255], { shine: 0 }); else { m[0] = m[1] = m[2] = 0; E.use('spr', p.tex); P.set([x, y, x + SIDE, y, x, y + SIDE, x + SIDE, y + SIDE]); E.quads(P, 0, 0, 1, 1, m, WHITE, 2, 5); } if (made.length) v.fresh = false;
    if (!((v.beat = (v.beat || 0) + 1) % 4)) ground.ahead(v.x0 - 7, Math.max(0, v.y0), v.x1 + 7, v.y1 + 7, d.x + d.vx * 2, d.y + d.vy * 2);
    for (const it of site.things) if (seen(it.x, it.y)) item(it.kind, it.x, it.y, it.loose ? Math.sin(t * 1.3 + it.id) * 0.2 : 0);
    if (d.bell && seen(d.bell.x, d.bell.y)) { const b = d.bell, full = b.air === Infinity ? 1 : clamp(b.air / b.full, 0, 1), a = Math.sin(t * 0.7) * 0.03; rope([[b.x, 0.2], [b.x, b.y - 0.6]], 0.05, ROPE, { shine: 0.15 }); put('bell', b.x, b.y, { a, sx: 1.05, sy: 1.05 }); if (full > 0.01) { block(b.x - 0.42, b.y - 0.40, 0.84, 0.84 * full, [168, 236, 240, 150], { shine: 0.9 }); bloom(b.x, b.y, 1.2, [168, 236, 240, 255], 0.3); shine(b.x, b.y, 2.8, [0.6, 0.86, 0.9], 0.8); } }
    for (const it of site.fish) if (seen(it.x, it.y)) put('fish', it.x, it.y, { sx: it.vx < 0 ? -1 : 1, a: clamp((it.vy || 0) * 0.3, -0.5, 0.5) + Math.sin(t * 6 + it.id) * 0.05, hot: 0.7 });
    for (const q of site.glows) if (!q.taken && seen(q.x, q.y)) { const p = 0.86 + 0.14 * Math.sin(t * 1.9 + q.beat); if (q.grows) put('growth', q.x, q.y, { a: Math.sin(t * 0.7 + q.beat) * 0.05 }); else put('colony', q.x + Math.sin(t * 0.5 + q.beat) * 0.12, q.y + Math.sin(t * 0.8 + q.beat) * 0.1, { a: Math.sin(t * 0.4 + q.beat) * 0.5, sx: 1.15, sy: 1 + 0.35 * Math.sin(t * 1.3 + q.beat) }); bloom(q.x, q.y - 0.1, 1.25 * p, [150, 245, 160, 255], 0.26); shine(q.x, q.y, 2.3 * p, GLOW, 0.95); }
    for (const j of site.jellies) if (seen(j.x, j.y)) { const p = Math.sin(j.beat * 1.6); bend('sting', 1, 4, (u, r) => { const q = S.at.sting; return [j.x + (q.x + u * q.w) * (1 - r * 0.25) + Math.sin(t * 1.6 + r * 5 + j.beat) * 0.12 * r, j.y - 0.05 + (q.y + r * q.h) * (0.95 - p * 0.12)]; }, { al: 0.8 }); put('jelly', j.x, j.y, { sx: 1 + p * 0.10, sy: 1 - p * 0.13, col: j.sting ? [255, 235, 240, 255] : WHITE, shine: j.sting ? 0.6 : 0.22, al: 0.94 }); bloom(j.x, j.y - 0.2, 1.1, [240, 130, 160, 255], 0.16); shine(j.x, j.y, 2.0, [0.85, 0.36, 0.52], j.sting ? 1.4 : 0.62); }
    for (const h of site.hunters) if (h.mood >= 0.05 && seen(h.x, h.y)) hunter(h, 0.06);
    diver(g, dt);
  }
  /** What you can make out from the deck: the bed you are anchored over, and what moves above it. */
  function under(g) {
    const s = g.site; if (ground.site !== s) { ground.start(s); v.fresh = true; } if (s.ground(v.cam.x) - 4 > v.y1) { if (!((v.beat = (v.beat || 0) + 1) % 8)) ground.ahead(-22, 0, 22, Math.min(s.deep + 6, 46), 0, 8); return; }
    for (const w of s.weed) if (seen(w.x, w.y, 4)) { const k = w.tall / 1.96, i = (w.lean * 7 | 0) % 3, q = S.at['weed' + i], sway = Math.sin(t * 0.8 + w.lean) * 0.34; bend('weed' + i, 1, 4, (u, r) => { const e = 1 - r; return [w.x + (q.x + u * q.w) * Math.min(1.1, 0.5 + k * 0.5) + sway * e * e, w.y + 0.08 + (q.y + r * q.h) * k]; }, { haze: 0.2 }); }
    for (const [x, y, p] of ground.pieces(v.x0, 0, v.x1, v.y1 + 0.1, v.fresh ? 40 : 1)) if (p.black) block(x, y, SIDE, SIDE, [12, 14, 22, 255], { shine: 0 }); else { m[0] = byte(0.14); m[1] = m[2] = 0; E.use('spr', p.tex); P.set([x, y, x + SIDE, y, x, y + SIDE, x + SIDE, y + SIDE]); E.quads(P, 0, 0, 1, 1, m, WHITE, 2, 5); } v.fresh = false;
    if (!((v.beat = (v.beat || 0) + 1) % 8)) ground.ahead(-22, 0, 22, Math.min(s.deep + 6, 46), 0, 8);   // ready before you dive
    for (const it of s.fish) if (seen(it.x, it.y)) put('fish', it.x + Math.sin(t * 0.3 + it.id) * 0.8, it.y, { sx: Math.cos(t * 0.3 + it.id) < 0 ? -1 : 1, haze: 0.3, hot: 0.4 });
  }
  function hunter(h, haze) {
    const a = Math.atan2(h.vy, h.vx), f = Math.cos(a) < 0 ? -1 : 1, c = Math.cos(a), s = Math.sin(a), k = 1.02, at = (x, y) => [h.x + (x * c - y * f * s) * k, h.y + (x * s + y * f * c) * k], w = Math.sin(t * (4 + 4 * h.mood)) * 0.16, hot = clamp(h.mood / 0.7, 0, 1), [bx, by] = at(-0.95, 0);
    put('tail', bx, by, { a: a + w * f, sx: k * 0.9, sy: f * k * 0.9, haze }); put('hunter', h.x, h.y, { a, sx: k, sy: f * k, haze }); const [ex, ey] = at(1.18, -0.22), e = 0.7 + 0.5 * hot; put('eye', ex, ey, { a, sx: e, sy: f * e, col: hot > 0.95 ? [255, 120, 90, 255] : WHITE, dull: hot > 0.95, shine: 1, al: 0.45 + 0.55 * hot }); if (hot > 0.3) bloom(ex, ey, 0.5, hot > 0.95 ? [255, 90, 60, 255] : [255, 220, 130, 255], 0.35 * hot);
  }
  /** You under water: smaller than on deck, with your breath glowing in your chest. */
  function diver(g, dt) {
    const d = g.dive, speed = Math.hypot(d.vx, d.vy), going = Math.min(1, speed / 1.2), want = speed > 0.35 ? Math.atan2(d.vx, -d.vy) : 0, K = 0.72; let tn = want - (v.lie || 0); tn = Math.atan2(Math.sin(tn), Math.cos(tn)); v.lie = (v.lie || 0) + tn * Math.min(1, dt * 8); v.kick += dt * (2 + speed * 5);
    const a = v.lie + Math.PI / 2, right = Math.abs(Math.sin(v.lie)) > 0.2 ? Math.sin(v.lie) > 0 : d.face > 0, sy = right ? -K : K, c = Math.cos(a), s = Math.sin(a), at = (x, y) => [d.x + x * c * K - y * s * sy, d.y + x * s * K + y * c * sy], k = Math.sin(v.kick) * 0.30 * (0.35 + going), [lx, ly] = at(0.62, 0.0), [cx, cy] = at(-0.04, 0), [jx, jy] = at(0.5, 0.2), air = d.air / d.breath;
    if (d.stone) { const h = d.stone; rope(curve([d.x, d.y + 0.05], [(d.x + h.x) / 2 + 0.1, (d.y + h.y) / 2], [h.x, h.y - 0.25], 6), 0.045, ROPE, { shine: 0.15 }); item('rock', h.x, h.y, Math.sin(t * 1.1) * 0.12); } { const n = d.held.length, r = 0.62 + 0.09 * Math.min(7, n), [bx, by] = at(0.06, -0.42); put('sack', bx, by, { a: Math.sin(t * 1.7) * 0.08 - d.vx * 0.13, sx: r * (n ? 1 : 0.55), sy: r }); }
    put('leg', lx, ly, { a: a + k, sx: K, sy }); put('diver', d.x, d.y, { a, sx: K, sy }); put('leg', lx, ly, { a: a - k + 0.08, sx: K, sy });
    const jr = 0.55 + 0.25 * d.stir + 0.04 * Math.min(6, d.jar); put('jar', jx, jy + 0.34, { a: Math.sin(t * 1.4) * 0.14 - d.vx * 0.1, sx: jr, sy: jr }); bloom(jx, jy + 0.55, 0.5 + 0.9 * d.stir, [244, 250, 170, 255], 0.10 + 0.18 * d.stir);
    const bc = air > 0.35 ? [168, 236, 240, 255] : air > 0.18 ? [255, 206, 120, 255] : [255, 92, 70, 255], pulse = air < 0.35 ? 0.75 + 0.25 * Math.sin(t * lerp(14, 6, air / 0.35)) : 1; bloom(cx, cy, 0.12 + 0.20 * Math.sqrt(air), bc, 0.8 * pulse); put('dot', cx, cy, { sx: 0.18 + 0.42 * Math.sqrt(air), sy: 0.18 + 0.42 * Math.sqrt(air), col: bc, shine: 1, al: 0.9 });
    v.puff -= dt * (0.6 + speed * 0.4); if (v.puff < 0 && d.y > 1) { v.puff = lerp(1.5, 0.35, air); const [bx, by] = at(-0.95, -0.1); v.bubbles.push([bx, by, 0.05 + 0.08 * air]); } v.bubbles = v.bubbles.filter(b => (b[1] -= dt * 2.6) > 0.1 && b[1] > v.y0 - 1); for (const b of v.bubbles) put('dot', b[0] + Math.sin(b[1] * 3) * 0.12, b[1], { sx: b[2] / 0.12, sy: b[2] / 0.12, col: [205, 240, 236, 255], al: 0.55, shine: 0.35 });
    const beat = v.fear > 0.05 ? 1 + 0.05 * v.fear * Math.sin(t * lerp(6, 14, v.fear)) : 1; shine(d.x, d.y, d.light() * 1.42 * beat, [1.0, 0.93, 0.70], 0.92);
  }
  function flecks(g, dt, dive) {
    const w = v.x1 - v.x0, h = v.y1 - v.y0, fl = dive && g.site.flow; for (const f of v.flecks) { const wy = (f[1] * 31 + t * 0.08) % 31, y = v.y0 + ((wy - v.y0) % h + h) % h; if (y < 0.4) continue; const push = fl && y > fl.top && y < fl.bottom ? fl.speed * Math.sin(Math.PI * (y - fl.top) / (fl.bottom - fl.top)) : 0; f[0] += push * dt / 41; const x = v.x0 + ((f[0] * 41 - v.x0) % w + w) % w, r = 0.012 + 0.022 * f[2]; put('dot', x, y, { sx: r / 0.12 + Math.abs(push) * 1.6, sy: r / 0.12, col: [226, 236, 204, 255], al: 0.75 * f[2], shine: 0.10 }); }
  }

  // ---------------------------------------------------------------- from above
  const signsOf = makeClues({ put, bloom, shine, rope });
  const WX = 14, WY = 28, winds = new Uint8Array(WX * WY * 4), wakeAt = []; let topT = 0, windAge = 0, windBox = [0, 0, 0, 0];
  /** Paints the sea from above. A is what above.js tells, q the view that asks: where it looks (metres) and how near (px to the metre). */
  v.above = (cx, A, q) => {
    if (lost || !E) return false; const W = v.W, Hh = v.H, s = q.s, dt = Math.min(0.05, Math.max(0, q.clock - topT)); topT = t = q.clock; E.fromAbove(); H = hour(tone(A.hour > 30 ? 30 : A.hour)); night = A.night; const x0 = q.x - W / 2 / s, y0 = -q.y - Hh * 0.46 / s, cam = [x0, y0, W / s, Hh / s], R = A.raft, rx = R.x, ry = -R.y, light = lerp(1, 0.40, night) * (A.rain ? 0.82 : 1);
    // The wind is worked out a few times a second, for a little more than can be seen, and read from there.
    if (!windAge-- || x0 < windBox[0] || y0 < windBox[1] || x0 + cam[2] > windBox[0] + windBox[2] || y0 + cam[3] > windBox[1] + windBox[3] || windBox[2] > cam[2] * 1.6) { windAge = 14; windBox = [x0 - cam[2] * 0.12, y0 - cam[3] * 0.12, cam[2] * 1.24, cam[3] * 1.24]; for (let j = 0; j < WY; j++) for (let i = 0; i < WX; i++) { const w = A.windAt(windBox[0] + (i + 0.5) / WX * windBox[2], -(windBox[1] + (j + 0.5) / WY * windBox[3])), a = w.to * Math.PI / 180, o = (j * WX + i) * 4; winds[o] = 127.5 + 127 * Math.sin(a); winds[o + 1] = 127.5 - 127 * Math.cos(a); winds[o + 2] = Math.min(255, w.force * 127.5); winds[o + 3] = 255; } E.windMap(WX, WY, winds); }
    const wind = (x, y) => { const o = (clamp(Math.floor((y - windBox[1]) / windBox[3] * WY), 0, WY - 1) * WX + clamp(Math.floor((x - windBox[0]) / windBox[2] * WX), 0, WX - 1)) * 4; return [Math.atan2(winds[o] - 127.5, 127.5 - winds[o + 1]), winds[o + 2] / 127.5]; };
    const spots = new Float32Array(32).fill(9), kinds = ['island', 'shoal', 'wreck', 'town'], P0 = A.places.slice(0, 8); P0.forEach((p, i) => spots.set([p.x, -p.y, p.r, kinds.indexOf(p.kind) + (SOIL[p.trait] || 0)], i * 4));
    const pr = Math.min(globalThis.devicePixelRatio || 1, 2) * res, pw = Math.round(W * pr), ph = Math.round(Hh * pr); if (glass.width !== pw || glass.height !== ph) { glass.width = pw; glass.height = ph; }
    E.begin({ top: true, soft: 0.42, cam, u: { uT: t % 4000, uPx: [W, Hh], uC: new Float32Array(['top', 'low', 'sun', 'far', 'water', 'deep', 'light', 'shade'].flatMap(k => H[k])), uD: [1, 10, 40, light], uSky: [0, night, A.rain ? 1 : 0, 0], uSw: [0, 0, 0, 0], uP: spots, uWc: windBox, uQ: [rx, ry, A.sight, A.far] } });
    const Z = 3.2, dim = night > 0.3 ? 1 : 0;   // small things are drawn a little larger than life, so they can be seen
    for (const p of P0) {
      const r = seeded(p.seed + 9), x = p.x, y = -p.y; if (x + p.r * 2 < x0 || x - p.r * 2 > x0 + cam[2] || y + p.r * 2 < y0 || y - p.r * 2 > y0 + cam[3]) continue;
      if (p.kind === 'wreck') put('hullTop', x, y, { a: p.seed % 6, sx: p.r / 3.1, sy: p.r / 3.1, haze: 0.62, al: 0.9 });
      if (p.kind === 'town') for (let i = 0; i < 13; i++) { const a = x + r.range(-1, 1) * p.r * 0.85, b = y + r.range(-1, 1) * p.r * 0.75, z = r.range(6, 10) / 0.62 / 1.2; put(i % 5 === 4 ? 'chimney' : i % 2 ? 'roofA' : 'roofB', a, b, { a: r.range(-0.3, 0.3) + (i % 3 ? 0 : 1.57), sx: z * 0.75, sy: z * 0.75, haze: r.range(0.40, 0.68), al: 0.95 }); }
      if (p.kind === 'island') { const bare = p.trait && p.trait !== 'green'; for (let i = 0; i < (p.trait === 'rocky' ? 0 : bare ? 4 : 16); i++) { const a = r.range(0, 6.28), d = Math.sqrt(r.next()) * p.r * 0.46, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, z = r.range(3.4, 5) / 0.6; put('soft', px + 1.6, py + 1.9, { sx: z * 0.9, sy: z * 0.9, col: [10, 14, 22, 255], al: 0.42 * (1 - night * 0.5), shine: 1 }); put('crown', px, py, { a, sx: z * 0.7, sy: z * 0.7 }); } }
    }
    // The wind, as strokes of light that run the way it blows: longer and brighter where it is strong.
    const step = 19 * Math.max(1, 1.5 / s), ox = Math.floor(x0 / step) * step, oy = Math.floor(y0 / step) * step; for (let gx = ox; gx < x0 + cam[2] + step; gx += step) for (let gy = oy; gy < y0 + cam[3] + step; gy += step) { const i = Math.round(gx / step), j = Math.round(gy / step), h = Math.abs(Math.sin(i * 12.99 + j * 78.23) * 43758.5) % 1, dd = Math.hypot(gx - rx, gy - ry); if (dd > A.far) continue; const [a, force] = wind(gx, gy), p = (t * 0.20 * force + h) % 1, d = (p - 0.5) * step * 1.3, k = clamp((force - 0.45) / 0.9, 0, 1), px = gx + (h - 0.5) * step * 0.9 + Math.sin(a) * d, py = gy + ((h * 7) % 1 - 0.5) * step * 0.9 - Math.cos(a) * d; put('crest', px, py, { a: a - Math.PI / 2, sx: (2.5 + 11 * k) / 0.96 * Math.max(1, 1.3 / s), sy: (0.8 + 1.2 * k) * 4.4 * Math.max(0.42, 1 / s), al: Math.sin(p * Math.PI) * (0.10 + 0.46 * k), shine: 0.2, col: [235, 244, 236, 255] }); }
    signsOf.water(A, t, s, [rx, ry], night); A.told = true;
    // Behind you, the way you came.
    if (R.sailing && R.speed > 0.05) { const l = wakeAt.at(-1); if (!l || Math.hypot(l[0] - rx, l[1] - ry) > 1.2) wakeAt.push([rx, ry, t]); } while (wakeAt.length && (t - wakeAt[0][2] > 9 || wakeAt[0][2] > t || Math.hypot(wakeAt[0][0] - rx, wakeAt[0][1] - ry) > 200)) wakeAt.shift();
    for (let i = 0; i < wakeAt.length - 1; i++) { const [a, b, at] = wakeAt[i], [c, e] = wakeAt[i + 1], age = (t - at) / 9, dir = Math.atan2(e - b, c - a); put('soft', a, b, { sx: (R.beam * 0.5 + 9 * age) / 0.8, sy: (R.beam * 0.5 + 9 * age) / 0.8, al: 0.20 * (1 - age), col: [214, 236, 226, 255], shine: 0.3 }); for (const z of [-1, 1]) put('crest', a - Math.sin(dir) * z * (R.beam * 0.45 + 7 * age), b + Math.cos(dir) * z * (R.beam * 0.45 + 7 * age), { a: dir + z * 0.25, sx: 3.6, sy: 5 * Math.max(0.5, 1.4 / s), al: 0.42 * (1 - age) ** 1.5 }); }
    for (const d of A.drift) { const z = clamp(7 / s, 1.1, 3); put('soft', d.x, -d.y, { sx: 3 * z, sy: 3 * z, al: 0.35, col: [220, 238, 228, 255], shine: 0.3 }); item(d.kind, d.x, -d.y, d.it.bob || 0, z, { shine: 0.25 }); }
    if (night > 0.05) { shine(rx, ry, 34, FIRE, 0.9 * night); bloom(rx, ry, 15, [255, 190, 110, 255], 0.22 * night); }
    { E.use('over'); m[0] = m[1] = m[2] = 0; P.set([x0, y0, x0 + cam[2], y0, x0, y0 + cam[3], x0 + cam[2], y0 + cam[3]]); E.quad(P, 0, 0, 1, 1, m, WHITE); }
    // Clouds and birds stand above the haze, with their shadows far below them.
    for (const k of A.clouds) { const x = k.x, y = -k.y, r = k.r; if (x < x0 - r * 2 || x > x0 + cam[2] + r * 2 || y < y0 - r * 2 || y > y0 + cam[3] + r * 2) continue; const dd = Math.hypot(x - rx, y - ry), al = clamp((dd - 30) / 120, 0.12, 1); if (k.squall) { for (let i = 0; i < 26; i++) { const h1 = Math.abs(Math.sin(i * 12.9) * 4375.8) % 1, h3 = Math.abs(Math.sin(i * 78.2) * 4375.8) % 1, p = (t * 1.6 + h1 * 5) % 1; rope([[x + (h1 - 0.5) * r * 1.9 + 3, y + (h3 - 0.5) * r * 1.7 + p * 6 - 4], [x + (h1 - 0.5) * r * 1.9, y + (h3 - 0.5) * r * 1.7 + p * 6]], 1.1 / s, [206, 222, 226, 150], { shine: 1 }); } for (const [u, w, z] of [[-0.35, 0.1, 1], [0.35, -0.12, 0.95], [0, 0.3, 0.8]]) put('bankA', x + u * r, y + w * r, { sx: r * z / 1.9, sy: r * z / 1.9, a: u, al: 0.80 * Math.max(0.35, al), col: [70, 74, 96, 255] }); continue; } put(k.still ? 'bankA' : 'bankB', x, y, { sx: r / 1.9, sy: r / 1.9, a: k.still ? 0 : 0.3, al: al * lerp(0.92, 0.55, night), haze: 0.05 }); }
    for (const b of A.birds) { const a = (b.seed % 360) * Math.PI / 180, p = (t * 0.07 + b.seed * 0.37) % 1, u = b.way === 'from' ? p : 1 - p, al = Math.min(1, u * 8, (1 - u) * 8), z = clamp(5 / s, 1, 6); for (let i = 0; i < 5; i++) { const d = u * b.reach * 0.8 - Math.abs(i - 2) * 5 * z, x = b.x + Math.sin(a) * d + Math.cos(a) * (i - 2) * 6 * z * 0.7, y = -(b.y + Math.cos(a) * d - Math.sin(a) * (i - 2) * 6 * z * 0.7), f = b.way === 'from' ? a : a + Math.PI; put('gull', x + 5, y + 7, { a: f, sx: z * 2.6, sy: z * 2.6, al: al * 0.25, col: [8, 12, 18, 255], shine: 1 }); put('gull', x, y, { a: f, sx: z * (2.4 + 0.7 * Math.sin(t * 8 + i)), sy: z * 2.6, al }); } }
    signsOf.air(A, t, s); layLamps(); E.end(pw, ph); cx.drawImage(glass, 0, 0, W, Hh); pace(dt); return true;
  };

  // ---------------------------------------------------------------- one picture
  let zoom = 1;
  v.resize = (W, Hh) => { plain.resize(W, Hh); v.fresh = true; };
  v.draw = (cx, g, ui, dt) => {
    if (lost || !E || !['deck', 'dive', 'sail'].includes(g.phase)) return plain.draw(cx, g, ui, dt);
    if (v.foot) { v.foot = false; v.fresh = true; } v.clock += dt; t = v.clock; v.dt = dt; const dive = g.phase === 'dive', sail = g.phase === 'sail', d = g.dive, r = g.raft, h = g.hour, was = v.cam.ready;
    // How near we stand: the whole raft fits, however wide it gets, and a dive steps back from you.
    const near = dive ? (v.tall ? 0.90 : 0.86) : v.sea.room(g, ui); zoom += (near - zoom) * (was ? 1 - Math.exp(-dt * (ui.drag ? 9 : 4)) : 1); if (Math.abs(zoom - near) < 0.002) zoom = near; v.sea.zoom = v.zoom = zoom; v.px = v.base * zoom;
    // Near the bottom you sink lower in the picture: there is more to see above you than inside the rock.
    if (dive) { const lead = v.tall ? clamp(0.42 - d.vy * 0.045, 0.3, 0.52) : clamp(0.48 - d.vy * 0.08, 0.3, 0.68), s = g.site, down = Math.max(s.ground(d.x), s.ground(d.x - 2.5), s.ground(d.x + 2.5)) - d.y, most = v.tall ? 0.62 : 0.66; const far = d.sp && ['aim', 'fly'].includes(d.sp.stage) && !d.sp.off ? clamp((d.sp.A.reach - 5) * 0.55, 0, v.tall ? 3.4 : 2) : 0; v.kit.camera(d.x + d.vx * 0.5 + far * (d.sp?.dir[0] || 0), d.y + far * 0.6 * (d.sp?.dir[1] || 0), Math.max(lead, Math.min(most, 0.80 - down * v.px / v.H)), dt, 7); } else { v.kit.camera(v.sea.edge(g, ui), 0, v.sea.stand(ui), dt, 5); for (const k of ['x', 'y']) if (Math.abs(v.cam[k]) < 0.02) v.cam[k] = 0; }
    [v.x0, v.y0] = v.toWorld(0, 0); [v.x1, v.y1] = v.toWorld(v.W, v.H); if (dive && !v.under) v.fresh = true; v.under = dive;
    // The hour, the sun and the moon.
    H = hour(tone(h)); night = clamp(ramp(h, 18.6, 19.8) - ramp(h, 28.4, 29.6), 0, 1); const rain = g.rain, q = v.sea, y = q.level(), rng = v.H * (v.tall ? 0.26 : 0.32), up = Math.sin(clamp((h - 5.6) / 13, 0, 1) * Math.PI), sun = h > 5.4 && h < 18.9 && !(rain > 0.4) ? { x: q.at(90 + (h - 6) * 14.6, g), y: y + 8 - up * rng * 0.86 } : null, moon = h > 18.8 && h < 29.8 && !(rain > 0.4) ? { x: q.at(80 + (h - 18.6) * 15, g), y: y - Math.sin(clamp((h - 18.4) / 11.8, 0, 1) * Math.PI) * rng * 0.8 } : null;
    swell += ((sail ? 0.13 + 0.1 * g.wind().force : 0.075) - swell) * Math.min(1, dt * 2 || 1); if (sail) run += g.sail.speed * dt * 0.95; const wd = g.wind(), place = g.place && !sail ? g.place : null, wet = sail && g.squall ? Math.min(1, g.squall() * 1.8) : 0, light = lerp(1, 0.42, night) * (1 - 0.2 * rain) * (1 - 0.42 * wet), left = 1 - g.sun * 0.72, a = g.look * Math.PI / 180;
    { const to = dive ? lerp(5.5, 12, left) : 4.2; v.reach = was && v.reach ? v.reach + (to - v.reach) * Math.min(1, dt * 0.9) : to; }
    v.travel = v.travel || [0, 0]; if (sail) { v.travel[0] += Math.sin(a) * g.sail.speed * dt * 0.5; v.travel[1] += Math.cos(a) * g.sail.speed * dt * 0.5; } hue(place);
    // The same dive in solid shapes, for as long as somebody wants to compare the two.
    if (dive && v.solid) { v.fear += (d.fear() - v.fear) * Math.min(1, dt * 2.2); let done = false; try { done = v.solid(cx, { g, W: v.W, H: v.H, x: v.cam.x, y: v.cam.y, px: v.px, cx: X(v.cam.x), cy: Y(v.cam.y), dt, hours: H, hour: h, night, light, left, reach: v.reach, hue: v.hue, fear: [d.x, d.y, lerp(Math.hypot(v.W, v.H) * 0.75 / v.px, 3.2, Math.pow(v.fear, 0.7)), v.fear] }); } catch (e) { console.warn('the solid dive stopped', e); v.why = String(e?.message || e); v.solid = null; } if (done) { v.kit.use(cx); if (!ui.menu) v.hints(cx, g, ui, t); return; } }
    const pr = Math.min(globalThis.devicePixelRatio || 1, 2) * res, pw = Math.round(v.W * pr), ph = Math.round(v.H * pr); if (glass.width !== pw || glass.height !== ph) { glass.width = pw; glass.height = ph; }
    E.begin({ soft: v.soft || 0.42, cam: [v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0], u: {
      uT: t, uPx: [v.W, v.H], uC: new Float32Array(['top', 'low', 'sun', 'far', 'water', 'deep', 'light', 'shade'].flatMap(k => H[k])), uSw: [swell, run, Y(0) / v.H, 0], uD: [left * lerp(1, 0.35, night), v.reach, g.site && !sail ? g.site.deep : 40, light], uSky: [y / v.H, night, Math.max(rain, wet), g.look / 360],
      uSun: [sun?.x ?? -999, sun?.y ?? 0, up, sun ? ramp(up, -0.05, 0.12) : 0], uMoon: [moon?.x ?? -999, moon?.y ?? 0, v.town, moon ? night : 0], uWind: [Math.sin(a), Math.cos(a), q.fov() / 360 * 10, 0], uSea: [v.travel[0] % 256, v.travel[1] % 256, wd.to * Math.PI / 180, wd.force], uHue: v.hue, uFear: [0, 0, 1, 0],
    } });
    const above = Y(0) > -20; if (above) horizon(g, sun, moon); const bare = ui.bare && !dive;   // the look-out: only the sea, the sky and what is out there
    if (!dive && !bare && g.site) { const foot = g.site.ground(0); rope([[0, 0.3], [0, foot * 0.5], [0, foot]], 0.05, ROPE, { shine: 0.12 }); }
    if (dive) below(g, dt); else if (g.site && Y(0) < v.H) under(g);
    let at = null; if (!bare && (!dive || d.y < 7)) { at = raft(g, r.low, r.tilt); if (!dive) line(g, at, sail); }
    if (sail && !bare) afloat(g);
    flecks(g, dt, dive); layLamps();
    if (dive) { v.fear += (d.fear() - v.fear) * Math.min(1, dt * 2.2); E.state.u.uFear = [d.x, d.y, lerp(Math.hypot(v.W, v.H) * 0.75 / v.px, 3.2, Math.pow(v.fear, 0.7)), v.fear]; } else v.fear = 0;
    E.end(pw, ph); if (!v.warm) { v.warm = true; cx.drawImage(S.canvas, 0, 0, 8, 8, 0, 0, 8, 8); }   // the first use of the sheet on the glass is slow, so it happens under the menu
    cx.drawImage(glass, 0, 0, v.W, v.H); pace(dt);
    v.kit.use(cx); if (ui.menu) return; if (dive) v.hints(cx, g, ui, t); else { v.kit.counts(g, ui.hover); if (ui.drag) v.kit.item(ui.drag.kind, ui.dragX, ui.dragY, v.px * 1.15); v.sea.hints(cx, g, ui, t, night); }
  };
  // ---------------------------------------------------------------- ashore
  const land = makeLand(newCanvas, c => E.tex(c), t => E.free(t)), walk = makeAshore(v, { put, bend, rope, block, item, shine, bloom, curve, E, m, P }, land); E.white = [wu, wv]; v.renew = () => { E.white = [wu, wv]; walk.again(); }; let eye = 1.6;
  /** The island on foot. The horizon stands at the height of your eyes, so it climbs with you and the sea opens up below. */
  v.ashore = (cx, g, ui, dt, place) => {
    if (lost || !E || !g.walk) return false; v.clock += dt; t = v.clock; v.dt = dt; if (!v.foot) v.fresh = true; v.foot = true; v.under = false; v.fear = 0; place(); [v.x0, v.y0] = v.toWorld(0, 0); [v.x1, v.y1] = v.toWorld(v.W, v.H); const h = g.hour, I = g.isle, w = g.walk, same = walk.isle === I; walk.ready(I);
    { const to = Math.max(1.5, -(w.y - 1.25)); eye = same ? eye + (to - eye) * Math.min(1, dt * 2.6) : to; }
    H = hour(tone(h)); night = clamp(ramp(h, 18.6, 19.8) - ramp(h, 28.4, 29.6), 0, 1); const rain = g.rain, q = v.sea, y = Math.max(-0.2 * v.H, Y(-eye) - 0.4 * v.px), rng = v.H * (v.tall ? 0.26 : 0.32), up = Math.sin(clamp((h - 5.6) / 13, 0, 1) * Math.PI), W = v.W, light = lerp(1, 0.40, night) * (1 - 0.2 * rain);
    const sun = h > 5.4 && h < 18.9 && !(rain > 0.4) ? { x: W * lerp(0.14, 0.86, clamp((h - 5.6) / 13, 0, 1)), y: y + 8 - up * rng * 1.2 } : null, moon = h > 18.8 && h < 29.8 && !(rain > 0.4) ? { x: W * lerp(0.2, 0.8, clamp((h - 18.8) / 11, 0, 1)), y: y - Math.sin(clamp((h - 18.4) / 11.8, 0, 1) * Math.PI) * rng } : null, wd = g.wind(), a = g.look * Math.PI / 180, left = 1 - g.sun * 0.72, L = I.cellar, R = I.ruin; swell = 0.06; hue(g.place);
    const pr = Math.min(globalThis.devicePixelRatio || 1, 2) * res, pw = Math.round(W * pr), ph = Math.round(v.H * pr); if (glass.width !== pw || glass.height !== ph) { glass.width = pw; glass.height = ph; }
    E.begin({ soft: v.soft || 0.42, cam: [v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0], u: {
      uT: t, uPx: [W, v.H], uC: new Float32Array(['top', 'low', 'sun', 'far', 'water', 'deep', 'light', 'shade'].flatMap(k => H[k])), uSw: [swell, run, Y(0) / v.H, v.shore[0]], uD: [left * lerp(1, 0.35, night), 5, 12, light], uSky: [y / v.H, night, rain, g.look / 360],
      uSun: [sun?.x ?? -999, sun?.y ?? 0, up, sun ? ramp(up, -0.05, 0.12) : 0], uMoon: [moon?.x ?? -999, moon?.y ?? 0, 0, moon ? night : 0], uWind: [Math.sin(a), Math.cos(a), q.fov() / 360 * 10, v.shore[1]], uSea: [0, 0, wd.to * Math.PI / 180, wd.force], uHue: v.hue, uFear: [0, 0, 1, 0], uRoom: [L.x - 0.35, R.y + 0.12, L.x + L.w + 0.35, L.y + 0.4],
    } });
    v.eyes = y; try { horizon(g, sun, moon); } finally { v.eyes = null; }
    walk.draw(g, { t, night, day: light * (1 - night), eye: -((y - v.H * v.anchor) / v.px + v.cam.y), raft: () => { const r = g.raft, x = -(r.width / 2 + 0.75); if (v.x0 < 0.5) raft(g, r.low, Math.sin(t * 0.7) * 0.008, x); } });
    layLamps(); E.end(pw, ph); cx.drawImage(glass, 0, 0, W, v.H); pace(dt); v.kit.use(cx); return true;
  };
  // ---------------------------------------------------------------- fishing
  const angling = makeAngling(v, { sheet: () => S, put, bend, rope, item, shine, bloom, curve });
  /** Fishing, seen on its own. frame says where metres go on the screen: X(out), Y(deep), s px to the metre. You look towards the sun or the moon. */
  v.fishing = (cx, g, ui, dt, frame) => {
    if (lost || !E || !g.fishing) return false; if (!S.at.fish1 && !v.angle) more(catches, 512, 2.6); v.clock += dt; t = v.clock; v.dt = dt; v.foot = false; v.under = false; v.fear = 0; const W = v.W, h = g.hour; v.px = frame.s; v.cam.x = -(frame.X(0) - W / 2) / v.px; v.cam.y = (v.H * v.anchor - frame.Y(0)) / v.px; v.cam.ready = true; [v.x0, v.y0] = v.toWorld(0, 0); [v.x1, v.y1] = v.toWorld(W, v.H); v.bubbles.length = 0;
    H = hour(tone(h)); night = clamp(ramp(h, 18.6, 19.8) - ramp(h, 28.4, 29.6), 0, 1); const rain = g.rain, q = v.sea, wd = g.wind(), a = g.look * Math.PI / 180, left = 1 - g.sun * 0.72, light = lerp(1, 0.44, night) * (1 - 0.2 * rain), y = Y(0) - Math.max(46, v.H * (v.tall ? 0.105 : 0.13)), rng = y - (v.tall ? 150 : 40), up = Math.sin(clamp((h - 5.6) / 13, 0, 1) * Math.PI);
    const sun = h > 5.4 && h < 18.9 && !(rain > 0.4) ? { x: W * lerp(0.44, 0.30, clamp((h - 5.6) / 13, 0, 1)), y: y + 8 - up * rng * 0.84 } : null, moon = h > 18.8 && h < 29.8 && !(rain > 0.4) ? { x: W * lerp(0.26, 0.50, clamp((h - 18.8) / 11, 0, 1)), y: y - Math.sin(clamp((h - 18.4) / 11.8, 0, 1) * Math.PI) * rng * 0.72 } : null; swell = 0.05 + 0.05 * wd.force; v.reach = (v.reach || 7) + (7.5 - (v.reach || 7)) * Math.min(1, dt * 2); hue(g.place);
    if (v.angle) { let done = false; try { done = v.angle(cx, { g, W, H: v.H, frame, dt, hours: H, hour: h, night, light, left, reach: v.reach, hue: v.hue, sun: sun && { ...sun, on: ramp(up, -0.05, 0.12) }, moon, sky: y, rain }); } catch (e) { console.warn('the solid fishing stopped', e); v.why = String(e?.message || e); v.angle = null; } if (done) { v.rod = done; v.kit.use(cx); return true; } if (!S.at.fish1) more(catches, 512, 2.6); }
    const pr = Math.min(globalThis.devicePixelRatio || 1, 2) * res, pw = Math.round(W * pr), ph = Math.round(v.H * pr); if (glass.width !== pw || glass.height !== ph) { glass.width = pw; glass.height = ph; }
    E.begin({ soft: v.soft || 0.42, cam: [v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0], u: {
      uT: t, uPx: [W, v.H], uC: new Float32Array(['top', 'low', 'sun', 'far', 'water', 'deep', 'light', 'shade'].flatMap(k => H[k])), uSw: [swell, run, Y(0) / v.H, 0], uD: [left * lerp(1, 0.40, night), v.reach, g.site ? g.site.deep : 40, light], uSky: [y / v.H, night, rain, g.look / 360],
      uSun: [sun?.x ?? -999, sun?.y ?? 0, up, sun ? ramp(up, -0.05, 0.12) : 0], uMoon: [moon?.x ?? -999, moon?.y ?? 0, v.town, moon ? night : 0], uWind: [Math.sin(a), Math.cos(a), q.fov() / 360 * 10, 0], uSea: [0, 0, wd.to * Math.PI / 180, wd.force], uHue: v.hue, uFear: [0, 0, 1, 0],
    } });
    v.eyes = y; try { horizon(g, sun, moon); } finally { v.eyes = null; } if (g.site) under(g);
    angling.draw(g, { t, night, swell, big: Math.max(1, frame.z / frame.s) }); { const r = angling.rod(); v.rod = r && { hx: X(r.but[0]), hy: Y(r.but[1]), tip: [X(r.tip[0]), Y(r.tip[1])], L: r.L * v.px }; } flecks(g, dt, false); layLamps(); E.end(pw, ph); cx.drawImage(glass, 0, 0, W, v.H); pace(dt); v.kit.use(cx); return true;
  };
  /** The water takes the colour of the place, slowly. */
  function hue(p) { const kind = p?.kind, to = OWN[p?.trait] || HUES[kind] || OPEN, k = v.hue ? Math.min(1, (v.dt || 0) * 0.8) : 1; v.hue = (v.hue || to).map((c, i) => c + (to[i] - c) * k); const tw = kind === 'town' ? 1 : kind === 'wreck' ? 0.55 : kind ? 0.12 : 0; v.town = (v.town ?? tw) + (tw - (v.town ?? tw)) * k; }
  /** For dev mode: how sharp the picture is being drawn, and how many shapes and pieces of sea bed it holds. */
  v.speed = () => `picture ${Math.round(res * 100)}%   ${E.used / 4 | 0} shapes${E.clock ? `   chip ${E.clock.ms.toFixed(1)} ms` : ''}`;
  /** If this phone can't keep up, the picture is worked out a little smaller. It never gets less than three fifths. */
  let aimed = 0; function pace(dt) { if (dt > 0 && dt < 0.05) { const goal = v.goal || 1 / 60; if (aimed !== goal) { aimed = goal; slow = goal; } slow += (dt - slow) * Math.min(1, dt * 1.2); if (slow > goal * 1.3 && res > 0.6) { res = Math.max(0.6, res - 0.13); slow = goal; } } }
  function line(g, at, sail) {
    const e = g.raft.width / 2, a = at(-e + 0.1, 0), b = [a[0] - 1.15, a[1] - 1.35]; rope(curve(a, [a[0] - 0.5, a[1] - 1.3], b), 0.085, [150, 108, 86, 255], { tip: 0.4 });
  }
  function afloat(g) {
    const s = g.sail, e = g.raft.width / 2, f = s.speed; for (const it of s.drift) if (it.x > v.x0 - 1 && it.x < v.x1 + 1) item(it.kind, it.x, wave(it.x + run, t, swell) + 0.09, Math.sin(t * 1.6 + it.bob) * 0.2, 1.1);
    if (s.hook) { const hk = s.hook, far = hk.t < 0.35 ? hk.t / 0.35 : 1, x = hk.it.x * far, y = lerp(-1.2, 0, far) - Math.sin(far * Math.PI) * 0.8 * (hk.t < 0.35 ? 1 : 0); rope(curve([0, -1.2], [x * 0.5, y * 0.5 - 0.35], [x, y]), 0.045); put('hook', x, y, { sx: Math.sign(x) || 1, a: Math.atan2(y + 1.2, x) * 0.5 }); }
    // The sea parts at the bow, and closes behind.
    for (let i = 0; i < 4; i++) put('crest', e + 0.35 + i * 0.22 * f, wave(e + run, t, swell) - 0.02 - 0.05 * Math.sin(t * 5 + i * 2) * f, { sx: 0.9 + 0.35 * i, sy: 0.8 + f * 0.8, a: -0.18 + i * 0.09, al: clamp(f * 0.4, 0, 0.75) }); for (let i = 0; i < 3; i++) put('crest', -e - 0.7 - i * 0.9, wave(-e - i + run, t, swell) + 0.03, { sx: 1.2 + i * 0.5, sy: 0.9, al: clamp(f * 0.3, 0, 0.5) / (1 + i * 0.6) });
  }
  // If any of this fails while playing, the game goes on in plain shapes, and says so.
  const safe = (f, other) => (...a) => { if (E) try { return f(...a); } catch (e) { E = null; v.why = String(e?.message || e).slice(0, 300); if (globalThis.console) console.warn('The full look stopped:', e); } return other(...a); };
  v.draw = safe(v.draw, plain.draw); v.ashore = safe(v.ashore, () => false); v.above = safe(v.above, () => false); v.fishing = safe(v.fishing, () => false); return v;
}
