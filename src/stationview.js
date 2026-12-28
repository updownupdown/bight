// The menu of what does work on deck: the hearth, the steam still, the rain catcher and the sun still. The rules are in stations.js.
// It shows what goes in, where each of it comes from, and what comes out.
import { RAW, TANKS } from './stations.js';
import { makeTouch } from './touch.js';
import { GROUND, ROUND } from './ui.js';
const NAME = { hearth: 'Hearth', still: 'Steam still', rain: 'Rain catcher', solar: 'Sun still' }, ABOUT = { rain: 'Fills by itself when it rains.', solar: 'Fills by itself on dry days, a jug a day.' };
export const isStation = kind => !!NAME[kind];

export function makeStation() {
  // at: what you stand at. chosen: which of the raw things that lie about: { kind, from }.
  const t = makeTouch(), v = { open: false, side: 'bottom', size: 0, area: null, at: null, chosen: null, touch: t }; let g = null;
  v.start = (run, it) => { g = run; v.at = it; v.open = true; v.chosen = null; t.reset(); }; v.stop = () => { v.open = false; t.held = null; }; v.down = t.down; v.move = t.move; v.up = t.up;
  /** What can be cooked, the bag first and then the chests that stand nearest. */
  const raw = () => g.where(RAW, v.at), same = (a, b) => a && b && a.kind === b.kind && a.from === b.from, home = q => (q.from === 'bag' ? 'Bag' : q.from ? q.from.name : 'On deck');
  /** Up to n of a thing, over the places it lies in: [{ from, n }]. */
  const spread = (kind, n) => { const out = []; for (const q of g.where([kind], v.at)) { if (n <= 0) break; const k = Math.min(n, q.n); out.push({ ...q, n: k }); n -= k; } return out; };

  v.draw = (u, dt, foot = 0) => {
    t.begin(dt); const it = v.at, c = u.ctx(), { W, H, tall, safe } = u, p = 14, w = tall ? W - safe.left - safe.right : Math.min(400, W * 0.46), x = tall ? safe.left : W - safe.right - w, tank = TANKS[it.kind], room = w - p * 2; if (!g.raft.deck.includes(it)) return;
    const all = it.kind === 'hearth' ? raw() : [], cs = 62, gap = 6, cols = Math.max(1, Math.floor((room + gap) / (cs + gap))), rows = it.kind === 'hearth' ? Math.max(1, Math.ceil(all.length / cols)) : 0, h = tank ? 184 : 54 + rows * (cs + 26) + 128, y = tall ? H - foot - 8 - h : Math.max(10, (H - h) / 2); v.area = { x, y, w, h }; v.side = tall ? 'bottom' : 'right'; v.size = tall ? H - y : W - x; u.panel(x, y, w, h);
    u.thing(it.kind === 'still' ? 'boil' : it.kind, x + p + 15, y + 27, 30); u.text(it.kind === 'hearth' ? 'Cook' : it.kind === 'still' ? 'Boil seawater' : NAME[it.kind], x + p + 40, y + 28, { size: 19, weight: 600 }); u.icon('close', x + w - 26, y + 27, 22); t.spot(x + w - 54, y, 54, 52, () => 'close').id = 'close';
    const button = (bx, by, bw, id, text, off, act, kind = 'plain', icon = null) => { u.button({ x: bx, y: by, w: bw, h: 46, text, icon, kind, off, down: !off && t.on(bx, by, bw, 46) }); if (!off) t.spot(bx, by, bw, 46, act).id = id; }, did = f => () => (f() ? 'did' : 'no');
    if (tank) {
      const n = tank.jugs, full = Math.floor(it.jugs || 0), part = (it.jugs || 0) - full, js = 44, x0 = x + p, jy = y + 78; for (let i = 0; i < n; i++) { const jx = x0 + i * (js + 8), k = i < full ? 1 : i === full ? part : 0; c.fillStyle = GROUND.empty; c.beginPath(); c.roundRect(jx, jy - js / 2, js, js, ROUND.slot); c.fill(); if (k > 0) { c.save(); c.beginPath(); c.roundRect(jx, jy - js / 2, js, js, ROUND.slot); c.clip(); c.fillStyle = k >= 1 ? '#74b0d85c' : '#74b0d838'; c.fillRect(jx, jy + js / 2 - js * k, js, js * k); c.restore(); } c.strokeStyle = GROUND.line; c.lineWidth = 1.3; c.beginPath(); c.roundRect(jx, jy - js / 2, js, js, ROUND.slot); c.stroke(); c.globalAlpha = k >= 1 ? 1 : 0.3; u.find('water', jx + js / 2, jy, js * 0.74); c.globalAlpha = 1; }
      const tx = x0 + n * (js + 8) + 6; u.text(ABOUT[it.kind], tx, jy - 7, { size: 14, tone: 'dim', wide: x + w - p - tx, lead: 1.25 }); const bw = (room - gap) / 2, by = y + h - 58; button(x + p, by, bw, 'drink', 'Drink', !full || !g.canDrink(), did(() => g.sip(it)), 'plain', 'drink'); button(x + p + bw + gap, by, bw, 'take', full > 1 ? `Take ${full}` : 'Take', !full, did(() => g.draw(it)), 'main', 'bag'); return;
    }
    let n = Math.floor(g.have('timber')), most = n, by = y + 54;
    if (it.kind === 'hearth') {
      if (!all.some(q => same(q, v.chosen))) v.chosen = all[0] || null; const pick = all.find(q => same(q, v.chosen)); v.chosen = pick || null;
      if (!all.length) u.text('No fish or mussels aboard.', x + p, by + cs / 2, { size: 15, tone: 'dim' });
      all.forEach((q, i) => { const bx = x + p + (i % cols) * (cs + gap), yy = by + Math.floor(i / cols) * (cs + 26), on = q === pick; u.slot({ x: bx, y: yy, w: cs, h: cs, kind: q.kind, n: q.n, on }); u.text(home(q), bx + cs / 2, yy + cs + 11, { size: 11.5, weight: 600, align: 'center', tone: on ? 'gold' : 'dim' }); t.spot(bx, yy, cs, cs + 20, () => { v.chosen = q; return 'tap'; }).id = `raw:${q.kind}:${home(q)}`; });
      by += rows * (cs + 26); most = Math.min(n, pick?.n || 0);
    }
    // One of each makes one: what goes in, and where the timber comes from.
    const made = it.kind === 'hearth' ? 'meal' : 'water', raws = it.kind === 'hearth' && v.chosen ? v.chosen.kind : null, wood = spread('timber', Math.max(1, most)), my = by + 24; let q = x + p; const put = (kind, tone) => { c.fillStyle = tone ? '#f0927c24' : GROUND.field; c.beginPath(); c.roundRect(q, my - 20, 40, 40, ROUND.mark); c.fill(); u.find(kind, q + 20, my, 30); q += 40; }, sign = s => { u.icon(s, q + 13, my, 16, 'dim'); q += 26; };
    if (raws) { put(raws); sign('plus'); } put('timber', !n); sign('next'); put(made); u.text(n ? `${n} timber` : 'No timber aboard', q + 12, n ? my - 8 : my + 1, { size: 14, weight: 600, tone: n ? 'ink' : 'bad' }); if (n) u.text(wood.map(home).join(', '), q + 12, my + 10, { size: 12.5, tone: 'dim' });
    const go = k => did(() => (it.kind === 'hearth' ? v.chosen && g.cook(v.chosen.kind, v.chosen.from, k, it) : g.boil(k, it))), bw = (room - gap) / 2, yy = y + h - 58, some = Math.min(most, it.kind === 'hearth' ? 9 : 4), verb = it.kind === 'hearth' ? 'Cook' : 'Boil', icon = it.kind === 'hearth' ? 'cook' : 'drink';
    if (some < 2) button(x + p, yy, room, 'one', verb, most < 1, go(1), 'main', icon); else { button(x + p, yy, bw, 'one', `${verb} 1`, false, go(1), 'plain', icon); button(x + p + bw + gap, yy, bw, 'all', `${verb} ${some}`, false, go(some), 'main', icon); }
  };
  return v;
}
