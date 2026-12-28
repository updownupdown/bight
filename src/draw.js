// Plain shapes, to judge the play and not the look. Reads the game, never changes it.
import { FONT } from './type.js';
import { clamp, lerp, ramp } from './util.js';
import { THINGS } from './things.js';
import { FREE, HULL } from './raft.js';

const INK = '#04090c', LINE = '#c9d6cf', SKY = ['#b9c4bd', '#a89f8c', '#3f4b55'];
const HUE = { pewter: '#b9bec4', bone: '#e6dfcb', skin: '#5f6d7a', chest: '#7a5636', kiln: '#a4624a', bundle: '#9fc3cf', stone: '#7d8784', timber: '#b08a5c', float: '#8fc7b5', barrel: '#a5683f', iron: '#75808a', copper: '#cf7f4a', mussels: '#5b6f9c', fish: '#d9d3b0' };
const GLOW = '#b9ffd9';

export function makeView(newCanvas) {
  const shade = newCanvas(8, 8), sx = shade.getContext('2d'), DIM = 9;
  const v = { W: 412, H: 915, tall: true, px: 32, cam: { x: 0, y: 0, ready: false }, fear: 0, clock: 0, bubbles: [], flecks: [], kick: 0, puff: 0 };
  let c;
  for (let i = 0; i < 70; i++) v.flecks.push([Math.random(), Math.random(), 0.4 + Math.random() * 0.6]);

  v.resize = (W, H) => { v.W = W; v.H = H; v.tall = H >= W; v.base = v.px = Math.sqrt(W * H) / 19.2; v.zoom = 1; v.cam.ready = false; shade.width = Math.ceil(W / DIM) + 1; shade.height = Math.ceil(H / DIM) + 1; };
  const X = x => (x - v.cam.x) * v.px + v.W / 2, Y = y => (y - v.cam.y) * v.px + v.H * v.anchor;
  v.toWorld = (px, py) => [(px - v.W / 2) / v.px + v.cam.x, (py - v.H * v.anchor) / v.px + v.cam.y];
  v.anchor = 0.36;

  const circle = (x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 6.2832); c.fill(); };
  const line = (x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  const words = (t, x, y, size, color, align = 'center', weight = 500) => { c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(t, x, y); };
  v.words = words;

  /** One thing, drawn about its middle, at s pixels to the metre. */
  function item(kind, x, y, s, a = 0) {
    const k = THINGS[kind], w = k.w * s, h = k.h * s; c.save(); c.translate(x, y); if (a) c.rotate(a); c.fillStyle = HUE[kind]; c.strokeStyle = '#0008'; c.lineWidth = Math.max(1, s * 0.04);
    if (kind === 'float') { c.beginPath(); c.arc(0, 0, w / 2, 0, 6.3); c.fill(); c.stroke(); c.strokeStyle = '#fff8'; c.beginPath(); c.arc(0, 0, w * 0.32, 3.6, 4.6); c.stroke(); }
    else if (kind === 'barrel') { c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, w * 0.28); c.fill(); c.stroke(); line(-w / 2, -h * 0.2, w / 2, -h * 0.2); line(-w / 2, h * 0.2, w / 2, h * 0.2); }
    else if (kind === 'copper') { c.beginPath(); c.moveTo(-w / 2, -h * 0.3); c.quadraticCurveTo(-w * 0.5, h / 2, 0, h / 2); c.quadraticCurveTo(w * 0.5, h / 2, w / 2, -h * 0.3); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(0, -h * 0.3, w * 0.36, Math.PI, 0); c.stroke(); }
    else if (kind === 'mussels') { for (const [a0, b0] of [[-0.26, 0.05], [0.02, -0.08], [0.27, 0.08]]) { c.beginPath(); c.ellipse(a0 * w, b0 * h, w * 0.2, h * 0.42, a0, 0, 6.3); c.fill(); c.stroke(); } }
    else if (kind === 'fish') { c.beginPath(); c.ellipse(0, 0, w * 0.38, h * 0.5, 0, 0, 6.3); c.fill(); c.beginPath(); c.moveTo(-w * 0.3, 0); c.lineTo(-w * 0.55, -h * 0.5); c.lineTo(-w * 0.55, h * 0.5); c.fill(); }
    else if (kind === 'plastic') { c.fillStyle = '#9fc3cf'; for (const q of [-0.26, 0.24]) { c.beginPath(); c.roundRect((q - 0.18) * w, -h / 2 + h * 0.18, w * 0.36, h * 0.82, 4); c.fill(); c.stroke(); c.fillRect((q - 0.07) * w, -h / 2, w * 0.14, h * 0.2); } }
    else if (kind === 'bundle') { c.fillStyle = '#9fc3cf'; for (const [a0, b0] of [[-0.32, -0.24], [0, -0.26], [0.32, -0.22], [-0.3, 0.24], [0.02, 0.26], [0.32, 0.22]]) { c.beginPath(); c.roundRect((a0 - 0.15) * w, (b0 - 0.22) * h, w * 0.3, h * 0.44, 4); c.fill(); c.stroke(); } c.strokeStyle = '#a9b56a'; line(-w / 2, -h * 0.3, w / 2, h * 0.3); line(-w / 2, h * 0.3, w / 2, -h * 0.3); }
    else if (kind === 'bone') { c.beginPath(); c.roundRect(-w * 0.4, -h * 0.18, w * 0.8, h * 0.36, 3); c.fill(); for (const q of [-1, 1]) for (const e of [-1, 1]) circle(q * w * 0.4, e * h * 0.22, h * 0.26); }
    else if (kind === 'skin') { c.beginPath(); c.moveTo(-w / 2, 0); c.quadraticCurveTo(-w * 0.2, -h, w * 0.2, -h * 0.3); c.lineTo(w / 2, -h * 0.5); c.lineTo(w * 0.4, h * 0.4); c.quadraticCurveTo(0, h * 0.7, -w / 2, 0); c.fill(); c.stroke(); }
    else if (kind === 'chest') { c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, [h * 0.3, h * 0.3, 2, 2]); c.fill(); c.stroke(); line(-w / 2, -h * 0.08, w / 2, -h * 0.08); c.fillStyle = '#d8b45c'; c.fillRect(-w * 0.09, -h * 0.2, w * 0.18, h * 0.3); }
    else if (kind === 'box') { c.fillStyle = '#8a6540'; c.beginPath(); c.roundRect(-w / 2, -h * 0.12, w, h * 0.62, 3); c.fill(); c.stroke(); c.fillStyle = '#9c754c'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h * 0.42, [h * 0.26, h * 0.26, 2, 2]); c.fill(); c.stroke(); c.strokeStyle = '#3f4a50'; c.lineWidth = Math.max(1.5, s * 0.06); for (const q of [-0.3, 0.3]) line(q * w, -h * 0.47, q * w, h * 0.48); c.fillStyle = '#d8b45c'; c.fillRect(-w * 0.07, -h * 0.2, w * 0.14, h * 0.24); }
    else if (kind === 'kiln') { c.beginPath(); c.moveTo(-w / 2, h / 2); c.lineTo(-w * 0.42, -h * 0.1); c.quadraticCurveTo(0, -h * 0.85, w * 0.42, -h * 0.1); c.lineTo(w / 2, h / 2); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#f0a04b'; c.beginPath(); c.arc(0, h * 0.5, w * 0.2, Math.PI, 0); c.fill(); }
    else if (kind === 'cord') { c.strokeStyle = '#a9b56a'; c.lineWidth = Math.max(2, s * 0.09); for (const q of [0.1, 0.26, 0.42]) { c.beginPath(); c.ellipse(0, 0, w * q, h * q, 0, 0, 6.3); c.stroke(); } }
    else if (kind === 'cloth') { c.fillStyle = '#c9b9a6'; c.beginPath(); c.moveTo(-w / 2, h * 0.4); c.quadraticCurveTo(-w * 0.3, -h * 0.7, 0, -h * 0.2); c.quadraticCurveTo(w * 0.3, -h * 0.8, w / 2, h * 0.4); c.closePath(); c.fill(); c.stroke(); }
    else if (kind === 'clay' || kind === 'sand') { c.fillStyle = kind === 'clay' ? '#a86a50' : '#d9c58f'; c.beginPath(); c.moveTo(-w / 2, h / 2); c.quadraticCurveTo(-w * 0.35, -h * 0.5, 0, -h * 0.5); c.quadraticCurveTo(w * 0.4, -h * 0.45, w / 2, h / 2); c.closePath(); c.fill(); c.stroke(); }
    else if (kind === 'rock') { c.fillStyle = '#8c9693'; c.beginPath(); c.moveTo(-w / 2, h / 2); c.lineTo(-w * 0.38, -h * 0.25); c.lineTo(-w * 0.05, -h / 2); c.lineTo(w * 0.36, -h * 0.3); c.lineTo(w / 2, h / 2); c.closePath(); c.fill(); c.stroke(); }
    else if (kind === 'water') { c.fillStyle = '#6fa8dc'; c.beginPath(); c.roundRect(-w / 2, -h * 0.3, w, h * 0.8, w * 0.25); c.fill(); c.stroke(); c.fillRect(-w * 0.16, -h / 2, w * 0.32, h * 0.22); }
    else if (kind === 'meal') { c.fillStyle = '#c98a4b'; c.beginPath(); c.ellipse(0, -h * 0.05, w * 0.4, h * 0.36, 0, 0, 6.3); c.fill(); c.stroke(); c.strokeStyle = '#ffffff70'; for (const q of [-0.14, 0.12]) { c.beginPath(); c.moveTo(q * w, -h * 0.5); c.quadraticCurveTo(q * w + 4, -h * 0.75, q * w, -h); c.stroke(); } }
    else if (kind === 'hearth') { c.fillStyle = '#7d7468'; c.beginPath(); c.moveTo(-w / 2, -h * 0.1); c.lineTo(w / 2, -h * 0.1); c.lineTo(w * 0.36, h / 2); c.lineTo(-w * 0.36, h / 2); c.closePath(); c.fill(); c.stroke(); const q = 0.85 + 0.15 * Math.sin(v.clock * 11); c.fillStyle = '#f0a04b'; c.beginPath(); c.moveTo(-w * 0.26, -h * 0.1); c.quadraticCurveTo(-w * 0.1, -h * 0.9 * q, w * 0.02, -h * 1.15 * q); c.quadraticCurveTo(w * 0.24, -h * 0.6, w * 0.26, -h * 0.1); c.fill(); }
    else if (kind === 'still') { c.fillStyle = '#cf7f4a'; c.beginPath(); c.arc(-w * 0.12, h * 0.16, w * 0.36, 0, 6.3); c.fill(); c.stroke(); c.strokeStyle = '#cf7f4a'; c.lineWidth = Math.max(2, s * 0.08); c.beginPath(); c.moveTo(-w * 0.12, -h * 0.2); c.quadraticCurveTo(-w * 0.1, -h * 0.55, w * 0.2, -h * 0.4); c.lineTo(w * 0.42, h * 0.3); c.stroke(); }
    else if (kind === 'stone') { c.beginPath(); c.ellipse(0, 0, w / 2, h / 2, 0.1, 0, 6.3); c.fill(); c.stroke(); }
    else if (kind === 'iron') { c.fillRect(-w / 2, -h / 2, w, h * 0.28); c.fillRect(-w / 2, h * 0.22, w, h * 0.28); c.fillRect(-w * 0.12, -h / 2, w * 0.24, h); }
    else { c.fillRect(-w / 2, -h / 2, w, h); c.strokeRect(-w / 2, -h / 2, w, h); }
    c.restore();
  }


  function person(x, y, s, a, kick, breath, swim) {
    c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = LINE; c.fillStyle = LINE; c.lineCap = 'round'; c.lineWidth = s * 0.15; const k = Math.sin(kick) * 0.16 * s * swim;
    line(0, s * 0.35, -s * 0.09 + k, s * 0.95); line(0, s * 0.35, s * 0.09 - k, s * 0.95); c.lineWidth = s * 0.12; line(0, -s * 0.22, s * 0.36, -s * 0.42 * swim + s * 0.2 * (1 - swim)); line(0, -s * 0.22, -s * 0.36, -s * 0.42 * swim + s * 0.2 * (1 - swim));
    c.beginPath(); c.roundRect(-s * 0.2, -s * 0.36, s * 0.4, s * 0.76, s * 0.18); c.fill(); circle(0, -s * 0.56, s * 0.19);
    // The breath in the chest: full and pale, then small and red.
    if (breath != null) { c.fillStyle = '#18323a'; circle(0, -s * 0.06, s * 0.155); c.fillStyle = breath > 0.35 ? '#9be7ee' : breath > 0.18 ? '#f0c674' : '#ee6a52'; circle(0, -s * 0.06, s * 0.155 * Math.sqrt(breath)); }
    c.restore();
  }

  function sea(g, light) {
    // Open water: pale near the surface, black far down.
    const top = Y(0), h = 46 * v.px, wash = c.createLinearGradient(0, top, 0, top + h), day = light;
    wash.addColorStop(0, day > 0.7 ? '#3f7f82' : day > 0.4 ? '#386668' : '#223c44'); wash.addColorStop(0.25, '#1b464f'); wash.addColorStop(0.6, '#0c222b'); wash.addColorStop(1, INK); c.fillStyle = wash; c.fillRect(0, Math.max(0, top), v.W, v.H);
  }
  function sky(g, lightT, t, island) {
    const top = Y(0); if (top <= 0) return; const i = clamp(lightT * 2, 0, 1.999), a = Math.floor(i); c.fillStyle = SKY[Math.min(2, a + 1)]; c.fillRect(0, 0, v.W, top); c.globalAlpha = 1 - (i - a); c.fillStyle = SKY[a]; c.fillRect(0, 0, v.W, top); c.globalAlpha = 1;
    // The sun is the clock: it sinks with every dive.
    c.fillStyle = lightT > 0.7 ? '#d8935e' : '#f2ecd2'; const sunY = top - lerp(5.2, -0.2, lightT) * v.px; c.save(); c.beginPath(); c.rect(0, 0, v.W, top); c.clip(); circle(v.W * lerp(0.7, 0.84, lightT), sunY, v.px * 0.75);
    if (island != null) { const x = v.W * island; c.fillStyle = '#5e6a68'; c.beginPath(); c.moveTo(x - 70, top); c.lineTo(x - 30, top - 26); c.lineTo(x - 6, top - 18); c.lineTo(x + 22, top - 40); c.lineTo(x + 74, top); c.fill(); }
    c.restore();
  }
  const wave = (x, t, h) => h * (Math.sin(x * 0.9 + t * 1.25) * 0.6 + Math.sin(x * 1.7 - t * 1.9) * 0.4);
  function surface(t, h) { c.strokeStyle = '#e8f3ec'; c.lineWidth = 2; c.beginPath(); for (let px = -4; px <= v.W + 4; px += 10) { const x = (px - v.W / 2) / v.px + v.cam.x; c.lineTo(px, Y(wave(x, t, h))); } c.stroke(); }

  /** On the glass over the raft: how many lie in a bundle, and where a thing in the hand would go. */
  function counts(g, hover, at = 0) {
    const r = g.raft.side?.() || g.raft, s = v.px, w = r.width * s; c.save(); c.translate(X(0), Y(at - FREE + r.low)); c.rotate(r.tilt);
    if (hover) { const k = THINGS[hover.kind]; if (hover.ghost) { c.globalAlpha = 0.6 + 0.2 * Math.sin(v.clock * 4); if (hover.how === 'widen') { c.fillStyle = '#c99a63'; c.fillRect(hover.side > 0 ? w / 2 : -w / 2 - s * 0.8, 0, s * 0.8, s * HULL); } else item(hover.kind, hover.x * s, (hover.how === 'under' ? HULL + k.h / 2 : -k.h / 2) * s, s); c.globalAlpha = 1; } c.strokeStyle = hover.ghost ? '#f2c46d' : '#fff'; c.setLineDash([5, 5]); c.lineWidth = 2; if (hover.how === 'widen') c.strokeRect(hover.side > 0 ? w / 2 : -w / 2 - s * 0.8, 0, s * 0.8, s * HULL); else if (hover.how === 'under') c.strokeRect((hover.x - k.w / 2) * s, HULL * s, k.w * s, k.h * s); else c.strokeRect((hover.x - k.w / 2) * s, -k.h * s, k.w * s, k.h * s); c.setLineDash([]); }
    if (g.phase !== 'dive') for (const a of r.deck) { const n = a.n || 1; if (n > 1) { c.save(); c.translate((a.x + a.w * 0.42) * s, -(a.y + a.h) * s); c.rotate(-r.tilt); c.fillStyle = '#07151acc'; c.beginPath(); c.roundRect(-7.5, -7, 15, 14, 7); c.fill(); words(String(n), 0, 0.5, 11, '#fff', 'center', 600); c.restore(); } }
    c.restore();
  }
  function raft(g, t, at = 0, hover) {
    const r = g.raft.side?.() || g.raft, s = v.px; c.save(); c.translate(X(0), Y(at - FREE + r.low)); c.rotate(r.tilt); const w = r.width * s;
    // Lashed under the hull: floats and barrels lift, iron steadies.
    for (const a of r.under) item(a.kind, a.x * s, (HULL + 0.02 + a.y + a.h / 2) * s, s);
    c.fillStyle = '#6a5236'; c.strokeStyle = '#4a3a26'; c.lineWidth = 2; for (let x = -w / 2; x < w / 2 - 2; x += s * 0.8) { const q = Math.min(s * 0.8, w / 2 - x); c.beginPath(); c.roundRect(x, s * 0.1, q, s * HULL - s * 0.1, q * 0.3); c.fill(); c.stroke(); } c.fillStyle = '#a5855c'; c.fillRect(-w / 2, 0, w, s * 0.17);
    c.strokeStyle = '#6f5a3f'; c.lineWidth = s * 0.14; line(0, 0, 0, -s * 3.7); v.sea.sail(c, g, s, t);
    for (const a of r.deck) { const h0 = THINGS[a.kind].h, n = a.n || 1, some = Math.min(n, 4); for (let i = 0; i < some; i++) item(a.kind, (a.x + (some > 1 ? (i % 2 ? 0.06 : -0.06) : 0)) * s, -(a.y + h0 / 2 + (a.h - h0) * (some > 1 ? i / (some - 1) : 0)) * s, s); }
    if (g.phase !== 'dive' && g.phase !== 'ashore') person(r.body * s, -s * 0.95, s, -r.tilt * 0.7, 0, null, 0);
    c.restore(); counts(g, hover, at);
  }

  function darkness(g, glows, day, fear) {
    // Drawn small and stretched, so it costs little: night comes down with depth, lights cut holes in it.
    const W = shade.width, H = shade.height; sx.globalCompositeOperation = 'source-over'; sx.clearRect(0, 0, W, H);
    const gr = sx.createLinearGradient(0, 0, 0, H), reach = lerp(5, 12, day); for (let i = 0; i <= 8; i++) { const [, y] = v.toWorld(0, v.H * i / 8), dark = y <= 0 ? (1 - day) * 0.35 : Math.min(0.975, 1 - Math.exp(-Math.max(0, y - 1.5) / reach) * lerp(0.7, 1, day)); gr.addColorStop(i / 8, `rgba(3,8,11,${dark})`); }
    sx.fillStyle = gr; sx.fillRect(0, 0, W, H); sx.globalCompositeOperation = 'destination-out';
    for (const [x, y, r, a] of glows) { const px = X(x) / DIM, py = Y(y) / DIM, q = r * v.px / DIM; if (px < -q || px > W + q || py < -q || py > H + q) continue; const h = sx.createRadialGradient(px, py, 0, px, py, q); h.addColorStop(0, `rgba(0,0,0,${a})`); h.addColorStop(0.55, `rgba(0,0,0,${a * 0.75})`); h.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = h; sx.fillRect(px - q, py - q, q * 2, q * 2); }
    if (fear > 0.01 && g.dive) { // Out of breath, sight closes in around you.
      sx.globalCompositeOperation = 'source-over'; const px = X(g.dive.x) / DIM, py = Y(g.dive.y) / DIM, big = Math.hypot(W, H) * 0.75, r1 = lerp(big, 3.2 * v.px / DIM, Math.pow(fear, 0.7)), h = sx.createRadialGradient(px, py, r1 * 0.45, px, py, r1 * 1.25); h.addColorStop(0, 'rgba(20,3,6,0)'); h.addColorStop(1, `rgba(20,3,6,${0.55 + 0.42 * fear})`); sx.fillStyle = h; sx.fillRect(0, 0, W, H);
    }
    c.imageSmoothingEnabled = true; c.drawImage(shade, 0, 0, W * DIM, H * DIM);
  }

  /** How far down the picture the diver swims: high when sinking, so you see what comes, and lower near the bed, so the picture is water and not rock. */
  const lead = d => { const near = clamp(1 - (d.site.ground(d.x) - d.y) / 7, 0, 1); return v.tall ? clamp(0.42 + near * 0.13 - d.vy * 0.045, 0.3, 0.56) : clamp(0.48 + near * 0.12 - d.vy * 0.08, 0.3, 0.68); };
  function camera(tx, ty, anchor, dt, quick) {
    if (!v.cam.ready) { v.cam.x = tx; v.cam.y = ty; v.anchor = anchor; v.cam.ready = true; return; }
    const k = 1 - Math.exp(-dt * quick); v.cam.x += (tx - v.cam.x) * k; v.cam.y += (ty - v.cam.y) * k; v.anchor += (anchor - v.anchor) * (1 - Math.exp(-dt * 1.6));
  }

  /** Lying still or under sail, the picture is drawn by whoever is given as the sea view. In a dive it is drawn here. */
  v.draw = (ctx, g, ui, dt) => {
    c = ctx; v.clock += dt; if (g.phase === 'dive') return dive(g, ui, dt, v.clock, 1 - g.sun * 0.9, g.sun); v.fear = 0; v.sea.draw(ctx, g, ui, dt, v.clock);
  };
  // What the sea view may use.
  v.kit = { X, Y, item, person, wave, surface, camera, lead, circle, line, words, darkness, counts: (...a) => counts(...a), raft: (...a) => raft(...a), sea: (...a) => sea(...a), use: ctx => { c = ctx; } };

  /** Long, dark, and only its eye shows until your light finds it. */
  function hunter(h, t, s) {
    c.save(); c.translate(X(h.x), Y(h.y)); const a = Math.atan2(h.vy, h.vx), f = Math.cos(a) < 0; c.rotate(a); if (f) c.scale(1, -1); const w = Math.sin(t * 5) * 0.12 * s; c.fillStyle = '#4d5f63'; c.strokeStyle = '#7f9698'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(s * 1.05, 0); c.quadraticCurveTo(s * 0.4, -s * 0.5, -s * 0.8, -s * 0.12 + w); c.lineTo(-s * 1.7, -s * 0.42 + w * 2); c.lineTo(-s * 1.45, w * 1.6); c.lineTo(-s * 1.7, s * 0.4 + w * 2); c.lineTo(-s * 0.8, s * 0.14 + w); c.quadraticCurveTo(s * 0.4, s * 0.42, s * 1.05, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -s * 0.3); c.lineTo(-s * 0.35, -s * 0.72); c.lineTo(-s * 0.5, -s * 0.24); c.fill(); c.restore();
  }

  function dive(g, ui, dt, t, day, noon) {
    v.zoom = 1; v.px = v.base; const d = g.dive, s = v.px, site = g.site, speed = Math.hypot(d.vx, d.vy);
    // Look ahead the way you are going, so the bottom shows on the way down and the surface on the way up.
    camera(d.x + d.vx * 0.5, d.y, lead(d), dt, 7);
    sky(g, noon, t); sea(g, day);
    const [x0, y0] = v.toWorld(0, 0), [x1, y1] = v.toWorld(v.W, v.H);
    // Specks in the water show which way it moves.
    c.fillStyle = '#d7e8dd'; for (const f of v.flecks) { const w = x1 - x0, h = y1 - y0, wy = ((f[1] * 31 + t * 0.08) % 31), fl = site.flow, y = y0 + ((wy - y0) % h + h) % h; if (y < 0.3) continue; const push = fl && y > fl.top && y < fl.bottom ? fl.speed * Math.sin(Math.PI * (y - fl.top) / (fl.bottom - fl.top)) : 0; f[0] += push * dt / 41; const x = x0 + ((f[0] * 41 - x0) % w + w) % w; c.globalAlpha = 0.35 * f[2]; const q = push * s * 0.35; c.fillRect(X(x) - Math.abs(q) / 2, Y(y), 2 + Math.abs(q), 2); } c.globalAlpha = 1;
    // The anchor line, knotted every five metres: it says how deep you are, and it helps you climb.
    const foot = site.ground(0); c.strokeStyle = d.onLine ? '#f3e6c4' : '#b9a67f'; c.lineWidth = d.onLine ? 4 : 2.5; line(X(0), Y(0), X(0), Y(foot)); c.fillStyle = c.strokeStyle; for (let k = 5; k < foot; k += 5) { circle(X(0), Y(k), 5); if (k % 10 === 0) circle(X(0), Y(k + 0.35), 5); }
    // Sea bed and what stands on it.
    c.fillStyle = '#26383a'; c.beginPath(); c.moveTo(-5, v.H + 5); for (let px = -5; px <= v.W + 12; px += 6) { const [wx] = v.toWorld(px, 0); c.lineTo(px, Math.min(v.H + 5, Y(site.ground(clamp(wx, -35.5, 35.5))))); } c.lineTo(v.W + 12, v.H + 5); c.fill(); c.strokeStyle = '#55706c'; c.lineWidth = 2; c.stroke();
    for (const b of site.built) { c.fillStyle = b.kind === 'ship' ? '#1a2a2caa' : '#22282caa'; if (b.kind === 'ship') c.fillRect(X(b.x - 6), Y(b.y - 4.4), 12 * s, 4.4 * s); else c.fillRect(X(b.x - 3.2), Y(b.y - 5.4), 6.4 * s, 5.4 * s); if (b.kind === 'ship') { c.strokeStyle = '#5b5348'; c.lineWidth = s * 0.22; line(X(b.x - 2.5 * b.flip), Y(b.y - 4.6), X(b.x - 4.4 * b.flip), Y(b.y - 11)); line(X(b.x - 5.6 * b.flip), Y(b.y - 9.4), X(b.x - 2.3 * b.flip), Y(b.y - 8.6)); } else { c.fillStyle = '#4c5250'; c.fillRect(X(b.x - 2.9 * b.flip) - s * 0.4, Y(b.y - 7), s * 0.8, 1.45 * s); } }
    for (const q of site.slabs) { if (q.rock) { c.fillStyle = '#26383a'; c.strokeStyle = '#7d9a94'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(q.x), Y(q.y)); c.lineTo(X(q.x + q.w), Y(q.y)); c.lineTo(X(q.x + q.w * 0.8), Y(q.y + q.h)); c.lineTo(X(q.x + q.w * 0.2), Y(q.y + q.h)); c.closePath(); c.fill(); c.stroke(); } else { c.fillStyle = '#6b6153'; c.fillRect(X(q.x), Y(q.y), q.w * s, q.h * s); } }
    c.strokeStyle = '#3d6a5a'; c.lineWidth = 3; for (const w of site.weed) if (w.x > x0 - 1 && w.x < x1 + 1 && w.y > y0 && w.y - w.tall < y1) { const a = Math.sin(t * 0.8 + w.lean) * 0.3; c.beginPath(); c.moveTo(X(w.x), Y(w.y)); c.quadraticCurveTo(X(w.x - a), Y(w.y - w.tall * 0.5), X(w.x + a), Y(w.y - w.tall)); c.stroke(); }
    c.fillStyle = '#b9cfc9'; for (const f of site.fry) for (const q of f.all) { const fx = f.x + q[0] + q[2], fy = f.y + q[1] + q[3]; if (fx > x0 && fx < x1 && fy > y0 && fy < y1) { c.beginPath(); c.ellipse(X(fx), Y(fy), 5, 2, 0, 0, 6.3); c.fill(); } }
    const seen = (x, y) => x > x0 - 2 && x < x1 + 2 && y > y0 - 2 && y < y1 + 2;
    for (const it of site.things) if (seen(it.x, it.y)) item(it.kind, X(it.x), Y(it.y), s, it.loose ? Math.sin(t * 1.3 + it.id) * 0.2 : 0);
    for (const it of site.fish) if (seen(it.x, it.y)) { c.save(); c.translate(X(it.x), Y(it.y)); const big = { veil: 1.3, lurker: 1.3, warden: 2, glider: 2.8, needle: 0.8 }[it.sort] || 1; c.globalAlpha = 1 - 0.6 * (it.hidden || 0); c.scale((it.look || Math.sign(it.vx) || 1) * big, big); if (it.warn > 0) { c.fillStyle = `rgba(255,120,80,${0.5 * it.warn})`; circle(0, 0, s * 0.55); } item('fish', 0, 0, s); c.restore(); }
    if (d.bell && seen(d.bell.x, d.bell.y)) { const b = d.bell, bx = X(b.x), by = Y(b.y), full = b.air === Infinity ? 1 : b.air / b.full; c.fillStyle = '#7d4f30'; c.strokeStyle = '#2c1d12'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx - s * 0.62, by + s * 0.5); c.lineTo(bx - s * 0.55, by - s * 0.6); c.quadraticCurveTo(bx, by - s * 0.85, bx + s * 0.55, by - s * 0.6); c.lineTo(bx + s * 0.62, by + s * 0.5); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#bdeef2'; c.globalAlpha = 0.8; c.fillRect(bx - s * 0.45, by - s * 0.5, s * 0.9, s * 0.9 * full); c.globalAlpha = 1; }
    // Yourself. The bag on your back swells with what is in it, and a rock hangs from its rope.
    const px = X(d.x), py = Y(d.y); if (d.stone) { c.strokeStyle = '#d9c79c'; c.lineWidth = 2; line(px, py + s * 0.2, X(d.stone.x), Y(d.stone.y)); item('rock', X(d.stone.x), Y(d.stone.y), s); } if (d.held.length) { const r = s * (0.2 + 0.028 * Math.min(8, d.held.length)); c.fillStyle = '#a98a5a'; c.strokeStyle = '#5c4a30'; c.lineWidth = 2; c.beginPath(); c.ellipse(px - s * 0.26 * d.face, py + s * 0.05, r, r * 1.15, 0.2 * d.face, 0, 6.3); c.fill(); c.stroke(); }
    v.kick += dt * (2 + speed * 5); const going = Math.min(1, speed / 1.2), want = speed > 0.35 ? Math.atan2(d.vx, -d.vy) : 0; let turn = want - (v.lie || 0); turn = Math.atan2(Math.sin(turn), Math.cos(turn)); v.lie = (v.lie || 0) + turn * Math.min(1, dt * 8); person(px, py, s * 0.72, v.lie, v.kick, d.air / d.breath, going);
    // Bubbles come fast with work, and falter when there is little left.
    v.puff -= dt * (0.6 + speed * 0.4); if (v.puff < 0 && d.y > 1) { v.puff = lerp(1.5, 0.35, d.air / d.breath); v.bubbles.push([d.x, d.y - 0.5, 0.05 + 0.09 * d.air / d.breath]); } v.bubbles = v.bubbles.filter(b => (b[1] -= dt * 2.6) > 0.1 && b[1] > y0 - 1); c.fillStyle = '#d9f3f0aa'; for (const b of v.bubbles) circle(X(b[0] + Math.sin(b[1] * 3) * 0.12), Y(b[1]), b[2] * s);
    for (const h of site.hunters) if (seen(h.x, h.y)) hunter(h, t, s);
    if (d.y < 5) { raft(g, t, 0); surface(t, 0.1); }
    v.fear += (d.fear() - v.fear) * Math.min(1, dt * 2.2);
    const beat = v.fear > 0.05 ? 1 + 0.05 * v.fear * Math.sin(t * lerp(6, 14, v.fear)) : 1;
    const lights = [[d.x, d.y, d.light() * 1.25 * beat, 0.97]]; for (const g2 of site.glows) if (!g2.taken) lights.push([g2.x, g2.y, 1.5, 0.75]); for (const j of site.jellies) lights.push([j.x, j.y, 1.3, 0.6]); if (d.bell?.air > 0) lights.push([d.bell.x, d.bell.y, 1.8, 0.8]);
    darkness(g, lights, day, v.fear * beat);
    for (const h of site.hunters) if (seen(h.x, h.y)) { const hot = clamp(h.mood / 0.7, 0, 1), a = Math.atan2(h.vy, h.vx), f = Math.cos(a) < 0 ? -1 : 1; c.fillStyle = hot > 0.95 ? '#ff7a5c' : '#e8d9a0'; c.globalAlpha = 0.25 + 0.75 * hot; circle(X(h.x + Math.cos(a) * 0.62 - Math.sin(a) * -0.12 * f), Y(h.y + Math.sin(a) * 0.62 - 0.12), 2.5 + 2 * hot); c.globalAlpha = 1; }
    // Things that make their own light are drawn over the dark.
    for (const q of site.glows) if (!q.taken && seen(q.x, q.y)) { c.fillStyle = GLOW; if (q.grows) { c.strokeStyle = GLOW; c.lineWidth = 2; for (const [a, h] of [[-0.3, 0.35], [0, 0.6], [0.28, 0.42]]) { line(X(q.x + a), Y(q.y + 0.3), X(q.x + a * 1.2), Y(q.y + 0.3 - h)); c.beginPath(); c.arc(X(q.x + a * 1.2), Y(q.y + 0.3 - h), 5 + Math.sin(t * 2 + a * 9), Math.PI, 0); c.fill(); } continue; } for (let i = 0; i < 6; i++) { c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 2 + i + q.beat); circle(X(q.x + Math.cos(i * 1.05 + t * 0.4) * 0.45), Y(q.y + Math.sin(i * 2.1 + t * 0.5) * 0.35), 2.6); } c.globalAlpha = 1; }
    for (const j of site.jellies) if (seen(j.x, j.y)) { const p = Math.sin(j.beat * 1.6), r = s * (0.5 + 0.06 * p); c.fillStyle = j.sting ? '#ffffff99' : '#d48fb866'; c.strokeStyle = '#eab6d3'; c.lineWidth = 2; c.beginPath(); c.ellipse(X(j.x), Y(j.y), r, r * (0.8 - p * 0.12), 0, Math.PI, 0); c.fill(); c.stroke(); c.lineWidth = 1.5; for (const q of [-0.6, -0.2, 0.2, 0.6]) { c.beginPath(); c.moveTo(X(j.x) + q * r, Y(j.y)); c.quadraticCurveTo(X(j.x) + q * r + 6 * p, Y(j.y) + r * 0.8, X(j.x) + q * r, Y(j.y) + r * 1.5); c.stroke(); } }
    c.strokeStyle = GLOW; c.globalAlpha = 0.25 + 0.6 * d.stir; c.fillStyle = GLOW; circle(px + s * 0.3 * d.face, py + s * 0.28, 3 + 2 * d.stir); c.globalAlpha = 1;
    v.hints(c, g, ui);
  }
  /** On the glass in a dive: what a thumb is doing, and what it could take. */
  v.hints = (ctx, g, ui) => {
    c = ctx; const d = g.dive, site = g.site, s = v.px, px = X(d.x), py = Y(d.y);
    // What the other thumb would take.
    const n = d.work || d.near; if (n) { const nx = X(n.x), ny = Y(n.y), r = Math.max(THINGS[n.kind].w, THINGS[n.kind].h) * s * 0.62 + 5; c.strokeStyle = '#fff'; c.lineWidth = 2; c.globalAlpha = 0.85; c.beginPath(); c.arc(nx, ny, r, 0, 6.3); c.setLineDash(d.work ? [] : [4, 5]); if (!d.work) c.stroke(); c.setLineDash([]); if (d.work) { c.lineWidth = 4; c.beginPath(); c.arc(nx, ny, r, -1.57, -1.57 + 6.283 * d.done01()); c.stroke(); } c.globalAlpha = 1; }
    if (d.aim) { const q = d.aim, r = (site.hunters.includes(q) ? 1.5 : 0.6) * s + 5, nx = X(q.x), ny = Y(q.y); c.strokeStyle = '#ff7a5c'; c.lineWidth = 2.5; c.beginPath(); c.arc(nx, ny, r, 0, 6.3); c.stroke(); c.globalAlpha = 0.5; line(px, py, nx, ny); c.globalAlpha = 1; }
    if (ui.thumb) { const [ax, ay, bx, by] = ui.thumb; c.strokeStyle = '#ffffff2e'; c.lineWidth = 2; c.beginPath(); c.arc(ax, ay, 52, 0, 6.3); c.stroke(); c.fillStyle = '#ffffff2e'; circle(bx, by, 16); }
    if (ui.hold > 0) { c.strokeStyle = '#ffffff88'; c.lineWidth = 4; c.beginPath(); c.arc(ui.hx, ui.hy, 40, -1.57, -1.57 + 6.283 * ui.hold); c.stroke(); }
  };
  return v;
}
