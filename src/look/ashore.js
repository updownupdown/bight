// Ashore on foot, in Bight's look: the hills behind, the house, the ground, what grows and moves, and you walking.
// Everything is laid down with the tools view.js hands over (T). It reads the game and never changes it.
import { clamp, lerp, ramp } from '../util.js';
import { THINGS } from '../things.js';
import { SIDE } from './land.js';

const hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, JAR = [0.96, 0.98, 0.70];
export function makeAshore(v, T, land) {
  const { put, bend, rope, block, item, shine, bloom, curve, E, m, P } = T; let I = null, hills = null, fell = {}, chips = [], stood = {}, beat = 0, tail = [], t = 0, g = null, w = null, night = 0, day = 1;
  const seen = (x, q = 2) => x > v.x0 - q && x < v.x1 + q;

  // ---------------------------------------------------------------- the rest of the island, behind you
  /** Two rows of hills, each a profile along the island with what stands on it. near: 1 would be where you walk, 0 the horizon. */
  function raise() {
    const wide = I.end, soft = (x, r) => { let s = 0; for (let i = -3; i <= 3; i++) s += -I.ground(clamp(x + i * r / 3, I.x0, wide + 6)); return s / 7; }, row = (near, lift, seed, f) => {
      const at = [], stands = []; for (let x = -4; x <= wide + 12; x += 1) { const e = clamp((x + 1) / 9, 0, 1) * clamp((wide + 9 - x) / 12, 0, 1), s = e * e * (3 - 2 * e); at.push([x, Math.max(-0.4, f(x) * s + lift * s + 0.5 * Math.sin(x * 0.43 + seed) * s + 0.24 * Math.sin(x * 1.1 + seed * 2) * s)]); }
      const h = x => { const u = clamp(x + 4, 0, at.length - 1.001), i = Math.floor(u); return lerp(at[i][1], at[i + 1][1], u - i); };
      for (let x = 3, i = 0; x < wide + 6; i++) { const r = hash(i, seed), y = h(x); if (y > 1.4) stands.push([r < 0.30 ? 'fir' : r < 0.86 ? 'tree' : 'shrub', x, (r < 0.30 ? 1.7 : r < 0.86 ? 0.82 : 1.5) * (0.8 + 0.4 * hash(i, seed + 1)), hash(i, seed + 2) < 0.5 ? -1 : 1]); x += (near > 0.5 ? 2.6 : 2.2) + 5 * hash(i, seed + 3) ** 1.5; }
      return { near, at, h, stands };
    };
    const peak = wide * 0.62, bump = x => 7.5 * Math.exp(-(((x - peak) / 15) ** 2));
    const mid = row(0.66, 0.9, 3, x => soft(x, 7) * 0.78), far = row(0.40, 2.5, 8, x => soft(x, 16) * 0.72 + bump(x));
    // The houses you see from the raft, small and far, and one chimney still standing.
    for (const x of [13, 17, 33]) far.stands.push(['cot', x, 2.1, x % 2 ? 1 : -1]); far.stands.push(['stack', peak + 3, 2.1, 1]); mid.stands.push(['cot', 24.5, 1.7, 1]); 
    // The heart of the island, as the raft sees it: bare rock, the village under it, and the broken tower.
    const heart = wide * 0.5, core = row(0.17, 0, 5, x => 25 * Math.exp(-(((x - heart) / 17) ** 2)) + 10 * Math.exp(-(((x - heart + 24) / 15) ** 2)) + 9 * Math.exp(-(((x - heart - 27) / 16) ** 2)) + 1.6 * Math.abs(Math.sin(x * 0.31)) + 0.8 * Math.abs(Math.sin(x * 0.83)));
    core.stands = core.stands.filter((q, i) => q[1] > 6 && i % 2).map(([k, x, z, f]) => [k === 'shrub' ? 'tree' : k, x, z * (k === 'fir' ? 2.1 : 1.6), f]); for (const [x, z] of [[-25, 6.4], [-17, 5.6], [-10.5, 6.6], [-4, 5.8], [15, 6.2], [24, 5.6], [33, 6.4]]) core.stands.push(['cot', heart + x, z, x % 2 ? 1 : -1]); core.stands = core.stands.filter(([k, x]) => k === 'cot' || !core.stands.some(q => q[0] === 'cot' && Math.abs(q[1] - x) < 3.4)); core.stands.push(['stack', heart + 7, 7.4, 1], ['stack', heart + 9.4, 5.2, -1]); hills = [core, far, mid];
  }
  function behind(eye) {
    const cx = v.cam.x, W0 = E.white, dim = [[122, 128, 126], [104, 126, 100], [92, 112, 88]], hz = [0.62, 0.56, 0.32];
    hills.forEach((r, q) => {
      const n = r.near, X = x => cx + (x - cx) * n, Y = h => -eye * (1 - n) - h * n, a = Math.max(0, Math.floor((v.x0 - cx) / n + cx) + 3), b = Math.min(r.at.length - 1, Math.ceil((v.x1 - cx) / n + cx) + 5); if (b <= a) return;
      for (const [k, x, s, f] of r.stands) { const y = r.h(x), px = X(x), z = s * n, o = { sx: f * z, sy: z, haze: hz[q], far: 1 }; if (px < v.x0 - 3 || px > v.x1 + 3) continue; if (k === 'tree') { put('trunk', px, Y(y - 0.15), o); put('canopy', px, Y(y - 0.15), { ...o, a: Math.sin(t * 0.5 + x) * 0.012 }); } else put(k, px, Y(y - 0.12), o); }
      m[0] = Math.round(hz[q] * 255); m[1] = 0; m[2] = 128; E.use('spr', E.T.sheet); const C = dim[q], deep = []; for (let i = a; i < b; i++) { const u = X(r.at[i][0]), z = X(r.at[i + 1][0]); deep.push(0.35 + Math.max(I.ground(u), I.ground((u + z) / 2), I.ground(z))); }   // nothing is drawn where the ground in front hides it
      const band = (u0, u1, k) => { for (let i = a; i < b; i++) { const p = r.at[i], z = r.at[i + 1], hide = deep[i - a], h = (e, u) => Math.min(hide, Y(Math.max(-0.02, e[1] - u))); if ((p[1] <= 0 && z[1] <= 0) || Y(Math.max(p[1], z[1]) - u0) > hide) continue; P.set([X(p[0]), h(p, u0), X(z[0]), h(z, u0), X(p[0]), h(p, u1), X(z[0]), h(z, u1)]); E.quad(P, W0[0], W0[1], W0[0], W0[1], m, [C[0] * k, C[1] * k, C[2] * k, 255]); } };
      const z = n < 0.3 ? 2.6 : 1; band(0, 0.16 * z, 1.42); band(0.12 * z, 1.3 * z, 1); band(1.3 * z, 3.2 * z, 0.74); band(3.2 * z, 40, 0.5);
      // Sand along its foot, and the sea breaking on it.
      for (let i = a; i < b; i++) { const p = r.at[i], z = r.at[i + 1]; if (Math.max(p[1], z[1]) <= 0.02 || Math.min(p[1], z[1]) > 2.6) continue; const h = e => Y(Math.max(-0.02, Math.min(e[1], 0.62 * clamp((2.6 - e[1]) / 1.8, 0, 1)))); P.set([X(p[0]), h(p), X(z[0]), h(z), X(p[0]), Y(-0.02), X(z[0]), Y(-0.02)]); E.quad(P, W0[0], W0[1], W0[0], W0[1], m, [206, 184, 146, 255]); }
      for (let x = -3; x < I.end + 9; x += 2.1) { const y = r.h(x); if (y < -0.1 || y > 2.4) continue; const s = 0.5 + 0.5 * Math.sin(t * 0.9 + x * 1.9); put('crest', X(x), Y(-0.03 - 0.05 * s), { sx: Math.max(0.3, n) * (1.6 + 1.2 * s), sy: Math.max(0.35, n) * 1.1, al: 0.25 + 0.4 * s, far: 1, shine: 0.35 }); }
    });
  }

  // ---------------------------------------------------------------- what stands on it
  function pieces(which, most) {
    for (const [x, y, p] of land.pieces(which, v.x0, v.y0, v.x1, v.y1, most)) { if (p.black) { block(x, y, SIDE, SIDE, [10, 12, 18, 255], { shine: 0 }); continue; } m[0] = m[1] = m[2] = 0; E.use('spr', p.tex); P.set([x, y, x + SIDE, y, x, y + SIDE, x + SIDE, y + SIDE]); E.quads(P, 0, 0, 1, 1, m, [255, 255, 255, 255], 4, 3); }
  }
  const airy = () => 0.6 + 0.5 * (g.wind?.().force ?? 0.8);
  function tree(q) {
    const r = hash(q.id, 3), s = 1.05 + 0.22 * r, f = hash(q.id, 4) < 0.5 ? -1 : 1, y = I.ground(q.x) + 0.06, was = stood[q.id]; stood[q.id] = q.left > 0; if (was && !(q.left > 0)) fell[q.id] = 0;
    if (!(q.left > 0)) { put('stump', q.x, y, { sx: s * f, sy: s }); const k = fell[q.id]; if (k === undefined) return; fell[q.id] = k + v.dt / 1.15; if (fell[q.id] > 1.35) { delete fell[q.id]; return; } const a = Math.min(1.45, 1.45 * Math.min(1, k) ** 2.4) * (q.x > w.x ? 1 : -1), al = 1 - ramp(k, 1, 1.35), o = { a, sx: s * f, sy: s, al }; put('trunk', q.x, y - 0.3, o); put('canopy', q.x, y - 0.3, o); if (k > 0.9 && k < 1) leaves(q.x + Math.sin(a) * 2.4, y - 0.6, 3); return; }
    const hit = w.work?.it === q ? Math.exp(-((w.work.t % 0.5) * 9)) * 0.05 : 0, sway = (Math.sin(t * 0.8 + q.id * 1.7) * 0.012 + Math.sin(t * 2.1 + q.id) * 0.004) * airy() + hit * Math.sin(t * 50) * 0.5; put('trunk', q.x, y, { a: sway * 0.5, sx: s * f, sy: s }); put('canopy', q.x, y, { a: sway * 1.6, sx: s * f * (1 + 0.012 * Math.sin(t * 1.3 + q.id)), sy: s });
    if (hit > 0.04) leaves(q.x, y - 2.6 * s, 1);
  }
  const leaves = (x, y, n) => { for (let i = 0; i < n && chips.length < 40; i++) chips.push({ x: x + (Math.random() - 0.5) * 2.2, y: y + (Math.random() - 0.5), vx: (Math.random() - 0.5) * 0.8, vy: 0.3, r: 0.05 + Math.random() * 0.04, c: [120 + Math.random() * 50, 146, 96, 255], sway: 1, t: 3 }); };
  const grit = (x, y, n, c) => { for (let i = 0; i < n && chips.length < 40; i++) chips.push({ x, y, vx: -w.face * (0.4 + Math.random() * 1.6), vy: -1.4 - Math.random() * 1.6, r: 0.022 + Math.random() * 0.03, c, t: 0.7 }); };
  function loose(dt) { chips = chips.filter(p => (p.t -= dt) > 0); for (const p of chips) { if (p.sway) { p.x += (p.vx + Math.sin(p.t * 4) * 0.7) * dt; p.y += 0.75 * dt; } else { p.vy += 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } if (p.y > I.ground(p.x)) { p.y = I.ground(p.x); p.vy = p.vx = 0; } put('dot', p.x, p.y, { sx: p.r / 0.12 * (p.sway ? 1.5 : 1), sy: p.r / 0.12 * 0.8, a: p.t * 3, col: p.c, al: Math.min(1, p.t * 3) }); } }
  function vines() {
    for (const c of I.climbs) if (c.kind === 'vine' && seen(c.x)) { const n = Math.max(2, Math.round((c.foot - c.top + 0.2) / 0.5)), on = w.climb === c; for (let i = 0; i < n; i++) { const f = i / (n - 1), y = lerp(c.top - 0.02, c.foot - 0.2, f), pull = on ? Math.exp(-(((y - w.y + 0.8) / 0.8) ** 2)) * Math.sin(t * 9) * 0.02 : 0; for (const [e, s] of [[-0.17, 0.92], [0.13, 1.08]]) put('vine', c.x + e + 0.05 * Math.sin(i * 1.7 + e * 9) + Math.sin(t * 1.1 + i * 0.6 + e) * 0.018 + pull, y + e * 0.8, { sx: (i + (e > 0)) % 2 ? s : -s, sy: 1.06, a: Math.sin(i * 2.3) * 0.12 + Math.sin(t * 1.4 + i) * 0.02 }); } }
  }
  const NAME = { grass: 'blades', fern: 'fern', bush: 'shrub', flower: 'bloomer' }, TALL = { blades: 0.5, fern: 0.72, shrub: 0.55, bloomer: 0.58 };
  function growing() {
    for (const p of I.plants) if (seen(p.x)) { const n = NAME[p.kind], s = clamp(p.tall / TALL[n], 0.55, 1.35) * (n === 'shrub' ? 1.15 : 1), by = Math.exp(-(((p.x - w.x) / 0.5) ** 2)) * (Math.abs(p.y - w.y) < 1 ? 1 : 0) * clamp(w.vx * 0.12, -0.35, 0.35); put(n, p.x, p.y + 0.05, { a: (Math.sin(t * 1.2 + p.lean + p.x) * 0.05 + Math.sin(t * 2.9 + p.x * 2) * 0.016) * airy() * (n === 'shrub' ? 0.4 : 1) + by, sx: (Math.sin(p.lean * 9) < 0 ? -1 : 1) * s, sy: s }); }
  }
  /** Where there is work for the hands. What is used up lies flat and dull. */
  function worked() {
    for (const q of I.spots) if (seen(q.x)) { const y = q.y, left = q.left > 0; if (q.kind === 'clay' || q.kind === 'sand') put(q.kind + 'bed', q.x, I.ground(q.x) + 0.05, { sy: left ? 0.8 + 0.25 * Math.min(2, q.left) : 0.35, sx: 0.95, col: left ? undefined : [176, 172, 178, 255], a: Math.atan2(I.ground(q.x + 0.6) - I.ground(q.x - 0.6), 1.2) });
      if (q.kind === 'spring') { const u = I.ground(q.x) + 0.02, wet = (x, y, sx, sy, c, al = 1) => put('dot', q.x + x, u + y, { sx, sy, col: c, al, shine: 0.22 * day }); wet(0, 0, 5.6, 1.5, [58, 112, 124, 255]); wet(-0.03, -0.035, 4.9, 1.0, [104, 178, 184, 255]); wet(-0.12, -0.06, 3.1, 0.42, [186, 232, 224, 255], 0.75);
        // It wells up in the middle, and the rings run out to the stones.
        for (let i = 0; i < 3; i++) { const r = (t * 0.38 + i / 3) % 1; put('crest', q.x + 0.06, u - 0.045, { sx: 0.25 + r * 1.05, sy: 0.55, al: (1 - r) * 0.75, shine: 0.3 * day }); } for (let i = 0; i < 5; i++) { const r = (t * (1.1 + 0.2 * i) + i * 0.37) % 1; put('dot', q.x + 0.06 + (i - 2) * 0.07 * (0.5 + r), u - 0.06 - Math.sin(r * 3.14) * (0.10 + 0.03 * i % 2), { sx: 0.2, sy: 0.2, col: [226, 246, 240, 255], al: 1 - r * 0.6, shine: 0.3 * day }); } put('pool', q.x, u + 0.05); }
      if (q.kind === 'look') put('cairn', q.x, I.ground(q.x) + 0.06, { sx: 1.15, sy: 1.15 }); if (q.kind === 'tools') { put('workbench', q.x, y + 0.01); if (left) put('oldtools', q.x, y - 0.79); } }
  }

  // ---------------------------------------------------------------- small lives. None of them minds you much.
  const FLY = [[0, 206, 120], [250, 232, 206], [214, 128, 96], [176, 190, 220]];
  function lives(dt) {
    for (const b of I.birds) if (seen(b.x)) { const f = b.side < 0 ? -1 : 1; if (b.up > 0) { const k = Math.sin(t * 17 + b.x); put('gull', b.x, b.y - 0.2, { sx: f * 0.72, sy: 0.72 * (0.25 + 0.75 * k), a: 0 }); } else { const pk = Math.max(0, Math.sin(t * 0.9 + b.wait * 3 + b.x)) ** 14; put('tern', b.x, I.ground(b.x) + 0.02, { sx: f * 1.05, sy: 1.05, a: f * pk * 0.7 }); } }
    if (night < 0.4 && !g.sky.rain) for (let i = 0; i < I.plants.length; i++) { const p = I.plants[i]; if (p.kind !== 'flower' || i % 2 || !seen(p.x, 1)) continue; const q = t * 0.5 + i * 2.1, near = Math.hypot(p.x - w.x, p.y - w.y) < 1.6 ? 1.5 : 0.5, x = p.x + Math.sin(q) * near + Math.sin(q * 2.7) * 0.25, y = p.y - 0.65 - (near - 0.5) * 0.5 - 0.35 * Math.sin(q * 1.6) - 0.06 * Math.sin(t * 9 + i), k = Math.abs(Math.sin(t * 11 + i)), col = [[250, 226, 170, 255], [236, 240, 232, 255], [232, 150, 110, 255]][i % 3]; for (const s of [-1, 1]) put('wing', x, y, { sx: s * (0.25 + 0.75 * k) * 0.95, sy: 0.95, a: 0.2, col }); }
    // Crabs on the sand: they run for the sea when you come.
    v.crabs = v.crabs?.of === I ? v.crabs : Object.assign([[2.6, 0], [7.2, 1], [I.end - 3.4, 2], [I.end - 6, 3]].map(([x, i]) => ({ x, home: x, i, vx: 0 })), { of: I }); for (const c of v.crabs) { const near = Math.abs(c.x - w.x) < 1.7 && Math.abs(I.ground(c.x) - w.y) < 1.5, to = near ? c.x + (c.x > w.x ? 3 : -3) : c.home + Math.sin(t * 0.21 + c.i * 2) * 1.3, still = !near && Math.sin(t * 0.7 + c.i * 1.9) < 0.1; c.vx += ((still ? 0 : clamp(to - c.x, -1, 1) * (near ? 2.4 : 0.5)) - c.vx) * Math.min(1, dt * 8); const nx = c.x + c.vx * dt; if (I.ground(nx) > -1.35 && nx < I.end + 1.5) c.x = nx; if (seen(c.x)) put('crab', c.x, I.ground(c.x) + 0.02, { sx: 0.72 * (1 + 0.06 * Math.sin(t * 30) * Math.min(1, Math.abs(c.vx))), sy: 0.72 * (1 + 0.1 * Math.abs(Math.sin(t * 24)) * Math.min(1, Math.abs(c.vx))) }); }
    // Fireflies over the turf from dusk on, and dust in the light by day.
    const wide = v.x1 - v.x0, dusk = ramp(g.hour, 18.2, 19.4) * (g.hour < 29 ? 1 : 0); for (let i = 0; i < 22; i++) { const h1 = hash(i, 5), h2 = hash(i, 6), px = ((h1 * 31 + (dusk > 0.1 ? 0 : t * 0.16) + Math.sin(t * 0.35 + i) * 0.5) % wide + wide) % wide, x = v.x0 + ((px - v.x0) % wide + wide) % wide, gy = I.ground(x), dry = gy < -1.3; if (!dry) continue; const y = gy - 0.4 - 2.6 * h2 - 0.3 * Math.sin(t * 0.6 + i * 2); if (x > I.ruin.x && x < I.ruin.x + I.ruin.w && y > I.ruin.y) continue; if (dusk > 0.1) { const k = Math.max(0, Math.sin(t * (0.7 + h1) + i * 2.4)) ** 3 * dusk; if (k < 0.03) continue; put('dot', x, y, { sx: 0.16, sy: 0.16, col: [226, 255, 150, 255], al: k, shine: 1 }); bloom(x, y, 0.42, [190, 240, 110, 255], 0.38 * k); if (i % 3 === 0) shine(x, y, 1.3, JAR, 0.5 * k); } else put('dot', x, y, { sx: 0.09, sy: 0.09, col: [255, 248, 220, 255], al: 0.5 * h1 * day, shine: 0.4 }); }
  }

  // ---------------------------------------------------------------- you
  const HIP = 0.64, THIGH = 0.31, SHIN = 0.35, ARM = 0.27, FORE = 0.24;
  function walker(dt) {
    const f = w.face, go = w.climb || w.hop || w.on === 'air' ? 0 : clamp(Math.abs(w.vx) / 2.4, 0, 1), a = w.stride * 2.7, job = w.work?.it.kind, wt = w.work?.t || 0, load = Math.min(8, w.held.length);
    let lean = go * 0.10 + 0.01 * load * go, legs, arms, tool = null;
    const leg = e => { const p = Math.sin(a + e) * 0.62 * go, bent = Math.max(0, Math.cos(a + e)) * 0.95 * go; return [p + 0.05 * go, p - bent]; }; legs = [leg(Math.PI), leg(0)]; const sw = go * 0.55, br = Math.sin(t * 1.7) * 0.03; arms = [[Math.sin(a) * sw - 0.05 + br, Math.sin(a) * sw + 0.25 + 0.35 * go], [-Math.sin(a) * sw - 0.05 + br, -Math.sin(a) * sw + 0.25 + 0.35 * go]];
    if (!go && !w.work) legs = [[-0.13, -0.16], [0.10, 0.02]];
    if (w.hop || w.on === 'air') { const up = w.hop ? w.hop.t : 0.5; legs = [[0.5 + 0.7 * up, -0.5], [1.25 - 0.5 * up, 0.1]]; arms = [[lerp(2.7, 0.9, up), lerp(2.9, 0.6, up)], [lerp(2.5, 0.7, up), lerp(2.8, 0.4, up)]]; lean = 0.28; }
    if (w.climb) { const b = Math.sin(a * 1.1), c = Math.cos(a * 1.1); legs = [[1.05 + b * 0.38, -0.5 + b * 0.1], [1.05 - b * 0.38, -0.5 - b * 0.1]]; arms = [[2.45 + b * 0.42, 2.75 + b * 0.2], [2.45 - b * 0.42, 2.75 - b * 0.2]]; lean = 0.05 + c * 0.015; }
    if (job === 'tree') { const p = (wt % 0.5) / 0.5, k = p < 0.62 ? ramp(p, 0, 0.62) : 1 - ramp(p, 0.62, 0.96), A = lerp(1.15, 2.75, k); arms = [[A, A + 0.12], [A - 0.18, A + 0.05]]; tool = ['axe', A + 0.35 - k * 0.5]; legs = [[-0.35, -0.42], [0.42, 0.12]]; lean = lerp(0.24, -0.12, k); if (p > 0.9 || p < 0.06) grit(w.x + f * 0.75, w.y - 1.0, 1, [214, 170, 126, 255]); }
    if (job === 'clay' || job === 'sand') { const p = (wt % 0.62) / 0.62, k = p < 0.45 ? ramp(p, 0, 0.45) : 1 - ramp(p, 0.45, 1); arms = [[0.55 + 0.35 * k, 0.8 + 0.5 * k], [0.95 + 0.45 * k, 1.25 + 0.4 * k]]; tool = ['spade', 0.30 + 0.75 * k]; legs = [[-0.42, -0.62], [0.72, -0.05]]; lean = 0.62 - 0.28 * k; if (p > 0.4 && p < 0.5) grit(w.x + f * 0.6, w.y - 0.15, 2, job === 'clay' ? [190, 112, 88, 255] : [230, 206, 158, 255]); }
    if (job === 'spring') { legs = [[0.15, -1.35], [1.5, -0.12]]; arms = [[0.75, 1.0], [0.85 + 0.08 * Math.sin(t * 5), 1.15]]; tool = ['jug', 0]; lean = 0.55; }
    if (job === 'look') { legs = [[-0.13, -0.16], [0.10, 0.02]]; arms = [[1.75, 2.35], [1.45, 1.9]]; tool = ['scope', 0]; lean = -0.04; }
    if (job === 'tools') { const k = Math.sin(wt * 9); legs = [[-0.13, -0.16], [0.16, 0.05]]; arms = [[0.95 + 0.12 * k, 1.35], [0.9 - 0.12 * k, 1.5]]; lean = 0.2; }
    if (job === 'chest') { const k = Math.sin(wt * 12); legs = [[0.15, -1.35], [1.5, -0.12]]; arms = [[0.9 + 0.1 * k, 1.2 + 0.1 * k], [0.75 + 0.1 * k, 1.1]]; lean = 0.42; }
    // The hip stands as high as the lower foot lets it.
    const reach = Math.max(...legs.map(([p, q]) => Math.cos(p) * THIGH + Math.cos(q) * SHIN)), hx = w.x - (w.climb ? f * 0.16 : 0), hy = w.y - (w.climb || w.hop || w.on === 'air' ? HIP * 0.92 : reach) + 0.02, S = Math.sin(lean), C = Math.cos(lean), up = (x, y) => [hx + f * (x * C - y * S), hy + x * S + y * C], turn = p => -p * f;
    const hang = (x, y, p, q, L1, n1, n2) => { put(n1, x, y, { a: turn(p), sx: f }); const kx = x + f * Math.sin(p) * L1, ky = y + Math.cos(p) * L1; put(n2, kx, ky, { a: turn(q), sx: f }); return [kx, ky]; }, sho = up(0, -0.29), arm = ([p, q], back) => { const [kx, ky] = hang(sho[0] + f * back * 0.05, sho[1], p, q, ARM, 'warm', 'wfore'); return [kx + f * Math.sin(q) * FORE, ky + Math.cos(q) * FORE]; };
    // The scarf streams behind, slower than you.
    const nk = up(-0.13, -0.33), wd = g.wind?.() || { force: 0.8 }, back2 = -f * (0.30 + 0.22 * Math.min(1.4, Math.abs(w.vx) / 2)); { const n = 8, L = 0.075; if (tail.length !== n || Math.abs(tail[0][0] - nk[0]) > 1.5 || Math.abs(tail[0][1] - nk[1]) > 1.5) tail = Array.from({ length: n }, (_, i) => [nk[0] - f * i * L, nk[1] + i * 0.02]); tail[0] = nk; for (let i = 1; i < n; i++) { const q = tail[i], p = tail[i - 1], flap = Math.sin(t * (6 + wd.force * 2) - i * 0.9) * 0.10 * i / n; q[0] += (back2 * 1.6 * dt); q[1] += (0.30 + flap * 6 - Math.abs(w.vx) * 0.10) * dt * 1.4; const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; q[0] = p[0] + dx / l * L; q[1] = p[1] + dy / l * L; } }
    arm(arms[0], -1); hang(hx - f * 0.05, hy, ...legs[0], THIGH, 'wthigh', 'wshin');
    if (load) { const r = 0.52 + 0.075 * load, [bx, by] = up(-0.27 - 0.02 * load, -0.13); put('sack', bx, by, { a: f * (lean + Math.sin(a * 2) * 0.05 * go), sx: r * f, sy: r }); }
    hang(hx + f * 0.05, hy, ...legs[1], THIGH, 'wthigh', 'wshin'); rope(tail, 0.13, [212, 62, 54, 255], { tip: 0.5, shine: 0.06 }); { const [x, y] = up(0, 0); put('wbody', x, y, { a: f * lean, sx: f, sy: 1 + Math.sin(t * 1.7) * 0.006 }); }
    const hand = tool ? () => { const [, q] = arms[1], [kx, ky] = [sho[0] + f * (0.05 + Math.sin(arms[1][0]) * ARM), sho[1] + Math.cos(arms[1][0]) * ARM]; return [kx + f * Math.sin(q) * FORE, ky + Math.cos(q) * FORE]; } : null;
    if (tool) { const [x, y] = hand(); if (tool[0] === 'jug') item('water', x + f * 0.05, y + 0.1, f * 0.5, 0.8); else if (tool[0] === 'scope') { const [ex, ey] = up(0.2, -0.5); put('scope', ex, ey, { sx: f, a: -f * 0.05 + Math.sin(t * 0.8) * 0.05 }); } else put(tool[0], x, y, { a: turn(tool[1]), sx: f }); }
    arm(arms[1], 1);
    // The jar at your belt. By day you hardly notice it; where it is dark it is all you have.
    const inside = under(w.x, w.y), dark = Math.max(night, inside); if (dark > 0.03 || w.jar) { const [jx, jy] = up(0.17, 0.02); const js = 0.40 + 0.03 * Math.min(4, w.jar); put('jar', jx, jy + 0.12, { a: Math.sin(t * 2 + a) * 0.1 * (0.4 + go), sx: js, sy: js, hot: 0.3 + 0.62 * dark }); if (dark > 0.03) { bloom(jx, jy + 0.22, 0.75, [232, 250, 170, 255], 0.34 * dark); shine(jx, jy - 0.1, 4.2 + 1.2 * Math.min(4, w.jar), JAR, 1.05 * dark);  } }
  }
  const under = (x, y) => { const L = I.cellar, R = I.ruin; return x > L.x - 0.1 && x < L.x + L.w + 0.1 ? ramp(y, R.y + 0.5, R.y + 1.9) : 0; };

  return {
    get isle() { return I; },
    /** Gets a new island ready, and says between which two places it stands out of the sea. */
    ready(isle) { if (I === isle) return; I = isle; land.start(I); raise(); fell = {}; stood = {}; chips = []; tail = []; let a = -3, b = I.end + 3; while (I.ground(a) > 0 && a < 4) a += 0.05; while (I.ground(b) > 0 && b > I.end - 4) b -= 0.05; v.shore = [a, b]; v.fresh = true; },
    /** After the glass was lost: everything is painted again. */
    again() { I = null; },
    draw(game, now) {
      g = game; w = g.walk; t = now.t; night = now.night; day = now.day; const R = I.ruin, L = I.cellar, dt = v.dt;
      behind(now.eye); now.raft();
      const fresh = v.fresh; if (seen(R.x + R.w / 2, R.w)) pieces('b', fresh ? 9 : 1); for (const q of I.spots) if (q.kind === 'tree' && seen(q.x, 4)) tree(q); vines(); pieces('f', fresh ? 40 : 2); v.fresh = false; if (!(++beat % 6)) land.ahead(v.x0 - 8, v.y0 - 7, v.x1 + 8, v.y1 + 2, w.x + w.face * 5, w.y);
      worked(); for (const it of I.things) if (seen(it.x)) item(it.kind, it.x, it.y + 0.2 - THINGS[it.kind].h / 2 + 0.03, 0); growing(); lives(dt); walker(dt); loose(dt);
      // By day a little light falls through the hatch.
      const h = I.floors.find(q => q.kind === 'hatch'); if (h) shine(h.x + h.w / 2, h.y + 1.1, 2.1, [0.86, 0.84, 0.72], 0.42 * day); if (w.near || w.work) { const n = w.work?.it || w.near; if (night > 0.3 && n.x !== undefined && n.kind !== 'raft') shine(n.x, n.y - 0.3, 1.2, JAR, 0.3 * night); }
    },
  };
}
