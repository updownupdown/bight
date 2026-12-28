// The tech tree: every path on one map, to pan and to zoom, with what is yours, what you could do now, and what it takes. Reads tech.js, asks the game.
import { clamp } from './util.js';
import { STEPS, PATHS, step, leadsTo, list, onRaft, fitsRaft } from './tech.js';
import { makeTouch } from './touch.js';
import { FOUND } from './run.js';

const LOOK = { raft: 'raft', arms: 'spear', dive: 'goggles', light: 'jar', food: 'raw', water: 'drink', make: 'hearth', sight: 'spyglass' };
export const iconOf = id => (id === 'deck' ? 'deckstep' : id);
// The map, in its own measure: a tile, the room between tiles, and between paths.
const TW = 208, TH = 74, GX = 20, GY = 34, PAD = 70, HEAD = 64;
/** Where every step lies: each path is a block, and the blocks stand in rows, so that the whole is about as long as the screen. */
function lay(across) {
  const at = new Map(), blocks = PATHS.map(p => { const own = STEPS.filter(s => s.path === p.id), rows = [...new Set(own.map(s => s.row))].sort((a, b) => a - b), cols = Math.max(...own.map(s => s.col)) + 1; return { ...p, own, rows, w: cols * (TW + GX) - GX, h: HEAD + rows.length * (TH + GY) - GY }; });
  // The next block goes where the map is shortest so far.
  const lanes = Array.from({ length: across }, () => ({ y: 0, w: 0, all: [] })); for (const b of [...blocks].sort((p, q) => q.h - p.h)) { const l = lanes.reduce((m, q) => (q.y < m.y ? q : m)); b.y = l.y; l.y += b.h + PAD; l.w = Math.max(l.w, b.w); l.all.push(b); }
  let x = 0; for (const l of lanes) { for (const b of l.all) { b.x = x + (l.w - b.w) / 2; for (const s of b.own) at.set(s.id, { x: b.x + s.col * (TW + GX), y: b.y + HEAD + b.rows.indexOf(s.row) * (TH + GY), w: TW, h: TH }); } x += l.w + PAD; }
  return { at, blocks, w: x - PAD, h: Math.max(...lanes.map(l => l.y)) - PAD };
}
export function makeTree() {
  const t = makeTouch(), v = { open: false, chosen: null, touch: t, x: 0, y: 0, s: 1, to: null, spots: () => t.spots }, open = new Map(); let g = null, map = lay(2), area = { x: 0, y: 0, w: 400, h: 600 }, sheet = null, pinch = 0, panned = false, home = true;
  /** The run in hand, so the tree can say what is yours and what you could do. */
  v.run = run => { g = run; v.chosen = null; }; v.resize = (W, H) => { t.reset(); open.clear(); map = lay(H >= W ? 2 : 5); home = true; };
  const steps = () => STEPS.filter(s => fitsRaft(s, g?.raft.iso)), mine = s => g.tech(s.id), cost = o => Object.entries(o).map(([k, n]) => [FOUND(k), n]);
  /** What can be learned or made, the nearest first: [step, how it stands]. */
  v.near = () => steps().filter(s => s.now).map(s => [s, mine(s)]).filter(([, a]) => a.act).sort((a, b) => (b[1].ok - a[1].ok) || a[1].lacks.reduce((n, q) => n + q[1], 0) - b[1].lacks.reduce((n, q) => n + q[1], 0));
  v.count = () => v.near().filter(([, a]) => a.ok).length;
  v.start = id => { v.open = true; t.reset(); open.clear(); pinch = 0; v.want = null; if (id) v.choose(id); else { v.chosen = null; if (home) v.want = v.near()[0]?.[0].path || 'raft'; } }; v.stop = () => { v.open = false; t.held = null; open.clear(); };
  v.choose = id => { v.chosen = id; if (id) v.want = { id }; };
  /** Brings a path into sight, or all of it. */
  v.go = path => { v.chosen = null; v.want = path || 'all'; };
  // ---- looking about: one thumb moves the map, two zoom
  const least = () => Math.min((area.w - 24) / map.w, (area.h - 24) / map.h), hold = () => { v.s = clamp(v.s, least(), 1.5); const mx = area.w / 2 / v.s, my = area.h / 2 / v.s; v.x = map.w < mx * 2 ? map.w / 2 : clamp(v.x, mx - 40, map.w - mx + 40); v.y = map.h < my * 2 ? map.h / 2 : clamp(v.y, my - 40, map.h - my + 40); };
  const X = x => area.x + area.w / 2 + (x - v.x) * v.s, Y = y => area.y + area.h / 2 + (y - v.y) * v.s;
  /** Zooms about a place on the screen, which stays where it is. */
  v.zoom = (k, px = area.x + area.w / 2, py = area.y + area.h / 2) => { const wx = v.x + (px - area.x - area.w / 2) / v.s, wy = v.y + (py - area.y - area.h / 2) / v.s; v.to = null; v.s = clamp(v.s * k, least(), 1.5); v.x = wx - (px - area.x - area.w / 2) / v.s; v.y = wy - (py - area.y - area.h / 2) / v.s; hold(); };
  const onMap = (x, y) => x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h && !(sheet && x >= sheet.x && x <= sheet.x + sheet.w && y >= sheet.y && y <= sheet.y + sheet.h);
  v.down = (id, x, y) => { if (onMap(x, y)) { open.set(id, { x, y }); if (open.size === 1) panned = false; else { panned = true; pinch = 0; t.held = null; } } if (open.size < 2) t.down(id, x, y); };
  v.move = (id, x, y) => { const o = open.get(id); if (o) { const dx = x - o.x, dy = y - o.y; o.x = x; o.y = y; if (open.size === 1) { if (t.held?.far > 9 || panned) { panned = true; v.to = null; v.x -= dx / v.s; v.y -= dy / v.s; hold(); } } else { const [a, b] = [...open.values()], q = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (pinch) v.zoom(q / pinch, mx, my); pinch = Math.max(20, q); } } t.move(id, x, y); };
  v.up = (id, x, y, lost) => { const was = open.delete(id); if (open.size < 2) pinch = 0; const did = t.up(id, x, y, lost || (was && panned)); return did; };
  const see = (x, y, s) => { v.to = { x, y, s: clamp(s, least(), 1.5) }; home = false; };
  function want() {
    const q = v.want; v.want = null; if (!q) return; if (q === 'all') return see(map.w / 2, map.h / 2, least()); if (q.id) { const p = map.at.get(q.id), up = sheet && area.h > area.w ? 0 : 0; return see(p.x + TW / 2, p.y + TH / 2 + up, Math.max(v.s, 0.8)); }
    const b = map.blocks.find(b => b.id === q); const z = clamp(Math.min((area.w - 20) / (b.w + 20), (area.h - 20) / (b.h + 30)), 0.56, 1.05), tall = area.h / z; see(b.x + b.w / 2, b.h + 30 > tall ? b.y - 16 + tall / 2 : b.y + b.h / 2, z);
  }

  v.draw = (u, dt, foot = 0) => {
    t.begin(dt); const { W, H, tall, safe } = u, c = u.ctx(), sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1c232e'); sky.addColorStop(1, '#12171f'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const s = v.chosen && step(v.chosen), bar = safe.top + (tall ? 96 : 44), sw = tall ? W - safe.left - safe.right : Math.min(390, W * 0.44), sh = tall ? Math.min(286, H * 0.42) : H - bar - 10 - safe.bottom; sheet = s ? { x: tall ? safe.left : W - safe.right - sw, y: tall ? H - foot - 6 - sh : bar + 4, w: sw, h: sh } : null;
    area = { x: 0, y: bar, w: tall || !s ? W : W - sw - safe.right - 6, h: (tall && s ? sheet.y - 4 : H - foot + (tall ? 0 : 0)) - bar }; want(); if (!v.ready) { v.ready = true; if (v.to) { v.x = v.to.x; v.y = v.to.y; v.s = v.to.s; } }
    if (v.to) { const k = 1 - Math.exp(-dt * 9), q = v.to; v.s *= (q.s / v.s) ** k; v.x += (q.x - v.x) * k; v.y += (q.y - v.y) * k; if (Math.abs(q.s / v.s - 1) < 0.004 && Math.hypot(q.x - v.x, q.y - v.y) * v.s < 0.6) v.to = null; } hold();
    c.save(); c.beginPath(); c.rect(area.x, area.y, area.w, area.h); c.clip(); paths(u, c); c.restore();
    // The way back, and the paths along the top. A tap brings one into sight.
    c.fillStyle = '#1a202af2'; c.fillRect(0, 0, W, bar); c.fillStyle = '#ffffff1a'; c.fillRect(0, bar - 1, W, 1); const ty = safe.top + 2, bw = tall ? 92 : 84, bh = 38; u.button({ x: safe.left, y: ty, w: bw, h: bh, text: 'Raft', icon: 'back', down: t.on(safe.left, ty, bw, bh) }); t.spot(0, 0, safe.left + bw + 6, ty + bh + 3, () => 'close').id = 'close';
    if (tall) u.text(`${steps().filter(q => g.own(q.id)).length} of ${steps().filter(q => q.now).length} learned`, W - safe.right - 6, ty + 20, { size: 14, weight: 600, tone: 'dim', align: 'right' });
    const all = [{ id: null, name: 'All', icon: 'tree' }, ...PATHS.map(p => ({ ...p, icon: LOOK[p.id] }))], x0 = tall ? safe.left - 4 : safe.left + bw + 10, tw = (W - safe.right + 4 - x0) / all.length, y0 = tall ? ty + 44 : safe.top - 6, th = tall ? 48 : 46, ready = new Set(v.near().filter(([, a]) => a.ok).map(([q]) => q.path)), mid = map.blocks.find(b => X(b.x) < area.x + area.w / 2 && X(b.x + b.w) > area.x + area.w / 2 && Y(b.y) < area.y + area.h / 2 && Y(b.y + b.h) > area.y + area.h / 2), here = v.s < least() * 1.12 ? null : mid?.id;
    all.forEach((q, i) => { const x = x0 + i * tw, on = q.id === (here ?? null) && (q.id || here === null); if (on || t.on(x, y0, tw, th)) { c.fillStyle = '#f2c46d26'; c.beginPath(); c.roundRect(x + 1, y0 + 2, tw - 2, th - 5, 7); c.fill(); } const tone = on ? 'gold' : 'ink'; u.icon(q.icon, x + tw / 2, y0 + 17, 21, tone); u.text(q.name, x + tw / 2, y0 + 36, { size: 11, weight: 600, align: 'center', tone }); if (ready.has(q.id)) { c.fillStyle = '#f2c46d'; c.beginPath(); c.arc(x + tw / 2 + 13, y0 + 8, 4, 0, 6.3); c.fill(); } t.spot(x, y0 - 2, tw, th + 4, () => { v.go(q.id); return 'tap'; }).id = `go:${q.id}`; });
    if (s) detail(u, c, s);
  };
  /** All the paths, joined by what comes first. From far off only the pictures show. */
  function paths(u, c) {
    const k = v.s, far = k < 0.5, tile = (x, y, r = 8 * k) => { c.beginPath(); c.roundRect(X(x), Y(y), TW * k, TH * k, r); };
    for (const b of map.blocks) { if (X(b.x + b.w) < area.x || X(b.x) > area.x + area.w || Y(b.y + b.h) < area.y || Y(b.y) > area.y + area.h) continue; c.fillStyle = '#ffffff07'; c.beginPath(); c.roundRect(X(b.x - 22), Y(b.y - 8), (b.w + 44) * k, (b.h + 30) * k, 14 * k); c.fill(); const z = far ? Math.max(12, 40 * k) : 26 * k + 2; u.icon(LOOK[b.id], X(b.x) + z * 0.6, Y(b.y + 24), z * 1.15, b.color); u.text(b.name, X(b.x) + z * 1.45, Y(b.y + 24) + 1, { size: z, weight: 700, tone: b.color }); if (!far) u.text(`${b.own.filter(q => g.own(q.id)).length}/${b.own.length}`, X(b.x) + z * 1.45 + u.wide(b.name, z, 700) + 10 * k, Y(b.y + 24) + 2, { size: 17 * k, weight: 600, tone: 'dim' }); }
    c.lineWidth = Math.max(1, 2.4 * k); for (const s of steps()) for (const n of s.needs) { const a = map.at.get(n), b = map.at.get(s.id), near = step(n).path === s.path; if (!near && !(v.chosen === s.id || v.chosen === n)) continue; c.strokeStyle = !near ? '#f2c46da0' : g.own(n) ? '#9fd8a480' : '#ffffff38'; c.setLineDash(near ? [] : [6, 6]); c.beginPath(); const m = near && b.y > a.y ? b.y - GY / 2 : (a.y + TH + b.y) / 2; c.moveTo(X(a.x + TW / 2), Y(near ? a.y + TH : a.y + TH / 2)); if (near) { c.lineTo(X(a.x + TW / 2), Y(m)); c.lineTo(X(b.x + TW / 2), Y(m)); } c.lineTo(X(b.x + TW / 2), Y(near ? b.y : b.y + TH / 2)); c.stroke(); } c.setLineDash([]);
    for (const s of steps().map(s => onRaft(s, g.raft.iso))) {
      const q = map.at.get(s.id), a = mine(s), on = v.chosen === s.id, x = X(q.x), y = Y(q.y), w = TW * k, h = TH * k; if (y > area.y + area.h || y + h < area.y || x > area.x + area.w || x + w < area.x) continue;
      // What you know already steps back, half see-through and ticked. What you could do now stands out in gold.
      const yours = a.state === 'yours'; c.globalAlpha = yours ? 0.5 : a.state === 'planned' ? 0.42 : a.state === 'locked' ? 0.8 : 1; tile(q.x, q.y); c.fillStyle = yours ? '#2b4240' : a.ok ? '#453f33' : a.act ? '#364152' : '#222a35'; c.fill(); if (a.state !== 'planned') { c.strokeStyle = yours ? '#9fd8a4' : a.ok ? '#f2c46d' : a.act ? '#f6eddc50' : '#f6eddc1c'; c.lineWidth = a.ok ? Math.max(1.4, 2.4 * k) : 1.3; c.stroke(); }
      const tone = yours ? 'good' : a.ok ? 'gold' : 'ink'; if (far) u.thing(iconOf(s.id), x + w / 2, y + h / 2, Math.max(11, 46 * k), tone); else {
        const finds = yours || a.state === 'planned' ? [] : cost(a.state === 'known' ? s.build : s.study), nx = x + 48 * k, room = w - 56 * k - (finds.length ? (finds.length > 2 ? 78 : 42) * k : 0); u.thing(iconOf(s.id), x + 25 * k, y + h / 2, 32 * k, tone); const words = s.name.split(' '), size = 15.5 * k; let rows = ['']; for (const o of words) { const n = rows.at(-1) ? `${rows.at(-1)} ${o}` : o; if (rows.at(-1) && u.wide(n, size, 600) > room) rows.push(o); else rows[rows.length - 1] = n; } const extra = a.act ? 1 : 0, y1 = y + h / 2 - ((rows.length - 1) * 17 + extra * 15) * k / 2; rows.forEach((r, i) => u.text(r, nx, y1 + i * 17 * k, { size, weight: 600 })); if (extra) u.text(a.act === 'make' ? 'Make' : 'Learn', nx, y1 + (rows.length * 17 - 1) * k, { size: 13 * k, weight: 600, tone: a.ok ? 'gold' : 'dim' });
        // What it takes stands on the right.
        finds.forEach(([f, n], i) => { const two = finds.length > 2, col = two ? i % 2 : 0, row = two ? Math.floor(i / 2) : i, rn = two ? Math.ceil(finds.length / 2) : finds.length, fx = x + w - (two ? (col ? 24 : 60) : 26) * k, fy = y + h / 2 + (row - (rn - 1) / 2) * 32 * k, ok = g.raft.count(f) >= n; u.find(f, fx - 5 * k, fy, 24 * k); u.text(String(n), fx + 12 * k, fy + 7 * k, { size: 13 * k, weight: 700, align: 'center', tone: ok ? 'good' : 'bad' }); });
        if (a.state === 'locked') u.icon('lock', x + 11 * k, y + 11 * k, 13 * k, 'dim'); if (yours) { c.globalAlpha = 1; u.icon('check', x + w - 17 * k, y + h / 2, 22 * k, 'good'); }
      }
      c.globalAlpha = 1; if (on) { c.beginPath(); c.roundRect(x - 3.5, y - 3.5, w + 7, h + 7, 10 * k + 2); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.stroke(); } const y2 = Math.max(y, area.y), h2 = Math.min(y + h, area.y + area.h) - y2; if (h2 > 4) t.spot(x, y2, w, h2, () => { if (far) { v.go(s.path); return 'tap'; } v.chosen = on ? null : s.id; if (!on) v.want = { id: s.id }; return 'tap'; }).id = s.id;
    }
  }
  /** All about the chosen step: what it does on the left, what it takes on the right. */
  function detail(u, c, s) {
    s = onRaft(s, g.raft.iso);
    const { x, y, w, h } = sheet, p = 14, a = mine(s), L = x + p, side = Math.min(132, w * 0.36), room = w - p * 2 - (a.state === 'yours' ? 0 : side + 10); t.spot(x, y, w, h, () => null); u.panel(x, y, w, h); u.thing(iconOf(s.id), L + 15, y + 27, 30, a.state === 'yours' ? 'good' : a.ok ? 'gold' : 'ink'); u.text(s.name, L + 40, y + 28, { size: 18, weight: 600 }); { const nx = L + 52 + u.wide(s.name, 18, 600); if (a.state === 'yours') u.icon('check', nx + 6, y + 27, 19, 'good'); else if (a.state === 'locked') u.icon('lock', nx + 6, y + 26, 17, 'dim'); else if (a.state === 'planned') u.text('Later', nx, y + 29, { size: 13, tone: 'dim' }); }
    u.icon('close', x + w - 24, y + 25, 20, 'dim'); t.spot(x + w - 48, y, 48, 46, () => { v.choose(null); return 'tap'; });
    const tight = h < 270; let at = y + 62; at += u.text(s.does, L, at, { size: 14.5, wide: room, lead: 1.28, most: 5 }) + 5; const bh = tight ? 40 : 46, by = y + h - bh - 11; if ((!tight || a.state === 'yours') && at < by - 40) at += u.text(s.cost || '', L, at, { size: 13.5, tone: 'dim', wide: room, lead: 1.28, most: Math.max(1, Math.floor((by - at) / 18)) }) + 4;
    const press = (text, kind, off, act, icon) => { u.button({ x: L, y: by, w: w - p * 2, h: bh, text, icon, kind, off, down: !off && t.on(L, by, w - p * 2, bh) }); if (!off) t.spot(L, by, w - p * 2, bh, act).id = 'press'; };
    const chips = (label, all) => { u.text(label, L, by + bh / 2, { size: 13, tone: 'dim' }); let q = L + u.wide(label, 13) + 10; for (const k of all) { const cw = u.wide(k.name, 13.5, 600) + 24; if (q + cw > x + w - p + 4) break; u.button({ x: q, y: by + 4, w: cw, h: bh - 8, text: '' }); u.text(k.name, q + cw / 2, by + bh / 2 + 1, { size: 13.5, weight: 600, align: 'center', tone: g.own(k.id) ? 'good' : 'ink' }); t.spot(q, by, cw, bh, () => { v.choose(k.id); return 'tap'; }).id = `to:${k.id}`; q += cw + 7; } };
    if (a.state === 'yours') { u.text(s.how || '', L, Math.min(at + 4, by - 24), { size: 13.5, wide: room, lead: 1.28, most: 2 }); if (s.piece && s.id !== 'keel') press('Build', 'plain', false, () => ({ build: s.piece }), 'build'); else if (leadsTo(s.id).filter(q => fitsRaft(q, g.raft.iso)).length) chips('Leads to', leadsTo(s.id).filter(q => fitsRaft(q, g.raft.iso))); return; }
    let ry = y + 58; const rx = x + w - p - side, row = (label, finds, dim) => { c.globalAlpha = dim ? 0.5 : 1; u.text(label, rx, ry, { size: 13, weight: 600, tone: dim ? 'dim' : 'gold' }); ry += 21; cost(finds).forEach(([f, n], i) => { const cx = rx + (i % 2) * (side / 2), cy = ry + Math.floor(i / 2) * 27, got = g.raft.count(f); u.find(f, cx + 11, cy, 22); u.text(`${Math.min(got, 99)}/${n}`, cx + 25, cy + 1, { size: 13, weight: 700, tone: got >= n ? 'good' : 'bad' }); }); ry += Math.ceil(cost(finds).length / 2) * 27 + 3; c.globalAlpha = 1; };
    if (a.state !== 'known') row('Learn', s.study, a.state !== 'open'); if (ry < by - 40) row(s.piece ? 'Each' : 'Make', s.build, a.state !== 'known');
    if (a.state === 'locked' || a.state === 'planned') { const first = s.needs.map(step).filter(q => !g.own(q.id)); if (first.length) chips('First', first); else if (s.needs.length) chips('After', s.needs.map(step)); return; }
    const make = a.act === 'make'; if (a.ok) press(`${make ? 'Make' : 'Learn'} · ${a.hours} h`, 'main', false, () => (make ? g.make(s.id) : g.study(s.id)) ? 'did' : 'no'); else press(a.why === 'late' ? 'Too late today' : make ? 'Make' : 'Learn', 'plain', true);
  }
  /** Where a step lies on the screen just now, for the tests. */
  v.place = id => { const q = map.at.get(id); return { x: X(q.x), y: Y(q.y), w: TW * v.s, h: TH * v.s }; };
  v.peek = () => ({ map, sheet, area, spots: t.spots, least: least() }); return v;
}
export { list };
