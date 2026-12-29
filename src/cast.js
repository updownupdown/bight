// The hook you throw: the rules only. g.casting says that it is in use: on the raft you walk on, always. The old raft, seen from the side, keeps the plain one of passage.js.
//
// You choose a spot on the water. The hook flies there, and things go on drifting meanwhile, so aim where they will be. Then the line comes in,
// slowly by itself and faster while you pull, and you can swing it to either side. Whatever the hook meets on its way comes along, up to four things.
// Heavy things slow it. Nothing on it is lost: if you stop for any reason, it is aboard.
//
// Everything lies in the raft's own floor: x to the right, y towards the stern, metres. What drifts is kept as x (ahead) and off (to the right).
import { clamp } from './util.js';
import { THINGS } from './things.js';
import { thing } from './site.js';

export const FAR = 9.5, EASY = 5.2, SNAG = 0.95, HOLD = 4;   // how far you can throw, how far without aiming, how near the hook has to come, and how much it holds
const FLY = 16, WAIT = 0.3, PULL = 3.9, CREEP = 1.3, SWAY = 3.4;   // metres a second in the air, the swing before it, and metres a second on the line: pulled, by itself, and sideways
const APART = [24, 40], LINE = [110, 160];   // metres of way between single things, and between lines of drift
/** What drifts, the plain things only. The leaves are good for cord. */
const LOOSE = [['plastic', 0.31], ['frond', 0.27], ['timber', 0.2], ['cord', 0.15], ['cloth', 0.04], ['float', 0.03]];
const pick = q => { for (const [k, p] of LOOSE) { if (q < p) return k; q -= p; } return 'plastic'; };
const flight = far => WAIT + far / FLY;

export function hangCast(g, { say, dice }) {
  const box = () => { const [a, b, c, d] = g.raft.box(); return { x: (a + c) / 2, y: (b + d) / 2, w: (c - a) / 2, h: (d - b) / 2 }; }, hand = () => [g.raft.person.x, g.raft.person.y];
  Object.defineProperty(g, 'casting', { get: () => !!g.raft.iso });
  /** Where something adrift lies on the raft's floor. */
  const at = (it, b = box()) => [b.x + it.off, b.y - it.x]; g.castSpot = at;
  /** How fast the sea runs past, metres a second. */
  const past = () => { const s = g.sail; return s && !g.place ? (s.up ? 0.55 : 0.12) + s.speed * 0.95 : 0; };
  g.canCast = () => !!(g.casting && g.raft.iso && g.sail && !g.place && !g.sail.into && !g.asleep && ['deck', 'sail'].includes(g.phase));
  /** The spot itself, or as far that way as the arm reaches. */
  const within = (x, y) => { const [a, b] = hand(), far = Math.hypot(x - a, y - b) || 1e-6, k = Math.min(1, FAR / far); return [a + (x - a) * k, b + (y - b) * k]; };
  /** What a throw at a spot would catch if it left the hand now. */
  g.foresee = (x, y) => { [x, y] = within(x, y); const [a, b] = hand(), t = flight(Math.hypot(x - a, y - b)), v = past(); return (g.sail?.drift || []).filter(it => { const [p, q] = at(it); return Math.hypot(p - x, q + v * t - y) < SNAG; }); };
  /** Where to throw for one thing, with the time in the air allowed for, or null if it is out of reach. */
  g.lead = (it, reach = FAR) => { const [a, b] = hand(), v = past(), [x, y0] = at(it); let y = y0; for (let i = 0; i < 4; i++) y = y0 + v * flight(Math.hypot(x - a, y - b)); return Math.hypot(x - a, y - b) <= reach ? [x, y] : null; };
  /** The nearest thing a throw without aiming would take now. */
  g.castAim = () => { const [a, b] = hand(); return (g.sail?.drift || []).map(it => [it, g.lead(it, EASY)]).filter(q => q[1]).sort((p, q) => Math.hypot(p[1][0] - a, p[1][1] - b) - Math.hypot(q[1][0] - a, q[1][1] - b))[0] || null; };
  g.throwHook = (x, y) => { const s = g.sail; if (!g.canCast() || s.haul) return false; const from = hand(), to = within(x, y); s.haul = { fly: true, from, to, t: 0, long: flight(Math.hypot(to[0] - from[0], to[1] - from[1])), x: from[0], y: from[1], held: [] }; const p = g.raft.person; p.face = Math.atan2(to[1] - from[1], to[0] - from[0]); say('thrown'); return true; };
  g.throwAt = it => { const to = g.lead(it, EASY); return !!to && g.throwHook(...to); };

  /** What is on the hook comes aboard, wherever it is. */
  g.bringIn = () => { const s = g.sail, h = s?.haul; if (!h) return 0; s.haul = null; for (const it of h.held) { g.raft.stow({ ...it, x: 0, y: 0 }); g.count.hooked++; say('hooked', { it, n: h.held.length }); } return h.held.length; };
  const load = h => h.held.reduce((n, it) => n + (THINGS[it.kind].dry || 0), 0);
  const snag = h => { const s = g.sail; for (const it of [...s.drift]) { if (h.held.length >= HOLD) return; const [x, y] = at(it); if (Math.hypot(x - h.x, y - h.y) > SNAG) continue; s.drift.splice(s.drift.indexOf(it), 1); h.held.push(it); say('snagged', { it, n: h.held.length }); } };
  /** ask: { down, way: [x, y] }: whether you pull, and which way you lean with the line. */
  const haul = (dt, ask) => {
    const s = g.sail, h = s.haul; if (!h) return; h.t += dt;
    if (h.fly) { const k = clamp((h.t - 0.1) / (h.long - 0.1), 0, 1); h.x = h.from[0] + (h.to[0] - h.from[0]) * k; h.y = h.from[1] + (h.to[1] - h.from[1]) * k; if (h.t < h.long) return; h.fly = false; [h.x, h.y] = h.to; h.t = 0; say('sunk'); snag(h); return; }
    const [a, b] = hand(), ox = h.x - a, oy = h.y - b, far = Math.hypot(ox, oy) || 1e-6, ux = ox / far, uy = oy / far, slow = 1 / (1 + 0.24 * load(h)), way = ask?.way || [0, 0], side = clamp(-way[0] * uy + way[1] * ux, -1, 1) * SWAY * Math.min(1, far / 3);
    h.pull = !!ask?.down; const v = (h.pull ? PULL : CREEP) * slow; h.x += (-ux * v - uy * side) * dt; h.y += (-uy * v + ux * side) * dt; snag(h);
    const q = box(); if (Math.hypot(h.x - a, h.y - b) < 1.1 || (Math.abs(h.x - q.x) < q.w + 0.25 && Math.abs(h.y - q.y) < q.h + 0.25)) { if (!h.held.length) say('empty'); g.bringIn(); }
  };

  /** A line of drift: where two currents meet, foam and all that floats gather in one long streak. */
  g.driftLine = (ahead = 26) => {
    const s = g.sail, luck = dice(), n = Math.round(luck.range(9, 13)), slope = luck.range(-0.3, 0.3), off = luck.range(2, 6) * (luck.next() < 0.5 ? -1 : 1), long = 34;
    for (let i = 0; i < n; i++) { const d = (i + luck.next()) * long / n; s.drift.push(thing(pick(luck.next()), ahead + d, 0, { off: off + slope * d + luck.range(-1.5, 1.5), bob: luck.range(0, 6) })); }
    s.foam ||= []; for (let d = -2; d < long + 2; d += 1.5) s.foam.push({ x: ahead + d, off: off + slope * d + luck.range(-0.7, 0.7), a: Math.atan(slope), l: luck.range(0.7, 1.7) }); say('driftline', { side: Math.sign(off) });
  };
  /** The water goes by with all that is on it, and turns about the raft as the raft turns. */
  g.drifting = (dt, ask) => {
    const s = g.sail, v = past(), b = box(), by = ((s.heading - (s.face ?? s.heading) + 540) % 360 - 180) * Math.PI / 180, c = Math.cos(by), n = Math.sin(by); s.face = s.heading; s.foam ||= []; const go = v * dt; g.ran = ((g.ran || 0) + go) % 256;
    for (const it of [...s.drift, ...s.foam]) { it.off ??= 0; const x = it.x * c + it.off * n; it.off = it.off * c - it.x * n; it.x = x - go; if (it.a != null) it.a -= by; }
    // The raft shoulders aside what it meets.
    for (const it of s.drift) { const w = b.w + 0.6, h = b.h + 0.6; if (Math.abs(it.off) >= w || Math.abs(it.x) >= h) continue; const side = it.off < 0 ? -1 : 1; if (it.x > b.h - 0.4) { it.x = h; it.off += side * Math.max(2.4, v) * dt; } else it.off = side * w; }
    const near = it => it.x > -14 - b.h && it.x < 80 && Math.abs(it.off) < 60; s.drift = s.drift.filter(near); s.foam = s.foam.filter(near);
    s.next -= go; if (s.next < 0) { const luck = dice(); s.next = luck.range(...APART); s.drift.push(thing(pick(luck.next()), 24 + b.h, 0, { bob: luck.range(0, 6), off: luck.range(-8, 8) })); }
    s.line = (s.line ?? 30) - go; if (s.line < 0) { s.line = dice().range(...LINE); g.driftLine(24 + b.h); }
    haul(dt, ask?.haul);
  };
}
