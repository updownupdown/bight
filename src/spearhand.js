// The thumb that spears. It turns fingers on the glass into what spear.js asks for, and knows nothing else.
//   pull, lunge   the finger that went down on the spear button
//   touch         any finger on the water that doesn't swim. A short tap with a lone finger counts too
export const FREE = 16, FULL = 58;   // px from where the thumb went down: from here on it points, and here the knob stops
export function makeHand() {
  let f = null, ghost = null;
  const h = {
    get finger() { return f; }, holds: id => f?.id === id, clear() { f = ghost = null; },
    down(id, x, y, kind) { if (f) return false; f = { id, x, y, x0: x, y0: y, far: 0, kind }; return true; },
    move(id, x, y) { if (f?.id !== id) return false; f.x = x; f.y = y; const dx = x - f.x0, dy = y - f.y0, l = Math.hypot(dx, dy); f.far = Math.max(f.far, l); if (f.kind !== 'touch' && l > FULL) { f.x0 = x - dx / l * FULL; f.y0 = y - dy / l * FULL; } return true; },
    up(id, ok = true) { if (f?.id !== id) return false; if (!ok) f.lost = true; else f = null; return true; },
    /** A lone finger tapped the water: down for two steps, and up again. */
    tap(x, y) { ghost = { x, y, n: 2 }; },
    /** What the spear is asked to do now. world: from a place on the glass to metres. */
    read(world) {
      if (ghost) { const at = world(ghost.x, ghost.y); if (ghost.n-- > 0) return { down: true, at }; ghost = null; return { down: false, at }; }
      if (!f) return { down: false }; if (f.lost) { f.off ??= 2; if (f.off-- <= 0) { f = null; return { down: false, off: true }; } return { down: true, off: true }; }
      if (f.kind === 'touch') return { down: true, at: world(f.x, f.y) }; const dx = f.x - f.x0, dy = f.y - f.y0, l = Math.hypot(dx, dy);
      return { down: true, dir: l > FREE ? [dx / l, dy / l] : null, off: f.kind === 'pull' && f.far > FREE * 2 && l <= FREE };
    },
  };
  return h;
}
