// Paints every shape once, in flat planes with one straight cut from light to shade, and packs them into one picture for the GPU.
// Colours are kept neutral here: the hour, the depth and the lights tint them as they are drawn.
import { make } from './shapes.js';

const C = {
  wood: [150, 108, 86], deck: [176, 130, 100], log: [112, 80, 72], cut: [196, 154, 114], cask: [122, 80, 78], copper: [196, 112, 78], verd: [120, 176, 158], cloth: [126, 78, 80], sacking: [178, 142, 108], hull: [70, 104, 122], iron: [82, 76, 94], bronze: [206, 150, 92], rope: [222, 192, 156], cord: [236, 212, 176], cord2: [198, 56, 54],
  sail: [240, 218, 190], patch: [146, 148, 164], patch2: [204, 128, 98], flag: [204, 58, 54], glass: [150, 200, 194], net: [112, 92, 84], void: [16, 14, 24], ember: [255, 156, 66], flame: [255, 214, 132], boot: [44, 36, 48], coat: [62, 78, 104], skin: [224, 166, 132], scarf: [212, 62, 54], hat: [222, 184, 122],
  hair: [84, 52, 62], shirt: [228, 104, 80], belt: [46, 38, 52], trouser: [84, 98, 142], lens: [214, 244, 246], jar: [104, 150, 142], glow: [222, 255, 196], glowdim: [150, 214, 160], stone: [142, 138, 156], drift: [186, 154, 122], rust: [150, 84, 66], crust: [206, 184, 176], mussel: [84, 92, 148],
  fish: [186, 196, 204], fishfin: [140, 146, 170], paleeye: [250, 246, 208], black: [12, 12, 20], fry: [180, 196, 206], hunter: [66, 50, 78], hfin: [134, 54, 84], tooth: [248, 240, 224], heye: [255, 226, 130], jelly: [196, 104, 134], jellycore: [240, 158, 160], jellyline: [222, 140, 160], stem: [168, 176, 150], weed: [86, 116, 112], bird: [240, 230, 214],
  bottle: [150, 186, 198], cap: [212, 96, 72], coil: [168, 172, 104], linen: [206, 186, 170], clay: [176, 104, 82], sand: [220, 194, 142], jug: [158, 150, 146], wet: [92, 158, 204], cooked: [206, 134, 74], foam: [240, 246, 238], pewter: [168, 176, 186], bone: [230, 220, 200], crag: [104, 104, 122], redbank: [168, 96, 80], sandbank: [220, 194, 142], bark: [72, 58, 66], leaf: [72, 92, 88],
  wall: [198, 172, 156], roof: [104, 90, 116], brick: [156, 104, 96], window: [40, 32, 50], land: [112, 98, 108], ridge: [128, 128, 142], moss: [112, 128, 96], leaf2: [88, 114, 86], pine: [62, 88, 82], wetsand: [134, 112, 98], wreckback: [66, 60, 86], backstone: [92, 86, 112], stonework: [138, 132, 144], wreck: [84, 70, 82], wreckcloth: [120, 112, 126], uroof: [74, 96, 132], brickwork: [128, 84, 88],
};
const HOT = /^(ember|flame|glow|heye|paleeye|lens)$/, DIM = [44, 38, 74], SUN = [255, 236, 206], INK = [9, 11, 17];
const css = (c, m = 1, a = 1) => `rgba(${c.map(v => Math.max(0, Math.min(255, v * m)) | 0)},${a})`, mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
export const trace = (x, p, close) => { x.beginPath(); for (let i = 0; i < p.length; i++) i ? x.lineTo(p[i][0], p[i][1]) : x.moveTo(p[i][0], p[i][1]); if (close) x.closePath(); };
export const box = p => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); } return [a, c, b - a, d - c]; };

/** One part: base colour, a shaded plane, a deeper one behind it, and a thin edge where the light comes from. */
function part(x, s) {
  const c = C[s.k] || [255, 0, 255], hot = HOT.test(s.k), m = 0.78 + s.t * 0.44, col = hot ? c : c.map(v => Math.min(250, v * m)), hi = mix(col, SUN, 0.42), lo = mix(col, DIM, s.calm ? 0.36 : 0.6);
  if (s.line) { x.strokeStyle = css(hot ? c : col); x.lineWidth = s.line * 1.15; trace(x, s.p); x.stroke(); if (!hot && s.line > 1.5) { x.save(); x.translate(-s.line * 0.22, -s.line * 0.22); x.strokeStyle = css(hi); x.lineWidth = s.line * 0.4; trace(x, s.p); x.stroke(); x.restore(); } return; }
  const [bx, by, w, h] = box(s.p), mn = s.calm ? Math.min(w, h, 13) : Math.min(w, h); trace(x, s.p, 1); x.fillStyle = css(col); x.fill(); x.strokeStyle = css(col); x.lineWidth = 0.5; x.stroke(); if (hot || /void|window|black|backstone/.test(s.k)) return;
  x.save(); trace(x, s.p, 1); x.clip(); const X = bx + w * (0.5 + (s.t - 0.5) * 0.3);
  if (mn > 5) { x.fillStyle = css(lo); x.beginPath(); x.moveTo(X + w * 0.1, by - 3); x.lineTo(bx + w + 4, by - 3); x.lineTo(bx + w + 4, by + h + 4); x.lineTo(bx + w * 0.12, by + h + 4); x.lineTo(X - w * 0.06, by + h * 0.62); x.closePath(); x.fill(); }
  if (mn > 14) { x.fillStyle = css(mix(lo, INK, 0.42)); x.beginPath(); x.moveTo(bx + w + 4, by + h * 0.1); x.lineTo(bx + w * 0.8, by + h * 0.5); x.lineTo(bx + w * 0.5, by + h * 0.88); x.lineTo(bx + w * 0.3, by + h + 4); x.lineTo(bx + w + 4, by + h + 4); x.fill(); }
  if (mn > 26) { x.fillStyle = css(mix(hi, [255, 246, 228], 0.3), 1, 0.5); x.beginPath(); x.moveTo(bx - 2, by + h * 0.1); x.lineTo(bx + w * 0.34, by - 2); x.lineTo(bx + w * 0.2, by + h * 0.5); x.lineTo(bx - 2, by + h * 0.72); x.fill(); }
  if (mn > 5) { const q = Math.min(2.2, mn * 0.08); x.beginPath(); x.rect(bx - 90, by - 90, w + 180, h + 180); s.p.forEach((p, i) => (i ? x.lineTo(p[0] + q, p[1] + q) : x.moveTo(p[0] + q, p[1] + q))); x.closePath(); x.fillStyle = css(hi); x.fill('evenodd'); }
  for (const d of s.d) { x.strokeStyle = css(mix(lo, INK, 0.3), 1, 0.75); x.lineWidth = d.w * 1.1; trace(x, d.l); x.stroke(); }
  if (/^(land|crag|redbank|wall|wreckback|ridge)$/.test(s.k)) { const [y0, y1, k] = s.k === 'land' ? [-90, 0, INK] : /crag|redbank/.test(s.k) ? [-30, 14, mix(INK, DIM, 0.7)] : s.k === 'ridge' ? [-120, 10, [150, 160, 168]] : s.k === 'wall' ? [by + h - 26, by + h - 6, mix(C.land, DIM, 0.5)] : [-200, 0, INK], g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, css(k, 1, 0)); g.addColorStop(1, css(k, 1, s.k === 'wreckback' ? 0.6 : s.k === 'ridge' ? 0.55 : /crag|redbank/.test(s.k) ? 0.6 : 1)); x.fillStyle = g; x.fillRect(bx, by, w, h); }
  x.restore();
}
/** The parts that shine by themselves, as a second layer, with whatever lies over them cut away. */
function shine(x, S) { for (const s of S) { const hot = HOT.test(s.k); if (hot) { x.globalCompositeOperation = 'source-over'; part(x, s); if (s.k !== 'lens' && !s.line) { const [a, b, w, h] = box(s.p), g = x.createRadialGradient(a + w / 2, b + h * 0.45, 0, a + w / 2, b + h * 0.45, Math.max(w, h) * 0.6); g.addColorStop(0, 'rgba(255,255,242,.8)'); g.addColorStop(1, 'rgba(255,255,240,0)'); x.save(); trace(x, s.p, 1); x.clip(); x.fillStyle = g; x.fillRect(a, b, w, h); x.restore(); } } else { x.globalCompositeOperation = 'destination-out'; x.fillStyle = x.strokeStyle = '#000'; trace(x, s.p, !s.line); if (s.line) { x.lineWidth = s.line; x.stroke(); } else x.fill(); } } x.globalCompositeOperation = 'source-over'; }

export const UNIT = 0.02;                        // metres to one unit of shapes.js
const DENSE = 1.6, COARSE = { shipBack: 0.9, shipMast: 0.9, houseBack: 1.1, houseRoof: 1.2, chimneyTall: 1, belfry: 1.2, funnel: 1, nets: 0.9, island: 1.5, isle: 1.5, isleRock: 1.4, isleClay: 1.4, isleSand: 1.4 }, FULL = 2048;
/** Everything on one sheet. Each entry: where it is on the sheet (u,v) and where it sits about its own middle (x,y,w,h, in metres). */
export function makeSheet(newCanvas, shapes = make, SIZE = FULL, thick = DENSE) {
  const sheet = newCanvas(SIZE, SIZE), x = sheet.getContext('2d'), at = {}, list = []; x.lineCap = x.lineJoin = 'round'; const rows = []; let low = 2;
  const place = (name, a, b, w, h, d, paint) => { const W = Math.ceil(w * d) + 2, H = Math.ceil(h * d) + 2; let R = rows.find(r => r.h >= H && r.x + W + 2 <= SIZE); if (!R) { if (low + H > SIZE) return null; R = { x: 2, y: low, h: H }; rows.push(R); low += H + 2; } const px = R.x, py = R.y; x.save(); x.beginPath(); x.rect(px, py, W, H); x.clip(); x.translate(px + 1, py + 1); x.scale(d, d); x.translate(-a, -b); paint(x); x.restore(); at[name] = { u0: (px + 1) / SIZE, v0: (py + 1) / SIZE, u1: (px + 1 + w * d) / SIZE, v1: (py + 1 + h * d) / SIZE, x: a * UNIT, y: b * UNIT, w: w * UNIT, h: h * UNIT }; R.x += W + 2; return at[name]; };
  for (const name of Object.keys(shapes)) { const S = shapes[name](), [a, b, w, h] = box(S.flatMap(s => s.p.map(([u, v]) => [u, v]))); list.push([name, S, a - 4, b - 4, w + 8, h + 8]); }
  list.sort((p, q) => q[5] * (COARSE[q[0]] || thick) - p[5] * (COARSE[p[0]] || thick));
  for (const [name, S, a, b, w, h] of list) { const d = COARSE[name] || thick; place(name, a, b, w, h, d, k => S.forEach(s => part(k, s))); if (S.some(s => HOT.test(s.k))) place(name + '*', a, b, w, h, d, k => shine(k, S)); }
  if (shapes !== make) return { canvas: sheet, at, full: () => low / SIZE };
  place('soft', -20, -20, 40, 40, 1.6, k => { const g = k.createRadialGradient(0, 0, 0, 0, 0, 20); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.36)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(-20, -20, 40, 40); });
  place('dot', -8, -8, 16, 16, 2, k => { k.fillStyle = '#fff'; k.beginPath(); k.arc(0, 0, 6, 0, 7); k.fill(); }); place('white', 0, 0, 4, 4, 2, k => { k.fillStyle = '#fff'; k.fillRect(-9, -9, 30, 30); });
  // Clouds, soft all through: heaped ones stand still over land, flat ones wander.
  const puff = (name, w, h, list, over = 0) => {
    const W = Math.ceil(w * 1.1), Hh = Math.ceil(h * 1.1), c = newCanvas(W, Hh), k = c.getContext('2d'), im = k.createImageData(W, Hh), D = new Float32Array(W * Hh), n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, r = (p, q) => { const s = Math.sin(p * 127.1 + q * 311.7 + w) * 43758.5453; return s - Math.floor(s); }, u = a * a * (3 - 2 * a), z = b * b * (3 - 2 * b); return (r(i, j) * (1 - u) + r(i + 1, j) * u) * (1 - z) + (r(i, j + 1) * (1 - u) + r(i + 1, j + 1) * u) * z; };
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const x = i / 1.1 - w / 2, y = j / 1.1 - h * 0.86, wob = (n2(x * 0.045, y * 0.055) - 0.5) * 26 + (n2(x * 0.1, y * 0.11) - 0.5) * 6; let d = 0; for (const [X, Y, r] of list) d += Math.max(0, 1 - Math.hypot((x - X) * 0.9, y - Y) / r / 1.25) ** 2; d = Math.sqrt(d) - 0.24 + wob / 70; D[j * W + i] = d - (over ? 0 : Math.max(0, y + 6) / 22); }
    const S = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const o = j * W + i, d = D[o], q = D[Math.max(0, j - 12) * W + Math.max(0, i - 8)], l = S(-0.10, 0.34, d - q) * 0.72 + 0.30 * S(0.95, 0.1, j / Hh), al = S(0.0, 0.5, d) * 0.96; for (let e = 0; e < 3; e++) im.data[o * 4 + e] = [118, 118, 146][e] + ([255, 248, 234][e] - [118, 118, 146][e]) * l; im.data[o * 4 + 3] = al * 255; }
    k.putImageData(im, 0, 0); place(name, -w / 2, -h * (over ? 0.5 : 0.86), w, h, 1.1, x2 => x2.drawImage(c, -w / 2, -h * (over ? 0.5 : 0.86), w, h));
  };
  puff('heap', 260, 150, [[-70, -20, 44], [68, -18, 42], [-34, -34, 52], [36, -34, 50], [0, -46, 56], [-12, -76, 42], [16, -84, 38]]); puff('flat', 300, 80, [[-96, -14, 30], [-58, -20, 36], [-16, -24, 38], [28, -22, 40], [70, -18, 34], [104, -12, 26]]);
  puff('bankA', 200, 190, [[-50, -70, 50], [44, -90, 54], [-6, -110, 58], [10, -48, 52], [-34, -104, 42], [56, -56, 36]], 1); puff('bankB', 220, 120, [[-70, -50, 36], [-22, -62, 42], [30, -52, 40], [76, -66, 30], [4, -36, 30]], 1);
  /** Anything the game knows and this look doesn't yet: drawn plainly, once. */
  const add = (name, w, h, paint) => place(name, -w / 2 / UNIT, -h / 2 / UNIT, w / UNIT, h / UNIT, DENSE, k => { k.scale(1 / UNIT, 1 / UNIT); paint(k); });
  return { canvas: sheet, at, add, full: () => low / SIZE };
}

/** Soft noise that repeats, so the shaders can look clouds and currents up instead of working them out. */
export function makeNoise(newCanvas, N = 256) {
  const c = newCanvas(N, N), x = c.getContext('2d'), im = x.createImageData(N, N); let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let ch = 0; ch < 3; ch++) { const f = new Float32Array(N * N); let amp = 1, tot = 0; for (let P = [4, 8, 16][ch], o = 0; o < 4; o++, P *= 2, amp *= 0.5) { const g = Array.from({ length: P * P }, rnd), k = P / N; tot += amp; for (let j = 0; j < N; j++) { const v = j * k, j0 = Math.floor(v), a = v - j0, b = a * a * (3 - 2 * a), r0 = (j0 % P) * P, r1 = ((j0 + 1) % P) * P; for (let i = 0; i < N; i++) { const u = i * k, i0 = Math.floor(u), q = u - i0, e = q * q * (3 - 2 * q), i1 = (i0 + 1) % P; f[j * N + i] += amp * ((g[r0 + i0] * (1 - e) + g[r0 + i1] * e) * (1 - b) + (g[r1 + i0] * (1 - e) + g[r1 + i1] * e) * b); } } } for (let i = 0; i < N * N; i++) im.data[i * 4 + ch] = f[i] / tot * 255; }
  for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0); return c;
}
/** Shapes far off, as three soft masks: red and green for the drowned town, near and far, blue for the skyline. Small, because it is meant to be blurred. */
export function makeFar(newCanvas) {
  const W = 512, H = 256, out = newCanvas(W, H), ox = out.getContext('2d'); ox.fillStyle = '#000'; ox.fillRect(0, 0, W, H); let s = 21; const r = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
  const layer = (color, soft, draw) => { const c = newCanvas(W, H), k = c.getContext('2d'); k.fillStyle = color; k.strokeStyle = color; for (const dx of [-W, 0, W]) { k.save(); k.translate(dx, 0); s = 21 + soft * 97 | 0; draw(k); k.restore(); } ox.globalCompositeOperation = 'lighter'; ox.filter = `blur(${soft}px)`; ox.drawImage(c, 0, 0); ox.filter = 'none'; };
  const P = (k, p) => { trace(k, p, 1); k.fill(); };
  const tower = (k, x, w, h) => { P(k, [[x, H], [x + 3, H - h], [x + w + 3, H - h], [x + w, H]]); P(k, [[x, H - h + 1], [x + w * 0.62, H - h - w * 1.5], [x + w + 6, H - h + 1]]); }, house = (k, x, w, h) => P(k, [[x, H], [x, H - h], [x + w * 0.24, H - h - w * 0.42], [x + w * 0.76, H - h - w * 0.4], [x + w, H - h], [x + w, H]]), stack = (k, x, w, h) => P(k, [[x, H], [x + w * 0.16, H - h], [x + w * 0.5, H - h + 5], [x + w * 0.84, H - h - 3], [x + w, H]]);
  const arches = (k, x, n, w, h) => { for (let i = 0; i < n; i++) { const a = x + i * w; k.beginPath(); k.moveTo(a, H); k.lineTo(a, H - h); k.lineTo(a + w, H - h); k.lineTo(a + w, H); k.lineTo(a + w * 0.86, H); k.lineTo(a + w * 0.86, H - h * 0.5); k.quadraticCurveTo(a + w * 0.5, H - h * 1.02, a + w * 0.14, H - h * 0.5); k.lineTo(a + w * 0.14, H); k.fill(); } };
  layer('#00ff00', 2.4, k => { tower(k, 60, 34, 176); arches(k, 118, 4, 48, 104); stack(k, 330, 14, 196); house(k, 352, 60, 92); house(k, 420, 46, 118); house(k, 10, 44, 80); });
  layer('#ff0000', 1.5, k => { house(k, 30, 62, 74); stack(k, 104, 13, 128); house(k, 122, 48, 60); house(k, 250, 70, 84); tower(k, 336, 26, 112); house(k, 440, 56, 66); });
  layer('#0000ff', 0.8, k => { k.translate(0, 0); arches(k, 20, 6, 22, 40); tower(k, 178, 11, 58); P(k, [[250, H], [286, H - 20], [330, H - 34], [372, H - 24], [410, H]]); stack(k, 318, 6, 92); stack(k, 338, 5, 70); P(k, [[440, H], [462, H - 12], [492, H - 8], [510, H]]); });
  return out;
}
