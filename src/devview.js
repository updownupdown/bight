// Dev mode's panel: things out of nowhere, for trying out the building. It works on a voyage of its own.
import { THINGS } from './things.js';
import { STEPS } from './tech.js';
import { TRAITS } from './places.js';
import { iconOf } from './treeview.js';
import { makeTouch } from './touch.js';

const KINDS = ['timber', 'cord', 'frond', 'plastic', 'cloth', 'barrel', 'float', 'iron', 'copper', 'rock', 'clay', 'sand', 'pewter', 'bone', 'skin', 'fish', 'mussels', 'meal', 'water', 'siltjar'], TOOLS = ['spear', 'fork', 'bar', 'harpoon', 'goggles', 'fins'], TABS = [['items', 'Items', 'chest'], ['tech', 'Tech', 'tree'], ['world', 'World', 'map'], ['spear', 'Spear', 'spear'], ['hook', 'Hook', 'hook']], HOURS = [['Dawn', 5.6], ['Noon', 12], ['Evening', 17.8], ['Night', 21]];
/** opts: { roomy, stats }, kept with the settings. does: { copy, fresh, changed }. */
export function makeDev(opts, does) {
  const t = makeTouch(), v = { open: false, side: 'bottom', size: 0, area: null, touch: t, tab: 'items', to: 'chest', n: 5 }; let g = null;
  v.start = run => { g = run; v.open = true; t.reset(); }; v.stop = () => { v.open = false; t.held = null; }; v.down = t.down; v.move = t.move; v.up = t.up;
  v.draw = (u, dt, foot = 0) => {
    t.begin(dt); const c = u.ctx(), { W, H, tall, safe } = u, p = 12, w = tall ? W - safe.left - safe.right : Math.min(410, W * 0.46), h = tall ? Math.min(452, H - safe.top - 62 - foot) : H - 20, x = tall ? safe.left : W - safe.right - w, y = tall ? H - foot - 8 - h : 10, room = w - p * 2; v.area = { x, y, w, h }; v.side = tall ? 'bottom' : 'right'; v.size = tall ? H - y : W - x; u.panel(x, y, w, h);
    const tw = (w - 60) / TABS.length; TABS.forEach(([id, name, icon], i) => { const bx = x + 6 + i * tw, on = v.tab === id, tone = on ? 'gold' : 'ink', wide = u.wide(name, 15, 600); if (on) { c.fillStyle = '#f2c46d26'; c.beginPath(); c.roundRect(bx + 2, y + 8, tw - 4, 38, 7); c.fill(); } if (tw > 82) u.icon(icon, bx + tw / 2 - wide / 2 - 8, y + 27, 20, tone); u.text(name, bx + tw / 2 - wide / 2 + (tw > 82 ? 7 : 0), y + 28, { size: 15, weight: 600, tone }); t.spot(bx, y, tw, 52, () => { v.tab = id; t.reset(); return 'tap'; }); });
    u.icon('close', x + w - 28, y + 27, 24); t.spot(x + w - 54, y, 54, 52, () => 'close');
    // A row of choices, one of which holds.
    const pick = (all, now, bx, by, bw, act) => { const q = bw / all.length; c.fillStyle = '#00000038'; c.beginPath(); c.roundRect(bx, by, bw, 38, 7); c.fill(); all.forEach(([id, name], i) => { const sx = bx + i * q, on = id === now; if (on || t.on(sx, by, q, 38)) { c.fillStyle = on ? '#f2c46d' : '#ffffff1c'; c.beginPath(); c.roundRect(sx + 2, by + 2, q - 4, 34, 6); c.fill(); } u.text(name, sx + q / 2, by + 20, { size: 14, weight: 600, align: 'center', tone: on ? 'dark' : 'ink' }); t.spot(sx, by, q, 38, () => { act(id); return 'tap'; }); }); };
    const flip = (name, on, by, act) => { u.text(name, x + p, by, { size: 14.5, weight: 500 }); u.switch(x + w - p - 36, by, on); t.spot(x + p, by - 18, room, 36, () => { act(); return 'tap'; }); };
    const press = (all, by, cols, act, bh = 38) => { const q = (room - 6 * (cols - 1)) / cols; all.forEach(([id, name, icon], i) => { const bx = x + p + (i % cols) * (q + 6), yy = by + Math.floor(i / cols) * (bh + 6); u.button({ x: bx, y: yy, w: q, h: bh, text: name, icon, down: t.on(bx, yy, q, bh) }); t.spot(bx, yy, q, bh, () => act(id)); }); return by + Math.ceil(all.length / cols) * (bh + 6); };
    const grid = (all, cols, ch, top, end, one) => { const gap = 6, cw = (room - gap * (cols - 1)) / cols, area = { x: x + p - 4, y: top, w: room + 8, h: end - top }, at = t.roll(area, Math.ceil(all.length / cols) * (ch + gap)); c.save(); c.beginPath(); c.rect(area.x, area.y, area.w, area.h); c.clip(); all.forEach((q, i) => { const bx = x + p + (i % cols) * (cw + gap), by = top + 1 + Math.floor(i / cols) * (ch + gap) - at; if (by > end || by + ch < top) return; const act = one(q, bx, by, cw, ch); t.spot(bx, by, cw, ch, act, true); }); c.restore(); if (t.most > 0) { c.fillStyle = '#ffffff30'; c.fillRect(x + w - 6, area.y + area.h * at / (t.most + area.h), 3, area.h * area.h / (t.most + area.h)); } };
    if (v.tab === 'items') {
      const a = room * 0.46; pick([['chest', 'Chest'], ['bag', 'Bag']], v.to, x + p, y + 54, a, id => { v.to = id; }); pick([[1, '+1'], [5, '+5'], [20, '+20']], v.n, x + p + a + 8, y + 54, room - a - 8, n => { v.n = n; });
      const have = k => (v.to === 'bag' ? g.bag.filter(b => b.kind === k).length : g.raft.count(k)); grid([...KINDS, ...TOOLS], tall ? 4 : 5, 66, y + 100, y + h - 88, (k, bx, by, cw, ch) => { if (TOOLS.includes(k)) { const on = g.own(k); u.card(bx, by, cw, ch, on); u.thing(iconOf(k), bx + cw / 2, by + ch * 0.4, 28, on ? 'good' : 'ink'); u.text(STEPS.find(s => s.id === k).name, bx + cw / 2, by + ch - 12, { size: 11.5, align: 'center', tone: 'dim' }); return () => { g.grant(k, !on); does.changed(); return 'did'; }; } u.slot({ x: bx, y: by, w: cw, h: ch, kind: k, n: have(k), name: THINGS[k].name, on: t.on(bx, by, cw, ch) }); if (have(k) === 1) u.badge(1, bx + cw - 14, by + 13); return () => { const n = g.give(k, v.n, v.to); does.changed(); return n ? 'did' : 'no'; }; });
      flip('Endless room, goods weigh nothing', opts.roomy, y + h - 66, () => { opts.roomy = !opts.roomy; does.changed(); }); press([['empty', v.to === 'bag' ? 'Empty the bag' : 'Empty the chest', 'trash']], y + h - 46, 1, () => { g.clearOut(v.to); does.changed(); return 'did'; }, 36);
    } else if (v.tab === 'tech') {
      const all = STEPS.filter(s => s.now && !s.start); grid(all, 3, 62, y + 56, y + h - 54, (s, bx, by, cw, ch) => { const on = g.own(s.id); c.globalAlpha = on ? 1 : 0.7; u.card(bx, by, cw, ch, on); u.thing(iconOf(s.id), bx + cw / 2, by + 24, 26, on ? 'good' : 'ink'); u.text(s.name, bx + cw / 2, by + ch - 13, { size: 11.5, weight: 600, align: 'center' }); c.globalAlpha = 1; return () => { g.grant(s.id, !on); does.changed(); return 'did'; }; });
      press([[true, 'Know all'], [false, 'Know none']], y + h - 48, 2, yes => { for (const s of all) g.grant(s.id, yes); does.changed(); return 'did'; });
    } else if (v.tab === 'spear') {
      ['Press Spear and slide to aim. Let go to throw.', 'Slide back to the middle to call it off.'].forEach((line, i) => u.text(line, x + p, y + 74 + i * 20, { size: 13.5, tone: 'dim' })); const end = y + 64;
      flip('Time slows while you aim', opts.slow, end + 66, () => { opts.slow = !opts.slow; does.changed(); }); flip('Air never runs out', opts.air, end + 104, () => { opts.air = !opts.air; does.changed(); });
      pick([['spear', 'Stone'], ['barbs', 'Barbs'], ['fork', 'Fork'], ['harpoon', 'Harpoon']], g.gear.hand === 'fork' ? 'fork' : g.own('harpoon') ? 'harpoon' : g.own('barbs') ? 'barbs' : g.own('spear') ? 'spear' : null, x + p, end + 130, room, id => { if (id === 'fork') { g.grant('spear'); g.grant('fork'); g.equip('hand', 'fork'); } else { g.grant('harpoon', id === 'harpoon'); g.grant('barbs', id !== 'spear'); g.grant('spear', true); if (g.gear.hand !== id) g.equip('hand', id === 'harpoon' ? id : 'spear'); } does.changed(); }); press([['practise', 'Dive to practise', 'spear']], y + h - 50, 1, () => (does.practise() ? 'did' : 'no'), 42);
    } else if (v.tab === 'hook') {
      pick([['new', 'Throw it yourself'], ['old', 'As it is now']], opts.cast === false ? 'old' : 'new', x + p, y + 58, room, id => { opts.cast = id === 'new'; does.changed(); });
      (opts.cast === false ? ['Press Hook when something is near.', 'It takes the nearest thing by itself.'] : ['Press Hook and slide to aim. Let go to throw.', 'A short tap throws at what is nearest.', 'Then hold to pull, and slide to swing the line.', 'It takes up to four things on the way in.', 'Two palm leaves make a cord, under Build, Gear.']).forEach((line, i) => u.text(line, x + p, y + 122 + i * 22, { size: 13.5, tone: 'dim' }));
      press([['adrift', opts.cast === false ? 'Set sail' : 'Sail to a line of drift', 'hook']], y + h - 50, 1, () => (does.adrift() ? 'did' : 'no'), 42);
    } else {
      let by = press(HOURS.map(([n, hr]) => [hr, n]), y + 56, 4, hr => { g.hour = hr; does.changed(); return 'did'; }) + 4; const end = y + h - 134;
      grid(Object.entries(TRAITS), 3, 40, by, end, ([id, q], bx, yy, cw, ch) => { const on = g.place?.trait === id; u.card(bx, yy, cw, ch, on); u.text(q.name, bx + cw / 2, yy + ch / 2 + 1, { size: 12.5, weight: 600, align: 'center', tone: on ? 'gold' : 'ink' }); return () => { const ok = g.goTo(id); does.changed(); return ok ? 'did' : 'no'; }; });
      press([['sounds', 'Listen to every sound', 'sound']], y + h - 128, 1, id => { does[id](); return 'did'; }, 36);
      flip('Frame time', opts.stats, y + h - 66, () => { opts.stats = !opts.stats; does.changed(); }); press([['walk', 'Walk an island'], ['copy', 'Copy my voyage'], ['fresh', 'New voyage']], y + h - 46, 3, id => (does[id]() === false ? 'no' : 'did'), 36);
    }
  };
  return v;
}
