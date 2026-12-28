// What a thumb does on a panel: taps a spot, drags the one part that scrolls, or picks up what lies on a spot and carries it. Screens ask it, so they all feel the same.
// A spot with `load` can be picked up: at once where nothing scrolls that way, or else after a short hold. t.drop(load, x, y) says what becomes of it.
import { clamp } from './util.js';
export function makeTouch() {
  const t = { spots: [], at: 0, vel: 0, most: 0, area: null, axis: 'y', to: null, held: null, drop: null, picked: null };
  const into = (a, x, y) => a && x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h;
  /** Call before drawing: forgets the spots, and lets the scrolling part glide on. */
  const lift = h => { h.load = h.on.load; t.vel = 0; t.picked?.(h.load); };
  t.begin = dt => {
    const h = t.held; if (h && h.on?.load && !h.load && !h.drags && (h.t += dt) > 0.19 && h.far < 9) lift(h);
    // Carried to the edge of the part that scrolls, it scrolls.
    if (h?.load && t.area && t.most > 0 && t.axis === 'y' && h.x > t.area.x && h.x < t.area.x + t.area.w) { const a = t.area, up = a.y + 34 - h.y, down = h.y - (a.y + a.h - 34), k = up > 0 && up < 80 ? -up : down > 0 && down < 36 ? down : 0; if (k) t.at = clamp(t.at + clamp(k / 34, -1, 1) * 380 * dt, 0, t.most); }
    glide(dt); };
  const glide = dt => { t.spots = []; if (t.held?.drags) { if (dt > 0) { t.vel += (-t.held.moved / dt - t.vel) * (1 - Math.exp(-dt * 18)); t.held.moved = 0; } } else if (t.to != null) { t.at += (t.to - t.at) * (1 - Math.exp(-dt * 12)); if (Math.abs(t.to - t.at) < 0.4) { t.at = t.to; t.to = null; } } else { t.at += t.vel * dt; t.vel *= Math.exp(-dt * 4.2); } t.at = clamp(t.at, 0, t.most); };
  t.spot = (x, y, w, h, act, rolls = false) => { const s = { x, y, w, h, act, rolls }; t.spots.push(s); return s; };
  /** The part that scrolls, and how long its contents are. */
  t.roll = (area, long, axis = 'y') => { t.area = area; t.axis = axis; t.most = Math.max(0, long - (axis === 'y' ? area.h : area.w)); t.at = clamp(t.at, 0, t.most); if (t.to != null) t.to = clamp(t.to, 0, t.most); return t.at; };
  /** Brings the stretch from a to b into sight. */
  t.show = (a, b) => { if (!t.area) return; const room = t.axis === 'y' ? t.area.h : t.area.w, now = t.to ?? t.at, to = a - 8 < now ? a - 8 : b + 8 > now + room ? b + 8 - room : null; if (to != null) { t.to = clamp(to, 0, t.most); t.vel = 0; } };
  t.reset = () => { t.at = t.vel = 0; t.to = t.held = null; };
  t.find = (x, y) => t.spots.findLast(s => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h && (!s.rolls || into(t.area, x, y)));
  t.down = (id, x, y) => { if (t.held) return; t.vel = 0; t.to = null; t.held = { id, x, y, x0: x, y0: y, far: 0, moved: 0, t: 0, rolls: into(t.area, x, y), drags: false, on: t.find(x, y), load: null }; };
  /** Something picked up elsewhere comes in under the thumb. */
  t.bring = (id, x, y, load) => { t.held = { id, x, y, x0: x, y0: y, far: 20, moved: 0, t: 1, rolls: false, drags: false, on: null, load }; t.vel = 0; t.picked?.(load); };
  t.move = (id, x, y) => { const h = t.held; if (h?.id !== id) return; h.far = Math.max(h.far, Math.hypot(x - h.x0, y - h.y0)); if (h.load) { h.x = x; h.y = y; return; } if (h.far > 9 && !h.drags && h.on?.load && (!h.rolls || t.most <= 0 || Math.abs(x - h.x0) > Math.abs(y - h.y0))) { lift(h); h.x = x; h.y = y; return; } if (h.far > 9 && h.rolls) { const d = t.axis === 'y' ? y - h.y : x - h.x; h.drags = true; h.moved += d; t.at = clamp(t.at - d, 0, t.most); } h.x = x; h.y = y; };
  t.up = (id, x, y, lost) => { const h = t.held; if (h?.id !== id) return null; t.held = null; if (h.load) return lost ? null : t.drop?.(h.load, x, y) ?? null; if (lost || h.far > 14 || h.drags) return null; return t.find(x, y)?.act() ?? null; };
  /** Whether a thumb is on this spot just now. */
  t.on = (x, y, w, h) => !!t.held && !t.held.drags && !t.held.load && t.held.x0 >= x && t.held.x0 <= x + w && t.held.y0 >= y && t.held.y0 <= y + h;
  return t;
}
