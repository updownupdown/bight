// The picture above water: the horizon you read, the sail you trim, and the raft in front of it.
// It only reads the game. To give the sea another look, or another point of view, replace this file.
import { FONT } from './type.js';
import { clamp, lerp, ramp, seeded } from './util.js';
import { THINGS } from './things.js';
import { turn } from './sea.js';

const HOURS = [[5.4, '#4a4f63', '#d9a08a'], [7.5, '#93a9ac', '#d8d6c2'], [12, '#86aeb3', '#d2ded4'], [15.5, '#98a398', '#ddcda6'], [18.2, '#5d5a6b', '#e08a5c'], [19.6, '#151d2b', '#35424f'], [28.5, '#111826', '#263542'], [29.8, '#4a4f63', '#d9a08a']];
const hex = h => (h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h.match(/\d+/g).map(Number)), blend = (a, b, t) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], t))).join(',')})`; };
export function skyAt(hour) { let i = 0; while (i < HOURS.length - 2 && hour > HOURS[i + 1][0]) i++; const [h0, a0, b0] = HOURS[i], [h1, a1, b1] = HOURS[i + 1], t = ramp(hour, h0, h1); return [blend(a0, a1, t), blend(b0, b1, t)]; }
export const FETCH = { water: ['Water', '#6fa8dc'], timber: ['Timber', '#b08a5c'], rock: ['Rock', '#8c9693'], sand: ['Sand', '#d9c58f'], clay: ['Clay', '#a86a50'], float: ['Floats', '#8fc7b5'] };
const SOIL = { green: ['#5b6f68', '#64806f'], rocky: ['#6b7376', '#7f888a'], clay: ['#8a6a5c', '#9c705c'], sandy: ['#a39a7c', '#c4b68c'] };

export function makeSeaView(v) {
  const k = v.kit, q = { zoom: 1 }, r = seeded(11), stars = Array.from({ length: 150 }, () => [r.range(0, 360), Math.pow(r.next(), 0.8), r.range(0.5, 1.5)]), streaks = Array.from({ length: 34 }, () => [r.next(), r.next(), r.range(0.5, 1.2)]);
  const DIPPER = [[-34, 0.46], [-27, 0.52], [-21, 0.5], [-15, 0.45], [-13, 0.34], [-4, 0.31], [-3, 0.42]];
  let c; const { X, Y, words, circle, line } = k;
  q.fov = () => (v.tall ? 96 : 165); q.lift = () => (v.tall ? 2.5 : 2.2);
  /** Where the horizon is, and where a bearing falls on it. */
  q.level = () => v.eyes ?? Y(0) - q.lift() * v.base; q.at = (b, g) => v.W / 2 + turn(b - g.look) * v.W / q.fov(); q.perDegree = () => v.W / q.fov();

  /** The places on the raft and around it that do something, in metres. */
  q.marks = g => {
    if (q.bare) return [];
    const e = g.raft.width / 2, list = [], low = g.raft.low; if (g.phase === 'sail') return [...(q.hands ? [] : [{ id: 'anchor', x: 0, y: 3, r: 56, text: 'Drop anchor', call: !!g.sail.near }])];
    if (g.phase !== 'deck') return list; if (g.canFish()) list.push({ id: 'fish', x: -e - 0.75, y: low - 2.15, r: 40, text: 'Fish' });
    if (g.canDive()) list.push({ id: 'dive', side: 1, x: e + 0.95, y: 0.95, r: 56, text: 'Dive' }, { id: 'dive', side: -1, x: -e - 0.95, y: 0.95, r: 56, text: 'Dive' });
    if (g.canSail()) list.push({ id: 'sail', first: true, x: 0, y: low - 3.5, wide: 1.5, high: 0.75, text: 'Sail' }); if (g.hour > 17.2) list.push({ id: 'sleep', first: true, x: g.raft.body, y: low - 2.2, wide: 0.9, high: 0.55, text: 'Sleep' });
    if (g.canLand()) list.push({ id: 'land', x: v.tall ? 0 : -3.4, y: -(v.tall ? 6 : 3.4) * v.base / v.px, r: 52, text: 'Go ashore' });
    const shore = g.ashore(); shore.forEach((kind, i) => { const wide = Math.min(v.W * 0.94, 560) / v.px, off = i - (shore.length - 1) / 2, clear = v.tall ? 0 : (off < 0 ? -1 : 1) * 1.6; list.push({ id: 'fetch', kind, x: off * wide / 5 + clear, y: -(v.tall ? 6.3 : 3.6) * v.base / v.px, r: 34, text: FETCH[kind][0] }); });
    return list;
  };

  // A square sail on a yard. It swings to where you pull it, and fills when it is right.
  q.sail = (ctx, g, s, t) => {
    c = ctx; const under = g.phase === 'sail', trim = under ? g.sail.trim : g.trim || 0, full = under && g.sail.pull ? g.sail.pull.set * Math.min(1, g.sail.pull.power * 1.6) : 0.12, a = trim * 1.15, hw = 1.45 * s, cx = Math.cos(a), dy = Math.sin(a) * 0.34 * s, top = -3.35 * s, foot = -1.15 * s, flap = under ? (1 - full) * 0.13 * s * Math.sin(t * 15) : 0;
    const down = under || g.phase === 'deck' ? 1 : 0.35, f = lerp(top + 0.2 * s, foot, under ? 1 : 0.5 * down), belly = full * 0.62 * s, side = Math.sin(a) * full * 0.5 * s;
    c.fillStyle = under ? (full > 0.72 ? '#efe6cd' : '#cfc6ae') : '#cfc6ae'; c.globalAlpha = g.phase === 'dive' ? 0.4 : 0.96; c.beginPath(); c.moveTo(-hw * cx, top - dy); c.lineTo(hw * cx, top + dy); c.quadraticCurveTo(hw * cx * 1.04 + side + flap, (top + f) / 2, hw * cx * 0.94, f + dy); c.quadraticCurveTo(side, f + belly * 0.55 + flap, -hw * cx * 0.94, f - dy); c.quadraticCurveTo(-hw * cx * 1.04 + side + flap, (top + f) / 2, -hw * cx, top - dy); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = '#6f5a3f'; c.lineWidth = s * 0.1; line(-hw * cx * 1.06, top - dy * 1.06, hw * cx * 1.06, top + dy * 1.06);
    // The streamer at the masthead shows where the wind goes.
    const w = g.wind(), rel = turn(w.to - g.look) * Math.PI / 180, sx = Math.sin(rel), sy = -Math.cos(rel) * 0.5; c.strokeStyle = '#d8574a'; c.lineWidth = s * 0.09; c.beginPath(); c.moveTo(0, -3.7 * s); for (let i = 1; i <= 8; i++) { const m = i / 8 * 1.35 * s, wob = Math.sin(t * 8 - i * 0.9) * 0.05 * s * i / 4; c.lineTo(sx * m + wob * sy, -3.7 * s + sy * m + wob * (Math.abs(sx) + 0.3)); } c.stroke();
  };

  function cloud(x, y, size, heap, color) { c.fillStyle = color; c.beginPath(); if (heap) { for (const [a, b, r0] of [[-0.62, -0.12, 0.3], [-0.25, -0.34, 0.42], [0.2, -0.46, 0.46], [0.58, -0.2, 0.34]]) { c.moveTo(x + a * size + r0 * size, y + b * size); c.arc(x + a * size, y + b * size, r0 * size, 0, 6.3); } c.rect(x - 0.8 * size, y - 0.14 * size, 1.62 * size, 0.18 * size); } else for (const [a, b, w0, h0] of [[-0.5, 0, 0.7, 0.16], [0.2, -0.12, 0.8, 0.2], [0.75, 0.05, 0.5, 0.12]]) { c.moveTo(x + a * size + w0 * size, y + b * size); c.ellipse(x + a * size, y + b * size, w0 * size, h0 * size, 0, 0, 6.3); } c.fill(); }
  function land(x, y, s, color, trait) {
    if (trait === 'rocky') { c.fillStyle = color; c.beginPath(); for (const [a, b] of [[-1.3, 0.01], [-0.95, -0.3], [-0.7, -0.24], [-0.4, -0.95], [-0.15, -0.7], [0.05, -0.8], [0.4, -0.28], [0.7, -0.4], [1.2, 0.01]]) c.lineTo(x + a * s, y + b * s + 1); c.fill(); return; }
    if (trait === 'sandy') { c.fillStyle = color; c.beginPath(); c.moveTo(x - 1.6 * s, y + 1); c.quadraticCurveTo(x - 0.5 * s, y - 0.4 * s, x, y - 0.18 * s); c.quadraticCurveTo(x + 0.7 * s, y - 0.32 * s, x + 1.6 * s, y + 1); c.fill(); return; }
    if (trait === 'clay') { c.fillStyle = color; c.beginPath(); for (const [a, b] of [[-1.5, 0.01], [-1.15, -0.42], [-0.35, -0.5], [-0.25, -0.36], [0.65, -0.46], [0.95, -0.24], [1.5, 0.01]]) c.lineTo(x + a * s, y + b * s + 1); c.fill(); return; }
    c.fillStyle = color; c.beginPath(); c.moveTo(x - 1.5 * s, y + 1); c.quadraticCurveTo(x - 1.1 * s, y - 0.2 * s, x - 0.7 * s, y - 0.28 * s); c.quadraticCurveTo(x - 0.4 * s, y - 0.75 * s, x - 0.05 * s, y - 0.68 * s); c.quadraticCurveTo(x + 0.25 * s, y - 0.4 * s, x + 0.6 * s, y - 0.42 * s); c.quadraticCurveTo(x + 1.1 * s, y - 0.2 * s, x + 1.5 * s, y + 1); c.fill(); }

  function horizon(g, t, y, ui) {
    const W = v.W, h = g.hour, [hi, lo] = skyAt(h), night = clamp(ramp(h, 18.6, 19.8) - ramp(h, 28.4, 29.6), 0, 1), rain = g.rain > 0.4, ppd = q.perDegree(), rng = v.H * (v.tall ? 0.26 : 0.32);
    let gr = c.createLinearGradient(0, 0, 0, y); gr.addColorStop(0, rain ? blend('#59666c', '#141c28', night) : hi); gr.addColorStop(1, rain ? blend('#93a09f', '#2a3640', night) : lo); c.fillStyle = gr; c.fillRect(0, 0, W, y);
    if (night > 0.05 && !rain) {
      c.fillStyle = '#e9f0ee'; for (const [b, a, m] of stars) { const x = q.at(b, g); if (x < -5 || x > W + 5) continue; c.globalAlpha = night * (0.35 + 0.3 * m) * (0.8 + 0.2 * Math.sin(t * 2 + b)); circle(x, y - 14 - a * (y - 10), m); }
      // The one star that never moves stands over the north, with seven others by it.
      for (const [b, a] of DIPPER) { const x = q.at(b, g); if (Math.abs(x - W / 2) < W) { c.globalAlpha = night * 0.95; circle(x, y - a * rng * 1.9, 2.1); } } const nx = q.at(0, g), ny = y - rng * 0.62; if (nx > -20 && nx < W + 20) { c.globalAlpha = night; circle(nx, ny, 3); c.strokeStyle = '#e9f0ee'; c.lineWidth = 1; line(nx - 9, ny, nx + 9, ny); line(nx, ny - 9, nx, ny + 9); } c.globalAlpha = 1;
      const mx = q.at(80 + (h - 18.6) * 15, g), my = y - Math.sin(clamp((h - 18.4) / 11.8, 0, 1) * Math.PI) * rng * 0.8; if (h > 18.8 && h < 29.8 && mx > -30 && mx < W + 30) { c.fillStyle = '#e4e8dc'; circle(mx, my, 11); c.fillStyle = hi; circle(mx + 5, my - 3, 9.5); }
    }
    const sx = q.at(90 + (h - 6) * 14.6, g), up = Math.sin(clamp((h - 5.6) / 13, 0, 1) * Math.PI), sy = y + 8 - up * rng * 0.86; if (h > 5.4 && h < 18.9 && !rain && sx > -60 && sx < W + 60) { c.save(); c.beginPath(); c.rect(0, 0, W, y); c.clip(); c.fillStyle = up < 0.35 ? '#f3b27e' : '#f7efd3'; c.globalAlpha = 0.25; circle(sx, sy, 34); c.globalAlpha = 1; circle(sx, sy, 19); c.restore(); }
    const signs = g.signs(), dim = night > 0.5, white = dim ? '#3a4652' : h > 16.5 ? '#e9c9ac' : '#eef1e6';
    for (const s of signs) if (s.kind === 'cloud') { const x = q.at(s.bearing, g), size = s.true ? 26 + 34 * s.near : 24 + 26 * s.near; if (x > -120 && x < W + 120) { s.sx = x; s.sy = y - (s.true ? 20 + 26 * s.near : 30 + 14 * s.near); c.globalAlpha = rain ? 0.4 : 0.92; cloud(x, s.sy, size, s.true || s.heap, white); c.globalAlpha = 1; } }
    // A squall: dark and low, with rain under it. It moves fast.
    for (const s of signs) if (s.kind === 'squall') { const x = q.at(s.bearing, g), z = 24 + 70 * s.near; if (x < -140 || x > W + 140) continue; s.sx = x; s.sy = y - z * 0.6; const g3 = c.createLinearGradient(0, y - z * 0.7, 0, y); g3.addColorStop(0, dim ? '#0a1018' : '#3c4a52'); g3.addColorStop(1, dim ? '#0a101800' : '#3c4a5240'); c.fillStyle = g3; c.beginPath(); c.moveTo(x - z * 0.8, y - z * 0.6); c.lineTo(x + z * 0.8, y - z * 0.6); c.lineTo(x + z * 0.55, y); c.lineTo(x - z * 0.95, y); c.fill(); cloud(x, y - z * 0.6, z * 1.1, false, dim ? '#141c26' : '#46545c'); cloud(x - z * 0.2, y - z * 0.72, z * 0.9, false, dim ? '#141c26' : '#46545c'); }
    // The far sea.
    gr = c.createLinearGradient(0, y, 0, Y(0)); const deep = blend('#39686d', '#0d1a24', night), haze = blend('#7fa09c', '#1b2a35', night); gr.addColorStop(0, h > 17 && night < 0.5 ? blend('#8d8a80', '#1b2a35', night * 2) : haze); gr.addColorStop(1, deep); c.fillStyle = gr; c.fillRect(0, y, W, Y(0) - y + 8);
    if (h > 5.4 && h < 18.9 && !rain && sx > -40 && sx < W + 40) { c.fillStyle = '#fff3d0'; for (let i = 0; i < 9; i++) { c.globalAlpha = 0.28 * (1 - i / 10); const wob = Math.sin(t * 2 + i * 1.7) * 6; c.fillRect(sx - 14 - i * 1.5 + wob, y + 4 + i * (Y(0) - y) / 10, 28 + i * 3, 1.6); } c.globalAlpha = 1; }
    for (const s of signs) {
      const x = q.at(s.bearing, g); if (x < -200 || x > W + 200 || s.kind === 'cloud' || s.kind === 'squall') continue; s.sx = x; s.sy = y;
      if (s.kind === 'pale' || s.kind === 'glow') { const w = (s.kind === 'glow' ? 10 : 13) * ppd * (0.35 + s.near), hh = 4 + 15 * s.near, g2 = c.createRadialGradient(x, y + 2, 0, x, y + 2, w); const col = s.kind === 'glow' ? '140,255,205' : '150,226,208', al = s.kind === 'glow' ? (0.35 + 0.45 * s.near) * (0.8 + 0.2 * Math.sin(t * 1.7 + s.bearing)) : 0.35 + 0.5 * s.near; g2.addColorStop(0, `rgba(${col},${al})`); g2.addColorStop(1, `rgba(${col},0)`); c.save(); c.beginPath(); c.rect(0, y, W, Y(0) - y); c.clip(); c.translate(0, y + 2); c.scale(1, hh / w); c.translate(0, -y - 2); c.fillStyle = g2; c.beginPath(); c.arc(x, y + 2, w, 0, 6.3); c.fill(); c.restore(); s.sy = y + 6; }
      if (s.kind === 'land') { const size = clamp(74 / Math.max(0.55, s.far), 16, v.tall ? 120 : 110); land(x, y, size, blend(SOIL[s.place.trait]?.[0] || '#5b6f68', '#131d25', night), s.place.trait); s.sy = y - size * 0.3; }
      if (s.kind === 'surf') { c.strokeStyle = '#dfe9e6'; c.lineWidth = 1.6; c.globalAlpha = 0.25 + 0.3 * Math.max(0, Math.sin(t * 1.3)); line(x - 26 * (0.5 + s.near), y + 2, x + 26 * (0.5 + s.near), y + 2); c.globalAlpha = 1; }
      if (s.kind === 'birds') { const way = s.place.seed % 2 ? 1 : -1, p = (t * 0.085 + s.place.seed * 0.37) % 1, u = s.way === 'from' ? p : 1 - p, bx = q.at(s.bearing + way * u * 58, g), by = y - 12 - u * rng * 0.5, z = 2 + 6 * u; c.strokeStyle = dim ? '#8c9aa0' : '#33454a'; c.lineWidth = 1.7; c.globalAlpha = Math.min(1, u * 9, (1 - u) * 9); for (let i = 0; i < 5; i++) { const px = bx + (i - 2) * z * 2.6, py = by + Math.abs(i - 2) * z * 0.8, f = Math.sin(t * 9 + i) * z * 0.5; c.beginPath(); c.moveTo(px - z, py - f); c.lineTo(px, py); c.lineTo(px + z, py - f); c.stroke(); } c.globalAlpha = 1; s.sx = bx; s.sy = by; }
    }
    if (rain) { c.strokeStyle = '#c9d6d655'; c.lineWidth = 1; for (let i = 0; i < 46; i++) { const a = (i * 97.3 + t * 640) % (Y(0) + 40), b = (i * 61.7 + a * 0.16) % W; line(b, a - 14, b - 2.5, a); } }
    const wet = g.phase === 'sail' ? g.squall() : 0; if (wet > 0) { c.fillStyle = `rgba(30,40,48,${Math.min(0.55, wet * 1.4)})`; c.fillRect(0, 0, W, Y(0)); c.strokeStyle = '#d5e2e288'; c.lineWidth = 1.2; for (let i = 0; i < 70; i++) { const a = (i * 97.3 + t * 900) % (Y(0) + 40), b = (i * 61.7 + a * 0.4) % W; line(b, a - 18, b - 8, a); } }
    // Wind on the water: streaks that run the way it blows.
    const wd = g.wind(), rel = turn(wd.to - g.look) * Math.PI / 180, vx = Math.sin(rel) * wd.force * 0.05, vy = -Math.cos(rel) * wd.force * 0.05 + (g.phase === 'sail' ? g.sail.speed * 0.075 : 0); c.strokeStyle = dim ? '#5c7480' : '#d5e6de'; for (const f of streaks) { f[0] = (f[0] + vx * v.dt + 1) % 1; f[1] = (f[1] + vy * v.dt + 1) % 1; const d = f[1] * f[1], sy2 = y + 5 + d * (Y(0) - y - 12), len = (4 + 20 * d) * f[2]; c.globalAlpha = 0.14 + 0.3 * d; c.lineWidth = 1 + d; line(f[0] * W - len * Math.sin(rel), sy2 + len * 0.25 * Math.cos(rel), f[0] * W + len * Math.sin(rel), sy2 - len * 0.25 * Math.cos(rel)); } c.globalAlpha = 1;
    q.signs = signs.filter(s => s.sx > -10 && s.sx < W + 10);
    return night;
  }

  /** How close to look: the whole raft and a little water at both ends, however long it has grown. Closer while something is carried, if there is room. */
  const room = (g, ui) => { const all = (v.W - (ui.panel?.side === 'right' ? ui.panel.size : 0)) / (g.raft.width + (v.tall ? 4.8 : 7)) / v.base, sail = g.phase === 'sail'; return ui.drag ? Math.min(1.5, all * 1.25) : Math.min(sail ? 1 : v.tall ? 1.22 : 1.1, all); };
  q.room = room;
  /** Where to look, so that both ends of a long raft can be reached with something in the hand. */
  q.edge = (g, ui) => { if (ui.panel?.side === 'right') return ui.panel.size / 2 / v.px; const e = ui.drag ? clamp((ui.dragX / v.W - 0.5) * 2, -1, 1) : 0; return e * Math.max(0, g.raft.width / 2 + 1.6 - v.W / 2 / v.px); };
  /** How far down the picture the water stands. A panel at the bottom lifts it, so that all of the raft stays in sight. */
  q.stand = ui => (q.bare ? (v.tall ? 0.82 : 0.86) : !v.tall ? 0.55 : ui.panel?.side === 'bottom' && ui.panel.raft ? clamp((v.H - ui.panel.size - 2.5 * v.px) / v.H, 0.3, 0.45) : 0.45);
  q.draw = (ctx, g, ui, dt, t) => {
    c = ctx; k.use(ctx); v.dt = dt; const sail = g.phase === 'sail', W = v.W;
    q.zoom += (room(g, ui) - q.zoom) * (1 - Math.exp(-dt * 9)); v.px = v.base * q.zoom; k.camera(q.edge(g, ui), 0, q.stand(ui), dt, 5); if (Math.abs(v.cam.y) < 0.02) v.cam.y = 0; if (Math.abs(v.cam.x) < 0.02) v.cam.x = 0;
    const y = q.level(), night = horizon(g, t, y, ui), day = 1 - night * 0.85 - (g.hour > 16 && night < 0.1 ? ramp(g.hour, 16, 19) * 0.3 : 0);
    if (g.place?.kind === 'island' && !sail) { land(W / 2, y + 16, Math.min(W * 0.36, 230), blend(SOIL[g.place.trait]?.[1] || '#64806f', '#152028', night), g.place.trait); c.fillStyle = blend('#d9c58f', '#2a3036', night); c.beginPath(); c.ellipse(W / 2, y + 17, Math.min(W * 0.5, 320), 7, 0, 0, 6.3); c.fill(); }
    // The water in front, cut open to show what hangs below.
    const top = Y(0), wash = c.createLinearGradient(0, top, 0, top + 20 * v.px), pale = g.place && !sail ? 0.35 : 0; wash.addColorStop(0, blend(blend('#2f6d72', '#0c1c26', night), '#6fb5a8', pale * (1 - night))); wash.addColorStop(0.4, blend('#123740', '#060f16', night)); wash.addColorStop(1, '#040a0e'); c.fillStyle = wash; const swell = sail ? 0.13 + 0.1 * g.wind().force : 0.07; c.beginPath(); c.moveTo(0, v.H); for (let px = 0; px <= W + 10; px += 10) c.lineTo(px, Y(k.wave((px - W / 2) / v.px + (sail ? g.sail.t * g.sail.speed * 0.95 : 0), t, swell))); c.lineTo(W, v.H); c.fill();
    if (!sail && g.site && !q.bare) { c.strokeStyle = '#b9a67f'; c.lineWidth = 2; line(X(0), top + 0.7 * v.px, X(0), v.H); }
    if (!q.bare) k.raft(g, t, 0, ui.hover);
    // The line over the stern.
    const e = g.raft.width / 2, rx = X(-e + 0.1), ry = Y(g.raft.low - 0.62 + Math.sin(g.raft.tilt) * -e), tx = rx - v.px * 1.15, ty = ry - v.px * 1.35; if (!q.bare) { c.strokeStyle = '#d9c79c'; c.lineWidth = 3; c.beginPath(); c.moveTo(rx, ry); c.quadraticCurveTo(rx - v.px * 0.5, ry - v.px * 1.3, tx, ty); c.stroke(); }
    c.strokeStyle = '#e8f3ec'; c.globalAlpha = 1 - night * 0.6; c.lineWidth = 2; c.beginPath(); for (let px = -4; px <= W + 8; px += 10) c.lineTo(px, Y(k.wave((px - W / 2) / v.px + (sail ? g.sail.t * g.sail.speed * 0.95 : 0), t, swell))); c.stroke(); c.globalAlpha = 1;
    if (sail) {
      for (const it of g.sail.drift) { const x = X(it.x), yy = Y(k.wave(it.x + g.sail.t * g.sail.speed * 0.95, t, swell)) + 3; if (x < -40 || x > W + 40) continue; k.item(it.kind, x, yy, v.px * 1.1, Math.sin(t * 1.6 + it.bob) * 0.2); }
      const hk = g.sail.hook; if (hk) { const far = hk.t < 0.35 ? hk.t / 0.35 : 1, x = lerp(X(0), X(hk.it.x), far), yy = lerp(Y(-1.2), Y(0), far) - Math.sin(far * Math.PI) * 26 * (hk.t < 0.35 ? 1 : 0); c.strokeStyle = '#d9c79c'; c.lineWidth = 2; line(X(0), Y(-1.2), x, yy); c.fillStyle = '#c9d6cf'; circle(x, yy, 4); }
      const f = g.sail.speed; c.strokeStyle = '#eef6f0'; c.lineWidth = 2; c.globalAlpha = Math.min(0.8, f * 0.4); for (const i of [0, 1, 2]) { c.beginPath(); c.moveTo(X(e), Y(0.1)); c.quadraticCurveTo(X(e + 0.4 + i * 0.25 * f), Y(-0.25 - 0.1 * i), X(e + 0.8 + i * 0.4 * f), Y(0.12)); c.stroke(); } c.globalAlpha = 1;
    }
    if (night > 0.3) { c.fillStyle = `rgba(4,8,18,${0.32 * night})`; c.fillRect(0, Y(-4.2), W, v.H); const h = g.raft.deck.find(a => a.kind === 'hearth'); if (h) { const x = X(h.x), yy = Y(g.raft.low - 1), g2 = c.createRadialGradient(x, yy, 0, x, yy, 4.4 * v.px); g2.addColorStop(0, 'rgba(255,170,90,0.42)'); g2.addColorStop(1, 'rgba(255,150,80,0)'); c.fillStyle = g2; c.fillRect(x - 5 * v.px, yy - 5 * v.px, 10 * v.px, 10 * v.px); } }
    if (ui.drag) k.item(ui.drag.kind, ui.dragX, ui.dragY, v.px * 1.15); if (!ui.menu) q.hints(ctx, g, ui, t, night);
  };
  /** A word you can press, in the same dress as the buttons. */
  const pill = (text, x, y, a = 1, size = 15) => { const h = size * 2.1; c.font = `600 ${size}px ${FONT}`; const w = c.measureText(text).width + size * 1.6, was = c.globalAlpha; c.globalAlpha = a; c.fillStyle = 'rgba(26,32,42,.95)'; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 7); c.fill(); c.strokeStyle = '#f6eddc38'; c.lineWidth = 1.3; c.stroke(); words(text, x, y + 0.5, size, '#f3ead8', 'center', 600); c.globalAlpha = was; };
  /** Everything on the glass above water: marks, names and what a thumb could do here. */
  q.hints = (ctx, g, ui, t, night) => {
    c = ctx; k.use(ctx); const sail = g.phase === 'sail', W = v.W, y = q.level(), e = g.raft.width / 2, marks = q.marks(g);
    c.fillStyle = '#fff'; for (const s of q.signs) if (g.notes.some(n => n.day === g.day && n.id === s.id && Math.hypot(n.x - g.x, n.y - g.y) < 1.5)) { c.globalAlpha = 0.85; c.beginPath(); c.moveTo(s.sx, y - 1); c.lineTo(s.sx - 5, y + 9); c.lineTo(s.sx + 5, y + 9); c.fill(); } c.globalAlpha = 1;
    // The way you mean to go.
    if (g.phase === 'sail') { const a = clamp(q.at(g.sail.want, g), 12, W - 12); c.strokeStyle = '#ffffffb0'; c.lineWidth = 2; c.beginPath(); c.moveTo(a - 7, y - 13); c.lineTo(a, y - 5); c.lineTo(a + 7, y - 13); c.stroke(); }
    if (sail && !g.sail.hook) for (const it of g.sail.drift) if (Math.abs(it.x) < e + 4.4 && X(it.x) > -40 && X(it.x) < W + 40) { c.strokeStyle = '#ffffffc0'; c.lineWidth = 2; c.setLineDash([4, 5]); c.beginPath(); c.arc(X(it.x), Y(0.05), 25, 0, 6.3); c.stroke(); c.setLineDash([]); }
    if (ui.feed) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.setLineDash([5, 5]); c.beginPath(); c.arc(X(ui.feed[0]), Y(ui.feed[1]), 32, 0, 6.3); c.stroke(); c.setLineDash([]); }
    if (!ui.drag && !ui.panel) for (const m of marks) {
      if (!m.text) continue; const x = X(m.x), yy = Y(m.y), p = 0.5 + 0.5 * Math.sin(t * 2.4);
      if (m.id === 'dive') { c.strokeStyle = '#eef6f0'; c.lineWidth = 2; c.globalAlpha = 0.35 + 0.4 * p; for (const i of [0, 1]) { const y2 = yy + i * 9 + p * 4; c.beginPath(); c.moveTo(x - 9, y2); c.lineTo(x, y2 + 8); c.lineTo(x + 9, y2); c.stroke(); } c.globalAlpha = 1; pill(m.text, x, yy + 44); }
      else if (m.id === 'anchor') { c.globalAlpha = m.call ? 0.75 + 0.25 * p : 0.85; c.strokeStyle = '#eef6f0'; c.lineWidth = 2.4; c.beginPath(); c.arc(x, yy - 16, 4, 0, 6.3); c.moveTo(x, yy - 12); c.lineTo(x, yy + 8); c.moveTo(x - 11, yy); c.quadraticCurveTo(x - 8, yy + 9, x, yy + 9); c.quadraticCurveTo(x + 8, yy + 9, x + 11, yy); c.stroke(); if (m.call) { c.beginPath(); c.arc(x, yy - 3, 26 + 5 * p, 0, 6.3); c.stroke(); } c.globalAlpha = 1; pill(m.text, x, yy + 38); }
      else if (m.id === 'fetch') { const yb = yy - 8; c.fillStyle = 'rgba(36,44,56,.92)'; c.beginPath(); c.roundRect(x - 23, yb - 23, 46, 46, 8); c.fill(); c.strokeStyle = '#f6eddcb8'; c.lineWidth = 1.8; c.stroke(); const fit = { timber: 19, water: 35 }[m.kind] || 40; k.item(m.kind, x, yb, fit); pill(m.text, x, yb + 38, 1, 13); }
      else if (m.id === 'sleep') pill('Sleep', x, yy);
      else pill(m.text, x, yy + v.px * 0.1);
    }
  };
  return q;
}

/** The signs of rare places on the horizon, drawn over whatever drew the rest. Each s has sx and sy from there. */
export function clueMarks(c, signs, t) {
  for (const s of signs || []) { const x = s.sx, y = s.sy; if (x == null || s.told) continue; c.save();
    if (s.kind === 'rust' || s.kind === 'shimmer') { const gold = s.kind === 'shimmer', w = 60 + 120 * s.near, h = 7 + 14 * s.near, al = gold ? (0.4 + 0.3 * Math.sin(t * 1.1 + s.bearing)) * (0.5 + 0.5 * s.near) : 0.35 + 0.45 * s.near, q = c.createRadialGradient(0, 0, 0, 0, 0, 1), k = gold ? '214,255,150' : '176,88,46'; q.addColorStop(0, `rgba(${k},${al})`); q.addColorStop(1, `rgba(${k},0)`); c.translate(x, y + h * 0.55); c.scale(w, h); c.fillStyle = q; c.beginPath(); c.arc(0, 0, 1, 0, 6.3); c.fill(); }
    if (s.kind === 'gulls') { c.strokeStyle = '#2c3a40'; c.lineWidth = 1.7; c.lineCap = 'round'; const z = 3 + 5 * s.near; s.sy = y - 16 - 30 * s.near; for (let i = 0; i < 8; i++) { const a = t * (0.5 + 0.07 * (i % 3)) + i * 0.8, px = x + Math.cos(a) * z * (3 + (i % 3) * 1.6), py = y - 10 - z * 4 + Math.sin(a) * z * 1.3 - (i % 4) * z, f = Math.sin(t * 8 + i) * z * 0.45; c.beginPath(); c.moveTo(px - z, py - f); c.lineTo(px, py); c.lineTo(px + z, py - f); c.stroke(); } }
    if (s.kind === 'bell') { c.strokeStyle = '#e8d6a6'; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const u = (t * 0.22 + i / 3) % 1; c.globalAlpha = (1 - u) * (0.35 + 0.5 * s.near); c.beginPath(); c.ellipse(x, y + 3, 10 + 70 * u, 2 + 9 * u, 0, 0, 6.3); c.stroke(); } }
    if (s.kind === 'divers') { c.lineCap = 'round'; const z = 3 + 4 * s.near; s.sy = y - 18; for (let i = 0; i < 6; i++) { const q = t * 0.45 + i * 1.37, n = Math.floor(q), u = q - n, h = Math.abs(Math.sin((n + 1) * 12.9 + i * 78.2) * 4375.8) % 1, px = x + (h - 0.5) * z * 14, up = z * 7; if (u < 0.6) { const f = Math.sin(t * 10 + i) * z * 0.45, py = y - up; c.globalAlpha = Math.min(1, u * 5); c.strokeStyle = '#2c3a40'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(px - z, py - f); c.lineTo(px, py); c.lineTo(px + z, py - f); c.stroke(); } else if (u < 0.7) { const e = (u - 0.6) / 0.1; c.strokeStyle = '#2c3a40'; c.lineWidth = 2; c.beginPath(); c.moveTo(px, y - up * (1 - e)); c.lineTo(px, y - up * (1 - e) - z); c.stroke(); } else { const e = (u - 0.7) / 0.3; c.globalAlpha = 1 - e; c.strokeStyle = '#ffffff'; c.lineWidth = 1.8; for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(px + k * 2, y + 1); c.lineTo(px + k * (3 + 4 * e), y + 1 - z * (1.5 - Math.abs(k) * 0.5) * Math.sin(e * Math.PI)); c.stroke(); } } } }
    if (s.kind === 'shade') { const w = 26 + 60 * s.near, px = x + Math.sin(t * 0.25 + s.bearing) * w * 0.8; c.globalAlpha = 0.35 + 0.35 * s.near; c.fillStyle = '#0a2029'; c.beginPath(); c.ellipse(px, y + 6 + 8 * s.near, w * 0.6, 2.5 + 5 * s.near, 0, 0, 6.3); c.fill(); s.sy = y + 6; }
    if (s.kind === 'cold') { const w = 34 + 70 * s.near, h = 6 + 10 * s.near, al = 0.45 + 0.35 * s.near, q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(196,218,255,${al})`); q.addColorStop(0.4, `rgba(110,150,255,${al * 0.6})`); q.addColorStop(1, 'rgba(90,130,255,0)'); c.translate(x, y + h * 0.7); c.scale(w, h); c.fillStyle = q; c.beginPath(); c.arc(0, 0, 1, 0, 6.3); c.fill(); }
    c.restore(); }
}
