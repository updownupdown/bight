// The build menu: pick a piece, see where it goes on the raft, and build it.
import { clamp } from './util.js';
import { THINGS } from './things.js';
import { step } from './tech.js';
import { PIECES, TABS, piece } from './build.js';
import { FOUND } from './run.js';
import { makeTouch } from './touch.js';

export function makeBuild() {
  const t = makeTouch(), v = { open: false, side: 'bottom', size: 0, area: null, tab: 'raft', chosen: 'section', x: 0, picked: null, touch: t }; let g = null;
  /** Where a new piece keeps the raft most level, in a free place if there is one. */
  const best = p => { const r = g.raft, lim = r.width / 2 - THINGS[p.kind].w / 2; let x = 0, s = 1e9; for (let q = -lim; q <= lim + 1e-6; q += 0.1) { const at = p.how === 'under' ? r.room(p.kind, q, 0.06) : q; if (at == null) continue; const crowd = p.how === 'deck' ? r.deck.reduce((n, a) => n + Math.max(0, (a.w + THINGS[p.kind].w) / 2 - Math.abs(a.x - at)), 0) + (Math.abs(at) < 0.8 ? 0.4 : 0) : 0, k = Math.abs(r.load({ kind: p.kind, how: p.how, x: at }).rest) * 12 + crowd; if (k < s) { s = k; x = at; } } return x; };
  v.pick = id => { const p = piece(id); v.chosen = id; v.tab = p.tab; v.picked = null; v.x = p.how === 'widen' ? 1 : p.kind ? best(p) : 0; v.want = true; };
  v.start = (run, id) => { g = run; g.raft.tidy(); v.open = true; t.reset(); v.pick(id || (piece(v.chosen) && !piece(v.chosen).gone ? v.chosen : 'section')); }; v.stop = () => { v.open = false; v.picked = null; t.held = null; };
  /** A placed piece was tapped on the raft. */
  v.touchPiece = it => { v.picked = it; }; v.down = t.down; v.move = t.move; v.up = t.up;
  /** A thumb on the raft says where. */
  v.aim = x => { v.picked = null; const p = piece(v.chosen); if (p.kind) v.x = clamp(x, -g.raft.width / 2, g.raft.width / 2); };
  /** What the raft shows as a ghost. */
  v.ghost = () => { if (!v.open || v.picked) return null; const p = piece(v.chosen), a = g.plan(p.id); if (!p.kind || a.done || a.locked || a.full) return null; if (p.how === 'widen') return { kind: p.kind, how: 'widen', x: 0, side: v.x < 0 ? -1 : 1 }; const x = p.how === 'under' ? g.raft.room(p.kind, v.x, 99) : v.x; return x == null ? null : { kind: p.kind, how: p.how, x, n: 1 }; };
  const list = () => { const all = PIECES.filter(p => p.tab === v.tab && !p.gone); if (v.tab === 'raft') return all; const w = p => { const a = g.plan(p.id); return a.done ? 3 : a.locked ? 2 : a.ok ? 0 : 1; }; return all.map((p, i) => [p, w(p), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(q => q[0]); };
  const face = (u, p, x, y, size, tone) => { if (p.icon) u.icon(p.icon, x, y, size, tone); else u.find(p.kind, x, y, size * 1.15); };

  v.draw = (u, dt, foot = 0) => {
    // From the bar up: the tabs, the pieces in a row that slides, and on top what is chosen.
    t.begin(dt); const { W, H, tall, safe } = u, c = u.ctx(), w = tall ? W - safe.left - safe.right : Math.min(400, W * 0.45), h = tall ? 326 : H - 20, x = tall ? safe.left : W - safe.right - w, y = tall ? H - foot - 4 - h : 10, p = 14, TAB = 50, end = y + h; v.area = { x, y, w, h }; v.side = tall ? 'bottom' : 'right'; v.size = tall ? H - y : W - x; u.panel(x, y, w, h);
    const tw = (w - 12) / TABS.length, ty = end - TAB; c.fillStyle = '#00000030'; c.beginPath(); c.roundRect(x + 5, ty, w - 10, TAB - 5, 8); c.fill(); TABS.forEach((q, i) => { const n = PIECES.filter(k => k.tab === q.id && !k.gone && g.plan(k.id).ok).length, bx = x + 6 + i * tw, on = q.id === v.tab, tone = on ? 'gold' : 'ink', wide = u.wide(q.name, 15, 600); if (on) { c.fillStyle = '#f2c46d26'; c.beginPath(); c.roundRect(bx + 2, ty + 3, tw - 4, TAB - 11, 7); c.fill(); } u.icon(q.icon, bx + tw / 2 - wide / 2 - 8, ty + 23, 20, tone); u.text(q.name, bx + tw / 2 - wide / 2 + 7, ty + 24, { size: 15, weight: 600, tone }); if (n && !on) { c.fillStyle = '#f2c46d'; c.beginPath(); c.arc(bx + tw - 9, ty + 10, 4.5, 0, 6.3); c.fill(); } t.spot(bx, ty - 2, tw, TAB + 2, () => { v.tab = q.id; v.pick(list()[0].id); t.reset(); return 'tap'; }); });
    const all = list(), gap = 8, fits = tall ? 4 : 4, ch = 88, area = { x: x + 8, y: ty - ch - 20, w: w - 16, h: ch + 6 }, cw = all.length > fits ? (area.w - gap * fits) / (fits + 0.45) : (area.w - gap * (Math.max(3, all.length) - 1) - 8) / Math.max(3, all.length), long = all.length * (cw + gap) + 4; if (v.want) { v.want = false; const i = all.findIndex(q => q.id === v.chosen); t.roll(area, long, 'x'); t.show(i * (cw + gap), i * (cw + gap) + cw + 30); } const at = t.roll(area, long, 'x');
    c.save(); c.beginPath(); c.rect(area.x, area.y - 2, area.w, area.h + 4); c.clip(); all.forEach((q, i) => { const bx = area.x + 4 + i * (cw + gap) - at, by = area.y + 3; if (bx > x + w || bx + cw < x) return; const a = g.plan(q.id), on = !v.picked && v.chosen === q.id; u.card(bx, by, cw, ch, on); c.globalAlpha = a.locked ? 0.45 : a.done ? 0.5 : 1; face(u, q, bx + cw / 2, by + 32, 36, a.done ? 'good' : 'ink'); const words = q.name.split(' '), two = u.wide(q.name, 12, 600) > cw - 8; (two ? [words[0], words.slice(1).join(' ')] : [q.name]).forEach((s, j) => u.text(s, bx + cw / 2, by + (two ? 62 : 68) + j * 14, { size: 12, weight: 600, align: 'center' })); c.globalAlpha = 1; if (a.done) u.icon('check', bx + cw - 13, by + 13, 17, 'good'); else if (a.locked) u.icon('lock', bx + cw - 13, by + 13, 16, 'dim'); else if (a.ok) { c.fillStyle = '#f2c46d'; c.beginPath(); c.arc(bx + cw - 12, by + 12, 5, 0, 6.3); c.fill(); } t.spot(bx, by, cw, ch, () => { v.pick(q.id); return 'tap'; }, true).id = q.id; });
    // More to one side: the row fades out there, and an arrow brings it in. The line below shows where you are in it.
    for (const side of [-1, 1]) if (side < 0 ? at > 3 : at < t.most - 3) { const ex = side < 0 ? area.x : area.x + area.w, fw = 46, f = c.createLinearGradient(ex, 0, ex - side * fw, 0); f.addColorStop(0, 'rgba(26,32,42,1)'); f.addColorStop(0.35, 'rgba(26,32,42,.86)'); f.addColorStop(1, 'rgba(26,32,42,0)'); c.fillStyle = f; c.fillRect(side < 0 ? ex : ex - fw, area.y - 2, fw, area.h + 4); u.icon(side < 0 ? 'back' : 'next', ex - side * 13, area.y + 46, 22, 'gold'); t.spot(side < 0 ? ex : ex - 34, area.y, 34, area.h, () => { t.vel = 0; t.to = Math.max(0, Math.min(t.most, t.at + side * (cw + gap) * 3)); return 'tap'; }); }
    c.restore(); if (t.most > 3) { const lw = area.w - 8, k = lw / (t.most + area.w); c.fillStyle = '#ffffff18'; c.fillRect(area.x + 4, ty - 9, lw, 3); c.fillStyle = '#f2c46da0'; c.fillRect(area.x + 4 + at * k, ty - 9, area.w * k, 3); }
    u.icon('close', x + w - 26, y + 26, 22); t.spot(x + w - 52, y, 52, 50, () => 'close').id = 'close';
    // What is chosen: what it does, what it costs, and the button.
    const fy = y + 14, room = w - p * 2, bh = 46, by = area.y - bh - 12, press = (text, kind, off, act, icon) => { u.button({ x: x + p, y: by, w: room, h: bh, text, icon, kind, off, down: !off && t.on(x + p, by, room, bh) }); if (!off || act) t.spot(x + p, by, room, bh, act).id = 'press'; };
    if (v.picked && !g.raft.deck.includes(v.picked) && !g.raft.under.includes(v.picked)) v.picked = null;
    if (v.picked) { const it = v.picked, k = THINGS[it.kind], back = PIECES.find(q => q.kind === it.kind && !q.once && q.how !== 'widen'); u.text(g.raft.under.includes(it) && back ? back.name : it.name || k.name, x + p, fy + 12, { size: 18, weight: 600 }); if (back) press('Take apart', 'plain', false, () => (g.undo(it) ? 'did' : 'no')); return; }
    const q = piece(v.chosen), a = g.plan(q.id); u.text(q.name, x + p, fy + 12, { size: 18, weight: 600 }); u.text(q.does, x + p, fy + 36, { size: 13.5, tone: 'dim', wide: room - 30, lead: 1.25, most: 2 }); if (a.done) { press('', 'quiet', true, null, 'check'); return; }
    u.cost(Object.fromEntries(Object.entries(q.cost).map(([k, n]) => [FOUND(k), n])), k => g.raft.count(k), x + p, by - 24, 30);
    if (a.locked) press('Learn', 'plain', false, () => ({ tree: q.step }), 'tree'); else if (a.full) press(q.how === 'widen' ? 'As long as it can be' : 'No room left', 'plain', true); else if (a.lacks.length) press('Build', 'plain', true, null, 'build'); else if (a.late) press('Too late today', 'plain', true); else press(q.hours ? 'Build · 2 h' : 'Build', 'main', false, () => (g.build(q.id, v.x) ? (q.kind && v.pick(q.id), 'did') : 'no'), 'build');
  };
  return v;
}
