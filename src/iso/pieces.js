// What you can pick up, as it lies on the ground, on deck or in the water. Each is built about its own middle, its underside at 0.
import { C, hash, mix } from './mesh.js';
import { stone } from './land.js';
const heap = (m, col, k) => { for (let i = 0; i < 4; i++) { const a = i * 1.7 + k; m.ball(Math.cos(a) * 0.13 * (i > 0), Math.sin(a) * 0.13 * (i > 0), 0.05, i ? 0.14 : 0.19, mix(col, C.soot, 0.12 * hash(i, k)), { n: 7, sz: 0.62 }); } };
export const PIECES = {
  timber(m) { m.limb([-0.72, 0, 0.12], [0.72, 0.02, 0.12], 0.125, 0.11, C.log, { cut: C.cut, n: 9 }); m.limb([-0.1, 0.05, 0.18], [0.02, 0.2, 0.26], 0.035, 0.03, C.log, { cut: C.cut, n: 5 }); },
  plastic(m) { for (const [x, y, r] of [[-0.16, 0, 0.4], [0.14, 0.12, 2.2], [0.08, -0.18, 4]]) { const c = Math.cos(r), s = Math.sin(r); m.limb([x - c * 0.14, y - s * 0.14, 0.08], [x + c * 0.08, y + s * 0.08, 0.08], 0.075, 0.07, C.glass, { n: 7 }); m.limb([x + c * 0.08, y + s * 0.08, 0.08], [x + c * 0.18, y + s * 0.18, 0.08], 0.035, 0.03, C.patch2, { n: 6 }); } },
  cord(m) { for (let k = 0; k < 3; k++) m.rope(Array.from({ length: 11 }, (_, i) => [Math.cos(i * 0.63) * (0.24 - k * 0.045), Math.sin(i * 0.63) * (0.24 - k * 0.045), 0.03 + k * 0.045]), 0.03, C.rope); },
  cloth(m) { m.box(-0.28, -0.2, 0.56, 0.4, 0, 0.07, C.sail); m.box(-0.26, -0.19, 0.5, 0.38, 0.07, 0.06, C.patch); m.box(-0.25, -0.17, 0.46, 0.34, 0.13, 0.05, C.linen); },
  barrel(m) { m.turned(0, 0, [[0.25, 0], [0.30, 0.18], [0.31, 0.22], [0.325, 0.40], [0.31, 0.58], [0.30, 0.62], [0.25, 0.80]], C.cask, { bands: [1, 4], staves: 1, n: 12, top: C.wood }); },
  float(m) { m.ball(0, 0, 0.2, 0.2, C.glass, { n: 11 }); m.turned(0, 0, [[0.206, 0.18], [0.206, 0.22]], C.rope, { n: 11 }); },
  rock(m, k = 1) { stone(m, 0, 0, 0.05, 0.34, k, C.stone); stone(m, 0.26, 0.14, 0.03, 0.18, k + 3, C.stone); },
  clay(m, k = 1) { heap(m, C.clay, k); }, sand(m, k = 1) { heap(m, [226, 198, 152], k); },
  iron(m) { m.limb([-0.34, -0.05, 0.05], [0.34, 0.08, 0.05], 0.05, 0.05, C.iron, { n: 6 }); m.limb([-0.22, 0.14, 0.05], [0.30, -0.12, 0.13], 0.045, 0.045, C.iron, { n: 6 }); m.turned(-0.14, 0.02, [[0.15, 0.08], [0.15, 0.14]], mix(C.iron, C.brick, 0.4), { n: 9 }); },
  copper(m) { m.turned(0, 0, [[0.13, 0], [0.21, 0.08], [0.22, 0.18], [0.16, 0.26], [0.18, 0.29]], C.copper, { n: 12, top: C.void }); m.rope([[-0.2, 0, 0.2], [-0.28, 0, 0.3], [-0.14, 0, 0.36], [0.14, 0, 0.36], [0.28, 0, 0.3], [0.2, 0, 0.2]], 0.014, C.iron); },
  pewter(m) { m.turned(0, 0, [[0.11, 0], [0.13, 0.10], [0.08, 0.24], [0.10, 0.32]], C.pewter, { n: 10, top: C.void }); m.rope([[0.09, 0, 0.26], [0.19, 0, 0.2], [0.12, 0, 0.09]], 0.018, C.pewter); },
  bone(m) { for (const [a, l] of [[0.3, 0.32], [1.6, 0.26]]) { const c = Math.cos(a) * l, s = Math.sin(a) * l; m.limb([-c, -s, 0.05], [c, s, 0.05], 0.035, 0.035, C.bone, { n: 6 }); for (const q of [-1, 1]) m.ball(c * q, s * q, 0.055, 0.06, C.bone, { n: 6 }); } },
  chest(m) { m.box(-0.40, -0.27, 0.80, 0.54, 0, 0.30, mix(C.wood, C.iron, 0.3), { seams: 2 }); m.vault(-0.40, -0.27, 0.80, [[0, 0.30], [0.05, 0.42], [0.18, 0.49], [0.36, 0.49], [0.49, 0.42], [0.54, 0.30]], mix(C.wood, C.iron, 0.3), { bands: [0.07, 0.66] }); m.box(-0.06, 0.262, 0.12, 0.03, 0.18, 0.16, C.bronze); },
  mussels(m) { for (let i = 0; i < 6; i++) { const a = i * 1.1; m.ball(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.05, 0.075, C.hull, { n: 6, sz: 0.6 }); } },
  fish(m) { m.ball(0, 0, 0.05, 0.07, C.fish, { n: 7 }); m.limb([-0.16, 0, 0.05], [0.12, 0, 0.05], 0.03, 0.065, C.fish, { n: 7 }); }, water(m) { m.turned(0, 0, [[0.12, 0], [0.16, 0.12], [0.08, 0.28], [0.09, 0.34]], C.clay, { n: 10, top: C.water }); },
  box(m) { PIECES.chest(m); }, crate(m) { m.box(-0.28, -0.28, 0.56, 0.56, 0, 0.42, C.wood, { seams: 3, lines: 3 }); },
};
export const piece = (m, kind, k = 1) => (PIECES[kind] || PIECES.crate)(m, k);
