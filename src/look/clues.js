// The signs that rare places and rare creatures give, on the painted sea: seen from above, and on the horizon.
// rust: a stain that runs downwind. gulls: circling at midday. divers: birds that drop. shade: something large under the surface. bell: rings from its side. shimmer, cold: lights by night.
import { clamp, lerp } from '../util.js';
const h = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, INKY = [8, 12, 18, 255], PALE = [240, 246, 238, 255];
export function makeClues({ put, bloom, shine, rope }) {
  const gull = (x, y, a, z, up, flap, al) => { put('gull', x + up * 0.7, y + up, { a, sx: z, sy: z, al: al * 0.30, col: INKY, shine: 1 }); put('gull', x, y, { a, sx: z * (0.82 + 0.26 * Math.sin(flap)), sy: z, al }); };
  return {
    /** What lies in or on the water. R: [x, y] of the raft, s: px to the metre. All in metres, y down. */
    water(A, t, s, R, night) {
      for (const k of A.clues || []) {
        const x = k.x, y = -k.y, seen = clamp(k.near * 3, 0, 1), a = k.to * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), n = k.seed % 97;
        if (k.kind === 'rust') {
          // It wells up over the wreck, and the wind draws it out into threads that fray.
          const L = 320, at = (u, o) => [x + dx * L * u - dy * o, y + dy * L * u + dx * o], bend = u => Math.sin(u * 5 + n) * 14 * u, al = seen * (1 - 0.5 * night);
          for (let i = 0; i < 30; i++) { const u = (i / 30 + t * 0.0025) % 1, w = 7 + 32 * u ** 0.8, [p, q] = at(u, bend(u) + (h(i, n) - 0.5) * w * 0.8); put('soft', p, q, { a: a + Math.PI / 2, sx: 58 * (0.8 + 0.5 * h(i, 3)), sy: w * 2.3, al: 0.40 * al * (1 - u) ** 0.9 * Math.min(1, u * 12 + 0.4), col: [lerp(142, 176, u), lerp(62, 104, u), lerp(34, 64, u), 255], shine: 0.35 }); }
          for (let j = 0; j < 7; j++) { const o = (j - 3) / 3, P = []; for (let i = 0; i <= 22; i++) { const u = 0.01 + i / 22 * (0.45 + 0.4 * h(j, n)), w = (4 + 30 * u); P.push(at(u, bend(u) + o * w * 0.75 + Math.sin(u * 16 + j * 2.6 + t * 0.25) * w * 0.22 + Math.sin(u * 41 + j) * w * 0.06)); } rope(P, Math.max(1.3 / s, 1.1 + h(j, 2)), [186, 96, 54, 62 * al], { tip: 0.1, shine: 0.3 }); }
          for (let i = 0; i < 4; i++) { const p = (t * 0.10 + i / 4) % 1; put('soft', x, y, { sx: 10 + 34 * p, sy: 9 + 28 * p, al: 0.55 * al * (1 - p), col: [112, 46, 28, 255], shine: 0.3 }); }
        }
        if (k.kind === 'shimmer') {
          // A bed of small lights that breathe together, green in the middle and gold at the rim.
          const beat = 0.5 + 0.5 * Math.sin(t * 1.1 + n), al = seen * 0.9 + 0.1; bloom(x, y, 78, [120, 255, 176, 255], (0.10 + 0.10 * beat) * al); bloom(x, y, 40, [206, 255, 150, 255], (0.14 + 0.16 * beat) * al); shine(x, y, 90, [0.55, 0.95, 0.55], (0.5 + 0.4 * beat) * al);
          for (let i = 0; i < 26; i++) { const q = i * 2.4 + n, r = 6 + 46 * Math.sqrt(h(i, n)), b = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.1 + n - r * 0.05 + h(i, 5))), px = x + Math.cos(q) * r + Math.sin(t * 0.3 + i) * 1.5, py = y + Math.sin(q) * r * 0.85, col = i % 3 ? [150, 255, 190, 255] : [255, 236, 140, 255]; bloom(px, py, Math.max(4.4, 3 / s), col, 0.75 * b * al); put('soft', px, py, { sx: Math.max(1.5, 1.4 / s), sy: Math.max(1.5, 1.4 / s), col: [240, 255, 226, 255], al: b * al, shine: 1 }); }
        }
        if (k.kind === 'cold') { const al = clamp(0.35 + k.near, 0, 1), b = 0.8 + 0.2 * Math.sin(t * 0.5 + n), px = x + Math.sin(t * 0.09 + n) * 12, py = y + Math.cos(t * 0.07 + n) * 9; bloom(px, py, 54, [96, 136, 255, 255], 0.30 * al * b); bloom(px, py, 20, [170, 200, 255, 255], 0.55 * al * b); put('soft', px, py, { a: t * 0.09 + n, sx: 20, sy: 9, col: [226, 236, 255, 255], al: 0.9 * al * b, shine: 1 }); shine(px, py, 60, [0.42, 0.56, 1], 0.8 * al); }
        if (k.kind === 'shade') { const q = t * 0.12 + n, R0 = 30, px = x + Math.cos(q) * R0, py = y + Math.sin(q) * R0 * 0.8, z = clamp(6.5 / s, 1, 5) * 7, f = Math.sin(t * 0.9); put('rayTop', px, py, { a: Math.atan2(Math.cos(q) * 0.8, -Math.sin(q)), sx: z, sy: z * (0.94 + 0.10 * f), al: 0.80 * seen, haze: 0.10, col: [16, 34, 42, 255] }); }
        if (k.kind === 'bell') {
          // The sound itself: rings that come from its side and run past the raft.
          const b = Math.atan2(y - R[1], x - R[0]), al = 0.35 + 0.65 * k.near; for (let i = 0; i < 3; i++) { const u = (t * 0.16 + i / 3) % 1, d = (200 - 190 * u) / s, w = (0.34 + 0.20 * u), r = (120 + 90 * u) / s, cx = R[0] + Math.cos(b) * (d + r), cy = R[1] + Math.sin(b) * (d + r), P = Array.from({ length: 17 }, (_, j) => { const e = b + Math.PI + (j / 16 - 0.5) * 2 * w; return [cx + Math.cos(e) * r, cy + Math.sin(e) * r]; }), e = Math.sin(u * Math.PI); for (const [lw, o] of [[9, 0.12], [2.6, 0.75]]) rope(P, lw / s, [250, 222, 150, 255 * o * al * e], { shine: 0.8 }); }
        }
      }
    },
    /** What flies over it. */
    air(A, t, s) {
      for (const k of A.clues || []) {
        const x = k.x, y = -k.y, seen = clamp(k.near * 3, 0, 1), n = k.seed % 97, z = clamp(5 / s, 1, 6) * 3.4;
        if (k.kind === 'gulls') { for (let i = 0; i < 9; i++) { const q = t * (0.35 + 0.05 * (i % 3)) + i * 0.72, r = 14 + 6 * (i % 4) + z; gull(x + Math.cos(q) * r, y + Math.sin(q) * r * 0.8, q + Math.PI, z, 5, t * 5 + i * 2, 0.95); } for (let i = 0; i < 6; i++) { const u = 1 - ((t * 0.03 + i / 6) % 1), q = n + i * 1.05; gull(x + Math.cos(q) * u * 330, y + Math.sin(q) * u * 330, q - Math.PI / 2, z, 6, t * 8 + i, Math.min(1, u * 5, (1 - u) * 6) * 0.9); } }
        if (k.kind === 'divers') for (let i = 0; i < 7; i++) {
          const q = t * 0.4 + i * 1.37, m = Math.floor(q), u = q - m, px = x + (h(m + 1, i + n) - 0.5) * 48, py = y + (h(m + 7, i) - 0.5) * 38, a = h(i, m) * 6.28;
          if (u < 0.6) gull(px, py - 12 * z / 5, a + u * 1.5, z, 9, t * 10 + i, Math.min(1, u * 5) * seen); else if (u < 0.68) { const e = (u - 0.6) / 0.08; put('gull', px, py - 12 * z / 5 * (1 - e), { a: Math.PI, sx: z * 0.35, sy: z * (1.1 - 0.4 * e), al: seen }); }
          else { const e = (u - 0.68) / 0.32, r = (2 + 7 * e) * z / 3; put('soft', px, py, { sx: r * 0.9, sy: r * 0.8, al: 0.8 * (1 - e) ** 2 * seen, col: PALE, shine: 0.6 }); rope(Array.from({ length: 19 }, (_, j) => [px + Math.cos(j / 18 * 6.2832) * r, py + Math.sin(j / 18 * 6.2832) * r * 0.85]), 1.5 / s, [240, 246, 238, 200 * (1 - e) * seen], { shine: 0.5 }); }
        }
      }
    },
    /** On the horizon. x, y: its place on the water line in metres; mt: metres to a px. Hands back how far above or below that its mark stands, in px, or null if it isn't one of these. */
    far(s, x, y, mt, t, night) {
      const N = s.near, flat = (cx, cy, w, hh, col, al, o = {}) => put('soft', cx, cy, { sx: w * mt / 0.8, sy: hh * mt / 0.8, col, al, far: 1, ...o });
      if (s.kind === 'rust') { flat(x, y + (4 + 9 * N) * mt, 90 + 190 * N, 6 + 13 * N, [150, 70, 38, 255], 0.55 + 0.35 * N, { shine: 0.3 }); for (let i = 0; i < 4; i++) put('crest', x + ((h(i, 2) - 0.5) * (110 + 160 * N) + Math.sin(t * 0.3 + i) * 6) * mt, y + (3 + 4 * i * (0.5 + N)) * mt, { sx: (24 + 40 * N) * mt / 0.48, sy: 1.6 * mt / 0.05, col: [222, 130, 78, 255], al: 0.5, far: 1, shine: 0.3 }); return 8; }
      if (s.kind === 'shimmer') { const b = 0.5 + 0.5 * Math.sin(t * 1.1 + s.bearing); flat(x, y - 2 * mt, 80 + 150 * N, 30 + 46 * N, [150, 255, 170, 255], (0.26 + 0.18 * b) * (0.65 + 0.35 * N), { shine: 1 }); flat(x, y + (4 + 6 * N) * mt, 80 + 150 * N, 8 + 14 * N, [214, 255, 156, 255], (0.65 + 0.35 * b) * (0.65 + 0.35 * N), { shine: 1 }); for (let i = 0; i < 9; i++) { const u = (t * 0.10 + h(i, 4)) % 1; put('soft', x + ((h(i, 1) - 0.5) * (70 + 110 * N) + Math.sin(t + i) * 3) * mt, y - u * (16 + 40 * N) * mt, { sx: 2.6 * mt / 0.4, sy: 2.6 * mt / 0.4, col: i % 3 ? [180, 255, 190, 255] : [255, 236, 150, 255], al: Math.sin(u * Math.PI) * 0.9, shine: 1, far: 1 }); } return 4; }
      if (s.kind === 'cold') { flat(x, y + (3 + 5 * N) * mt, 60 + 110 * N, 9 + 15 * N, [104, 144, 255, 255], 0.55 + 0.3 * N, { shine: 1 }); flat(x, y + (3 + 4 * N) * mt, 20 + 36 * N, 4 + 6 * N, [220, 232, 255, 255], 0.9, { shine: 1 }); return 6; }
      if (s.kind === 'shade') { const w = 50 + 110 * N; s.sx += Math.sin(t * 0.25 + s.bearing) * w * 0.4; flat(x + Math.sin(t * 0.25 + s.bearing) * w * 0.4 * mt, y + (6 + 8 * N) * mt, w, 7 + 9 * N, [8, 24, 32, 255], 0.7); return 7; }
      if (s.kind === 'bell') { for (let i = 0; i < 3; i++) { const u = (t * 0.22 + i / 3) % 1, a = (10 + 80 * u) * mt, b = (2 + 10 * u) * mt; rope(Array.from({ length: 25 }, (_, j) => [x + Math.cos(j / 24 * 6.2832) * a, y + 4 * mt + Math.sin(j / 24 * 6.2832) * b]), 1.7 * mt, [250, 222, 150, 255 * (1 - u) * (0.45 + 0.5 * N)], { shine: 0.8, far: 1 }); } return 3; }
      const z = (4 + 6 * N) * mt / 0.3, dark = night > 0.4 ? [120, 130, 140, 255] : [62, 72, 82, 255], bird = (px, py, f, al = 1) => put('bird', px, py, { sx: z, sy: z * (0.7 + 0.6 * Math.sin(f)), al, far: 1, haze: 0.06, col: dark });
      if (s.kind === 'gulls') { for (let i = 0; i < 9; i++) { const a = t * (0.5 + 0.07 * (i % 3)) + i * 0.8, r = z * 0.3 * (3 + (i % 3) * 1.7); bird(x + Math.cos(a) * r, y - z * 0.3 * (4.5 + (i % 4) * 1.1) + Math.sin(a) * z * 0.36, t * 8 + i); } return -(16 + 30 * N); }
      if (s.kind === 'divers') { for (let i = 0; i < 6; i++) { const q = t * 0.45 + i * 1.37, m = Math.floor(q), u = q - m, px = x + (h(m + 1, i) - 0.5) * z * 4.4, up = z * 2.2; if (u < 0.6) bird(px, y - up, t * 10 + i, Math.min(1, u * 5)); else if (u < 0.7) put('bird', px, y - up * (1 - (u - 0.6) / 0.1), { a: Math.PI / 2, sx: z * 0.9, sy: z * 0.4, far: 1, col: dark }); else { const e = (u - 0.7) / 0.3; for (const k of [-1, 0, 1]) rope([[px + k * z * 0.06, y + mt], [px + k * z * (0.12 + 0.16 * e), y + mt - z * 0.42 * (1.4 - Math.abs(k) * 0.5) * Math.sin(e * Math.PI)]], 1.8 * mt, [250, 252, 246, 230 * (1 - e)], { shine: 0.6, far: 1 }); } } return -18; }
      return null;
    },
  };
}
