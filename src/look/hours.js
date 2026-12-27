// The colours of the day. One light rules each hour; everything else is mixed towards it.
// h: 0 morning, 0.35 midday, 0.7 low sun, 0.9 dusk, 1.05 night, 1.3 first light (and then 0 again).
import { clamp, lerp } from '../util.js';
const c = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
const KEYS = [
  //  h     sky top     sky low     sun         far haze    water       deep water  light       shade      stars day
  [0.00, '#22393f', '#a9c4ae', '#fbf3cf', '#7fa394', '#35605a', '#1d3f3e', '#fff4dc', '#5d7c80', 0, 1],
  [0.35, '#48686d', '#c3d2bd', '#fffbe6', '#93b1a4', '#417069', '#234a49', '#fffaf0', '#6d8a90', 0, 1],
  [0.70, '#3a3f56', '#e2a676', '#ffe2a6', '#b08a78', '#4a5f6b', '#28405a', '#ffe0b4', '#6a6284', 0, 0.86],
  [0.90, '#2a2540', '#d8785c', '#ffb780', '#8d5a63', '#453f68', '#262a54', '#ffbf96', '#544a78', 0.15, 0.62],
  [1.05, '#0a1119', '#22353c', '#c9d9c8', '#1f3238', '#1b3140', '#101f2e', '#9fb7bd', '#33475c', 1, 0.3],
  [1.30, '#0e1a22', '#54706c', '#dfe6c8', '#3a5552', '#25444a', '#142c34', '#c3d0c4', '#41596a', 0.5, 0.5],
  [1.45, '#22393f', '#a9c4ae', '#fbf3cf', '#7fa394', '#35605a', '#1d3f3e', '#fff4dc', '#5d7c80', 0, 1],
].map(k => [k[0], ...k.slice(1, 9).map(c), k[9], k[10]]);
const NAMES = ['top', 'low', 'sun', 'far', 'water', 'deep', 'light', 'shade'];
export function hour(h) {
  h = clamp(h, 0, 1.45); let i = 0; while (i < KEYS.length - 2 && h > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], f = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), o = { stars: lerp(a[9], b[9], f), day: lerp(a[10], b[10], f) };
  NAMES.forEach((n, j) => { o[n] = a[j + 1].map((v, q) => lerp(v, b[j + 1][q], f)); }); return o;
}
/** The black that everything runs into. */
export const INK = [0.027, 0.036, 0.055];
