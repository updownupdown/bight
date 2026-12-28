// Where the light of the hour comes from on deck, and how the picture of the shadows lies.
import { clamp, lerp } from '../util.js';
/** A direction to the sun or the moon. It goes round from the left behind you to the left before you, so shadows always fall to the right, where they can be seen. */
export function light(hour) { const night = hour > 19.4 || hour < 4.9, f = night ? clamp(((hour < 5 ? hour + 24 : hour) - 19.4) / 9.5, 0, 1) : clamp((hour - 5) / 14, 0, 1), up = lerp(0.42, night ? 0.85 : 1.08, Math.sin(f * Math.PI) ** 0.8), a = lerp(3.75, 2.05, f); return [Math.cos(a) * Math.cos(up), Math.sin(a) * Math.cos(up), Math.sin(up)]; }
/** Three axes seen from the sun, as WebGL wants them, column by column. */
export function axes([x, y, z]) { const l = Math.hypot(x, y) || 1, u = [-y / l, x / l, 0], v = [u[1] * z - 0, -u[0] * z, u[0] * y - u[1] * x].map(q => -q), w = [-x, -y, -z]; return new Float32Array([u[0], v[0], w[0], u[1], v[1], w[1], u[2], v[2], w[2]]); }
