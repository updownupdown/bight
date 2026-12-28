// A dive in solid shapes: the same place, seen from the side, with real shadows, light that falls through the waves, and your jar when that is gone.
// You swim at y = 0. The sea bed goes on behind you and breaks off before you. Nothing here changes the game.
import { clamp, lerp, ramp } from '../util.js';
import { makeNoise } from '../look/paint.js';
import { DECK, deckMesh, SEA, squares } from './deckmesh.js';
import { makeDeepGL } from './deepgl.js';
import { G, noise2, stone } from './land.js';
import { C, hash, makeMesh, mix } from './mesh.js';
import { MODELS } from './models.js';
import { makeBody, person } from './person.js';
import { piece } from './pieces.js';
import { axes } from './sun.js';
/** How far the camera looks down on it: straight from the side, or from a little above. */
export const TILTS = { solid: 0.10, tilted: 0.42 };
const ROCK = [122, 118, 130], DARK = [84, 80, 98], SAND = [222, 196, 156], SILT = [168, 154, 140], CORAL = [[214, 122, 96], [200, 104, 122], [222, 172, 104], [150, 112, 160]], WIDE = 8;

export function makeDeep(iso, newCanvas) {
  const gl = iso.E.gl, glass = iso.glass, E = makeDeepGL(gl, makeNoise(newCanvas)), loose = makeMesh(16384), flats = makeMesh(2048), you = makeMesh(8192), body = makeBody(), models = new Map(), raft = makeMesh(8192); let was = null, bed = [], raftIs = '', t = 0, lie = 0, breath = 0, bubbles = [];
  const v = { glass, E };

  // ---------------------------------------------------------------- the place: built once
  function build(site) {
    for (const q of bed) E.free(q.m); for (const m of models.values()) E.free(m); models.clear(); bed = []; const n = noise2(site.seed % 991 + 3), ground = site.ground, inside = x => site.built.some(b => Math.abs(x - b.x) < (b.kind === 'ship' ? 6.6 : 4)), rows = [0.95, 0.45, -0.1, -0.7, -1.5, -2.5, -3.8, -5.4, -7.4], fall = [0, 0.35, 0.9, 1.7, 2.8, 4.4, 7, 40];
    // Height of the bed at a place, and how it breaks off in front.
    const top = (x, d) => { const back = Math.max(0, -d - 0.5), flat = inside(x) ? 0.25 : 1; return -ground(x) + flat * (back * 0.16 + (n(x * 0.42, d * 0.6) * 0.5 + 0.18) * Math.min(back, 3) * 0.55 + n(x * 1.3, d * 1.3 + 9) * 0.10 * Math.min(1, back)) - (d > 0.4 ? 0.10 * (0.5 + 0.5 * n(x * 1.9, 4)) : 0); };
    const front = (x, i) => { const a = fall[i]; return [x + (i ? 0.16 * (hash(x * 3.1, i) - 0.5) : 0), 0.95 + (i ? 0.12 + 0.42 * (hash(x * 1.7, i * 3) - 0.35) : 0), top(x, 0.95) - a * (0.85 + 0.3 * hash(x, i + 5))]; };
    // Sand lies where it is level, and rock shows where it is not. Colours run into one another.
    const tint = (x, d) => { const e = 0.35, steep = Math.abs(top(x + e, d) - top(x - e, d)) / (2 * e), rise = Math.abs(top(x, d + e) - top(x, d - e)) / (2 * e), soft = clamp(1.25 - steep * 1.7 - rise * 1.1 + 0.25 * n(x * 0.9, d * 1.2), 0, 1); return mix(mix(ROCK, DARK, 0.35 + 0.35 * n(x * 0.8, d * 0.8 + 20)), mix(SAND, SILT, ramp(ground(x), 6, 22)), soft); };
    for (let X = -36; X < 36; X += WIDE) {
      const m = makeMesh(4096), S = 0.5, r = (a, b) => hash(X * 3.7 + a, b);
      for (let x = X; x < X + WIDE; x += S) {
        for (let i = 0; i < rows.length - 1; i++) { const d0 = rows[i], d1 = rows[i + 1], Q = [[x, d1], [x + S, d1], [x + S, d0], [x, d0]], k = 0.93 + 0.13 * hash(x * 5, i); m.quad(...Q.map(([a, b]) => [a, b, top(a, b)]), ROCK, { cs: Q.map(([a, b]) => tint(a, b).map(c => c * k)) }); }
        for (let i = 0; i < fall.length - 1; i++) { const A = front(x, i), B = front(x + S, i), D = front(x + S, i + 1), F = front(x, i + 1), k = (0.86 + 0.3 * hash(x * 3.3, i)) * [1, 0.84, 0.66, 0.46, 0.28, 0.13, 0.03][i], c = mix(DARK, ROCK, 0.3 + 0.5 * hash(x, i * 2.1)); if (hash(x * 7, i) > 0.5) { m.quad(A, B, D, D, c, { k }); m.quad(A, D, F, F, c, { k: k * 0.9 }); } else { m.quad(A, B, F, F, c, { k }); m.quad(B, D, F, F, c, { k: k * 0.9 }); } }
      }
      // Boulders and, where the day still reaches, coral.
      for (let i = 0; i < 9; i++) { const x = X + r(i, 1) * WIDE, d = r(i, 2) > 0.25 ? lerp(-1.1, -5, r(i, 3)) : 0.75, s = d > 0 ? 0.18 : 0.25 + 0.55 * r(i, 4); if (inside(x)) continue; stone(m, x, d, top(x, d), s, i * 3 + X, mix(ROCK, DARK, 0.5 * r(i, 5))); }
      for (let i = 0; i < 10; i++) { const x = X + r(i, 11) * WIDE, y = ground(x), d = i % 4 ? lerp(-0.9, -3.4, r(i, 12)) : 0.7; if (y > 17 || y < 1.4 || inside(x)) continue; coral(m, x, d, top(x, d), (d > 0 ? 0.55 : 0.8) + 0.5 * r(i, 13), i + X * 1.3, CORAL[Math.floor(r(i, 14) * 4)]); }
      bed.push({ m, still: true, x0: X - 1, x1: X + WIDE + 1 });
    }
    for (const w of site.weed) weed(bed[clamp(Math.floor((w.x + 36) / WIDE), 0, bed.length - 1)].m, w, top);
    for (const b of site.built) { const m = makeMesh(4096); (b.kind === 'ship' ? ship : house)(m, b); bed.push({ m, still: true, x0: b.x - 9, x1: b.x + 9 }); }
    was = site;
  }
  function coral(m, x, d, z, s, k, col) {
    const kind = Math.floor(hash(k, 1) * 3); if (kind === 0) { for (let i = 0; i < 5; i++) { const a = hash(k, i) * 6.3, r = 0.16 * s * (i > 0); m.ball(x + Math.cos(a) * r, d + Math.sin(a) * r, z + 0.05 * s, (0.13 + 0.08 * hash(k, i + 4)) * s, mix(col, SAND, 0.2 * hash(k, i + 8)), { n: 8, sz: 0.8 }); } return; }
    if (kind === 1) { const go = (a, dir, l, w, n) => { const b = [a[0] + Math.sin(dir) * l, a[1] + 0.2 * l * (hash(k + n, dir) - 0.5), a[2] + Math.cos(dir) * l]; m.limb(a, b, w, w * 0.72, col, { n: 5, round: n < 2 }); if (n > 1) for (const e of [-0.55, 0.5]) go(b, dir + e + 0.25 * (hash(k, n + e) - 0.5), l * 0.78, w * 0.72, n - 1); }; go([x, d, z - 0.05], 0.2 * (hash(k, 2) - 0.5), 0.2 * s, 0.05 * s, 3); return; }
    for (let i = 0; i < 3; i++) { const r = (0.30 - 0.07 * i) * s, a = z + (0.10 + 0.14 * i) * s; m.turned(x + 0.09 * i * s, d, [[r * 0.35, a - 0.08 * s], [r, a], [r * 0.94, a + 0.035 * s]], col, { n: 10, k: 1 - 0.08 * i }); }
  }
  /** Ribbons that the water moves: the higher up, the more. */
  function weed(m, w, top) {
    const d = w.lean > 4.2 ? 0.55 : -0.25 - (w.lean % 1.7), z = top(w.x, d) - 0.05, n = 3 + Math.round(w.lean % 3), N = [0.15, 0.8, 0.55], col = [[92, 122, 84], [116, 118, 66], [122, 86, 82]][Math.floor(w.lean * 7) % 3];
    for (let j = 0; j < n; j++) { const h = w.tall * (0.55 + 0.45 * hash(w.x, j)), x = w.x + (j - n / 2) * 0.13, y = d + 0.12 * (hash(j, w.x) - 0.5), S = 6, k = 0.85 + 0.3 * hash(w.x * 3, j), W = i => 0.075 * Math.sin(0.5 + i / S * 2.5) + 0.008, X = i => x + 0.07 * Math.sin(i * 1.3 + j + w.lean) + (j - n / 2) * 0.05 * i; for (let i = 0; i < S; i++) { const a = h * i / S, b = h * (i + 1) / S, c = col.map(q => q * k * (0.75 + 0.5 * i / S)); m.room(6); const A = [X(i) - W(i), y, z + a], B = [X(i) + W(i), y, z + a], D = [X(i + 1) + W(i + 1), y, z + b], F = [X(i + 1) - W(i + 1), y, z + b]; for (const [p, e] of [[A, a], [B, a], [D, b], [A, a], [D, b], [F, b]]) m.v(p, N, 8, c, 0, 0, e, 9, 9); } }
  }
  const BACK = -2.3, FACE = 0.42;
  /** The parts you bump into, as deep as the wreck is wide, and the far wall behind them. */
  const parts = (m, b, col, seams) => { for (const s of b.slabs) { const up = s.h > s.w; m.box(s.x, BACK, s.w, FACE - BACK, -(s.y + s.h), s.h, col, { seams: up ? Math.max(2, Math.round(s.h / 0.34)) : 1, lines: up ? 1 : seams }); } };
  function ship(m, b) {
    const f = b.flip, X = x => b.x + x * f, Z = -b.y, wood = [122, 96, 88], pale = [156, 128, 108]; parts(m, b, pale, 6);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { if (hash(i + b.x, j) > 0.90 && j > 2) continue; const a = X(-6 + 2 * i), c = X(-4 + 2 * i), z = Z + 0.5 * j, x0 = Math.min(a, c); m.box(x0, BACK - 0.12, 2, 0.12, z, 0.5, mix(wood, DARK, 0.25 + 0.3 * hash(i, j)), { seams: 1 }); }
    for (let i = 0; i < 7; i++) { const x = X(-5.2 + 1.75 * i); m.limb([x, BACK + 0.08, Z + 0.1], [x, BACK + 0.08, Z + 4.5], 0.10, 0.08, wood, { n: 6 }); }
    // The bow, broken open, and what is left of the mast.
    for (let j = 0; j < 7; j++) { const z = Z + 0.15 + 0.62 * j, l = 0.7 + 0.32 * j - (j % 3) * 0.25; m.limb([X(6), -0.9, z], [X(6 + l), -0.9 + 0.1 * j, z + 0.18], 0.09, 0.05, j % 2 ? wood : pale, { n: 5 }); } m.limb([X(-2.5), -1.1, Z + 4.6], [X(-3.3), -1.0, Z + 7.6], 0.17, 0.12, wood, { n: 8, cut: C.cut }); m.limb([X(-4.2), -1.1, Z + 6.6], [X(-1.9), -0.9, Z + 6.9], 0.07, 0.05, wood, { n: 6 }); m.rope(Array.from({ length: 9 }, (_, i) => [X(-1.9 - 0.05 * i), -0.85, Z + 6.9 - 0.27 * i + 0.1 * Math.sin(i)]), 0.03, C.rope);
    for (let i = 0; i < 6; i++) coral(m, X(-5.6 + 2.2 * i), 0.1, Z + (i < 3 ? 4.6 : i > 3 ? 4.6 : 2.3), 0.5, i + b.x, CORAL[i % 4]);
  }
  function house(m, b) {
    const f = b.flip, X = x => b.x + x * f, Z = -b.y, wall = [168, 154, 150], dark = [112, 104, 112]; parts(m, b, wall, 4);
    for (let j = 0; j < 14; j++) for (let i = 0; i < 9; i++) { const z = j * 0.4, x = -3.4 + 0.755 * i, hole = (z > 0.9 && z < 2.1 && (i === 2 || i === 6)) || (z > 3.6 && z < 4.8 && (i === 2 || i === 5)); if (hole) continue; const a = X(x), c = X(x + 0.755); m.box(Math.min(a, c), BACK - 0.16, 0.755, 0.16, Z + z, 0.4, mix(wall, dark, 0.35 + 0.35 * hash(i + (j % 2) * 0.5, j)), {}); }
    // The roof: two slopes behind the edge you see, with the hole you can swim in by.
    for (let i = 0; i < 9; i++) { const x = -3.7 + 0.82 * i, hole = x > -1.2 && x < 0.9; const a = X(x), c = X(x + 0.82), x0 = Math.min(a, c), x1 = Math.max(a, c), H = u => Z + 5.62 + 1.5 * u, D = u => FACE - (FACE - BACK) * 0.5 * u; for (let j = 0; j < 5; j++) { if (hole && j < 3) continue; const u = j / 5, w = (j + 1) / 5; m.quad([x0, D(w), H(w)], [x1, D(w), H(w)], [x1, D(u), H(u) + 0.03], [x0, D(u), H(u) + 0.03], mix(G.roof, dark, 0.25 + 0.4 * hash(i, j + b.x)), { k: 0.9 + 0.2 * hash(i * 3, j) }); } }
    m.box(Math.min(X(-2.6), X(-1.8)), -1.6, 0.8, 0.8, Z + 6.2, 1.5, wall, { seams: 4 }); for (let i = 0; i < 4; i++) coral(m, X([-3.1, -1.4, 1.8, 2.9][i]), 0.1, Z + 5.6, 0.45, i + b.x, CORAL[i]);
  }

  // ---------------------------------------------------------------- what moves
  const model = (id, make) => { let m = models.get(id); if (!m) { m = makeMesh(512); make(m); models.set(id, m); } return m; };
  function fish(m, x, d, z, way, s, beat, col, tilt = 0) {
    const from = m.n, w = Math.sin(beat) * 0.10; m.put(x, d, z, way > 0 ? w : Math.PI + w, m => { m.limb([-0.30 * s, 0, 0], [-0.02 * s, 0, 0], 0.035 * s, 0.115 * s, col, { n: 8 }); m.limb([-0.02 * s, 0, 0], [0.24 * s, 0, 0.01 * s], 0.115 * s, 0.055 * s, col, { n: 8, round: 1 }); const e = Math.sin(beat - 1.1) * 0.10 * s; m.quad([-0.28 * s, 0, 0.02 * s], [-0.46 * s, e, 0.16 * s], [-0.40 * s, e, 0], [-0.46 * s, e, -0.15 * s], mix(col, C.boot, 0.25), { n: [0, 1, 0.2] }); m.quad([-0.12 * s, 0, 0.09 * s], [-0.16 * s, 0, 0.19 * s], [0.02 * s, 0, 0.12 * s], [0.04 * s, 0, 0.10 * s], mix(col, C.boot, 0.25), { n: [0, 1, 0.2] }); for (const q of [-1, 1]) m.ball(0.19 * s, q * 0.062 * s, 0.03 * s, 0.018 * s, C.boot, { n: 5 }); }); if (tilt) m.tip(from, x, d, z, way > 0 ? 1 : -1, 0, tilt);
  }
  /** Long, dark and patient. Its eyes are the first you see of it. */
  function hunter(m, h) {
    const from = m.n, a = Math.atan2(h.vy, Math.abs(h.vx) + 1e-3), way = h.vx < 0 ? -1 : 1, hot = clamp(h.mood / 0.7, 0, 1), col = [74, 78, 98], P = u => { const w = Math.sin(t * (3 + 3 * h.mood) - u * 4.2) * 0.16 * u; return [0.95 - 2.5 * u, w, 0.04 * Math.sin(u * 5)]; }, R = u => 0.30 * Math.sin(0.55 + u * 2.35) ** 0.8 + 0.02;
    m.put(h.x, -0.05, -h.y, way > 0 ? 0 : Math.PI, m => {
      for (let i = 0; i < 9; i++) m.limb(P(i / 9), P((i + 1) / 9), R(i / 9), R((i + 1) / 9), mix(col, DARK, 0.3 * (i % 2)), { n: 10 }); m.ball(...P(0), R(0), col, { n: 10 }); const e = P(1), q = P(0.92); m.quad(q, [e[0] - 0.25, e[1], 0.42], [e[0] - 0.1, e[1], 0], [e[0] - 0.25, e[1], -0.36], col, { n: [0, 1, 0.2] }); const f = P(0.42); m.quad([f[0] + 0.2, f[1], 0.2], [f[0] - 0.12, f[1], 0.62], [f[0] - 0.3, f[1], 0.5], [f[0] - 0.28, f[1], 0.2], col, { n: [0, 1, 0.2] });
      const open = 0.10 + 0.16 * hot; for (const s of [1, -1]) { m.limb([0.85, 0, s * 0.06], [1.28, 0, s * open - 0.02], 0.19, 0.05, col, { n: 8 }); for (let i = 0; i < 5; i++) m.limb([0.98 + i * 0.065, 0.09 - 0.012 * i, s * (open * (0.35 + 0.14 * i))], [0.98 + i * 0.065, 0.09 - 0.012 * i, s * (open * (0.35 + 0.14 * i) - 0.10)], 0.018, 0.002, C.bone, { n: 4 }); }
      for (const s of [-1, 1]) m.ball(0.96, s * 0.165, 0.13, 0.045 + 0.015 * hot, hot > 0.95 ? [255, 120, 90] : [250, 226, 140], { n: 7, glow: 0.35 + 0.65 * hot });
    }); m.tip(from, h.x, -0.05, -h.y, way, 0, a);
  }
  function jelly(m, j, lamps) {
    const p = Math.sin(j.beat * 1.6), r = 0.36 * (1 + p * 0.12), h = 0.30 * (1 - p * 0.15), z = -j.y, col = j.sting ? [255, 214, 232] : [206, 156, 214]; m.turned(j.x, -0.1, [[r * 0.94, z - 0.06], [r, z + 0.02], [r * 0.86, z + h * 0.5], [r * 0.52, z + h * 0.86], [0.02, z + h]], col, { n: 12, glow: 0.32 }); m.turned(j.x, -0.1, [[r * 0.5, z - 0.02], [r * 0.62, z + 0.05]], mix(col, C.linen, 0.5), { n: 9, glow: 0.5 });
    for (let i = 0; i < 6; i++) { const a = i * 1.05, l = 0.75 + 0.35 * hash(i, j.x); m.rope(Array.from({ length: 6 }, (_, q) => [j.x + Math.cos(a) * r * 0.7 * (1 - q * 0.07) + Math.sin(t * 1.6 + q * 0.9 + j.beat + i) * 0.035 * q, -0.1 + Math.sin(a) * r * 0.7, z - 0.05 - l * q / 5]), 0.014, mix(col, C.cloth, 0.3)); } lamps.push([j.x, 0.2, z, 1.9, [0.72, 0.42, 0.78], 0.42 + 0.3 * (j.sting > 0)]);
  }
  /** You: a breaststroke when you go somewhere, treading water when you don't. */
  function swimmer(d, dt, lamps, S) {
    const speed = Math.hypot(d.vx, d.vy), want = speed > 0.35 ? Math.atan2(d.vx, -d.vy) : 0, K = 1.0; let q = want - lie; q = Math.atan2(Math.sin(q), Math.cos(q)); lie += q * Math.min(1, dt * 7); lie = Math.atan2(Math.sin(lie), Math.cos(lie)); const way = Math.abs(Math.sin(lie)) > 0.2 ? Math.sign(Math.sin(lie)) : d.face || 1; you.clear(); you.lights = [];
    person(you, { x: 0, y: 0, z: 0, face: way > 0 ? 0.32 : Math.PI - 0.32, speed: 0, doing: 'swim', go: clamp(speed / 1.4, 0, 1) }, body, t, dt, { wind: [-0.4 * way, 0.1], bag: d.held.length, jar: 0, night: 0, z: -0.8 }); you.tip(0, 0, 0, 0, 1, 0, lie); const at = [d.x, 0.2, -d.y, K], c = Math.cos(lie), s = Math.sin(lie), P = (x, z) => [d.x + (x * c + z * s) * K, 0.2, -d.y + (-x * s + z * c) * K], jar = P(0.10 * way, -0.35);
    const pulse = 1 + 0.05 * Math.sin(t * 2.3), r = d.light(); loose.ball(jar[0], 0.42, jar[2], 0.075 + 0.03 * d.stir, [238, 252, 186], { n: 8, sz: 1.3, glow: 0.55 + 0.45 * Math.min(1, d.stir) }); const dark = 1 - Math.exp(-Math.max(d.y - 1.5, 0) / S.reach) * S.left * lerp(1, 0.35, S.night); lamps.unshift([jar[0], 1.05, jar[2] + 0.1, r * 1.9 * pulse, [1.0, 0.92, 0.64], lerp(0.34, 1.15, dark)]); glow(jar[0], 0.5, jar[2], 0.35 + 0.5 * d.stir, [244, 246, 170], 0.35);
    const air = d.air / d.breath, chest = P(0.05 * way, 0.16), col = air > 0.35 ? [168, 236, 240] : air > 0.18 ? [255, 206, 120] : [255, 92, 70]; glow(chest[0], 0.6, chest[2], 0.16 + 0.22 * Math.sqrt(air), col, 0.8 * (air < 0.35 ? 0.75 + 0.25 * Math.sin(t * lerp(14, 6, air / 0.35)) : 1));
    breath -= dt * (0.6 + speed * 0.4); if (breath < 0 && d.y > 1) { breath = lerp(1.5, 0.35, air); const b = P(0.14 * way, 0.64); for (let i = 0; i < 3; i++) bubbles.push([b[0], b[2], 0.03 + 0.035 * Math.random(), i * 0.05]); } bubbles = bubbles.filter(b => (b[1] += dt * (2.2 + 8 * b[2])) < -0.05); for (const b of bubbles) loose.ball(b[0] + Math.sin(b[1] * 3 + b[3] * 30) * 0.09, 0.3, b[1] - b[3] * 2, b[2], [214, 242, 240], { n: 6, glow: 0.42 });
    if (d.stone) { const h = d.stone; loose.rope([[d.x, 0.2, -d.y - 0.2], [(d.x + h.x) / 2 + 0.06, 0.2, -(d.y + h.y) / 2], [h.x, 0.2, -h.y + 0.2]], 0.022, C.rope); } return { m: you, at };
  }
  function glow(x, y, z, r, col, al) { flats.quad([x - r, y, z + r], [x + r, y, z + r], [x + r, y, z - r], [x - r, y, z - r], col, { n: [0, 1, 0], e: 4, glow: al }); }

  // ---------------------------------------------------------------- one picture
  /** S: { g, W, H, x, y, px, cx, cy (the place of x, y on the glass), dt, hours (its colours), hour, night, light, left, reach, hue, fear, tilt }. */
  v.draw = (ctx, S) => {
    const { g, dt } = S, d = g.dive, site = g.site; t += dt; if (was !== site) { build(site); lie = 0; bubbles = []; } const pr = Math.min(globalThis.devicePixelRatio || 1, 2) * (iso.res || 1), w = Math.round(S.W * pr), h = Math.round(S.H * pr); if (glass.width !== w || glass.height !== h) { glass.width = w; glass.height = h; }
    const x0 = S.x - S.cx / S.px - 1.5, x1 = S.x + (S.W - S.cx) / S.px + 1.5, y0 = S.y - S.cy / S.px - 1.5, y1 = S.y + (S.H - S.cy) / S.px + 1.5, seen = (x, y, r = 1) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r, solids = [...bed], lamps = []; loose.clear(); loose.lights = null; flats.clear();
    // Overhead lies your own raft, with everything on it.
    if (y0 < 5) { const R = g.raft, sig = [...R.tiles].sort().join(' ') + R.deck.map(q => `${q.kind}${q.x},${q.y},${q.turn}`).join(); if (sig !== raftIs) { raftIs = sig; deckMesh(raft, R.tiles); for (const q of R.deck) { const M = MODELS[{ box: 'chest' }[q.kind] || q.kind] || MODELS.crate; raft.put(q.x, q.y, DECK, (q.turn || 0) * Math.PI / 2, m => { M.still?.(m, q); M.tall?.(m, q); M.alive?.(m, 0, { ...q, night: 0, wind: [0.4, 0], blow: 0.1, furled: 0.92, turn: 0 }); }); } raft.fresh = true; } const T = squares(R.tiles), xs = T.map(q => q[0]), ys = T.map(q => q[1]); solids.push({ m: raft, still: true, at: [-(Math.min(...xs) + Math.max(...xs) + 1) / 2, -(Math.min(...ys) + Math.max(...ys) + 1) / 2 - 0.4, -SEA + 0.03 * Math.sin(t * 0.9), 1] }); }
    const foot = site.ground(0); if (x0 < 0.5 && x1 > -0.5) { loose.rope(Array.from({ length: 14 }, (_, i) => [0.05 * Math.sin(i * 1.1 + t * 0.5), -0.15, -foot * i / 13]), d.onLine ? 0.04 : 0.028, d.onLine ? [255, 232, 188] : C.rope); for (let k = 5; k < foot; k += 5) loose.ball(0, -0.15, -k, 0.075, k % 10 ? C.rope : C.flag, { n: 7 }); }
    for (const q of site.things) if (seen(q.x, q.y)) solids.push({ m: model(q.kind, m => piece(m, q.kind, 1)), still: true, at: [q.x, 0.05, -q.y - 0.29 + (q.loose ? 0.05 * Math.sin(t * 1.3 + q.id) : 0), 0.95] });
    for (const q of site.fish) if (seen(q.x, q.y)) fish(loose, q.x, 0, -q.y, q.vx < 0 ? -1 : 1, 1.15, t * 7 + q.id, [224, 150, 96], clamp((q.vy || 0) * 0.3, -0.5, 0.5));
    for (const f of site.fry) for (const [i, q] of f.all.entries()) { const x = f.x + q[0] + q[2], y = f.y + q[1] + q[3]; if (seen(x, y)) fish(loose, x, -0.9 + 1.0 * hash(i, 3), -y, f.way, 0.36, t * 11 + i, [176, 198, 204]); }
    for (const q of site.hunters) if (seen(q.x, q.y, 3)) hunter(loose, q); for (const q of site.jellies) if (seen(q.x, q.y)) jelly(loose, q, lamps);
    for (const q of site.glows) if (!q.taken && seen(q.x, q.y)) { const p = 0.86 + 0.14 * Math.sin(t * 1.9 + q.beat), col = [150, 240, 206]; if (q.grows) for (let i = 0; i < 6; i++) { const a = i * 1.05 + q.beat, l = 0.16 + 0.16 * hash(i, q.beat), X = q.x + Math.cos(a) * 0.13, D = Math.sin(a) * 0.12, z = -q.y - 0.28; loose.limb([X, D, z], [X + 0.03 * Math.sin(t + i), D, z + l], 0.02, 0.016, [120, 150, 140], { n: 5 }); loose.ball(X + 0.03 * Math.sin(t + i), D, z + l, 0.06, col, { n: 7, sz: 0.7, glow: 0.75 * p }); } else for (let i = 0; i < 9; i++) { const u = i / 9 * 6.28 + t * 0.4 + q.beat, r = 0.15 + 0.04 * Math.sin(t * 1.3 + i); loose.ball(q.x + Math.cos(u) * r, Math.sin(u * 2) * 0.05, -q.y + Math.sin(u) * r * 0.7, 0.045, col, { n: 6, glow: 0.8 * p }); } glow(q.x, 0.3, -q.y, 0.75, col, 0.34 * p); lamps.push([q.x, 0.35, -q.y + 0.1, 2.5, [0.42, 0.92, 0.74], 0.72 * p]); }
    if (d.bell && seen(d.bell.x, d.bell.y)) { const b = d.bell, full = b.air === Infinity ? 1 : clamp(b.air / b.full, 0, 1); loose.rope([[b.x, -0.1, 0], [b.x, -0.1, -b.y + 0.6]], 0.028, C.rope); loose.turned(b.x, -0.1, [[0.52, -b.y - 0.45], [0.5, -b.y - 0.1], [0.42, -b.y + 0.3], [0.2, -b.y + 0.55], [0.05, -b.y + 0.62]], C.cask, { n: 12, bands: [1] }); if (full > 0.01) { glow(b.x, 0.6, -b.y - 0.2, 0.9 * full + 0.2, [168, 236, 240], 0.4); lamps.push([b.x, 0.5, -b.y - 0.5, 2.2, [0.5, 0.8, 0.84], 0.4 * full]); } }
    solids.push(swimmer(d, dt, lamps, S), { m: loose });
    // The skin of the water, and specks that drift in it.
    if (y0 < 0.6) { const H = S.hours, col = H.low.map((c, i) => (c * 0.45 + H.light[i] * 0.55) * 255 * lerp(0.45, 1, S.light)), W = x => -0.05 * (Math.sin(x * 0.9 + t * 1.25) * 0.6 + Math.sin(x * 1.7 - t * 1.9) * 0.4), u = 1.6 / S.px, N = 40; for (let i = 0; i < N; i++) { const a = lerp(x0, x1, i / N), b = lerp(x0, x1, (i + 1) / N); flats.quad([a, 1, W(a) + u + S.tilt], [b, 1, W(b) + u + S.tilt], [b, 1, W(b) - u + S.tilt], [a, 1, W(a) - u + S.tilt], col, { n: [0, 1, 0], e: 5, glow: 0.8 }); } }
    for (let i = 0; i < 46; i++) { const wx = x1 - x0, wy = y1 - y0, x = x0 + (((hash(i, 1) * 41 + t * 0.05 - x0) % wx) + wx) % wx, y = y0 + (((hash(i, 2) * 31 + t * 0.09 - y0) % wy) + wy) % wy; if (y > 0.4) glow(x, 0.8, -y, 0.03 + 0.03 * hash(i, 4), [206, 232, 222], 0.35 * (0.25 + 0.75 * Math.exp(-y / 9) * S.left) + 0.10); }
    const L = new Float32Array(40), LC = new Float32Array(30); lamps.slice(0, 1).concat(lamps.slice(1).sort((a, b) => Math.hypot(a[0] - d.x, a[2] + d.y) - Math.hypot(b[0] - d.x, b[2] + d.y))).slice(0, 10).forEach((l, i) => { L.set([l[0], l[1], l[2], l[3]], i * 4); LC.set(l[4].map(c => c * l[5]), i * 3); });
    const sun = [-0.34, 0.40, 0.85], sl = Math.hypot(...sun), dir = sun.map(q => q / sl), R = Math.hypot(S.W, S.H) / S.px * 0.52 + 2.6, H = S.hours, midx = S.x + (S.W / 2 - S.cx) / S.px, midy = S.y + (S.H / 2 - S.cy) / S.px, snap = R / 16;
    E.draw({ w, h, solids, flats, u: { uC: new Float32Array(['top', 'low', 'sun', 'far', 'water', 'deep', 'light', 'shade'].flatMap(k => H[k])), uHue: S.hue, uSun: dir, uS: axes(dir), uSm: [Math.round(midx / snap) * snap, -1.5, Math.round(-midy / snap) * snap, R], uV: [S.x, -S.y, S.px * pr, S.tilt], uScr: [S.cx * pr, S.cy * pr, w, h], uD: [S.left * lerp(1, 0.35, S.night), S.reach, site.deep, S.light], uLamp: L, uLampC: LC, uFear: S.fear, uT: t % 4000, uFloor: site.deep } });
    ctx.drawImage(glass, 0, 0, S.W, S.H); v.shapes = E.corners; return true;
  };
  v.speed = () => `solid dive   ${E.corners / 4 | 0} shapes`;
  return v;
}
