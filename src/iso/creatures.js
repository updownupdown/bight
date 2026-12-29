// Everything that swims in a dive, put on the glass. sealife.js holds the first models; the ones with habits of their own are here.
// Models lie along x with the head to the right, about a metre long. What warns you shows it on its body: plates that spread, a mouth that opens, eyes that burn.
import { clamp } from '../util.js';
import { hash, mix } from './mesh.js';
import { LIFE, eye, fin, loft } from './sealife.js';
const BONE = [226, 220, 196], INKY = [34, 36, 52], MOSS = [92, 104, 88], RUST = [150, 92, 66], EMBER = [255, 140, 84], SLATE = [58, 66, 84], TAU = 6.2832;
/** More rings between those given, so that a body bends smoothly. */
const finer = (S, k) => { const out = []; for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < k; j++) out.push(S[i].map((v, q) => v + (S[i + 1][q] - v) * j / k)); out.push(S.at(-1)); return out; };

export const MORE = {
  /** One of a shoal: thin and long like sealife.js has it, in far fewer faces, since there are always several. */
  sliver(m) {
    const S = [], n = 7; for (let i = 0; i <= n; i++) { const u = i / n; S.push([-0.62 + 1.1 * u, 0.02 * Math.sin(u * 5), 0.018 + 0.075 * Math.sin(u * 2.75) ** 0.8, 0.014 + 0.045 * Math.sin(u * 2.75)]); } loft(m, S, (i, up) => (up > 0.3 ? [74, 104, 118] : up < -0.45 ? BONE : [112, 146, 152]), 6);
    for (let i = 0; i < 6; i++) { const x = -0.40 + i * 0.125, w = 0.046 * Math.sin((x + 0.62) / 1.1 * 2.75) + 0.014; m.poly([[x - 0.018, w, -0.012], [x, w, 0.006], [x + 0.018, w, -0.012], [x, w, -0.030]], [160, 255, 220], { n: [0, 1, 0], glow: 1 }); } m.limb([0.44, 0, 0.012], [0.70, 0, 0.035], 0.03, 0.006, [112, 146, 152], { n: 4 }); m.limb([0.42, 0, -0.02], [0.76, 0, -0.03], 0.03, 0.005, BONE, { n: 4 });
    for (const [a, b, c, d] of [[-0.60, 0, -0.80, 0.16], [-0.60, 0, -0.80, -0.16], [-0.36, 0.06, -0.50, 0.19], [-0.36, -0.05, -0.50, -0.17]]) fin(m, [[a, b], [c, d], [c + 0.07, b]], [74, 104, 118]); m.ball(0.36, 0.036, 0.022, 0.034, [240, 232, 176], { n: 6, glow: 0.5 }); m.ball(0.375, 0.062, 0.022, 0.018, [16, 14, 24], { n: 5 });
  },
  /** The guard: a head like a helmet, plates grown over with shells, and a body that goes away behind it. */
  warden(m) {
    const S = finer([[-0.62, 0.02, 0.07, 0.04], [-0.46, 0.02, 0.12, 0.07], [-0.24, 0.01, 0.24, 0.14], [0.02, 0, 0.35, 0.21], [0.24, 0, 0.38, 0.25], [0.44, -0.02, 0.33, 0.24], [0.60, -0.07, 0.22, 0.19], [0.68, -0.11, 0.12, 0.12]], 2);
    loft(m, S, (i, up) => (i > 9 ? mix(MOSS, INKY, up > 0.2 ? 0.15 : 0.45) : mix(mix(RUST, INKY, 0.35), i % 2 ? SLATE : RUST, 0.30 + 0.2 * (up > 0))), 16);
    // Plates of the brow, one over the other, with a pale edge.
    for (let i = 0; i < 5; i++) { const x = 0.60 - i * 0.135, h = [0.13, 0.27, 0.345, 0.375, 0.365][i], w = [0.15, 0.21, 0.24, 0.25, 0.235][i]; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const a = 0.18 + k * 0.42, b = a + 0.42, P = (q, u, o) => [x + u, s * Math.sin(q) * (w + o), Math.cos(q) * (h + o) - 0.03 * (i === 0)]; m.quad(P(a, 0.05, 0.030), P(b, 0.05, 0.030), P(b, -0.115, 0.012), P(a, -0.115, 0.012), mix(MOSS, k % 2 ? BONE : INKY, 0.16 + 0.12 * hash(i, k)), { n: [0.25, s * Math.sin(a + 0.2), Math.cos(a + 0.2)], e: 1 }); } }
    for (let i = 0; i < 12; i++) { const a = -0.3 + 1.7 * hash(i, 2), x = 0.10 + 0.42 * hash(i, 3), h = 0.37 - 0.25 * Math.max(0, x - 0.36), w = 0.25; m.turned(x, Math.sin(a) * w, [[0.030, Math.cos(a) * h - 0.01], [0.022, Math.cos(a) * h + 0.035]], mix(BONE, MOSS, 0.3 * hash(i, 4)), { n: 6, top: INKY }); }
    // Teeth like pegs in a jaw that juts, spines down the back, and a tail like a torn fan.
    m.limb([0.70, 0, -0.17], [0.36, 0, -0.30], 0.13, 0.15, mix(MOSS, INKY, 0.4), { n: 9, round: 1 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) m.limb([0.76 - i * 0.05, s * (0.03 + i * 0.026), -0.12], [0.765 - i * 0.05, s * (0.03 + i * 0.026), -0.045], 0.016, 0.009, BONE, { n: 5 });
    for (let i = 0; i < 8; i++) { const x = 0.20 - i * 0.092, z = 0.36 - 0.006 * i * i, h = 0.17 + 0.05 * Math.sin(i * 1.7); fin(m, [[x, z - 0.03], [x - 0.13, z + h - 0.02 * i], [x - 0.085, z - 0.05]], i % 2 ? mix(RUST, INKY, 0.3) : RUST); }
    for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) fin(m, [[-0.60, 0.02 + a * 0.08], [-0.90 + 0.05 * Math.abs(a), 0.02 + a * 0.34 - 0.05], [-0.92 + 0.05 * Math.abs(a), 0.02 + a * 0.34 + 0.06]], mix(RUST, SLATE, 0.3 + 0.2 * Math.abs(a))); fin(m, [[0.02, -0.33], [-0.20, -0.52], [-0.18, -0.25]], RUST); eye(m, 0.47, 0.06, 0.232, 0.062, [240, 196, 120], 0.75);
  },
  /** What it spreads when you come too close: a fan of red skin on ribs, on either side of the head. */
  flare(m) { for (const s of [-1, 1]) { const n = 7, P = (i, r) => { const a = -1.15 + i / n * 2.3; return [0.02 - 0.42 * r * (0.45 + 0.55 * Math.cos(a)), s * (0.10 + 0.20 * r), Math.sin(a) * (0.12 + 0.52 * r)]; }; for (let i = 0; i < n; i++) { m.quad(P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1), mix([196, 64, 52], EMBER, i % 2 ? 0.55 : 0.2), { n: [0.4, s * 0.8, 0.2], glow: 0.42 }); } for (let i = 0; i <= n; i++) m.limb(P(i, 0), P(i, 1.10), 0.016, 0.006, BONE, { n: 4 }); } },
  /** The hole it lives in: a ring of stones round the dark. */
  den(m) { m.ball(0, -0.25, 0, 0.40, [10, 9, 14], { n: 10, sz: 0.86 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2, r = 0.44 + 0.06 * hash(i, 1); m.ball(Math.cos(a) * r, -0.16 + 0.10 * hash(i, 2), Math.sin(a) * r * 0.80, 0.13 + 0.07 * hash(i, 3), mix([104, 100, 116], [60, 56, 74], hash(i, 4)), { n: 7, sz: 0.8 }); } },
  /** A blunt head with nostrils like leaves. */
  lurker(m) {
    const S = finer([[-0.42, 0, 0.13, 0.11], [-0.18, 0.01, 0.15, 0.125], [0.02, 0.03, 0.17, 0.14], [0.18, 0.02, 0.14, 0.115], [0.34, 0.0, 0.075, 0.07], [0.42, -0.01, 0.03, 0.035]], 2); loft(m, S, (i, up) => (i % 3 === 1 ? [176, 140, 78] : mix([62, 78, 74], [30, 38, 44], up > 0.1 ? 0.2 : 0.6)), 12);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) m.limb([0.37 - i * 0.05, s * (0.028 + 0.012 * i), -0.02], [0.375 - i * 0.05, s * (0.026 + 0.012 * i), -0.085], 0.011, 0.002, BONE, { n: 4 }); for (const s of [-1, 1]) fin(m, [[0.38, 0.03, s * 0.04], [0.47, 0.13, s * 0.07], [0.36, 0.09, s * 0.05]], [176, 140, 78]); for (let i = 0; i < 5; i++) fin(m, [[0.02 - i * 0.09, 0.17], [-0.06 - i * 0.09, 0.30 - 0.01 * i], [-0.08 - i * 0.09, 0.15]], [176, 140, 78]); eye(m, 0.19, 0.075, 0.108, 0.040, [255, 224, 120], 0.95);
  },
  maw(m) { m.limb([-0.04, 0, -0.02], [0.35, 0, 0.0], 0.095, 0.045, [52, 64, 66], { n: 8, round: 1 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) m.limb([0.12 + i * 0.05, s * (0.062 - 0.008 * i), 0.03], [0.13 + i * 0.05, s * (0.06 - 0.008 * i), 0.105], 0.011, 0.002, BONE, { n: 4 }); },
  /** A length of its neck, a metre long. */
  neck(m) { const n = 10; for (let i = 0; i < n; i++) m.limb([i / n, 0, 0], [(i + 1) / n, 0, 0], 0.135, 0.135, i % 3 === 1 ? [176, 140, 78] : [50, 64, 64], { n: 10 }); },
  /** Wide and old, with rows of small lights under it. */
  glider(m) {
    const TOP = [44, 56, 84], S = finer([[-0.60, 0.02, 0.02, 0.03], [-0.36, 0.02, 0.07, 0.10], [-0.04, 0.01, 0.115, 0.20], [0.26, 0.0, 0.105, 0.20], [0.46, -0.01, 0.06, 0.15], [0.54, -0.015, 0.025, 0.11]], 2); loft(m, S, (i, up) => (up > -0.1 ? mix(TOP, INKY, 0.2 * (i % 2)) : mix(BONE, SLATE, 0.35)), 14);
    for (const s of [-1, 1]) { m.limb([0.50, s * 0.10, -0.01], [0.66, s * 0.13, -0.05], 0.030, 0.018, TOP, { n: 6, round: 1 }); } const T = []; for (let i = 0; i <= 9; i++) T.push([-0.56 - i * 0.125, 0, 0.02 + 0.03 * Math.sin(i * 0.8)]); for (let i = 0; i < 9; i++) m.limb(T[i], T[i + 1], 0.024 * (1 - i / 10), 0.024 * (1 - (i + 1) / 10), TOP, { n: 5 }); for (let i = 0; i < 3; i++) fin(m, [[-0.40 - i * 0.06, 0.07], [-0.50 - i * 0.06, 0.16 - 0.03 * i], [-0.49 - i * 0.06, 0.04]], SLATE);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) m.ball(0.34 - i * 0.082, s * (0.15 - 0.012 * Math.abs(i - 3)), -0.055 + 0.004 * i, 0.017, [150, 226, 255], { n: 5, glow: 1 }); eye(m, 0.37, 0.045, 0.155, 0.036, [214, 236, 244], 0.7);
  },
  /** Its wing, as a sheet towards you and one away. Set tall, it is up; upside down, it is down. */
  wing(m) { const N = 7, TOP = [52, 66, 98], tip = [128, 178, 206]; for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, w = q => 0.44 * (1 - q) ** 0.8 + 0.02, X = (q, k) => 0.10 - 0.30 * q * q + (k - 0.5) * 2 * w(q), Y = q => s * (0.16 + 0.95 * q), Z = q => 0.62 * q ** 1.5; m.quad([X(a, 0), Y(a), Z(a)], [X(a, 1), Y(a), Z(a)], [X(b, 1), Y(b), Z(b)], [X(b, 0), Y(b), Z(b)], mix(TOP, tip, 0.62 * b * b), { n: [0, 0.35, 0.94], k: s < 0 ? 0.6 : 1 }); if (i > 1 && i < 6) m.ball(X(a, 0.5), Y(a), Z(a) + 0.012, 0.016, [150, 226, 255], { n: 5, glow: 1 }); } },
};

/** The spear, its point to the right, held at the middle. arm: which one. */
const spearModel = (m, arm) => {
  if (arm === 'bolt') { const I = [168, 170, 190]; m.limb([-0.10, 0, 0], [0.80, 0, 0], 0.012, 0.012, I, { n: 5 }); for (const q of [-1, 1]) m.poly([[1.0, 0.01, 0], [0.78, 0.02, q * 0.05], [0.82, 0.02, 0]], I, { n: [0.1, 0.9, 0.35 * q] }); return; }
  const H = arm === 'harpoon', wood = [150, 108, 86]; m.limb([-0.95, 0, 0], [0.52, 0, 0], 0.020, 0.026, wood, { n: 6 }); m.limb([-0.98, 0, 0], [-0.90, 0, 0], 0.034, 0.030, [226, 198, 160], { n: 6 }); for (const x of [0.40, 0.46, 0.52]) m.limb([x - 0.02, 0, 0], [x + 0.02, 0, 0], 0.036, 0.036, [226, 198, 160], { n: 6 });
  if (H) { const B = [226, 168, 96]; m.limb([0.52, 0, 0], [0.80, 0, 0], 0.026, 0.020, B, { n: 6 }); for (const q of [-1, 1]) { m.poly([[1.02, 0, 0], [0.76, 0.02, q * 0.10], [0.80, 0.02, 0]], B, { n: [0.1, 0.9, 0.35 * q] }); m.poly([[0.78, 0.02, q * 0.02], [0.64, 0.02, q * 0.13], [0.70, 0.02, q * 0.02]], B, { n: [0.1, 0.9, 0.35 * q] }); } return; }
  if (arm === 'fork') { const I = [150, 150, 172]; m.limb([0.54, 0, -0.17], [0.54, 0, 0.17], 0.020, 0.020, I, { n: 6 }); for (const q of [-1, 0, 1]) { m.limb([0.54, 0, q * 0.17], [0.90, 0, q * 0.19], 0.017, 0.004, I, { n: 5 }); m.limb([0.86, 0, q * 0.19], [0.78, 0, q * 0.19 + 0.05], 0.010, 0.003, I, { n: 4 }); } return; }
  const S = [168, 172, 184]; for (const q of [-1, 1]) m.poly([[0.86, 0.01, 0], [0.70, 0.03, q * 0.068], [0.54, 0.02, q * 0.040], [0.54, 0.02, 0]], S, { n: [0.1, 0.8, 0.5 * q], k: q > 0 ? 1.15 : 0.85 }); if (arm === 'barbs') for (let i = 0; i < 3; i++) for (const q of [-1, 1]) m.limb([0.52 - i * 0.09, 0, q * 0.02], [0.42 - i * 0.09, 0, q * 0.095], 0.014, 0.003, BONE, { n: 4 });
};
/** The air gun: a stock, a copper barrel with a flask of air under it. What it shoots is a thin bolt. */
const gunModel = m => {
  const CU = [214, 132, 84], W = [150, 108, 86], B = [226, 168, 96]; m.limb([-0.44, 0, -0.10], [-0.12, 0, 0], 0.075, 0.045, W, { n: 7 }); m.limb([-0.12, 0, 0], [0.22, 0, 0], 0.045, 0.036, W, { n: 7 }); m.limb([-0.10, 0, 0.035], [0.70, 0, 0.035], 0.028, 0.026, CU, { n: 8, cut: [30, 24, 28] });
  m.limb([0.04, 0, -0.10], [0.36, 0, -0.10], 0.070, 0.070, CU, { n: 10, round: 1 }); m.limb([0.20, 0, -0.08], [0.20, 0, 0.03], 0.020, 0.020, B, { n: 5 }); for (const x of [0.0, 0.42]) m.limb([x - 0.015, 0, 0.035], [x + 0.015, 0, 0.035], 0.042, 0.042, B, { n: 7 }); m.limb([-0.08, 0, 0], [-0.10, 0, -0.13], 0.022, 0.016, B, { n: 5 });
};
/** The float of green glass in its net, and the line down to what pulls at it. */
function buoy(b, t, { put, model, glow, cord }, night) {
  const q = b.q, tug = q.spent ? 0 : 0.03 * Math.sin(t * 13), y = b.y + 0.04 * Math.sin(t * 1.9); put(model('buoy', m => { m.ball(0, 0, 0, 0.23, [150, 206, 190], { n: 13, glow: 0.12 }); const R = [226, 198, 160]; for (let k = 0; k < 4; k++) { const a = k * 0.785, c = Math.cos(a), s = Math.sin(a); m.rope(Array.from({ length: 13 }, (_, i) => { const u = i / 12 * 6.283; return [Math.cos(u) * c * 0.236, Math.cos(u) * s * 0.236, Math.sin(u) * 0.236]; }), 0.012, R); } m.rope(Array.from({ length: 13 }, (_, i) => [Math.cos(i / 12 * 6.283) * 0.238, Math.sin(i / 12 * 6.283) * 0.238, 0]), 0.012, R); }), b.x + tug, 0.2, y, 1); glow(b.x, 0.45, -y, 0.5, [170, 230, 210], 0.12 + 0.22 * (night || 0));
  const x1 = q.x, y1 = q.y - 0.12; cord.rope(Array.from({ length: 8 }, (_, i) => { const u = i / 7, w = Math.sin(u * 3.1416); return [b.x + tug + (x1 - b.x) * u + (q.spent ? 0.10 : 0.03) * Math.sin(t * 2 + i) * w, 0.2, -(y + 0.22 + (y1 - y - 0.22) * u)]; }), 0.015, [226, 198, 160], { n: 4, cut: null });
}
/** Your spear and its cord, wherever they are. hand: the place of the hand that holds it, in metres. cord: a mesh of its own, made anew each picture. */
export function spearing({ d, t, put, model, glow, cord, live }, hand) {
  const s = d.sp, arm = s ? s.arm : d.hand; if (!s && !['spear', 'harpoon', 'fork', 'airgun'].includes(d.hand)) return; cord.clear(); if (s?.buoy) { buoy(s.buoy, t, { put, model, glow, cord }, d.night); live.push({ m: cord, at: [0, 0, 0, 1] }); } if (arm === 'airgun' && s) return gun({ d, t, put, model, glow, cord, live }, hand); const M = model('spear:' + arm, m => spearModel(m, arm)), aim = s?.stage === 'aim', [hx, hy] = hand;
  if (!s || ['ready', 'aim'].includes(s.stage)) {
    let [dx, dy] = s ? s.dir : [d.face, 0]; if (!aim) { const v = Math.hypot(d.vx, d.vy); [dx, dy] = v > 0.4 ? [d.vx / v, d.vy / v] : [d.face * 0.94, 0.34]; } const f = dx < 0 ? -1 : 1, back = aim ? -0.55 * s.k : 0.05, a = Math.atan2(-dy, dx * f) * f, shake = aim && s.k >= 1 && !(s.ripe > 0) ? 0.012 * Math.sin(t * 40) : 0;
    put(M, hx + dx * back, 0.46, hy + dy * back + shake, 0.92, [f, 1, 0, 0], a); if (s?.ripe > 0) glow(hx + dx * (back + 0.75), 0.7, -(hy + dy * (back + 0.75)), 0.42, [255, 220, 130], 0.8); return;
  }
  const q = s.prey, tx = s.x, ty = s.y, bx = tx - hx, by = ty - hy, l = Math.hypot(bx, by) || 0.01, [dx, dy] = s.stage === 'fly' ? [s.vx, s.vy].map(v => v / (Math.hypot(s.vx, s.vy) || 1)) : s.stage === 'back' && !q && s.wait > 0 ? s.dir : [bx / l, by / l], f = dx < 0 ? -1 : 1, a = Math.atan2(-dy, dx * f) * f, in_ = q ? 0.55 : 0.75; put(M, tx - dx * in_, 0.30, ty - dy * in_, 0.92, [f, 1, 0, 0], a);
  // The cord hangs slack, or hums.
  const x1 = tx - dx * (in_ + 0.9), y1 = ty - dy * (in_ + 0.9), F = s.fight, slack = F ? Math.max(0, F.len - l) * 0.45 + 0.05 : s.stage === 'back' ? 0.10 * l : 0.16 * l, tight = F ? F.strain : 0, N = 9, P = Array.from({ length: N }, (_, i) => { const u = i / (N - 1), w = Math.sin(u * 3.1416); return [hx + (x1 - hx) * u + (tight > 0.2 ? 0.02 * Math.sin(t * 70 + i) * w : 0.03 * Math.sin(t * 3 + i) * w), 0.40, -(hy + (y1 - hy) * u + slack * w)]; });
  cord.rope(P, 0.017, [226 + 29 * tight, 198 - 110 * tight, 160 - 100 * tight], { n: 4, cut: null }); if (!s.buoy) live.push({ m: cord, at: [0, 0, 0, 1] });
}
/** The air gun stays in your hands; only its bolt flies, on a line. */
function gun({ d, t, put, model, glow, cord, live }, [hx, hy]) {
  const s = d.sp, F = s.fight, aim = s.stage === 'aim', out = ['fly', 'back', 'fight'].includes(s.stage); let [dx, dy] = s.stage === 'fight' ? [s.x - hx, s.y - hy] : s.stage === 'back' ? [s.x - hx, s.y - hy] : s.dir; if (s.stage === 'ready') { const v = Math.hypot(d.vx, d.vy); [dx, dy] = v > 0.4 ? [d.vx / v, d.vy / v] : [d.face * 0.94, 0.30]; }
  const l = Math.hypot(dx, dy) || 0.01; dx /= l; dy /= l; const f = dx < 0 ? -1 : 1, a = Math.atan2(-dy, dx * f) * f, kick = s.stage === 'fly' ? -0.16 * Math.max(0, 1 - s.len / 3) : 0, full = aim ? s.k : 0, shake = aim && s.k >= 1 && !(s.ripe > 0) ? 0.010 * Math.sin(t * 40) : 0, G = 0.10 + kick;
  put(model('airgun', gunModel), hx + dx * G, 0.46, hy + dy * G + shake, 1.05, [f, 1, 0, 0], a); const mx = hx + dx * (G + 0.80), my = hy + dy * (G + 0.80); if (full > 0.02) glow(hx + dx * 0.3, 0.6, -(hy + dy * 0.3), 0.24 + 0.2 * full, [150, 226, 240], 0.45 * full); if (s.ripe > 0) glow(mx, 0.7, -my, 0.45, [255, 220, 130], 0.8);
  // The puff of air it goes with.
  if (s.stage === 'fly' && s.len < 6) for (let i = 0; i < 9; i++) { const u = s.len / 6, r = 0.15 + u * (0.4 + 0.5 * ((i * 0.618) % 1)), w = ((i * 0.381) % 1 - 0.5) * 1.1; glow(mx + dx * r - dy * w * u, 0.6, -(my + dy * r + dx * w * u - 0.4 * u * u), 0.10 + 0.05 * (i % 3), [214, 240, 246], 0.75 * (1 - u)); }
  const B = model('spear:bolt', m => spearModel(m, 'bolt')); if (!out) { put(B, hx + dx * (G + 0.05), 0.47, hy + dy * (G + 0.05) - 0.037 + shake, 0.95, [f, 1, 0, 0], a); return; }
  const [ux, uy] = s.stage === 'fly' ? [s.vx, s.vy].map(v => v / (Math.hypot(s.vx, s.vy) || 1)) : [dx, dy], g = ux < 0 ? -1 : 1; put(B, s.x - ux * 0.85, 0.30, s.y - uy * 0.85, 0.95, [g, 1, 0, 0], Math.atan2(-uy, ux * g) * g);
  const x1 = s.x - ux * 0.9, y1 = s.y - uy * 0.9, L = Math.hypot(x1 - mx, y1 - my), slack = F ? Math.max(0, F.len - L) * 0.35 + 0.04 : 0.10 * L, tight = F ? F.strain : 0; cord.rope(Array.from({ length: 11 }, (_, i) => { const u = i / 10, w = Math.sin(u * 3.1416); return [mx + (x1 - mx) * u + (tight > 0.2 ? 0.02 * Math.sin(t * 70 + i) : 0.03 * Math.sin(t * 3 + i)) * w, 0.40, -(my + (y1 - my) * u + slack * w)]; }), 0.014, [226 + 29 * tight, 198 - 110 * tight, 160 - 100 * tight], { n: 4, cut: null }); if (!s.buoy) live.push({ m: cord, at: [0, 0, 0, 1] });
}
const FISH = { lantern: 1.10, needle: 0.86, veil: 1.25 };
/** By night the sea glows where it is stirred: whatever swims draws a pale line behind it, and so does a thrown spear. That is how you see what your jar does not reach. */
function sparkle(site, d, t, k, glow, lamps, seen) {
  const SEA = [112, 214, 226], line = (q, vx, vy, body, size, most) => { const v = Math.hypot(vx, vy); if (v < 0.05) return; const ux = vx / v, uy = vy / v, a = k * Math.min(most, 0.16 + 0.26 * v); for (let i = 0; i < 8; i++) { const b = body * (0.12 - i * 0.2), w = 0.06 * i * Math.sin(t * 5 - i * 1.1 + (q.id || 0)); glow(q.x + ux * b - uy * w, 0.12, -(q.y + uy * b + ux * w), size * (1 - 0.08 * i), SEA, a * (1 - 0.11 * i)); } };
  for (const q of site.fish) if (!(q.hidden > 0.5) && seen(q.x, q.y, 2)) line(q, q.vx || 0, q.vy || 0, { glider: 2.6, warden: 1.7, veil: 1.2 }[q.sort] || 0.75, { glider: 0.8, warden: 0.62, veil: 0.55 }[q.sort] || 0.38, 0.6);
  for (const q of site.hunters) if (seen(q.x, q.y, 3)) { const f = q.look || q.face || 1, still = Math.hypot(q.vx, q.vy) < 0.4; line(q, still ? 0.4 * f : q.vx, still ? 0 : q.vy, 2.4, 0.75, 0.6); lamps.push([q.x, 0.8, -q.y, 2.8, [0.26, 0.52, 0.56], k]); }
  const v = Math.hypot(d.vx, d.vy); if (v > 0.5) line(d, d.vx, d.vy, 1.5, 0.42, 0.26); const s = d.sp; if (s?.stage === 'fly') line(s, s.vx, s.vy, 1.6, 0.4, 0.6);
}
/** Everything alive that is in sight. K: what deep.js lends: { site, d, t, dt, put, life, model, glow, lamps, seen }. */
export function creatures({ site, d, t, dt, put, life, model, glow, lamps, seen, night = 0 }) {
  if (night > 0.1) sparkle(site, d, t, Math.min(1, night * 1.2), glow, lamps, seen);
  const more = id => model(id, m => MORE[id](m)), way = q => q.look || (q.face = Math.abs(q.vx || 0) > 0.12 ? Math.sign(q.vx) : q.face || 1);
  for (const q of site.fish) {
    if (!seen(q.x, q.y, 2)) continue; const f = way(q), sp = q.spent ? 0 : Math.min(2.6, Math.hypot(q.vx || 0, q.vy || 0)), G = q.grown || 1; q.beat = (q.beat ?? q.id) + dt * (3.5 + 5 * sp + (q.held && !q.spent ? 9 : 0)); const tilt = q.spent ? 0.5 * f : clamp((q.vy || 0) * 0.3, -0.5, 0.5) * -f, wag = q.spent ? 0.04 : 0.42 + 0.16 * sp + (q.held ? 0.5 : 0);
    if (q.sort === 'warden') { const s = 1.62 * G, w = q.held ? 1 : q.warn || 0, shake = w > 0.9 ? 0.02 * Math.sin(t * 60) : 0; put(more('warden'), q.x + shake, -0.05, q.y, s, [f, q.spent ? -1 : 1, 0.26 + 0.10 * sp, q.beat * 0.7], tilt); if (w > 0.02) { const e = 0.35 + 0.65 * Math.min(1, w * 1.3); put(more('flare'), q.x + 0.18 * f * s + shake, -0.02, q.y, s * e, [f, 1, 0, 0], tilt); glow(q.x + 0.3 * f, 0.5, -q.y, 1.1 * w, EMBER, 0.34 * w); lamps.push([q.x + 0.4 * f, 0.6, -q.y, 2.6, [1, 0.46, 0.26], 0.55 * w]); } continue; }
    if (q.sort === 'lurker') {
      const s = 1.15 * G, w = q.held ? 0.8 : q.snap > 0 ? 1.2 : q.warn || 0; put(more('den'), q.hx, -0.35, q.hy + 0.05, 1.05); const dx = q.x - q.hx, dy = q.y - q.hy, l = Math.hypot(dx, dy), a = Math.atan2(-dy, dx * f || 1e-3) * f; if (q.hidden > 0.92 && !q.held) { glow(q.hx + 0.1 * f, 0.4, -q.hy, 0.16, [255, 224, 120], 0.35 + 0.2 * Math.sin(t * 1.3)); continue; }
      const lie = l > 0.35 ? clamp(a, -1.5, 1.5) : 0; if (l > 0.3 && !q.held) put(more('neck'), q.hx, -0.18, q.hy, 1, [Math.max(0.05, (l - 0.25)) * f, 1, 0, 0], lie); const back = -0.32 * (q.hidden || 0) * f; put(more('lurker'), q.x + back, -0.12, q.y, s, [f, q.spent ? -1 : 1, 0, 0], lie); put(more('maw'), q.x + back + 0.02 * f, -0.12, q.y + 0.09 * s, s, [f, 1, 0, 0], lie - (0.10 + 0.62 * Math.min(1, w)) * f); if (w > 0.05) { glow(q.x + 0.2 * f + back, 0.5, -q.y + 0.08, 0.5, w > 0.9 ? [255, 96, 60] : [255, 224, 120], 0.45 * Math.min(1, w)); } continue;
    }
    if (q.sort === 'glider') { const s = 2.1 * G, flap = q.spent ? 0.2 : Math.sin(t * (1.5 + 0.7 * sp) + q.id); put(more('glider'), q.x, -0.2, q.y + 0.10 * flap, s, [f, 1, 0.05, t * 1.4], tilt); put(more('wing'), q.x, -0.2, q.y + 0.10 * flap, s, [f, 0.25 + 0.95 * flap, 0, 0], tilt); lamps.push([q.x, 0.3, -q.y - 0.5, 2.8, [0.45, 0.78, 0.95], 0.42]); glow(q.x, 0.2, -q.y - 0.2, 1.5, [120, 190, 230], 0.10); continue; }
    put(q.sort === 'needle' ? more('sliver') : life(q.sort in FISH ? q.sort : 'lantern'), q.x, q.hidden > 0.3 ? -0.30 - 0.3 * q.hidden : 0.02, q.y, (FISH[q.sort] || 1.1) * G, [f, q.spent ? -1 : 1, wag, q.beat], tilt);
  }
  for (const q of site.hunters) if (seen(q.x, q.y, 3)) {
    const f = way(q), w = q.held ? 0.7 : q.dash > 0 ? 1 : q.warn || 0, rear = w && !(q.dash > 0) ? -0.35 * w * f : 0, a = Math.atan2(q.vy, Math.abs(q.vx) + 0.35) * -f * (w && !(q.dash > 0) ? 0.2 : 1) + rear, hot = Math.max(clamp(q.mood / 0.7, 0, 1), w), S = 1.05 * (q.grown || 1), sp = q.dash > 0 ? 7 : 3 + 3.5 * q.mood; q.beat = (q.beat || 0) + dt * (sp + (q.held ? 8 : 0)); const form = [f, 1, 0.26 + 0.14 * hot + (q.held ? 0.2 : 0), q.beat], at = (x, z) => [q.x + (x * f * Math.cos(a) - z * Math.sin(a)) * S, q.y - (x * f * Math.sin(a) + z * Math.cos(a)) * S], shake = w > 0.6 && !(q.dash > 0) ? 0.025 * Math.sin(t * 55) : 0;
    const body = !q.pale ? life : id => model('pale:' + id, m => { LIFE[id](m); const b = m.bytes(); for (let i = 0; i < b.length; i += 36) for (let k = 16; k < 19; k++) b[i + k] = b[i + k] * 0.30 + [206, 222, 226][k - 16] * 0.70; });
    if (q.pale) { glow(q.x, 0.3, -q.y, 2.4, [150, 214, 232], 0.10 + 0.12 * (1 - hot)); lamps.push([q.x, 0.5, -q.y, 3, [0.5, 0.78, 0.9], 0.35 * (1 - 0.6 * hot)]); }
    put(body('hunter'), q.x + shake, -0.05, q.y, S, form, a); const [jx, jy] = at(0.90, -0.06), open = (0.14 + 0.16 * hot + 0.55 * w + 0.05 * Math.sin(t * 2)) * -f; put(body('jaw'), jx + shake, -0.05, jy, S, [f, 1, 0, 0], a + open); const [ex, ey] = at(0.93, 0.15), mad = w > 0.15 || hot > 0.95; put(life(mad ? 'rage' : 'stare'), ex + shake, -0.05, ey, S * (1 + 0.35 * w), [f, 1, 0, 0], a); if (hot > 0.1) glow(ex, 0.4, -ey, 0.45 + 0.5 * w, mad ? [255, 90, 60] : [255, 220, 130], 0.4 * hot + 0.3 * w); if (w > 0.2) lamps.push([ex, 0.6, -ey, 2.4, [1, 0.32, 0.22], 0.7 * w]);
  }
  for (const q of site.jellies) if (seen(q.x, q.y)) { const p = Math.sin(q.beat * 1.6), k = q.dim ? 0.25 : 1; put(life('bell'), q.x, -0.1, q.y, q.dim ? 0.85 : 1.02, [1 + p * 0.11, 1 - p * 0.15, 0, 0], 0.10 * Math.sin(t * 0.5 + q.beat)); glow(q.x, 0.3, -q.y + 0.08, 0.8, [240, 120, 150], (0.13 + 0.25 * (q.sting > 0)) * k); lamps.push([q.x, 0.2, -q.y, 1.9, [0.84, 0.36, 0.50], (0.40 + 0.5 * (q.sting > 0)) * k]); }
  // One that burst: its bell gapes and goes flat, and what it glowed with drifts off in beads.
  for (const b of site.burst || []) if (seen(b.x, b.y)) {
    const k = clamp(b.t / 1.1, 0, 1), o = 1 - (1 - k) ** 3, left = 1 - k; if (k < 0.45) put(life('bell'), b.x, -0.1, b.y + 0.25 * k, 1.02, [1 + 1.1 * o, Math.max(0.06, 1 - 1.5 * o), 0, 0], 0.5 * k); lamps.push([b.x, 0.3, -b.y, 2.6, [0.95, 0.45, 0.6], 1.1 * left * left]); glow(b.x, 0.3, -b.y, 0.6 + 1.6 * o, [250, 150, 180], 0.45 * left * left);
    for (let i = 0; i < 11; i++) { const a = i * 2.4 + b.x, r = (0.35 + 0.75 * ((i * 0.618) % 1)) * o; glow(b.x + Math.cos(a) * r, 0.35, -(b.y + Math.sin(a) * r * 0.8 + 0.3 * k * k), 0.16 * left + 0.03, [255, 176, 196], 0.85 * left); }
  }
}

