// The raft seen from above, in Bight's look. It reads what it is given and never changes it:
// deck: { tiles: Set of 'i,j', things: [{ id, kind, x, y, turn, ... }], person: { x, y, face, speed, doing } }, now: { hour, night, rain, wind, place, sail }.
import { clamp, lerp, ramp } from '../util.js';
import { hour as colours } from '../look/hours.js';
import { makeNoise } from '../look/paint.js';
import { makeCamera } from './camera.js';
import { DECK, deckMesh, hullField, SEA, squares } from './deckmesh.js';
import { makeIsoGL } from './gl.js';
import { C, makeMesh } from './mesh.js';
import { MODELS, TALL } from './models.js';
import { makeBody, person } from './person.js';
import { axes, light } from './sun.js';
export { DECK, SEA };

export function makeIso(newCanvas, tone) {
  const glass = newCanvas(4, 4), E = makeIsoGL(glass, makeNoise(newCanvas)); if (!E) return null;
  const cam = makeCamera(), deck = makeMesh(16384), flats = makeMesh(2048), moving = makeMesh(16384), body = makeBody(), stills = new Map(), talls = new Map(), fades = new Map(), eye = { x: 0, y: 0, s: 0 }; let was = '', field = null, t = 0, run = [0, 0];
  const v = { cam, glass, E, W: 412, H: 915, res: 1, body };
  /** What never moves is built once for each kind, turn and look, and laid down where it stands. */
  const model = (map, q, part, k = '') => { const id = `${q.id}`, sig = `${q.kind},${q.x},${q.y},${q.turn || 0},${k}`; let o = map.get(id); if (!o || o.sig !== sig) { if (o) E.free(o.m); o = { sig, m: makeMesh(512), seen: 0 }; o.m.put(q.x, q.y, DECK, (q.turn || 0) * Math.PI / 2, m => MODELS[q.kind][part](m, q)); map.set(id, o); } o.seen = t; return o.m; };
  const drop = map => { for (const [id, o] of map) if (o.seen !== t) { E.free(o.m); map.delete(id); } };
  /** Where the camera should stand. frame: { box: [x0, y0, x1, y1], tall, near, far, room: [left, top, right, bottom] px kept free, still }. */
  v.aim = (frame, dt) => { const [l, a, r, b] = frame.room || [0, 0, 0, 0], w = v.W - l - r, h = v.H - a - b, [x0, y0, x1, y1] = frame.box, s = clamp(cam.fit(frame.box, w, h, frame.tall ?? 1.8), frame.far ?? 14, frame.near ?? 62), k = eye.s ? 1 - Math.exp(-dt * (frame.quick || 3.2)) : 1; eye.x += ((x0 + x1) / 2 - eye.x) * k; eye.y += ((y0 + y1) / 2 - eye.y) * k; eye.s += (s - eye.s) * k; cam.x = eye.x; cam.y = eye.y; cam.z = DECK + (frame.tall ?? 1.8) * 0.34; cam.s = eye.s; const cx = l + w / 2, cy = a + h / 2; cam.cx = v.cx = v.cx == null ? cx : v.cx + (cx - v.cx) * k; cam.cy = v.cy = v.cy == null ? cy : v.cy + (cy - v.cy) * k; return cam.aim(); };
  /** Lays one picture on the glass. */
  v.draw = (ctx, D, now, dt) => {
    t += dt; const night = now.night || 0, H = colours(tone(now.hour)), p = D.person, wind = now.wind || { x: 0.6, y: 0.4, force: 0.8 }, wd = [wind.x * wind.force, wind.y * wind.force], rain = now.rain || 0, sig = [...D.tiles].sort().join(' ');
    if (sig !== was) { was = sig; deckMesh(deck, D.tiles); field = hullField(D.tiles); E.hull(field.N, field.bytes); }
    const solids = [{ m: deck, still: true }], lights = moving.lights = []; moving.clear(); const o = { night, wind: [wind.x, wind.y], blow: now.blow ?? 0.35 };
    for (const q of D.things) { const M = MODELS[q.kind]; if (!M) continue; if (M.still) solids.push({ m: model(stills, q, 'still'), still: true });
      // Tall parts in front of you, or of what you can use, turn thin.
      let fade = 1; if (TALL[q.kind]) { const hide = covers(q, p) || (D.show || []).some(z => z !== q && covers(q, z)); const f = (fades.get(q.id) ?? 1), to = hide ? 0.24 : 1; fade = f + (to - f) * Math.min(1, dt * 7); if (Math.abs(fade - to) < 0.02) fade = to; fades.set(q.id, fade); }
      if (M.tall) solids.push({ m: model(talls, q, 'tall'), still: true, fade }); if (!M.alive) continue; const own = { ...q, ...o, turn: (q.sheet ?? 0), lit: q.lit }; if (fade < 1 && !M.tall) { const m = (q.own ||= makeMesh(1024)).clear(); m.lights = lights; m.put(q.x, q.y, DECK, (q.turn || 0) * Math.PI / 2, m => M.alive(m, t, own)); solids.push({ m, fade }); } else { const L = lights.length; moving.put(q.x, q.y, DECK, (q.turn || 0) * Math.PI / 2, m => M.alive(m, t, own)); const a = (q.turn || 0) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); for (let i = L; i < lights.length; i++) { const l = lights[i], x = l[0], y = l[1]; l[0] = q.x + x * c - y * s; l[1] = q.y + x * s + y * c; l[2] += DECK; } } }
    drop(stills); drop(talls); if (p && !p.away) v.hand = person(moving, p, body, t, dt, { wind: wd, bag: D.bag || 0, jar: D.jar || 0, night, z: DECK }); solids.push({ m: moving });
    // Over the water and over the deck: rain, foam, fish below, and a glow round every lamp.
    flats.clear(); const patch = (x, y, z, w, h, a, col, al, e = 5) => { const c = Math.cos(a), s = Math.sin(a), P = (u, r) => [x + u * c - r * s, y + u * s + r * c, z]; flats.quad(P(-w, -h), P(w, -h), P(w, h), P(-w, h), col, { n: [0, 0, 1], e, glow: al }); };
    fish(patch, D, night); if (now.speed > 0.05) wake(patch, D, now, H); const under = flats.n;
    for (const l of lights) { const g = clamp(l[5], 0, 1), up = [cam.si, cam.co], R = l[3] * 0.22; const c = l[4].map(q => q * 255); board(l[0], l[1], l[2], R, c, 0.32 * g); }
    if (rain) for (let i = 0; i < 26; i++) { const q = (t * 1.6 + i * 0.173) % 1, n = Math.floor(t * 1.6 + i * 0.173), a = Math.sin(n * 12.9 + i * 78.2) * 43758.5 % 1, b = Math.sin(n * 39.3 + i * 11.1) * 24634.6 % 1, [x, y] = cam.floorAt((a + 1) / 2 * v.W, (b + 1) / 2 * v.H, SEA), on = D.tiles.has(Math.floor(x) + ',' + Math.floor(y)); ringAt(x, y, on ? DECK + 0.02 : SEA + 0.01, (0.05 + 0.20 * q) * (on ? 0.5 : 1), H.light.map(c => c * 235), 0.55 * (1 - q) * rain); }
    if (rain) for (let i = 0; i < 60; i++) { const px = ((i * 97.3) % v.W + t * 60) % v.W, py = (i * 61.7 + t * 1100) % (v.H + 80) - 40, z = 2.2, a = cam.floorAt(px, py, z), b = cam.floorAt(px - 5, py + 26, z), w = 0.5 / cam.s, e = [cam.co * w, -cam.si * w]; flats.quad([a[0] - e[0], a[1] - e[1], z], [a[0] + e[0], a[1] + e[1], z], [b[0] + e[0], b[1] + e[1], z], [b[0] - e[0], b[1] - e[1], z], [206, 222, 226], { n: [0, 0, 1], e: 5, glow: 0.20 * rain }); }
    // The light of the hour.
    const sun = light(now.hour > 24 ? now.hour - 24 : now.hour), lamps = new Float32Array(32), lampC = new Float32Array(24); lights.sort((a, b) => b[5] * b[3] - a[5] * a[3]).slice(0, 8).forEach((l, i) => { lamps.set([l[0], l[1], l[2], l[3]], i * 4); lampC.set(l[4].map(c => c * l[5]), i * 3); });
    if (now.travel) run = now.travel; const pr = Math.min(globalThis.devicePixelRatio || 1, 2) * v.res, w = Math.round(v.W * pr), h = Math.round(v.H * pr); if (glass.width !== w || glass.height !== h) { glass.width = w; glass.height = h; }
    const R = Math.max(field.box[2], field.box[3]) * 0.5 + 0.6, mid = [field.box[0] + field.box[2] / 2, field.box[1] + field.box[3] / 2, 0.8], day = lerp(1, 0.52, night) * (1 - 0.20 * rain);
    E.draw({ w, h, W: v.W, H: v.H, cam, solids, flats, under, u: { t: t % 4000, C: new Float32Array(['top', 'low', 'sun', 'far', 'water', 'deep', 'light', 'shade'].flatMap(k => H[k])), day: [day, night, rain, 0.9], sun, hue: now.hue || [0.62, 0.98, 1.22], S: axes(sun), sm: [...mid, R], lamps, lampC, sea: SEA, box: field.box, run: [run[0] % 256, run[1] % 256, wd[0], wd[1]], ground: [now.shallow || 0, 0, 0, 0] } });
    ctx.drawImage(glass, 0, 0, v.W, v.H); v.shapes = E.corners; return true;

    function board(x, y, z, r, col, al) { const u = [cam.co * r, -cam.si * r, 0], w = [-cam.si * cam.st * r, -cam.co * cam.st * r, cam.ct * r], P = (a, b) => [x + u[0] * a + w[0] * b, y + u[1] * a + w[1] * b, z + w[2] * b]; flats.quad(P(-1, 1), P(1, 1), P(1, -1), P(-1, -1), col, { n: [0, 0, 1], e: 4, glow: al }); }
    function ringAt(x, y, z, r, col, al) { const n = 12, w = Math.max(0.012, 0.9 / cam.s); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, q = (r0, c) => [x + Math.cos(c) * r0, y + Math.sin(c) * r0, z]; flats.quad(q(r, a), q(r, b), q(r - w, b), q(r - w, a), col, { n: [0, 0, 1], e: 5, glow: al }); } } v.ring = ringAt;
  };
  /** Does the tall part of q stand between you and the place z? */
  function covers(q, z) { if (!z) return false; const [lo, hi] = TALL[q.kind](q), a = (q.turn || 0) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), pt = [z.x, z.y]; if (cam.near(q.x, q.y) < cam.near(pt[0], pt[1]) + 0.1) return false; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const x of [lo[0], hi[0]]) for (const y of [lo[1], hi[1]]) for (const h of [lo[2], hi[2]]) { const [X, Y] = cam.place(q.x + x * c - y * s, q.y + x * s + y * c, h + DECK); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } const [X, Y] = cam.place(pt[0], pt[1], DECK + 0.9), r = cam.s * 0.45; return X > x0 - r * 0.6 && X < x1 + r * 0.6 && Y + r > y0 && Y - r < y1; }
  /** Fish go by underneath, as shadows; at night they carry a little light. */
  function fish(patch, D, night) { const T = squares(D.tiles), cx = field.box[0] + field.box[2] / 2, cy = field.box[1] + field.box[3] / 2; for (let j = 0; j < 3; j++) { const q = t * (0.06 + 0.018 * j) * (j % 2 ? -1 : 1) + j * 2.1, R = field.box[2] * (0.42 + 0.10 * j), way = q + (j % 2 ? -1.57 : 1.57), n = 5 + j * 2; for (let i = 0; i < n; i++) { const b = (i % 3 - 1) * 0.5 + 0.12 * Math.sin(t + i), a = -Math.floor(i / 3) * 0.6 - (i % 3) * 0.18, x = cx + Math.cos(q) * R + Math.cos(way) * a - Math.sin(way) * b, y = cy + Math.sin(q) * R + Math.sin(way) * a + Math.cos(way) * b, l = 0.15 + 0.03 * j, w = Math.sin(t * 7 + i * 2) * 0.25, c = Math.cos(way), s = Math.sin(way), P = (u, r) => [x + u * c - r * s, y + u * s + r * c, SEA + 0.004]; const col = night > 0.4 ? [120, 200, 180] : [10, 26, 34], al = night > 0.4 ? 0.30 : 0.42; flats.quad(P(l, 0), P(l * 0.2, l * 0.30), P(-l * 0.7, l * 0.4 * w), P(l * 0.2, -l * 0.30), col, { n: [0, 0, 1], e: 5, glow: al }); flats.quad(P(-l * 0.6, l * 0.35 * w), P(-l * 1.15, l * 0.34 + l * 0.8 * w), P(-l * 0.95, l * 0.7 * w), P(-l * 1.15, -l * 0.34 + l * 0.8 * w), col, { n: [0, 0, 1], e: 5, glow: al }); } } }
  function wake() {}
  return v;
}
