// The deck itself: planks, the logs under them and what ties them together, from any set of squares. It is built again only when a square is added or taken.
import { C, hash, LIT, mix, PLANK } from './mesh.js';
export const DECK = 0.24, SEA = -0.16;
const key = (i, j) => i + ',' + j;
export const squares = tiles => [...tiles].map(k => k.split(',').map(Number));
export function deckMesh(m, tiles, skin = null) {
  const coat = (i, j, c) => !!skin?.get(key(i, j))?.includes(c);
  m.clear(); const has = (i, j) => tiles.has(key(i, j)), T = squares(tiles);
  // Planks run along x, in lengths that differ from row to row, each with a colour of its own.
  const rows = new Map(); for (const [i, j] of T) { if (!rows.has(j)) rows.set(j, []); rows.get(j).push(i); }
  for (const [j, list] of rows) { list.sort((a, b) => a - b); let from = 0; for (let q = 1; q <= list.length; q++) if (q === list.length || list[q] !== list[q - 1] + 1) { const x0 = list[from], x1 = list[q - 1] + 1; from = q;
    for (let p = 0; p < 4; p++) { const y0 = j + p / 4, y1 = y0 + 1 / 4, r = j * 4 + p, off = Math.floor(hash(r, 5) * 4), end0 = 0.05 * hash(r, x0), end1 = 0.05 * hash(r, x1 + 9); for (let a = x0; a < x1;) { let b = a + 1; while (b < x1 && (b + off) % 4) b++; const h = hash(r, Math.floor((a + off) / 4)), col = h > 0.88 ? mix(C.deck, C.log, 0.5) : h < 0.12 ? mix(C.deck, C.linen, 0.42) : h < 0.2 ? mix(C.deck, C.hull, 0.3) : C.deck, k = 0.86 + 0.22 * hash(r * 3, a), A = a === x0 ? a - end0 : a, B = b === x1 ? b + end1 : b, z = DECK + 0.012 * hash(r, a + 40);
      m.quad([A, y0, z], [B, y0, z], [B, y1, z], [A, y1, z], col, { n: [0, 0, 1], e: PLANK, k }); if (b === x1) m.quad([B, y0, z], [B, y1, z], [B, y1, z - 0.07], [B, y0, z - 0.07], col, { n: [1, 0, 0], e: LIT, k }); if (a === x0) m.quad([A, y0, z], [A, y1, z], [A, y1, z - 0.07], [A, y0, z - 0.07], col, { n: [-1, 0, 0], k }); a = b; } } } }
  for (const [i, j] of T) { const S = !has(i, j + 1), N = !has(i, j - 1), E = !has(i + 1, j), W = !has(i - 1, j);
    if (S) m.box(i, j + 0.955, 1, 0.045, DECK - 0.075, 0.075, C.deck, { k: 0.9 }); if (N) m.box(i, j, 1, 0.045, DECK - 0.075, 0.075, C.deck, { k: 0.9 });
    // Logs along y, two to a square. Their cut ends show where the raft ends.
    for (const q of [0.25, 0.75]) { const x = i + q, y0 = N ? j - 0.10 - 0.06 * hash(i * 2 + q, j) : j, y1 = S ? j + 1.12 + 0.07 * hash(i * 2 + q, j + 1) : j + 1, r = 0.228 + 0.02 * hash(i * 4 + q * 4, 2), col = C.log.map(v => v * (0.9 + 0.2 * hash(i * 2 + q * 4, 1))); if (!(S || N || E || W) || coat(i, j, 's')) continue; m.limb([x, y0, -0.055], [x, y1, -0.055], r, r, col, { n: 12, cut: C.log }); for (const [on, y, s] of [[S, y1, 1], [N, y0, -1]]) if (on) { const at = f => Array.from({ length: 12 }, (_, a) => [x + Math.cos(a / 12 * 6.283) * r * f, y + s * 0.004 * (1 + (1 - f) * 3), -0.055 + Math.sin(a / 12 * 6.283) * r * f]); for (const [f, k] of [[0.86, 1], [0.60, 0.82], [0.50, 1.04], [0.24, 0.80], [0.15, 1.04]]) m.poly(at(f), C.cut, { n: [0, s, 0], k }); } }
    // Lashings: over the edge plank and round the log.
    const tie = (x, y, s) => { for (const o of [-0.045, 0.045]) { m.rope([[x + o, y - s * 0.15, DECK + 0.02], [x + o + 0.012, y + s * 0.015, DECK + 0.022], [x + o * 0.9, y + s * 0.05, DECK - 0.09], [x + o * 0.8, y + s * 0.05, -0.22]], 0.019, C.rope); } }; if (S && !coat(i, j, 's')) for (const q of [0.25, 0.75]) if (hash(i * 2 + q, j) < 0.85) tie(i + q, j + 1, 1); if (N && !coat(i, j, 's')) for (const q of [0.25, 0.75]) tie(i + q, j, -1);
    if (E) { m.box(i + 0.962, j, 0.05, 1, DECK - 0.15, 0.085, C.wood); } if (W) m.box(i - 0.012, j, 0.05, 1, DECK - 0.15, 0.085, C.wood); }
  if (skin?.size) for (const [i, j] of T) {
    // Lashed with twisted cord: two turns over every seam between planks, above each log.
    if (coat(i, j, 'l')) { const z = DECK + 0.022; for (const q of [0.25, 0.75]) for (const p of [0, 0.25, 0.5, 0.75]) { const x = i + q, y = j + p, h = 0.095; if (!p && !has(i, j - 1)) continue; for (const o of [-0.042, 0.042]) m.rope([[x + o, y - h, z - 0.016], [x + o + 0.006, y, z + 0.006], [x + o, y + h, z - 0.016]], 0.023, o > 0 ? TWINE : CORD, { n: 4 }); } }
    // A smooth skin of flattened plastic: it closes the sides, and shows a little between the planks.
    if (coat(i, j, 's')) { const S = !has(i, j + 1), N = !has(i, j - 1), E = !has(i + 1, j), W = !has(i - 1, j), lo = -0.30, h = DECK - 0.07 - lo, w = 0.11, side = (x, y, a, b) => m.box(x, y, a, b, lo, h, SMOOTH, { seams: 2 }); if (S) side(i, j + 1, 1, w); if (N) side(i, j - w, 1, w); const y0 = N ? j - w : j, y1 = S ? j + 1 + w : j + 1; if (E) side(i + 1, y0, w, y1 - y0); if (W) side(i - w, y0, w, y1 - y0); for (const p of [0.25, 0.5, 0.75]) m.quad([i, j + p - 0.013, DECK + 0.014], [i + 1, j + p - 0.013, DECK + 0.014], [i + 1, j + p + 0.013, DECK + 0.014], [i, j + p + 0.013, DECK + 0.014], SMOOTH, { n: [0, 0, 1], k: 0.7 }); }
  }
  m.fresh = true; return m;
}
/** What has been done to the squares, as one word, to tell when the deck has to be built again. */
export const coats = skin => (skin?.size ? '|' + [...skin].filter(q => q[1]).map(q => q.join(':')).sort().join(' ') : '');
const SMOOTH = [138, 192, 190], CORD = mix(C.rope, C.log, 0.55), TWINE = mix(C.rope, C.deck, 0.45);
/** How far each point of the water is from the raft, as a small picture: 0 at the wood, 255 at 3 m. */
export function hullField(tiles, N = 64) {
  const T = squares(tiles), xs = T.map(t => t[0]), ys = T.map(t => t[1]), x0 = Math.min(...xs) - 3.2, y0 = Math.min(...ys) - 3.2, w = Math.max(...xs) + 1 + 3.2 - x0, h = Math.max(...ys) + 1 + 3.2 - y0, out = new Uint8Array(N * N), rim = T.filter(([i, j]) => !(tiles.has(key(i + 1, j)) && tiles.has(key(i - 1, j)) && tiles.has(key(i, j + 1)) && tiles.has(key(i, j - 1))));
  for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const x = x0 + (a + 0.5) / N * w, y = y0 + (b + 0.5) / N * h; let d = 9; for (const [i, j] of rim) { const dx = Math.max(i - x, 0, x - i - 1), dy = Math.max(j - 0.1 - y, 0, y - j - 1.12); d = Math.min(d, dx * dx + dy * dy); } out[b * N + a] = Math.min(255, Math.sqrt(d) / 3 * 255); }
  return { box: [x0, y0, w, h], bytes: out, N };
}
