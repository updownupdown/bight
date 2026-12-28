// The tech tree: one path at a time, with what is yours, what you could do now, and what it takes. Reads tech.js, asks the game.
import { STEPS, PATHS, step, leadsTo, list } from './tech.js';
import { makeTouch } from './touch.js';
import { FOUND } from './run.js';
import { THINGS } from './things.js';

const READY = 'ready', LOOK = { raft: 'raft', arms: 'spear', dive: 'goggles', light: 'jar', food: 'raw', water: 'drink', make: 'hearth', sight: 'spyglass' }, WORD = { yours: 'Yours', known: 'To make', open: 'To learn', locked: 'Locked', planned: 'Planned' };
export const iconOf = id => (id === 'deck' ? 'deckstep' : id);
export function makeTree() {
  const t = makeTouch(), v = { open: false, chosen: null, tab: READY, touch: t, spots: () => t.spots }; let g = null, place = new Map(), area = null, sheet = null;
  /** The run in hand, so the tree can say what is yours and what you could do. */
  v.run = run => { g = run; v.chosen = null; }; v.resize = () => { t.reset(); v.want = true; };
  const mine = s => g.tech(s.id);
  /** What can be learned or made, the nearest first: [step, how it stands]. */
  v.near = () => STEPS.filter(s => s.now).map(s => [s, mine(s)]).filter(([, a]) => a.act).sort((a, b) => (b[1].ok - a[1].ok) || a[1].lacks.reduce((n, q) => n + q[1], 0) - b[1].lacks.reduce((n, q) => n + q[1], 0));
  v.count = () => v.near().filter(([, a]) => a.ok).length;
  v.start = id => { v.open = true; t.reset(); if (id) v.choose(id); else { v.chosen = null; if (v.count()) v.tab = READY; else if (v.tab === READY && !v.near().length) v.tab = 'raft'; } }; v.stop = () => { v.open = false; t.held = null; };
  v.choose = id => { v.chosen = id; if (id && (v.tab !== READY || !v.near().some(([s]) => s.id === id))) { const to = step(id).path; if (to !== v.tab) { v.tab = to; t.reset(); } } v.want = true; };
  v.go = tab => { v.tab = tab; v.chosen = null; t.reset(); };
  v.down = t.down; v.move = t.move; v.up = t.up;
  const cost = o => Object.fromEntries(Object.entries(o).map(([k, n]) => [FOUND(k), n]));

  v.draw = (u, dt) => {
    t.begin(dt); const { W, H, tall, safe } = u, c = u.ctx(), sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1b2a36'); sky.addColorStop(1, '#0b121a'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const th = tall ? 50 : 48, deep = tall ? th * 2 + 4 : th, foot = deep + safe.bottom, top = safe.top + (tall ? 50 : 34), s = v.chosen && step(v.chosen), sw = tall ? W - safe.left - safe.right : Math.min(380, W * 0.43), sh = tall ? Math.min(292, H * 0.42) : H - top - foot - 4; sheet = s ? { x: tall ? safe.left : W - safe.right - sw, y: tall ? H - foot - 8 - sh : top, w: sw, h: sh } : null;
    area = { x: tall ? 0 : safe.left - 8, y: top, w: tall ? W : (s ? W - sw - safe.right - 6 : W - safe.right) - safe.left + 8, h: H - top - foot - 6 - (tall && s ? sh + 6 : 0) };
    // Which path, and the way out.
    const path = PATHS.find(p => p.id === v.tab), own = path && STEPS.filter(q => q.path === path.id), title = path ? path.name : 'Within reach', ty = safe.top + (tall ? 20 : 12); u.title(title, safe.left + 8, ty); u.text(path ? `${own.filter(q => g.own(q.id)).length} of ${own.length} are yours` : 'Learn or make next', safe.left + 18 + u.wide(title, 21, 600), ty + 1, { size: 14, tone: 'dim' });
    u.icon('close', W - safe.right - 22, ty, 26); t.spot(W - safe.right - 56, 0, 56 + safe.right, ty + 26, () => 'close');
    c.save(); c.beginPath(); c.rect(area.x, area.y, area.w, area.h); c.clip(); place = new Map(); if (path) tiles(u, c, own); else rows(u, c); c.restore();
    if (t.most > 1) { c.fillStyle = '#ffffff30'; const k = t.most + (t.axis === 'y' ? area.h : area.w); if (t.axis === 'y') c.fillRect(area.x + area.w - 5, area.y + area.h * t.at / k, 3, area.h * area.h / k); else c.fillRect(area.x + area.w * t.at / k, area.y + area.h - 4, area.w * area.w / k, 3); }
    // The paths, under the thumb.
    const tabs = [{ id: READY, name: 'Next', icon: 'ready' }, ...PATHS.map(p => ({ id: p.id, name: p.name, icon: LOOK[p.id] }))], per = tall ? 5 : tabs.length, tw = (W - safe.left - safe.right) / per, y0 = H - safe.bottom - deep; u.panel(safe.left, y0, W - safe.left - safe.right, deep, 16);
    tabs.forEach((q, i) => { const n = (q.id === READY ? v.near() : v.near().filter(([k]) => k.path === q.id)).filter(([, a]) => a.ok).length, n1 = tabs.length - per, r = i < per ? 0 : 1, x = safe.left + (r ? (i - per + (per - n1) / 2) : i) * tw, y = y0 + (tall ? 2 : 0) + r * th; u.tab({ x, y, w: tw, h: th, text: q.name, icon: q.icon, on: v.tab === q.id, down: t.on(x, y, tw, th) }); if (n) { c.fillStyle = '#f2c46d'; c.beginPath(); c.arc(x + tw / 2 + 15, y + 11, 4.5, 0, 6.3); c.fill(); } t.spot(x, y, tw, th, () => { v.go(q.id); return 'tap'; }); });
    if (s) detail(u, c, s);
  };

  /** One path as tiles, joined by what comes first. Upright it runs down, sideways it runs across. */
  function tiles(u, c, own) {
    const { tall } = u, cols = Math.max(...own.map(s => s.col)) + 1, w = 116, gw = tall ? 12 : 34, gh = tall ? 32 : 10, h = tall ? 84 : Math.min(74, (area.h - 10 + gh) / cols - gh), line = [...new Set(own.map(s => s.row))].sort((a, b) => a - b), long = tall ? line.length * (h + gh) + 14 : line.length * (w + gw) + 20, at = t.roll(area, long, tall ? 'y' : 'x');
    const spare = tall ? 0 : Math.max(0, (area.w - long) / 2), x0 = tall ? area.x + (area.w - cols * (w + gw) + gw) / 2 : area.x + 16 + spare - at, y0 = tall ? area.y + 16 - at : area.y + Math.max(4, (area.h - cols * (h + gh) + gh) / 2); for (const s of own) { const r = line.indexOf(s.row); place.set(s.id, { x: x0 + (tall ? s.col : r) * (w + gw), y: y0 + (tall ? r : s.col) * (h + gh), w, h }); }
    if (v.want) { v.want = false; const q = place.get(v.chosen); if (q) t.show(tall ? q.y - area.y + at - 14 : q.x - area.x + at - 10, tall ? q.y + h - area.y + at : q.x + w - area.x + at + 10); }
    c.lineWidth = 2; for (const s of own) for (const n of s.needs) { const a = place.get(n), b = place.get(s.id); if (!a) continue; c.strokeStyle = g.own(n) ? '#9fd8a4a0' : '#ffffff30'; c.beginPath(); if (tall) { const m = b.y - gh / 2; c.moveTo(a.x + w / 2, a.y + h); c.lineTo(a.x + w / 2, m); c.lineTo(b.x + w / 2, m); c.lineTo(b.x + w / 2, b.y); } else { const m = b.x - gw / 2; c.moveTo(a.x + w, a.y + h / 2); c.lineTo(m, a.y + h / 2); c.lineTo(m, b.y + h / 2); c.lineTo(b.x, b.y + h / 2); } c.stroke(); }
    for (const s of own) {
      const q = place.get(s.id), a = mine(s), on = v.chosen === s.id, { x, y } = q; if (y > area.y + area.h || y + h < area.y || x > area.x + area.w || x + w < area.x) continue; const box = (fill, edge, lw = 1.5) => { c.beginPath(); c.roundRect(x, y, w, h, 13); c.fillStyle = fill; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.stroke(); } };
      if (a.state === 'yours') box('#28453f', '#9fd8a490'); else if (a.ok) box('#4a3f28', '#f2c46d', 2.2); else if (a.act) box('#243440', '#f3ead870'); else box('#17222c', a.state === 'planned' ? null : '#f3ead82a'); if (on) { c.beginPath(); c.roundRect(x - 3.5, y - 3.5, w + 7, h + 7, 16); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.stroke(); }
      const dull = a.state === 'planned' ? 0.4 : a.state === 'locked' ? 0.65 : 1; c.globalAlpha = dull; u.icon(iconOf(s.id), x + w / 2, y + h * 0.3, tall ? 30 : 26, a.state === 'yours' ? 'good' : a.ok ? 'gold' : 'ink'); u.text(s.name, x + w / 2, y + h * 0.63, { size: u.wide(s.name, 13.5, 600) > w - 8 ? 12 : 13.5, weight: 600, align: 'center' });
      u.text(a.ok ? (a.act === 'make' ? 'Make it now' : 'Learn it now') : WORD[a.state], x + w / 2, y + h * 0.84, { size: 11.5, align: 'center', tone: a.ok ? 'gold' : a.state === 'yours' ? 'good' : 'dim' }); if (a.state === 'yours') u.icon('check', x + w - 14, y + 14, 16, 'good'); if (a.state === 'locked') u.icon('lock', x + w - 14, y + 14, 15, 'dim'); c.globalAlpha = 1;
      t.spot(x, y, w, h, () => { v.choose(on ? null : s.id); return 'tap'; }, true);
    }
  }
  /** What is within reach, as a list with what each still takes. */
  function rows(u, c) {
    const near = v.near(), h = 66, gap = 8, w = Math.min(560, area.w - 24), x = area.x + (area.w - w) / 2, at = t.roll(area, near.length * (h + gap) + 10, 'y'); if (v.want) { v.want = false; const i = near.findIndex(([s]) => s.id === v.chosen); if (i >= 0) t.show(i * (h + gap), i * (h + gap) + h + 10); }
    if (!near.length) u.text('You have learned everything there is so far.', area.x + area.w / 2, area.y + 60, { align: 'center', tone: 'dim' });
    near.forEach(([s, a], i) => { const y = area.y + 6 + i * (h + gap) - at; place.set(s.id, { x, y, w, h }); if (y > area.y + area.h || y + h < area.y) return; const on = v.chosen === s.id; u.card(x, y, w, h, on); if (a.ok && !on) { c.strokeStyle = '#f2c46d90'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x, y, w, h, 13); c.stroke(); } u.icon(iconOf(s.id), x + 30, y + h / 2, 32, a.ok ? 'gold' : 'ink'); u.text(s.name, x + 58, y + 18, { size: 15.5, weight: 600 }); const act = a.act === 'make' ? 'Make' : 'Learn'; u.text(a.ok ? `${act} it now` : act, x + w - 12, y + 18, { size: 13, weight: 600, align: 'right', tone: a.ok ? 'gold' : 'dim' }); u.cost(cost(a.act === 'make' ? s.build : s.study), k => g.raft.count(k), x + 58, y + 46, 24); t.spot(x, y, w, h, () => { v.choose(on ? null : s.id); return 'tap'; }, true); });
  }
  /** All about the chosen step. */
  function detail(u, c, s) {
    const { x, y, w, h } = sheet, p = 14, room = w - p * 2, a = mine(s), L = x + p; t.spot(x, y, w, h, () => null); u.panel(x, y, w, h); u.icon(iconOf(s.id), L + 16, y + 28, 32, a.state === 'yours' ? 'good' : a.ok ? 'gold' : 'ink'); u.text(s.name, L + 42, y + 21, { size: 18, weight: 600 }); u.text(a.state === 'known' ? 'Learned, and ready to be made' : a.state === 'planned' ? 'Planned: not in the game yet' : a.state === 'locked' ? 'Something else comes first' : a.state === 'yours' ? 'Yours' : 'You could learn this', L + 42, y + 40, { size: 13, tone: a.state === 'yours' ? 'good' : a.act ? 'gold' : 'dim' });
    u.icon('close', x + w - 24, y + 24, 20, 'dim'); t.spot(x + w - 48, y, 48, 46, () => { v.choose(null); return 'tap'; });
    const tight = h < 285; let at = y + 66; at += u.text(s.does, L, at, { size: tight ? 14 : 15, wide: room, lead: 1.28, most: 3 }) + 4; const bh = tight ? 40 : 46, by = y + h - bh - 11; if (!tight || a.state === 'yours') at += u.text(s.cost, L, at, { size: 13.5, tone: 'dim', wide: room, lead: 1.28, most: 2 }) + 4;
    const row = (label, finds, dim) => { at += 14; c.globalAlpha = dim ? 0.55 : 1; u.text(label, L, at, { size: 13, tone: 'dim' }); u.cost(cost(finds), k => g.raft.count(k), L + 48, at, 26); c.globalAlpha = 1; at += 20; }, press = (text, kind, off, act, icon) => { u.button({ x: L, y: by, w: room, h: bh, text, icon, kind, off, down: !off && t.on(L, by, room, bh) }); if (!off) t.spot(L, by, room, bh, act); };
    const chips = (label, all) => { u.text(label, L, by + bh / 2, { size: 13, tone: 'dim' }); let q = L + u.wide(label, 13) + 10; for (const k of all) { const cw = u.wide(k.name, 13.5, 600) + 24; if (q + cw > x + w - p + 4) break; u.button({ x: q, y: by + 4, w: cw, h: bh - 8, text: '' }); u.text(k.name, q + cw / 2, by + bh / 2 + 1, { size: 13.5, weight: 600, align: 'center', tone: g.own(k.id) ? 'good' : 'ink' }); t.spot(q, by, cw, bh, () => { v.choose(k.id); return 'tap'; }); q += cw + 7; } };
    if (a.state === 'yours') { at += 4; u.text(s.how || '', L, at, { size: 13.5, wide: room, lead: 1.28, most: 2 }); if (s.piece) press('Open the build menu', 'plain', false, () => ({ build: s.piece }), 'build'); else if (leadsTo(s.id).length) chips('Leads to', leadsTo(s.id)); return; }
    if (a.state !== 'known') row('Learn', s.study, a.state !== 'open'); row(s.piece ? 'Each' : 'Make', s.build, a.state !== 'known');
    if (a.state === 'locked' || a.state === 'planned') { const first = s.needs.map(step).filter(q => !g.own(q.id)); if (first.length) chips('First', first); else if (s.needs.length) chips('After', s.needs.map(step)); return; }
    const make = a.act === 'make'; if (a.ok) press(`${make ? 'Make it' : 'Learn it'} · ${a.hours} hours`, 'main', false, () => (make ? g.make(s.id) : g.study(s.id)) ? 'did' : 'no'); else press(a.why === 'late' ? 'Too late tonight' : `Find ${a.lacks.map(([k, n]) => `${n} more ${THINGS[FOUND(k)].name.toLowerCase()}`).join(', ')}`, 'plain', true);
  }
  v.peek = () => ({ place, sheet, area, spots: t.spots }); return v;
}
export { list };
