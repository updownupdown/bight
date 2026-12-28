// Where you look from, on deck and ashore: from above, turned 45 degrees. Nothing here draws, so touch and tests can use it too.
// Metres: x runs to the lower right of the screen, y to the lower left, z up.
import { clamp } from '../util.js';
export const AZ = Math.PI / 4, TILT = 0.615;
export function makeCamera() {
  const k = { x: 0, y: 0, z: 0, az: AZ, tilt: TILT, s: 44, cx: 206, cy: 420, co: 1, si: 0, st: 1, ct: 0, over: 0 };
  k.aim = () => { k.co = Math.cos(k.az); k.si = Math.sin(k.az); k.st = Math.sin(k.tilt); k.ct = Math.cos(k.tilt); return k; };
  /** Swings up over the raft until it looks straight down with the squares upright (to = 1), or back (to = 0). dt: seconds. */
  k.swing = (to, dt) => { k.over = k.over < to ? Math.min(to, k.over + dt * 2.2) : Math.max(to, k.over - dt * 2.2); const e = k.over * k.over * (3 - 2 * k.over); k.az = AZ * (1 - e); k.tilt = TILT + (Math.PI / 2 - TILT) * e; return k.aim(); };
  /** Where a place lies on the glass, in px. */
  k.place = (x, y, z = 0) => { const dx = x - k.x, dy = y - k.y; return [k.cx + (dx * k.co - dy * k.si) * k.s, k.cy + ((dx * k.si + dy * k.co) * k.st - (z - k.z) * k.ct) * k.s]; };
  /** The place at height z under a point of the glass. */
  k.floorAt = (px, py, z = 0) => { const u = (px - k.cx) / k.s, v = ((py - k.cy) / k.s + (z - k.z) * k.ct) / Math.max(0.05, k.st); return [k.x + u * k.co + v * k.si, k.y - u * k.si + v * k.co]; };
  /** A push on the glass, as a direction over the floor: up on the screen is away from you. */
  k.way = (sx, sy) => { const v = sy / Math.max(0.3, k.st), x = sx * k.co + v * k.si, y = -sx * k.si + v * k.co, l = Math.hypot(x, y) || 1, d = Math.min(1, Math.hypot(sx, sy)); return [x / l * d, y / l * d]; };
  /** How near to you. What is nearer hides what is farther. */
  k.near = (x, y, z = 0) => (x * k.si + y * k.co) * k.ct + z * k.st;
  /** The square a thumb means. list: squares [i, j] that can be chosen. The nearest wins, as long as a thumb covers it. */
  k.pick = (px, py, list, z = 0, reach = 38) => { let best = null, d = Math.max(reach, k.s * 0.62); for (const q of list) { const [x, y] = k.place(q[0] + 0.5, q[1] + 0.5, z), l = Math.hypot(px - x, (py - y) * 1.35); if (l < d) { d = l; best = q; } } return best; };
  /** px to the metre at which a box of floor fits into w by h px, with `tall` metres standing on it. */
  k.fit = ([x0, y0, x1, y1], w, h, tall = 1.6) => { const a = (x1 - x0) * Math.abs(k.co) + (y1 - y0) * Math.abs(k.si), b = ((x1 - x0) * Math.abs(k.si) + (y1 - y0) * Math.abs(k.co)) * k.st + tall * k.ct; return clamp(Math.min(w / a, h / b), 4, 120); };
  return k.aim();
}
