// Fishing, in Bight's look: you on the edge of the raft with the pole, the sea and sky before you, and the fish under it.
// It reads g.fishing and never changes it. Metres: x runs out to the left from the raft's edge, y down from the water.
import { clamp, lerp, ramp } from '../util.js';
const HIP = [0.34, -0.74], THIGH = 0.31, SHIN = 0.35, ARM = 0.27, FORE = 0.24, LONG = { wood: 2.5, reel: 2.7 }, SEAT = { wood: [150, 108, 86, 255], reel: [112, 74, 62, 255] };
const hash = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };

export function makeAngling(v, T) {
  const { put, bend, rope, shine, bloom, curve } = T; let drops = [], rings = [], angle = 0.5, bow = 0, lean = 0, last = '', t = 0, dt = 0, W = () => 0, tail = [], nod = 0, out = [-2, -1.6], held = null, nodeHand = null, spun = 0;
  const drop = (x, n, k) => { for (let i = 0; i < n; i++) drops.push([x + (Math.random() - 0.5) * 0.3 * k, W(x), (Math.random() - 0.5) * 2.2 * k, -(1.2 + Math.random() * 2.6) * k, 0.012 + Math.random() * 0.022]); }, ring = (x, k) => rings.push([x, 0, k]);

  /** A fish that swims: its body runs in a wave, stronger towards the tail. way: 1 right, -1 left. */
  function fish(size, x, y, way, a, beat, k, o = {}) {
    const n = 'fish' + clamp(Math.round(size), 1, 4), q = T.sheet().at[n]; if (!q) return; const c = Math.cos(a), s = Math.sin(a), z = o.z || 1;
    bend(n, 7, 1, (u, r) => { const e = 1 - u, lx = (q.x + u * q.w) * z, ly = (q.y + r * q.h) * z + Math.sin(beat - u * 4.2) * q.w * z * 0.10 * k * e * e, X = lx * way, Y = ly; return [x + X * c - Y * s, y + X * s + Y * c]; }, o);
  }
  /** Two links from a to b: where the elbow goes, as the angles of both. Angles run from straight down, forward to the left. */
  function reach(a, b, l1, l2) { const dx = a[0] - b[0], dy = b[1] - a[1], d = clamp(Math.hypot(dx, dy), 0.06, l1 + l2 - 0.01), th = Math.atan2(dx, dy), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), p = th - k, ex = a[0] - Math.sin(p) * l1, ey = a[1] + Math.cos(p) * l1; return [p, Math.atan2(ex - b[0], b[1] - ey), ex, ey]; }

  return {
    tip: () => out,
    /** The hand on the rod, its tip and its length, in metres: for what is drawn over it. */
    rod: () => held,
    /** now: { t, night, swell }. */
    draw(g, now) {
      const f = g.fishing, st = f.stage, wood = f.pole !== 'reel', night = now.night, H = f.hooked; t = now.t; dt = v.dt; W = x => v.kit.wave(x, t, now.swell); const b = f.bait || { x: 0, y: 0 }, fl = f.float, wet = st === 'bait' || st === 'bite' || st === 'fight';

      // ---- under water, far to near
      const giant = (t / 34) % 1, gx = lerp(8, -26, giant); if (giant > 0.05) fish(4, gx, 9.4 + Math.sin(t * 0.3) * 0.4, -1, 0, t * 1.1, 0.9, { z: 3.1, haze: 0.86, al: Math.min(1, giant * 6, (1 - giant) * 6) });
      for (let j = 0; j < 2; j++) for (let i = 0; i < 16; i++) { const p = t * (0.10 + j * 0.03) + j * 2.6, cx = -5.4 + j * 3 + Math.cos(p) * 3.4, cy = 5.4 + j * 2 + Math.sin(p * 1.3) * 0.8, way = Math.sin(p) > 0 ? -1 : 1, h = hash(i + j * 40), e = hash(i * 3 + 9); put('fry', cx + (h - 0.5) * 2.4 + Math.sin(t * 1.4 + i) * 0.08, cy + (e - 0.5) * 1.1 + Math.sin(t * 2 + i * 2) * 0.05, { sx: way * 0.8, sy: 0.8, haze: 0.42 + 0.2 * e }); }
      if (night > 0.3) for (let i = 0; i < 5; i++) { const x = -1 - i * 2.3 + Math.sin(t * 0.13 + i) * 0.7, y = 4 + hash(i) * 5 + Math.sin(t * 0.4 + i * 2) * 0.4, p = 0.7 + 0.3 * Math.sin(t * 1.3 + i); put('jelly', x, y, { sx: 0.5, sy: 0.5 * (1 + 0.1 * Math.sin(t * 2 + i)), al: 0.5 * night, haze: 0.4 }); bloom(x, y, 0.8, [150, 235, 200, 255], 0.18 * p * night); shine(x, y, 1.7, [0.4, 0.9, 0.75], 0.5 * p * night); }
      for (const q of f.fish || []) { if (q.see < 0.02) continue; const speed = Math.hypot(q.vx || 0, q.vy || 0), way = (q.vx || 0) > 0.02 ? -1 : (q.vx || 0) < -0.02 ? 1 : b.x > q.x ? -1 : 1, fast = q.mood === 'flee' ? 3 : q.mood === 'come' ? 1.8 : 1, near = 0.08 + 0.5 * (1 - (q.clear ?? 1)); fish(q.size, -q.x, q.y + Math.sin(t * 0.8 + q.id * 2) * 0.05, way, clamp((q.vy || 0) * way * 0.4, -0.5, 0.5), t * (4 + speed * 5) * Math.min(1.6, fast) + q.id * 2, 0.6 + 0.4 * fast, { haze: near + 0.25 * (1 - q.see), al: Math.min(1, q.see * 1.6) * (0.16 + 0.84 * (q.clear ?? 1)) }); if (night > 0.4) bloom(-q.x, q.y, 0.5 + 0.25 * q.size, [150, 225, 210, 255], 0.10 * night * q.see * (q.clear ?? 1)); }

      // ---- the pole: where it points, how far it bows
      const L = LONG[wood ? 'wood' : 'reel'], want = st === 'landed' ? Math.max(f.rod, 1.18) : f.rod; angle += (want - angle) * (st === 'landed' || Math.abs(want - angle) > 0.5 ? Math.min(1, dt * 14) : 1); const bowTo = (f.bend || 0) + 0.22 * (f.tug || 0); bow += (bowTo - bow) * Math.min(1, dt * 22); const shake = st === 'fight' && H?.away ? Math.sin(t * 31) * 0.012 : st === 'bite' ? Math.sin(t * 24) * 0.02 : 0;
      const pull = st === 'fight' ? 0.10 + 0.22 * (f.strain || 0) : st === 'load' ? 0.12 * (f.load || 0) : st === 'fly' ? -0.16 : st === 'bite' ? 0.02 : -0.03; lean += (pull - lean) * Math.min(1, dt * 7); nod += ((f.float?.dip || 0) - nod) * Math.min(1, dt * 10);
      const S = Math.sin(lean), C = Math.cos(lean), up = (x, y) => [HIP[0] - x * C - y * S, HIP[1] - x * S + y * C], sho = up(0, -0.29), ca = Math.cos(angle), sa = Math.sin(angle), grip = [sho[0] - 0.10 - 0.34 * Math.max(-0.2, ca), sho[1] + 0.20 - 0.40 * Math.max(0, sa - 0.25)], but = [grip[0] + ca * 0.34, grip[1] + sa * 0.34];
      const hx = H ? -H.x : fl ? -fl.x : -b.x, hy = H ? H.y : 0, over = q => [but[0] - ca * q * (L + 0.34), but[1] - sa * q * (L + 0.34)], e0 = over(1); let dx = hx - e0[0], dy = hy - e0[1]; { const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; } if (st === 'load' || st === 'fly' || st === 'ready') { dx = -sa * 0.9; dy = ca * 0.9 + (st === 'ready' ? 0.4 : 0); }
      const pole = Array.from({ length: 13 }, (_, i) => { const q = i / 12, [x, y] = over(q * (1 - 0.10 * Math.abs(bow) * q)), k = (bow * 0.78 + shake) * L * Math.pow(Math.max(0, q - 0.12), 2.1); return [x + dx * k, y + dy * k + (st === 'ready' || st === 'bait' ? 0.05 * q * q : 0)]; }), tip = pole[12]; out = tip; held = { but, tip, L: L + 0.34 };

      // ---- the line, the float and the bait
      const fq = clamp(f.flown || 0, 0, 1), lure = st === 'fly' ? [-b.x, lerp(-1.7, 0, fq) - Math.sin(fq * Math.PI) * (0.5 + 0.16 * Math.abs(b.x))] : H ? [-H.x, H.y] : [-b.x, b.y], bob = fl && !H ? [st === 'fly' ? lure[0] : -fl.x, st === 'fly' ? lure[1] : W(-fl.x) - 0.02 + (fl.dip || 0) * 0.30 + (fl.y > 0 ? fl.y : 0)] : null, end = bob || lure, taut = st === 'fight' ? Math.max(0.35, f.strain || 0) : st === 'bite' ? 0.7 : st === 'fly' ? 0.5 : 0.12, strain = st === 'fight' ? f.strain || 0 : 0;
      const col = strain > 0.78 ? [255, 132, 100, 255] : strain > 0.55 ? [255, 208, 128, 255] : [240, 240, 224, 255], thick = Math.max(0.012, 1.15 / v.px), sag = (1 - taut) * Math.hypot(end[0] - tip[0], end[1] - tip[1]) * 0.24, mid = [(tip[0] + end[0]) / 2, Math.min((tip[1] + end[1]) / 2 + sag, Math.max(tip[1], W(end[0])) + (H ? 0.4 : 0))], hum = strain > 0.7 ? Math.sin(t * 70) * 0.025 * strain : 0;
      if (st === 'ready' || st === 'landed' || st === 'load') { const long = st === 'landed' ? 0.75 : 0.95, sw = Math.sin(t * 2.3) * 0.10 + (st === 'load' ? 0.3 * (f.load || 0) : 0), p = [tip[0] + Math.sin(sw) * long, tip[1] + Math.cos(sw) * long]; rope([tip, p], thick, col, { shine: 0.45 }); if (st === 'landed') { const z = f.size || f.caught?.at?.(-1) || H?.size || 1, k = [0, 0.26, 0.42, 0.66, 0.92][clamp(Math.round(z), 1, 4)]; fish(z, p[0] + Math.sin(sw) * k, p[1] + k * 0.95, 1, -1.45 + Math.sin(t * 15) * 0.10, t * 19, 1.6, { shine: 0.12 }); if (Math.random() < dt * 14) drops.push([p[0], p[1] + k * 1.6, 0, 0.2, 0.014]); } else if (wood) { put('bob', p[0], p[1], { a: -sw, sx: 0.9, sy: 0.9 }); rope([p, [p[0], p[1] + 0.22]], thick, col, { shine: 0.45 }); put('mussels', p[0], p[1] + 0.28, { sx: 0.32, sy: 0.32 }); } else put('mussels', p[0], p[1] + 0.05, { sx: 0.36, sy: 0.36 }); }
      else {
        rope(curve(tip, [mid[0], mid[1] + hum], end, 14), thick, col, { shine: 0.5 });
        if (bob) { const by = st === 'fly' ? end[1] + 0.25 : Math.max(b.y, bob[1] + 0.2), bx = -b.x + (st === 'fly' ? 0 : Math.sin(t * 0.9) * 0.03); rope([[bob[0], bob[1] + 0.1], [bx, by]], thick, [226, 232, 220, 200], { shine: 0.35 }); put('mussels', bx, by + 0.04, { sx: 0.30, sy: 0.30, a: Math.sin(t * 1.3) * 0.3, shine: 0.25 }); put('bob', bob[0], bob[1], { a: st === 'fly' ? -t * 9 : Math.sin(t * 1.7) * 0.16 * (1 - (fl.dip || 0)), sx: 1.15, sy: 1.15, shine: 0.22 }); if (night > 0.2) { bloom(bob[0], bob[1] - 0.1, 0.55, [255, 206, 140, 255], 0.35 * night); shine(bob[0], bob[1], 1.6, [1, 0.72, 0.4], 0.6 * night); } }
        else if (!H) put('mussels', end[0], end[1] + 0.02, { sx: 0.36, sy: 0.36, a: Math.sin(t * 2) * 0.3, shine: 0.3 });
      }
      if (H && st === 'fight') { const s = Math.hypot(H.vx || 0, H.vy || 0), way = H.away ? -1 : 1, a = clamp((H.vy || 0) * way * 0.30, -0.8, 0.8) + (H.away ? 0 : -0.12), z = [0, 0.26, 0.45, 0.8, 1.0][clamp(Math.round(H.size), 1, 4)]; fish(H.size, -H.x - way * z * 0.75, H.y, way, a, t * (H.away ? 24 : 12 + s * 3), H.away ? 1.7 : 1.1, { haze: 0.03, shine: 0.06 }); if (H.y < 0.45) { if (Math.random() < dt * (H.away ? 30 : 9)) drop(-H.x, 1, H.away ? 1 : 0.6); if (Math.random() < dt * 5) ring(-H.x, 0.7 + H.size * 0.2); } }

      // ---- what the water does
      if (st !== last) { if (st === 'bait' && last === 'fly') { drop(-b.x, 9, 0.8); ring(-b.x, 1.1); } if (st === 'bite') { drop(-b.x, 5, 0.6); ring(-b.x, 1); } if (st === 'fight') { drop(-(H?.x ?? b.x), 10, 1); ring(-(H?.x ?? b.x), 1.4); } if (st === 'landed') { drop(tip[0], 16, 1.1); ring(tip[0], 1.8); } last = st; }
      if (st === 'bait' && nod > 0.25 && Math.random() < dt * 9) ring(bob ? bob[0] : -b.x, 0.45); if (wet && !H && bob && Math.random() < dt * 0.7) ring(bob[0], 0.35);
      rings = rings.filter(r => (r[1] += dt) < 1.5).slice(-14); for (const [x, a, k] of rings) { const q = a / 1.5, w = (0.12 + q * 0.95) * k; for (const z of [-1, 1]) put('crest', x + z * w, W(x + z * w) - 0.01, { sx: 0.55 * k * (0.5 + q), sy: 1.3 * (1 - q), a: z * 0.10, al: 0.85 * (1 - q) ** 1.4, shine: 0.4 }); }
      drops = drops.filter(d => { d[3] += 9.2 * dt; d[0] += d[2] * dt; d[1] += d[3] * dt; return d[1] < W(d[0]) + 0.05 || d[3] < 0; }).slice(-90); for (const d of drops) put('dot', d[0], d[1], { sx: d[4] / 0.12, sy: d[4] / 0.12 * (1 + Math.min(1, Math.abs(d[3]) * 0.18)), col: [236, 246, 238, 255], al: 0.85, shine: 0.45 });

      // ---- the raft's edge, and what stands on it
      const logs = Math.min(10, Math.max(4, Math.ceil(v.x1 / 0.8) + 1)); if (v.x1 > 3) { put('mast', 5.1, -0.62, { sx: 0.9, sy: 0.9 }); put('furled', 5.0, -3.0, { sx: 0.95, sy: 0.95 }); }
      for (let i = 0; i < logs; i++) put('log' + (i * 7 + 1) % 3, 0.42 + i * 0.8, -0.60, {}); for (let i = 0; i < logs; i++) put('board' + (i * 5) % 3, 0.42 + i * 0.8, -0.62, {}); for (let i = 0; i * 1.6 + 0.82 < logs * 0.8; i++) put('strap', 0.82 + i * 1.6, -0.60, {}); if (v.x1 > 2.4) put('box', 3.1, -1.02, {});
      put('pole', 1.62, -0.62, { sx: 0.62, sy: 0.62 }); { const x = 0.86, y = -1.36, lit = clamp(night * 1.6 + ramp(g.hour, 17, 18.6), 0, 1), k = 0.94 + 0.06 * Math.sin(t * 7); put('lamp', x, y, { a: Math.sin(t * 1.3) * 0.07, sx: 0.8, sy: 0.8, dull: lit < 0.05, hot: lit }); if (lit > 0.05) { bloom(x, y + 0.3, 1.2, [255, 170, 80, 255], 0.30 * lit); shine(x, y + 0.3, 5.0 * k, [1.0, 0.56, 0.22], 0.95 * lit); } }
      const got = f.caught?.length ?? f.landed ?? 0; for (let i = 0; i < Math.min(3, got); i++) put('fishtail', 1.24 + i * 0.07, -0.86, { a: -0.35 + i * 0.35, sx: 0.8, sy: 0.8, col: [190, 200, 205, 255] }); put('pail', 1.30, -0.63, { sx: 1.05, sy: 1.05 });

      // ---- you
      const f1 = -1, turn = p => p, hang = (x, y, p, q, l1, n1, n2) => { put(n1, x, y, { a: turn(p), sx: f1 }); put(n2, x - Math.sin(p) * l1, y + Math.cos(p) * l1, { a: turn(q), sx: f1 }); }, arm = (to, off) => { const s = [sho[0] + off, sho[1]], [p, q] = reach(s, to, ARM, FORE); hang(s[0], s[1], p, q, ARM, 'warm', 'wfore'); }, kick = Math.sin(t * 1.1) * 0.10;
      arm([grip[0] - ca * 0.02, grip[1] - sa * 0.02], 0.05); hang(HIP[0] + 0.05, HIP[1], 1.42, 0.05 - kick, THIGH, 'wthigh', 'wshin');
      hang(HIP[0] - 0.03, HIP[1], 1.50, 0.12 + kick, THIGH, 'wthigh', 'wshin');
      { const nk = up(-0.06, -0.34), force = g.wind?.().force ?? 0.8, n = 8, l = 0.075; if (tail.length !== n || Math.abs(tail[0][0] - nk[0]) > 1) tail = Array.from({ length: n }, (_, i) => [nk[0] + i * l, nk[1] + i * 0.02]); tail[0] = nk; for (let i = 1; i < n; i++) { const q = tail[i], p = tail[i - 1]; q[0] += (0.42 + 0.3 * force) * 1.6 * dt; q[1] += (0.30 + Math.sin(t * (6 + force * 2) - i * 0.9) * 0.6 * i / n) * dt * 1.4; const x = q[0] - p[0], y = q[1] - p[1], d = Math.hypot(x, y) || 1; q[0] = p[0] + x / d * l; q[1] = p[1] + y / d * l; } rope(tail, 0.13, [212, 62, 54, 255], { tip: 0.5, shine: 0.06 }); }
      { const [x, y] = up(0, 0); put('wbody', x, y, { a: -lean * f1 * -1, sx: f1, sy: 1 + Math.sin(t * 1.7) * 0.006 }); }
      { const w = wood ? 0.062 : 0.05; rope(pole.slice(0, 5), w * 1.15, SEAT[wood ? 'wood' : 'reel'], { tip: 0.86 }); rope(pole.slice(4), w, wood ? [168, 124, 96, 255] : [138, 92, 70, 255], { tip: 0.26 }); if (wood) { for (const i of [2, 4, 7]) { const [x, y] = pole[i], [x2, y2] = pole[i + 1], l = Math.hypot(x2 - x, y2 - y); rope([[x, y], [x + (x2 - x) / l * 0.09, y + (y2 - y) / l * 0.09]], w * (1.5 - i * 0.07), [222, 192, 156, 255]); } } else { rope([pole[0], pole[1]], w * 1.7, [84, 62, 58, 255]); for (const i of [4, 6, 8, 10, 12]) put('dot', pole[i][0] - sa * 0.02, pole[i][1] + ca * 0.035, { sx: 0.24 - i * 0.008, sy: 0.24 - i * 0.008, col: [214, 164, 104, 255] }); const r = [lerp(but[0], grip[0], 1.35) + 0.01, lerp(but[1], grip[1], 1.35) + 0.02], ra = angle; put('reel', r[0], r[1], { a: ra, sx: 0.95 * f1, sy: 0.95 }); const c = [r[0] + Math.sin(ra) * -0.13 * -1 * -1, r[1] + Math.cos(ra) * 0.13]; put('crank', c[0], c[1], { a: -(f.spin || 0), sx: 0.95, sy: 0.95 }); nodeHand = [c[0] + Math.cos(-(f.spin || 0)) * 0.15, c[1] + Math.sin(-(f.spin || 0)) * 0.15]; } }
      arm(!wood && (st === 'fight' || f.spin !== spun) && nodeHand ? nodeHand : [lerp(grip[0], but[0], 0.55), lerp(grip[1], but[1], 0.55)], -0.04); spun = f.spin;
    },
  };
}
