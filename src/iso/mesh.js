// Builds solid things out of flat faces, for the GPU. A face has a colour, and says which of its edges catch the light.
// x y z, normal and edge kind, colour and glow, and the place on the face in metres (u v, of w h), so that edges and seams stay thin at any distance.
import { clamp, lerp } from '../util.js';
export const hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export const mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
export const C = { wood: [150, 108, 86], deck: [186, 140, 106], log: [118, 84, 74], cut: [204, 162, 120], iron: [82, 76, 94], bronze: [206, 150, 92], rope: [226, 198, 160], sail: [240, 218, 190], patch: [146, 148, 164], patch2: [204, 128, 98], flag: [212, 60, 54], hull: [70, 104, 122], cloth: [126, 78, 80], linen: [214, 196, 178], blanket: [98, 116, 142], coat: [70, 88, 118], skin: [224, 166, 132], scarf: [216, 62, 54], hat: [226, 188, 124], boot: [48, 40, 52], trouser: [88, 100, 142], sack: [178, 142, 108], stone: [142, 138, 150], rock: [96, 90, 108], clay: [186, 112, 88], cask: [128, 86, 80], copper: [202, 118, 82], pewter: [168, 176, 186], water: [104, 178, 184], fish: [186, 196, 204], glass: [150, 200, 194], bone: [230, 220, 200], void: [22, 18, 28], soot: [52, 46, 54], brick: [156, 104, 96] };
/** Edge kinds: none; light along two sides, as if the sun caught it; a plank, light on one long side and dark on the other; dark all round. */
export const NONE = 0, LIT = 1, PLANK = 2, SEAM = 3, STRAKE = 6, SIZE = 36;

export function makeMesh(room = 4096) {
  let buf = new ArrayBuffer(room * SIZE), F = new Float32Array(buf), B = new Uint8Array(buf), I = new Int8Array(buf), n = 0;
  const grow = k => { if ((n + k) * SIZE <= buf.byteLength) return; const old = B; buf = new ArrayBuffer(Math.max(buf.byteLength * 2, (n + k) * SIZE)); F = new Float32Array(buf); B = new Uint8Array(buf); I = new Int8Array(buf); B.set(old); };
  const m = {
    get n() { return n; }, /** Everything from corner a on gets this edge kind. */ kind(a, e) { for (let i = a; i < n; i++) I[i * SIZE + 15] = e; }, bytes: () => new Uint8Array(buf, 0, n * SIZE), clear() { n = 0; return m; },
    room: k => grow(k),
    /** One corner. */
    v(p, N, e, col, glow, u, v, w, h) { const i = n * 9, b = n * SIZE; F[i] = p[0]; F[i + 1] = p[1]; F[i + 2] = p[2]; I[b + 12] = N[0] * 127; I[b + 13] = N[1] * 127; I[b + 14] = N[2] * 127; I[b + 15] = e; B[b + 16] = clamp(col[0], 0, 255); B[b + 17] = clamp(col[1], 0, 255); B[b + 18] = clamp(col[2], 0, 255); B[b + 19] = glow * 255; F[i + 5] = u; F[i + 6] = v; F[i + 7] = w; F[i + 8] = h; n++; },
    /** Four corners in turn. o: { n: normal, e: edges, k: lighter or darker, glow, ns: a normal for each corner }. */
    quad(a, b, c, d, col, o = {}) {
      grow(6); const k = o.k ?? 1, q = k === 1 ? col : col.map(v => v * k), N = o.n || normal(a, b, c), L = o.ns || [N, N, N, N], w = dist(a, b), h = dist(a, d), e = o.e ?? NONE, g = o.glow || 0, cs = o.cs || [q, q, q, q];
      m.v(a, L[0], e, cs[0], g, 0, 0, w, h); m.v(b, L[1], e, cs[1], g, w, 0, w, h); m.v(c, L[2], e, cs[2], g, w, h, w, h); m.v(a, L[0], e, cs[0], g, 0, 0, w, h); m.v(c, L[2], e, cs[2], g, w, h, w, h); m.v(d, L[3], e, cs[3], g, 0, h, w, h);
    },
    /** A flat face with any number of corners, as a fan. */
    poly(P, col, o = {}) { grow((P.length - 2) * 3); const k = o.k ?? 1, q = k === 1 ? col : col.map(v => v * k), N = o.n || normal(P[0], P[1], P[2]); for (let i = 1; i < P.length - 1; i++) for (const p of [P[0], P[i], P[i + 1]]) m.v(p, N, NONE, q, o.glow || 0, 9, 9, 18, 18); },
    /** A box: x, y its corner, w and d along x and y, from z up by h. lines: boards on top. seams: boards on the sides. */
    box(x, y, w, d, z, h, col, o = {}) {
      const t = z + h, side = o.side || col, k = o.k ?? 1, S = o.seams || 1, L = o.lines || 1, run = (a, b, N) => { for (let i = 0; i < S; i++) { const z1 = t - h * i / S, z0 = t - h * (i + 1) / S; m.quad([...a, z1], [...b, z1], [...b, z0], [...a, z0], side, { n: N, e: S > 1 ? PLANK : LIT, k: k * (S > 1 ? 0.94 + 0.12 * hash(i + x * 3, y + N[0]) : 1), glow: o.glow }); } };
      run([x, y], [x + w, y], [0, -1, 0]); run([x + w, y], [x + w, y + d], [1, 0, 0]); run([x, y + d], [x + w, y + d], [0, 1, 0]); run([x, y], [x, y + d], [-1, 0, 0]);
      for (let i = 0; i < L; i++) { const a = y + d * i / L, b = y + d * (i + 1) / L; m.quad([x, a, t], [x + w, a, t], [x + w, b, t], [x, b, t], o.top || col, { n: [0, 0, 1], e: L > 1 ? PLANK : LIT, k: k * (L > 1 ? 0.92 + 0.16 * hash(i + y * 5, x) : 1), glow: o.glow }); }
    },
    /** A shape drawn across and pulled out along x (or y): lids, hulls, tents. prof: [[across, z], ...] from one foot over to the other. */
    vault(x, y, len, prof, col, o = {}) {
      const along = o.along === 'y', p3 = (a, u, z) => (along ? [x + a, y + u, z] : [x + u, y + a, z]), N = (a, za, b, zb) => { const l = Math.hypot(b - a, zb - za) || 1; return along ? [-(zb - za) / l, 0, (b - a) / l] : [0, -(zb - za) / l, (b - a) / l]; };
      for (let i = 0; i < prof.length - 1; i++) { const [a, za] = prof[i], [b, zb] = prof[i + 1], nn = N(a, za, b, zb), k = o.seams ? 0.92 + 0.16 * hash(i, 7) : 1; m.quad(p3(a, 0, za), p3(a, len, za), p3(b, len, zb), p3(b, 0, zb), col, { n: nn, e: o.seams ? PLANK : NONE, k }); for (const u of o.bands || []) m.quad(p3(a * 1.01, u, za + 0.012), p3(a * 1.01, u + (o.wide || 0.07), za + 0.012), p3(b * 1.01, u + (o.wide || 0.07), zb + 0.012), p3(b * 1.01, u, zb + 0.012), o.band || C.iron, { n: nn }); }
      if (o.open) return; for (const [u, s] of [[0, -1], [len, 1]]) m.poly(prof.map(([a, z]) => p3(a, u, z)), o.end || col, { n: along ? [0, s, 0] : [s, 0, 0] });
    },
    /** Round things standing up: barrels, pots, stumps. rings: [[radius, z], ...] from the foot up. bands: which rings are of another colour. */
    turned(x, y, rings, col, o = {}) {
      const s = o.n || 12, at = (r, z, a) => [x + Math.cos(a) * r, y + Math.sin(a) * r * (o.ry || 1), z]; for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < s; i++) { const a = i / s * 6.2832, b = (i + 1) / s * 6.2832, [r0, z0] = rings[j], [r1, z1] = rings[j + 1], up = (r0 - r1) / (Math.abs(z1 - z0) || 0.01), l = Math.hypot(1, up), f = q => [Math.cos(q) / l, Math.sin(q) / l, up / l]; m.quad(at(r1, z1, a), at(r1, z1, b), at(r0, z0, b), at(r0, z0, a), (o.bands?.includes(j) && (o.band || C.iron)) || col, { ns: [f(a), f(b), f(b), f(a)], k: o.staves ? 0.93 + 0.14 * hash(i, 3) : 1, glow: o.glow }); }
      const [r, z] = rings.at(-1); if (r > 0.012 && !o.open) m.poly(Array.from({ length: s }, (_, i) => at(r, z, i / s * 6.2832)), o.top || col, { n: [0, 0, 1], k: o.topk || 1, glow: o.topglow || o.glow || 0 });
    },
    /** A limb between two places, ra thick at one end and rb at the other, with round ends if asked. */
    limb(a, b, ra, rb, col, o = {}) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1e-6, t = d.map(v => v / l), h = Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], u = unit(cross(t, h)), w = cross(t, u), s = o.n || 8, at = (p, r, q) => { const c = Math.cos(q) * r, e = Math.sin(q) * r; return [p[0] + u[0] * c + w[0] * e, p[1] + u[1] * c + w[1] * e, p[2] + u[2] * c + w[2] * e]; }, nn = q => [u[0] * Math.cos(q) + w[0] * Math.sin(q), u[1] * Math.cos(q) + w[1] * Math.sin(q), u[2] * Math.cos(q) + w[2] * Math.sin(q)];
      for (let i = 0; i < s; i++) { const p = i / s * 6.2832, q = (i + 1) / s * 6.2832, x = nn(p), y = nn(q); m.quad(at(a, ra, p), at(a, ra, q), at(b, rb, q), at(b, rb, p), col, { ns: [x, y, y, x], k: o.k }); } if (o.round) { m.ball(...a, ra, col, { n: 6, k: o.k }); m.ball(...b, rb, col, { n: 6, k: o.k }); } else for (const [p, r, z] of [[a, ra, -1], [b, rb, 1]]) if (r > 0.02) m.poly(Array.from({ length: s }, (_, i) => at(p, r, i / s * 6.2832)), o.cut || col, { n: t.map(v => v * z), k: o.k });
    },
    ball(x, y, z, r, col, o = {}) { const s = o.n || 9, h = Math.max(4, s >> 1), sz = o.sz || 1, f = (i, j) => { const a = i / s * 6.2832, b = j / h * Math.PI; return [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), Math.cos(b)]; }, at = q => [x + q[0] * r, y + q[1] * r, z + q[2] * r * sz]; for (let j = 0; j < h; j++) { if (o.half && j >= h / 2) break; for (let i = 0; i < s; i++) { const a = f(i, j), b = f(i + 1, j), c = f(i + 1, j + 1), d = f(i, j + 1); m.quad(at(a), at(b), at(c), at(d), col, { ns: [a, b, c, d], k: o.k, glow: o.glow }); } } },
    /** A flat round, lying at height z. */
    disc(x, y, z, r, col, o = {}) { const s = o.n || 16; m.poly(Array.from({ length: s }, (_, i) => { const a = i / s * 6.2832; return [x + Math.cos(a) * r, y + Math.sin(a) * (o.ry || r), z]; }), col, { n: [0, 0, 1], ...o }); },
    /** Rope or wire through points. */
    rope(P, r, col, o = {}) { for (let i = 0; i < P.length - 1; i++) m.limb(P[i], P[i + 1], r, r, col, { n: 5, ...o }); },
    /** A cloth: at(u, v) gives each knot of a net of nu by nv. col may be a function of the square. */
    cloth(nu, nv, at, col, o = {}) { const G = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(at(i / nu, j / nv)); const g = (i, j) => G[clamp(j, 0, nv) * (nu + 1) + clamp(i, 0, nu)], nn = (i, j) => unit(cross(sub(g(i + 1, j), g(i - 1, j)), sub(g(i, j + 1), g(i, j - 1)))); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) m.quad(g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1), typeof col === 'function' ? col(i, j) : col, { ns: [nn(i, j), nn(i + 1, j), nn(i + 1, j + 1), nn(i, j + 1)], ...o }); },
    /** Tips everything from corner a on about the foot x, y, z: over towards (dx, dy) by an angle. */
    tip(a, x, y, z, dx, dy, ang) { const c = Math.cos(ang), s = Math.sin(ang), turn = (X, Y, Z) => { const f = X * dx + Y * dy, g = f * c + Z * s - f; return [X + dx * g, Y + dy * g, Z * c - f * s]; }; for (let q = a; q < n; q++) { const i = q * 9, b = q * SIZE, P = turn(F[i] - x, F[i + 1] - y, F[i + 2] - z), N = turn(I[b + 12], I[b + 13], I[b + 14]); F[i] = x + P[0]; F[i + 1] = y + P[1]; F[i + 2] = z + P[2]; for (let k = 0; k < 3; k++) I[b + 12 + k] = N[k]; } },
    /** Everything put in by f is moved to x, y, z and turned by a. */
    put(x, y, z, a, f) { const from = n; f(m); const c = Math.cos(a), s = Math.sin(a); for (let q = from; q < n; q++) { const i = q * 9, b = q * SIZE, X = F[i], Y = F[i + 1], p = I[b + 12], r = I[b + 13]; F[i] = x + X * c - Y * s; F[i + 1] = y + X * s + Y * c; F[i + 2] += z; I[b + 12] = p * c - r * s; I[b + 13] = p * s + r * c; } },
  };
  return m;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const normal = (a, b, c) => unit(cross(sub(b, a), sub(c, a)));
export { lerp };
