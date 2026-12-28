// The thumb that spears: the finger that went down on the spear button. It turns that into what spear.js asks for, and knows nothing else.
export const FREE = 16, FULL = 58;   // px from where the thumb went down: from here on it points, and here the knob stops
export function makeHand() {
  let f = null;
  return {
    get finger() { return f; }, holds: id => f?.id === id, clear() { f = null; },
    down(id, x, y) { if (f) return false; f = { id, x, y, x0: x, y0: y, far: 0 }; return true; },
    move(id, x, y) { if (f?.id !== id) return false; f.x = x; f.y = y; const dx = x - f.x0, dy = y - f.y0, l = Math.hypot(dx, dy); f.far = Math.max(f.far, l); if (l > FULL) { f.x0 = x - dx / l * FULL; f.y0 = y - dy / l * FULL; } return true; },
    up(id, ok = true) { if (f?.id !== id) return false; if (!ok) f.lost = true; else f = null; return true; },
    /** What the spear is asked to do now. */
    read() {
      if (!f) return { down: false }; if (f.lost) { f.off ??= 2; if (f.off-- <= 0) { f = null; return { down: false, off: true }; } return { down: true, off: true }; }
      const dx = f.x - f.x0, dy = f.y - f.y0, l = Math.hypot(dx, dy); return { down: true, dir: l > FREE ? [dx / l, dy / l] : null, off: f.far > FREE * 2 && l <= FREE };
    },
  };
}
