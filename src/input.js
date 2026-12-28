// Thumbs. The first one down swims: it is a floating stick, wherever it lands.
// Any other thumb is the hand: a tap takes, a hold lets go. A quick tap with a lone thumb takes too.
import { clamp } from './util.js';
export const REACH = 52, FAR = 96, RUN = 78; const DEAD = 7, TAP = 0.3;   // px from where the thumb came down: full speed, as far as it can be pulled, and where running begins

export function makeInput() {
  const keys = new Set(), touch = new Map(); let swim = null, hand = null, taps = 0, now = 0, spaced = 0;
  const self = {
    keys, at: null, long: false,   // long: on foot, where the thumb can be pulled further out to run
    down(id, x, y) { const p = { id, x, y, x0: x, y0: y, t: now, far: 0 }; touch.set(id, p); self.at = p; if (swim == null) swim = id; else if (hand == null) hand = id; },
    move(id, x, y) {
      const p = touch.get(id); if (!p) return; p.x = x; p.y = y; const dx = x - p.x0, dy = y - p.y0, q = Math.hypot(dx, dy); p.far = Math.max(p.far, q);
      // Past full stretch the middle comes along, so turning back bites at once.
      const most = self.long ? FAR : REACH; if (id === swim && q > most) { p.x0 = x - dx / q * most; p.y0 = y - dy / q * most; }
    },
    up(id, lost) { const p = touch.get(id); if (!p) return; touch.delete(id); if (id === swim) { if (!lost && now - p.t < TAP && p.far < DEAD) taps++; swim = null; } if (id === hand) { if (!lost && now - p.t < TAP) taps++; hand = null; } },
    press(k) { keys.add(k); if (k === ' ') spaced = now; }, release(k) { if (k === ' ' && keys.has(k) && now - spaced < TAP) taps++; keys.delete(k); },
    clear() { touch.clear(); swim = hand = null; taps = 0; keys.clear(); },
    get stick() { const p = touch.get(swim); return p && p.far >= DEAD ? [p.x0, p.y0, p.x, p.y] : null; },
    get hand() { return touch.get(hand); }, /** Whether a thumb swims already, and whether this one only tapped. */ get busy() { return swim != null; }, quick(id) { const p = touch.get(id); return !!p && id === swim && now - p.t < TAP && p.far < DEAD; },
    /** Read once per step. */
    read(dt, ask) {
      now += dt; const p = touch.get(swim); let x = 0, y = 0; ask.run = false;
      if (p && p.far >= DEAD) { x = (p.x - p.x0) / REACH; y = (p.y - p.y0) / REACH; const q = Math.hypot(x, y); ask.run = self.long && q * REACH > RUN; if (q > 1) { x /= q; y /= q; } else if (q < 0.12) x = y = 0; }
      const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0); x += k('ArrowRight', 'd') - k('ArrowLeft', 'a'); y += k('ArrowDown', 's') - k('ArrowUp', 'w');
      ask.x = clamp(x, -1, 1); ask.y = clamp(y, -1, 1); if (keys.has('Shift')) ask.run = true; ask.act = hand != null || keys.has(' '); ask.tap = taps > 0; if (taps) taps--; return ask;
    },
  };
  return self;
}
