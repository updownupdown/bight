// Small pictures of solid things: for the bag, chests, the build menu and the tech tree. Worked out once, without the graphics chip, so they also show in the plain drawing.
import { INK } from '../look/hours.js';
import { SIZE, makeMesh } from './mesh.js';
import { MODELS } from './models.js';
import { PIECES } from './pieces.js';
import { THINGS3 } from './things.js';
<<<<<<< HEAD
const AS = { siltjar: 'silt', box: 'chest', section: 'deckstep', deck: 'deckstep', glass: 'float', bottles: 'bundle', bundles: 'bundle', boil: 'still', raw: 'fish', floats: 'barrel', keel: 'iron', hull: 'plastic', crates: 'chest' };
=======
const AS = { siltjar: 'silt', box: 'chest', section: 'deckstep', deck: 'deckstep', glass: 'float', bottles: 'bundle', bundles: 'bundle', boil: 'still', raw: 'fish', floats: 'barrel', keel: 'iron', crates: 'chest2', lashed: 'lashdeck' };
>>>>>>> fbd457f (Drawn: the large chest, lashed and smooth deck squares, jugs that fill beside the rain catcher and the sun still, a rolled sail on the wheel)
/** From where a thing is seen, where it isn't the usual way: a turn, and how steep. */
const VIEW = { goggles: [0.35, 0.42], sail2: [0.45, 0.30], log: [0.3, 0.3], star: [0.35, 0.3], line: [0.4, 0.3], bedroll: [0.9, 0.75], skin: [0.6, 0.9], fins: [0.5, 0.95], fish: [0.3, 0.3], net: [0.3, 0.3], air: [0.6, 0.45] };
const LIGHT = (l => l.map(v => v / Math.hypot(...l)))([-0.62, 0.42, 0.80]), HIGH = [255, 244, 226], LOW = [96, 104, 140];
/** Builds the thing and hands back its corners, or null if there is no such thing. */
export function solid(kind) {
  const id = AS[kind] || kind, m = makeMesh(512); m.lights = []; m.glows = []; if (THINGS3[id]) THINGS3[id](m); else if (MODELS[id]) { MODELS[id].still?.(m, { n: 4 }); MODELS[id].tall?.(m); MODELS[id].alive?.(m, 0.4, { night: 0, blow: 0.7, wind: [0.5, 0.5], open: 0, n: 4 }); } else if (PIECES[id]) PIECES[id](m, 1); else return null;
  return { id, m };
}
/** The picture, px by px points, clear around. */
export function portrait(kind, px, newCanvas) { const w = work(kind, px, newCanvas); for (;;) { const q = w.next(); if (q.done) return q.value; } }
/** The same, with many places to stop and go on later. */
function* work(kind, px, newCanvas) {
  const cv = newCanvas(px, px), g = cv.getContext('2d'), img = g?.createImageData?.(px, px); if (!img?.data) return null; const s = solid(kind); if (!s || !s.m.n) return null; const [az, tilt] = VIEW[s.id] || [Math.PI / 4, 0.56], b = s.m.bytes(), n = s.m.n, F = new Float32Array(b.buffer, b.byteOffset, n * SIZE / 4), I = new Int8Array(b.buffer, b.byteOffset, n * SIZE), co = Math.cos(az), si = Math.sin(az), st = Math.sin(tilt), ct = Math.cos(tilt);
  // Seen from the front: across, down and how near. Then everything is made to fit.
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const o = i * 9, x = F[o], y = F[o + 1], z = F[o + 2], u = x * co - y * si, v = x * si + y * co; X[i] = u; Y[i] = v * st - z * ct; Z[i] = v * ct + z * st; x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); }
  const Q = px > 80 ? 2 : 3, N = px * Q, pad = N * 0.07, k = (N - pad * 2) / Math.max(x1 - x0, y1 - y0, 0.2), ox = N / 2 - (x0 + x1) / 2 * k, oy = N / 2 - (y0 + y1) / 2 * k, near = new Float32Array(N * N).fill(-1e9), C = new Uint8Array(N * N * 3), V = [si * ct, co * ct, st], thin = 1 / k;
  yield; for (let i = 0; i < n; i += 3) {
    if (i % 48 === 0) yield; const kind = I[i * SIZE + 15]; if (kind === 4 || kind === 5) continue; const ax = X[i] * k + ox, ay = Y[i] * k + oy, bx = X[i + 1] * k + ox, by = Y[i + 1] * k + oy, cx = X[i + 2] * k + ox, cy = Y[i + 2] * k + oy, D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-6) continue;
    const l = Math.max(0, Math.floor(Math.min(ax, bx, cx))), r = Math.min(N - 1, Math.ceil(Math.max(ax, bx, cx))), t = Math.max(0, Math.floor(Math.min(ay, by, cy))), d = Math.min(N - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = t; y <= d; y++) for (let x = l; x <= r; x++) {
      const p = x + 0.5, q = y + 0.5, wb = ((p - ax) * (cy - ay) - (cx - ax) * (q - ay)) / D, wc = ((bx - ax) * (q - ay) - (p - ax) * (by - ay)) / D, wa = 1 - wb - wc; if (wa < -1e-4 || wb < -1e-4 || wc < -1e-4) continue; const z = Z[i] * wa + Z[i + 1] * wb + Z[i + 2] * wc, at = y * N + x; if (z <= near[at]) continue; near[at] = z;
      const mixed = f => f(i) * wa + f(i + 1) * wb + f(i + 2) * wc; let nx = mixed(j => I[j * SIZE + 12]), ny = mixed(j => I[j * SIZE + 13]), nz = mixed(j => I[j * SIZE + 14]); const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L; if (nx * V[0] + ny * V[1] + nz * V[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const hit = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]), eu = mixed(j => F[j * 9 + 5]), ev = mixed(j => F[j * 9 + 6]), ew = F[i * 9 + 7], eh = F[i * 9 + 8], glow = b[i * SIZE + 19] / 255; let tone = 0.22 + 0.15 * nz + 0.74 * hit, cut = 1;
      if (kind === 1 && Math.min(eu, ev) < thin * 3) tone += 0.16; else if (kind === 2 || kind === 6) { if (ev < thin * 3) tone += 0.1; if (eh - ev < thin * 3.2) cut = 0.66; } else if (kind === 3 && Math.min(eu, ew - eu, ev, eh - ev) < thin * 3) cut = 0.66;
      tone = Math.min(1.12, tone); for (let c = 0; c < 3; c++) { const col = mixed(j => b[j * SIZE + 16 + c]) * cut, lit = col * (LOW[c] + (HIGH[c] - LOW[c]) * tone) / 255 * (0.72 + 0.42 * tone); C[at * 3 + c] = Math.min(255, lit + (col * 1.05 - lit) * glow); }
    }
  }
  // A dark line around it, so it stands out on any ground, and from many points one.
  const R = Math.max(2, Math.round(N * 0.012)), full = new Uint8Array(N * N), INKED = INK.map(v => (v <= 1 ? v * 255 : v)); for (let y = 0; y < N; y++) { if (y % 12 === 0) yield; for (let x = 0; x < N; x++) if (near[y * N + x] > -1e8) for (let dy = -R; dy <= R; dy++) { const w = Math.floor(Math.sqrt(R * R - dy * dy)), yy = y + dy; if (yy >= 0 && yy < N) for (let q = Math.max(0, x - w); q <= Math.min(N - 1, x + w); q++) full[yy * N + q] = 1; } }
  for (let y = 0; y < px; y++) { if (y % 8 === 0) yield; for (let x = 0; x < px; x++) { let r = 0, gg = 0, bb = 0, a = 0; for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const at = (y * Q + j) * N + x * Q + i; if (near[at] > -1e8) { r += C[at * 3]; gg += C[at * 3 + 1]; bb += C[at * 3 + 2]; a++; } else if (full[at]) { r += INKED[0]; gg += INKED[1]; bb += INKED[2]; a++; } } const o = (y * px + x) * 4; if (a) { img.data[o] = r / a; img.data[o + 1] = gg / a; img.data[o + 2] = bb / a; img.data[o + 3] = a / (Q * Q) * 255; } } }
  g.putImageData(img, 0, 0); return cv;
}

/** Every picture, kept. ask(kind) gives it at once if it is there; else it is made in a quiet moment, one at a time, and what was there before shows until then. */
export function makePictures(newCanvas, px = 112) {
  const kept = new Map(), want = []; let busy = false; const later = globalThis.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 200 }) : f => setTimeout(f, 12);
  // A little at a time, so that no picture of the game has to wait for one of these.
  let now = null, doing = null; const SLICE = 2.5, next = () => { const t0 = performance.now(); do { if (!now) { doing = want.shift(); if (doing === undefined) { busy = false; return; } if (kept.has(doing)) continue; now = work(doing, px, newCanvas); } let q = null, done = true; try { const r = now.next(); q = r.value ?? null; done = !!r.done; } catch (e) { console.warn('no picture of', doing, e); } if (done) { kept.set(doing, q); now = null; } } while (performance.now() - t0 < SLICE); later(next); };
  const add = kind => { if (kept.has(kind) || want.includes(kind) || (now && doing === kind)) return; want.push(kind); if (!busy) { busy = true; later(next); } };
  return { ask(kind) { const q = kept.get(kind); if (q === undefined) add(kind); return q || null; }, /** At once, for tests and still pictures. */ now(kind) { if (!kept.get(kind)) kept.set(kind, portrait(kind, px, newCanvas)); return kept.get(kind); }, warm: list => list.forEach(add), kept };
}
