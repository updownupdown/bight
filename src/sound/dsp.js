// Making sound out of numbers: noise, filters, bubbles, struck things. No browser in here, so it can be measured in a test.
export const SR = 32000;
export function dice(seed) { let s = seed >>> 0 || 1; const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.in = (a, b) => a + (b - a) * r(); r.log = (a, b) => a * (b / a) ** r(); r.pick = l => l[Math.floor(r() * l.length)]; return r; }
export const buf = s => new Float32Array(Math.round(s * SR));
export const db = v => 10 ** (v / 20);
const TAU = Math.PI * 2;

export function white(s, r) { const x = buf(s); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1; return x; }
/** A value that wanders between -1 and 1 and comes back to where it began after T seconds. Slow: how many bends in that time. */
export function wander(T, r, slow = 5) {
  const p = []; let sum = 0; for (let k = 1; k <= slow; k++) { const g = r.in(0.5, 1) / Math.sqrt(k); p.push([k, g, r() * TAU]); sum += g * g; } const n = 1 / Math.sqrt(sum) / 1.1;
  return t => { let v = 0; for (const [k, g, a] of p) v += g * Math.sin(TAU * k * t / T + a); v *= n; return v > 1 ? 1 : v < -1 ? -1 : v; };
}
/** A filter: out is lp, bp or hp. f and q may change with time. With `loop` the end flows into the beginning. */
export function filt(x, out, f, q = 0.7, loop = false) {
  const N = x.length, y = new Float32Array(N), fn = typeof f === 'function', warm = loop ? Math.min(N, SR) : 0; let a = 0, b = 0, g = 0, k = 1 / q, d = 0;
  const set = i => { const h = Math.min(SR * 0.46, Math.max(10, fn ? f(i / SR) : f)); g = Math.tan(Math.PI * h / SR); d = 1 / (1 + g * (g + k)); }; set(0);
  for (let j = -warm; j < N; j++) { const i = j < 0 ? j + N : j; if (fn && (i & 31) === 0) set(i); const v0 = x[i], v3 = v0 - b, v1 = d * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; if (j >= 0) y[i] = out === 'lp' ? v2 : out === 'bp' ? v1 * k : v0 - k * v1 - v2; }
  return y;
}
export const lp = (x, f, loop, q = 0.7) => filt(x, 'lp', f, q, loop), hp = (x, f, loop, q = 0.7) => filt(x, 'hp', f, q, loop), bp = (x, f, q, loop) => filt(x, 'bp', f, q, loop);
/** Shapes a sound by a value over time. */
export const shape = (x, fn) => { for (let i = 0; i < x.length; i++) x[i] *= fn(i / SR); return x; };
/** The same for slow changes in long sounds, at a fraction of the work. */
export const sway = (x, fn) => { const H = 64; let a = fn(0); for (let i = 0; i < x.length; i += H) { const b = fn((i + H) / SR), n = Math.min(H, x.length - i); for (let j = 0; j < n; j++) x[i + j] *= a + (b - a) * j / H; a = b; } return x; };
export const gain = (x, k) => { for (let i = 0; i < x.length; i++) x[i] *= k; return x; };
/** Lays one sound into another. With `loop`, what runs past the end comes in at the beginning. */
export function lay(into, x, at = 0, k = 1, loop = false) { const s = Math.round(at * SR), N = into.length; for (let i = 0; i < x.length; i++) { let j = s + i; if (j >= N) { if (!loop) break; j %= N; } into[j] += x[i] * k; } return into; }
export const mix = (...l) => { const n = Math.max(...l.map(([x, , at = 0]) => x.length + Math.round(at * SR))), y = new Float32Array(n); for (const [x, k = 1, at = 0] of l) lay(y, x, at, k); return y; };
/** Up, stay, down: seconds for each, with soft shoulders. */
export const env = (up, stay, down) => t => (t < up ? Math.sin(t / up * Math.PI / 2) ** 2 : t < up + stay ? 1 : t < up + stay + down ? Math.cos((t - up - stay) / down * Math.PI / 2) ** 2 : 0);
export const fade = (up, tau) => t => (t < up ? t / up : Math.exp(-(t - up) / tau));

/** A bubble rings like a small bell, a little higher as it reaches the top. */
export function bubble(f, tau, rise = 0.6) { const x = buf(Math.min(0.5, tau * 7)); let a = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; a += TAU * f * (1 + rise * t / tau * 0.16) / SR; x[i] = Math.sin(a) * Math.exp(-t / tau) * Math.min(1, t / 0.0012); } return x; }
/** A thing that was struck. modes: [Hz, how loud, how long it rings]. soft: how slowly the blow lands, in seconds. */
export function struck(modes, s, soft = 0.001) {
  const x = buf(s); for (const [f, k, tau] of modes) { if (f > SR * 0.45) continue; const w = TAU * f / SR, c = 2 * Math.cos(w); let y1 = Math.sin(-w), y2 = Math.sin(-2 * w); const e = Math.exp(-1 / (tau * SR)); let g = k; for (let i = 0; i < x.length; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; x[i] += y * g * (i < soft * SR ? i / (soft * SR) : 1); g *= e; } }
  return tail(x, s * 0.55);
}
/** Lets the last few hundredths of a second fall to nothing, so nothing ends with a click. */
export function tail(x, s = 0.03) { const n = Math.min(x.length, Math.round(s * SR)); for (let i = 0; i < n; i++) { const k = i / n; x[x.length - 1 - i] *= k * k * (3 - 2 * k); } return x; }
/** Things that stick and slip: wood under strain, rope, a throat. Pulses at a changing rate through what resounds. */
export function strain(s, r, rate, modes, { rough = 0.12, air = 0 } = {}) {
  const p = buf(s); let at = 0; while (at < s) { const i = Math.floor(at * SR), k = r.in(0.6, 1); for (let j = 0; j < 14 && i + j < p.length; j++) p[i + j] += k * (1 - j / 14) * (j < 3 ? 1 : 0.4); at += (1 + r.in(-rough, rough)) / Math.max(4, rate(at / s)); }
  if (air) for (let i = 0; i < p.length; i++) p[i] += (r() * 2 - 1) * air; const y = buf(s); for (const [f, k, q] of modes) lay(y, bp(p, f, q), 0, k); return y;
}
/** A voice: a note that bends, with overtones. f gives Hz over time, 0 to 1. */
export function voice(s, f, over = [1], wob = 0, wobAt = 5) { const x = buf(s), top = over.length; let a = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length, h = f(u) * (1 + wob * Math.sin(TAU * wobAt * i / SR)); a += TAU * h / SR; let v = 0; for (let k = 0; k < top; k++) if (over[k] && h * (k + 1) < SR * 0.45) v += over[k] * Math.sin(a * (k + 1)); x[i] = v; } return x; }
/** Values along a line of points: [[0, a], [0.4, b], [1, c]]. */
export const line = pts => u => { for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i], k = (u - a) / (b - a || 1); return p + (q - p) * k * k * (3 - 2 * k); } return pts.at(-1)[1]; };
/** A dark, soft room: used under water. */
export function room(s, r, dark = 900) { const x = white(s, r); shape(x, t => Math.exp(-t / (s * 0.24)) * Math.min(1, t / 0.02)); return lp(lp(x, t => dark * Math.exp(-t / s) + 120), dark * 1.6); }

/** How loud it seems, in LUFS: the ear's own weighting. parts: the loudness of each 0.1 s, for finding the loudest or the holes. */
export function parts(chs, sr = SR, win = 0.1, cut = 0) {
  const n = Math.round(win * sr), out = new Float64Array(Math.floor(chs[0].length / n));
  for (const c of chs) { // ITU-R BS.1770: a shelf above 1.7 kHz and a cut below 38 Hz
    const V = 10 ** (3.999843853973347 / 20), K = Math.tan(Math.PI * 1681.974450955533 / sr), Q = 0.7071752369554196, Vb = V ** 0.4996667741545416, a0 = 1 + K / Q + K * K, s1 = [(V + Vb * K / Q + K * K) / a0, 2 * (K * K - V) / a0, (V - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
    const low = Math.max(38.13547087602444, cut), L = Math.tan(Math.PI * low / sr), P = cut ? 0.7071 : 0.5003270373238773, b0 = 1 + L / P + L * L, s2 = [1, -2, 1, 2 * (L * L - 1) / b0, (1 - L / P + L * L) / b0]; if (cut) { s2[0] /= b0; s2[1] /= b0; s2[2] /= b0; }
    let p1 = 0, p2 = 0, q1 = 0, q2 = 0; for (let i = 0; i < out.length * n; i++) { const v = c[i], y = s1[0] * v + p1; p1 = s1[1] * v - s1[3] * y + p2; p2 = s1[2] * v - s1[4] * y; const z = s2[0] * y + q1; q1 = s2[1] * y - s2[3] * z + q2; q2 = s2[2] * y - s2[4] * z; out[i / n | 0] += z * z; }
  }
  return Array.from(out, v => v / n);
}
const lufs = p => -0.691 + 10 * Math.log10(p + 1e-12);
export const loudness = (chs, sr = SR, cut = 0) => { const p = parts(chs, sr, 0.1, cut); return lufs(p.reduce((a, b) => a + b, 0) / p.length); };
/** The loudest fifth of a second. Short things are padded, as the ear does. */
export const loudest = (chs, sr = SR, cut = 0) => { const pad = chs.map(c => { const y = new Float32Array(c.length + Math.round(sr * 0.3)); y.set(c, Math.round(sr * 0.05)); return y; }), p = parts(pad, sr, 0.05, cut); let m = 0; for (let i = 0; i + 4 <= p.length; i++) m = Math.max(m, (p[i] + p[i + 1] + p[i + 2] + p[i + 3]) / 4); return lufs(m); };
export const peak = chs => { let m = 0; for (const c of chs) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > m) m = v; } return m; };
