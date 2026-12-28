// The thumb that throws the hook, and what the glass shows of it. The rules are in cast.js, the hook and its line are drawn with the sea.
//
// Press Hook and slide: a ring moves over the water. Let go, and the hook flies there. A short tap throws at what is nearest.
// While the line is out the same button pulls it in, and a slide to the side swings it.
import { FAR, SNAG } from './cast.js';
import { DECK, SEA } from './iso/deckmesh.js';
const TAU = 6.2832, OUT = 14, FULL = 62;   // px: from here on the thumb aims, and here a pull to the side is at its fullest
const REACH = 2.7 / 28;   // how much further the ring goes than the thumb, for each pixel a metre takes up

/** view: { at(x, y, z) -> px, flat } the water as it is seen now. */
export function makeCast() {
  let f = null; const v = { get finger() { return f; }, holds: id => f?.id === id, clear() { f = null; } };
  v.down = (id, x, y, g) => { if (f || !g.sail) return false; f = { id, x, y, x0: x, y0: y, far: 0, pull: !!g.sail.haul, base: null, to: null }; return true; };
  v.move = (id, x, y) => { if (f?.id !== id) return false; f.x = x; f.y = y; f.far = Math.max(f.far, Math.hypot(x - f.x0, y - f.y0)); return true; };
  /** Lets go. Says what came of it: 'throw', 'off' (called back), 'none' (nothing in reach), or null for a pull that ends. */
  v.up = (id, g, ok = true) => { if (f?.id !== id) return false; const q = f; f = null; if (q.pull) return null; if (!ok || !q.to) return ok && !q.slid ? 'none' : 'off'; return g.throwHook(...q.to) ? 'throw' : 'off'; };
  /** The floor and the glass, one in terms of the other, near your hand. */
  const frame = (g, at) => { const p = g.raft.person, o = at(p.x, p.y), a = at(p.x + 1, p.y), b = at(p.x, p.y + 1), M = [a[0] - o[0], b[0] - o[0], a[1] - o[1], b[1] - o[1]], D = M[0] * M[3] - M[1] * M[2] || 1e-6; return { size: Math.sqrt(Math.abs(D)), back: (dx, dy) => [(M[3] * dx - M[1] * dy) / D, (M[0] * dy - M[2] * dx) / D] }; };
  /** Once a frame: where the ring lies, and what the line is asked to do. wide: how wide the glass is. */
  v.read = (g, at, wide = 0) => {
    if (!f) return null; if (!g.sail || (!f.pull && !g.canCast())) { f = null; return null; } const dx = f.x - f.x0, dy = f.y - f.y0, l = Math.hypot(dx, dy), F = frame(g, at);
    if (f.pull) { if (l < OUT) return { down: true, way: [0, 0] }; const [x, y] = F.back(dx, dy), q = Math.hypot(x, y) || 1, k = Math.min(1, (l - OUT) / (FULL - OUT)); return { down: true, way: [x / q * k, y / q * k] }; }
    // With the thumb at rest the ring keeps to what is nearest. Once it slides, the ring is yours.
    if (l > OUT && F.size > 8) f.slid = true;   // from high up a tap is all there is
    if (!f.slid) { const near = g.castAim(); f.to = near ? near[1] : null; f.base = f.to || [g.raft.person.x, g.raft.person.y - FAR * 0.55]; return null; } if (l <= OUT * 0.8) { f.to = null; return null; }
    const k = REACH * F.size, [x, y] = F.back(dx * k, dy * k), p = g.raft.person, tx = f.base[0] + x - p.x, ty = f.base[1] + y - p.y, far = Math.hypot(tx, ty) || 1e-6, most = Math.min(1, FAR / far); f.to = [p.x + tx * most, p.y + ty * most]; for (let i = 0; i < 12 && wide && Math.abs(at(...f.to)[0] - wide / 2) > wide / 2 - 14; i++) f.to = [p.x + (f.to[0] - p.x) * 0.93, p.y + (f.to[1] - p.y) * 0.93]; return null;   // never off the glass
  };
  /** The ring, the path to it, and how far the arm reaches. */
  v.draw = (u, g, at) => {
    if (!f) return; const c = u.ctx(), p = g.raft.person, knob = () => { c.strokeStyle = '#f6eddc70'; c.lineWidth = 2; c.setLineDash([3, 5]); c.beginPath(); c.arc(f.x0, f.y0, OUT, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = '#f6eddc60'; c.beginPath(); c.arc(f.x, f.y, 17, 0, TAU); c.fill(); };
    if (f.pull) return knob(); const loop = (x, y, r, n = 40) => { c.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = at(x + Math.cos(a) * r, y + Math.sin(a) * r, SEA); i ? c.lineTo(...q) : c.moveTo(...q); } };
    c.strokeStyle = '#f6eddc38'; c.lineWidth = 1.5; c.setLineDash([2, 7]); loop(p.x, p.y, FAR, 72); c.stroke(); c.setLineDash([]); if (!f.to) return knob();
    const [x, y] = f.to, hit = g.foresee(x, y), n = hit.length, col = n ? '#f2c46d' : '#f6eddc', far = Math.hypot(x - p.x, y - p.y), up = 0.5 + far * 0.13;
    c.fillStyle = n ? '#f2c46d30' : '#f6eddc1c'; loop(x, y, SNAG); c.fill(); c.strokeStyle = '#1b2733a0'; c.lineWidth = 4.5; c.stroke(); c.strokeStyle = col; c.lineWidth = 2.5; c.stroke();
    c.setLineDash([5, 6]); c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 20; i++) { const k = i / 20, q = at(p.x + (x - p.x) * k, p.y + (y - p.y) * k, (DECK + 1) * (1 - k) + SEA * k + Math.sin(k * Math.PI) * up); i ? c.lineTo(...q) : c.moveTo(...q); } c.stroke(); c.setLineDash([]); if (n > 1) { const [a, b] = at(x, y, SEA + 1.1); u.text(String(n), a, b, { size: 17, weight: 700, align: 'center', tone: 'gold' }); } knob();
  };
  return v;
}
/** What the button says: throw, or pull while the line is out. */
export const castButton = (g, held) => { const h = g.sail?.haul, near = h ? null : g.castAim(); return h ? { icon: 'hook', text: h.fly ? 'Hook' : 'Pull', on: held, hot: !h.fly && !held } : { icon: 'hook', text: 'Hook', on: held, hot: !!near && !held }; };
/** For the drawing of the sea: the hook on its line, and what hangs on it, strung out behind. */
export function castScene(g) {
  const h = g.sail?.haul; if (!h) return { hook: null, held: [] }; const p = g.raft.person, from = { x: p.x, y: p.y }; if (h.fly) return { hook: { from, to: h.to, t: Math.max(0, (h.t - 0.1) / (h.long - 0.1)) * 0.35 }, held: [] };
  const dx = h.x - p.x, dy = h.y - p.y, l = Math.hypot(dx, dy) || 1; return { hook: { from, to: [h.x, h.y], t: 1 }, held: h.held.map((it, i) => ({ kind: it.kind, x: h.x + dx / l * (0.2 + i * 0.42) + dy / l * (i % 2 ? 0.28 : -0.2), y: h.y + dy / l * (0.2 + i * 0.42) - dx / l * (i % 2 ? 0.28 : -0.2), bob: it.bob })) };
}
/** From high above: the line of foam, the hook, and what hangs on it. What drifts is on the map already. */
export function drawDrift(u, g, at) {
  const c = u.ctx(), s = g.sail; c.lineCap = 'round'; c.strokeStyle = '#eef3ea50'; c.lineWidth = 2; for (const f of s.foam || []) { const [x, y] = g.castSpot(f), a = Math.atan2(-1, f.a), p = at(x - Math.cos(a) * f.l, y - Math.sin(a) * f.l), q = at(x + Math.cos(a) * f.l, y + Math.sin(a) * f.l); c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); }
  const h = s.haul; if (!h) return; const a = at(g.raft.person.x, g.raft.person.y), b = at(h.x, h.y); c.strokeStyle = '#d9c79c'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.fillStyle = h.held.length ? '#f2c46d' : '#d9c79c'; c.beginPath(); c.arc(...b, 3.5, 0, TAU); c.fill();
}
