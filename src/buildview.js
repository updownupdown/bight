// The build menu: pick a piece, see where it goes on the raft and how the raft would sit, and build it.
import { clamp } from './util.js';
import { THINGS } from './things.js';
import { FREE } from './raft.js';
import { step } from './tech.js';
import { PIECES, TABS, piece } from './build.js';
import { FOUND } from './run.js';
import { makeTouch } from './touch.js';

export function makeBuild() {
  const t = makeTouch(), v = { open: false, side: 'bottom', size: 0, area: null, tab: 'raft', chosen: 'section', x: 0, picked: null, touch: t }; let g = null;
  /** Where a new piece keeps the raft most level, in a free place if there is one. */
  const best = p => { const r = g.raft, lim = r.width / 2 - THINGS[p.kind].w / 2; let x = 0, s = 1e9; for (let q = -lim; q <= lim + 1e-6; q += 0.1) { const at = p.how === 'under' ? r.room(p.kind, q, 0.06) : q; if (at == null) continue; const crowd = p.how === 'deck' ? r.deck.reduce((n, a) => n + Math.max(0, (a.w + THINGS[p.kind].w) / 2 - Math.abs(a.x - at)), 0) + (Math.abs(at) < 0.8 ? 0.4 : 0) : 0, k = Math.abs(r.load({ kind: p.kind, how: p.how, x: at }).rest) * 12 + crowd; if (k < s) { s = k; x = at; } } return x; };
  v.pick = id => { const p = piece(id); v.chosen = id; v.tab = p.tab; v.picked = null; v.x = p.how === 'widen' ? 1 : p.kind ? best(p) : 0; v.want = true; };
  v.start = (run, id) => { g = run; g.raft.tidy(); v.open = true; t.reset(); v.pick(id || (piece(v.chosen) ? v.chosen : 'section')); }; v.stop = () => { v.open = false; v.picked = null; t.held = null; };
  /** A placed piece was tapped on the raft. */
  v.touchPiece = it => { v.picked = it; }; v.down = t.down; v.move = t.move; v.up = t.up;
  /** A thumb on the raft says where. */
  v.aim = x => { v.picked = null; const p = piece(v.chosen); if (p.kind) v.x = clamp(x, -g.raft.width / 2, g.raft.width / 2); };
  /** What the raft shows as a ghost. */
  v.ghost = () => { if (!v.open || v.picked) return null; const p = piece(v.chosen), a = g.plan(p.id); if (!p.kind || a.done || a.locked || a.full) return null; if (p.how === 'widen') return { kind: p.kind, how: 'widen', x: 0, side: v.x < 0 ? -1 : 1 }; const x = p.how === 'under' ? g.raft.room(p.kind, v.x, 99) : v.x; return x == null ? null : { kind: p.kind, how: p.how, x, n: 1 }; };
  const list = () => { const all = PIECES.filter(p => p.tab === v.tab); if (v.tab === 'raft') return all; const w = p => { const a = g.plan(p.id); return a.done ? 3 : a.locked ? 2 : a.ok ? 0 : 1; }; return all.map((p, i) => [p, w(p), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(q => q[0]); };
  const face = (u, p, x, y, size, tone) => { if (p.icon) u.icon(p.icon, x, y, size, tone); else u.find(p.kind, x, y, size * 1.15); };

  v.draw = (u, dt, foot = 0) => {
    t.begin(dt); const { W, H, tall, safe } = u, c = u.ctx(), w = tall ? W - safe.left - safe.right : Math.min(400, W * 0.45), h = tall ? 324 : H - 20, x = tall ? safe.left : W - safe.right - w, y = tall ? H - foot - 8 - h : 10, p = 14; v.area = { x, y, w, h }; v.side = tall ? 'bottom' : 'right'; v.size = tall ? H - y : W - x; u.panel(x, y, w, h);
    const tw = (w - p - 58) / TABS.length; TABS.forEach((q, i) => { const n = PIECES.filter(k => k.tab === q.id && g.plan(k.id).ok).length, bx = x + p - 4 + i * tw; if (q.id === v.tab) { c.fillStyle = '#f2c46d26'; c.beginPath(); c.roundRect(bx + 2, y + 9, tw - 4, 38, 11); c.fill(); } const tone = q.id === v.tab ? 'gold' : 'ink', wide = u.wide(q.name, 15, 600); u.icon(q.icon, bx + tw / 2 - wide / 2 - 8, y + 28, 20, tone); u.text(q.name, bx + tw / 2 - wide / 2 + 7, y + 29, { size: 15, weight: 600, tone }); if (n && q.id !== v.tab) { c.fillStyle = '#f2c46d'; c.beginPath(); c.arc(bx + tw - 5, y + 13, 4.5, 0, 6.3); c.fill(); }; t.spot(bx, y, tw, 52, () => { v.tab = q.id; v.pick(list()[0].id); t.reset(); return 'tap'; }); });
    u.icon('close', x + w - 28, y + 28, 24); t.spot(x + w - 54, y, 54, 52, () => 'close');
    // The pieces, in a row that slides.
    const all = list(), gap = 8, cw = tall ? 86 : 84, ch = 88, area = { x: x + 8, y: y + 54, w: w - 16, h: ch + 6 }, long = all.length * (cw + gap) + 8; if (v.want) { v.want = false; const i = all.findIndex(q => q.id === v.chosen); t.roll(area, long, 'x'); t.show(i * (cw + gap), i * (cw + gap) + cw + 30); } const at = t.roll(area, long, 'x');
    c.save(); c.beginPath(); c.rect(area.x, area.y - 6, area.w, area.h + 8); c.clip(); all.forEach((q, i) => { const bx = x + p + i * (cw + gap) - at, by = y + 57; if (bx > x + w || bx + cw < x) return; const a = g.plan(q.id), on = !v.picked && v.chosen === q.id; u.card(bx, by, cw, ch, on); c.globalAlpha = a.locked ? 0.45 : a.done ? 0.65 : 1; face(u, q, bx + cw / 2, by + 32, 36, a.done ? 'good' : 'ink'); const words = q.name.split(' '), two = u.wide(q.name, 12, 600) > cw - 8; (two ? [words[0], words.slice(1).join(' ')] : [q.name]).forEach((s, j) => u.text(s, bx + cw / 2, by + (two ? 62 : 68) + j * 14, { size: 12, weight: 600, align: 'center' })); c.globalAlpha = 1; if (a.done) u.icon('check', bx + cw - 13, by + 13, 17, 'good'); else if (a.locked) u.icon('lock', bx + cw - 13, by + 13, 16, 'dim'); else if (a.ok) { c.fillStyle = '#f2c46d'; c.beginPath(); c.arc(bx + cw - 12, by + 12, 5, 0, 6.3); c.fill(); } t.spot(bx, by, cw, ch, () => { v.pick(q.id); return 'tap'; }, true); }); c.restore();
    // What is chosen: what it does, what it costs, and the button.
    const fy = y + 158, room = w - p * 2, bh = 46, by = y + h - bh - 11, press = (text, kind, off, act, icon) => { u.button({ x: x + p, y: by, w: room, h: bh, text, icon, kind, off, down: !off && t.on(x + p, by, room, bh) }); if (!off || act) t.spot(x + p, by, room, bh, act); };
    if (v.picked && !g.raft.deck.includes(v.picked) && !g.raft.under.includes(v.picked)) v.picked = null;
    if (v.picked) { const it = v.picked, k = THINGS[it.kind], back = PIECES.find(q => q.kind === it.kind && !q.once && q.how !== 'widen'); u.text(g.raft.under.includes(it) && back ? back.name : k.name, x + p, fy + 12, { size: 17, weight: 600 }); u.text(back ? 'Drag it to move it. Taken apart, it gives back all it was made of.' : 'Drag it to move it.', x + p, fy + 36, { size: 14, tone: 'dim', wide: room }); if (back) press('Take it apart', 'plain', false, () => (g.undo(it) ? 'did' : 'no')); return; }
    const q = piece(v.chosen), a = g.plan(q.id); u.text(q.name, x + p, fy + 12, { size: 17, weight: 600 });
    if (q.kind && !a.done && !a.locked) { const ghost = v.ghost(), low = g.raft.load(ghost && ghost.how !== 'widen' ? ghost : null).low / FREE, mw = 74, mx = x + w - p - mw; u.meter(mx, fy + 13, mw, low, low > 0.85 ? 'bad' : low > 0.65 ? 'gold' : 'good'); u.text('Load', mx - 8, fy + 13, { size: 12.5, tone: 'dim', align: 'right' }); }
    u.text(q.does, x + p, fy + 34, { size: 13.5, tone: 'dim', wide: room, lead: 1.25, most: 2 });
    if (a.done) { press(step(q.step).how.length > 44 ? 'You have this' : step(q.step).how, 'quiet', true); return; }
    const cy = fy + 84; u.cost(Object.fromEntries(Object.entries(q.cost).map(([k, n]) => [FOUND(k), n])), k => g.raft.count(k), x + p, cy, 30);
    if (a.locked) press('Learn it in the tech tree', 'plain', false, () => ({ tree: q.step }), 'tree'); else if (a.full) press(q.how === 'widen' ? (g.own('outrigger') ? 'As long as it can be' : 'One hull holds no more') : 'No room under the raft', 'plain', true); else if (a.lacks.length) press(`Find ${a.lacks.map(([k, n]) => `${n} more ${THINGS[FOUND(k)].name.toLowerCase()}`).join(', ')}`, 'plain', true); else if (a.late) press('Too late tonight', 'plain', true); else press(q.hours ? 'Make it · 2 hours' : 'Build it', 'main', false, () => (g.build(q.id, v.x) ? (q.kind && v.pick(q.id), 'did') : 'no'), 'build');
  };
  return v;
}
