// The inventory: every chest on the raft, or the one you tapped, with your bag below it. A panel over the raft: it draws and asks, the game decides.
import { THINGS, bulk, stacks } from './things.js';
import { makeTouch } from './touch.js';

const ORDER = ['meal', 'fish', 'mussels', 'water', 'timber', 'cord', 'plastic', 'cloth', 'barrel', 'float', 'iron', 'copper', 'rock', 'clay', 'sand', 'pewter', 'bone', 'skin', 'siltjar'], rank = k => { const i = ORDER.indexOf(k); return i < 0 ? 99 : i; }, GEAR = kind => (kind === 'rock' ? 'belt' : THINGS[kind]?.gear);
export function makeChest() {
  // only: the one chest it shows, or null for all. chosen: { box, kind, i }: the place in a chest (box null for what lies loose on deck), { bag, kind, i } in the bag, or { slot, kind } for what you wear.
  // split: how many of what is chosen you are about to move, or null.
  const t = makeTouch(), v = { open: false, side: 'bottom', size: 0, area: null, only: null, chosen: null, split: null, touch: t, gear: [] }, fly = []; let g = null, jolt = 0, drops = [], wait = 0;
  v.start = (run, box = null) => { g = run; g.raft.tidy(); v.open = true; v.only = box; v.chosen = null; jolt = fly.length = 0; wait = 0; t.reset(); }; v.busy = () => fly.length > 0 || t.held != null; v.stop = () => { v.open = false; t.held = null; };
  v.down = t.down; v.move = t.move; v.up = t.up;
  // ---- carrying: a load is { kind, n, from }, from 'bag', a chest, null for the deck, or { slot, kind } for what you wear.
  const inn = (q, x, y) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h;
  /** Where a load would go from here: { to, ok }, or null for nowhere. */
  const target = (load, x, y) => {
    const slot = v.gear.find(q => inn(q, x, y)); if (slot) { const id = slot.id.slice(5); return { to: slot, slot: id, ok: GEAR(load.kind) === id && !load.slot }; }
    const q = drops.find(q => inn(q, x, y)); if (q) { if (q.to === load.from) return null; if (load.slot) return { to: q.to, ok: q.to === 'bag' ? g.canBag(load.kind) : g.raft.fits4(load.kind, q.to) }; return { to: q.to, ok: q.to === 'bag' ? g.canBag(load.kind) : !!q.to && g.raft.fits4(load.kind, q.to) }; }
    const a = v.area; return a && !inn({ x: a.x - 12, y: a.y - 12, w: a.w + 24, h: 9999 }, x, y) ? { to: 'sea', ok: !THINGS[load.kind].gear } : null;
  };
  t.drop = (load, x, y) => {
    const q = target(load, x, y); if (!q || !q.ok) { if (q) jolt = 1; return q ? 'no' : 'tap'; } let k = 0; if (q.slot) k = g.equip(q.slot, load.kind); else if (load.slot) k = q.to === 'sea' ? g.equip(load.slot, null) && g.toss(load.kind, 'bag') : g.equip(load.slot, null, q.to); else if (q.to === 'sea') { while (k < load.n && g.toss(load.kind, load.from)) k++; } else k = g.carry(load.kind, load.n, load.from, q.to);
    if (k) g.raft.tidy(); v.choose(null); return k ? 'did' : 'no';
  };
  v.choose = q => { v.chosen = q; v.split = null; };
  /** A tap on a slot: what is in it, or what could go there. */
  v.pickSlot = slot => { const kind = g.gear[slot]; if (kind) return v.choose(v.chosen?.slot === slot ? null : { slot, kind }), true; const id = g.fits(slot)[0]; if (!id) return false; const i = stacks(g.bag).findIndex(q => q.kind === id); if (i >= 0) v.choose({ bag: true, kind: id, i }); else { const box = g.raft.boxes().find(b => b.goods.some(q => q.kind === id)); if (!box) return false; v.only = null; v.choose({ box, kind: id, i: sorted(box.goods).findIndex(q => q.kind === id) }); } return true; };
  /** Something you wear is pulled out of its slot. */
  v.unwear = (id, x, y, slot) => { if (g.gear[slot]) t.bring(id, x, y, { slot, kind: g.gear[slot], n: 1, from: 'gear' }); };
  const did = f => () => { const ok = f(); if (ok) g.raft.tidy(); return ok ? 'did' : 'no'; }, sorted = l => [...l].sort((a, b) => rank(a.kind) - rank(b.kind) || b.n - a.n), loose = () => g.raft.deck.filter(a => !a.goods && !THINGS[a.kind].stays).map(a => ({ kind: a.kind, n: a.n || 1 }));
  /** How many lie in the place that is chosen. */
  const inside = q => (q.slot ? (g.gear[q.slot] === q.kind ? 1 : 0) : q.bag ? (stacks(g.bag)[q.i]?.kind === q.kind ? stacks(g.bag)[q.i].items.length : 0) : (l => (l[q.i]?.kind === q.kind ? l[q.i].n : 0))(sorted(q.box ? q.box.goods : loose())));
  /** From the bag to a chest: some things, or all. Each is seen to go. */
  const move = (things, at) => { const spots = new Map(things.map(it => [it, at(it)])); g.unload(things, v.only); const gone = things.filter(it => !g.bag.includes(it)); gone.forEach((it, i) => fly.push({ kind: it.kind, from: spots.get(it), t: -i * 0.05 })); if (gone.length < things.length) jolt = 1; if (v.chosen?.bag) v.choose(null); return gone.length ? 'did' : 'no'; };
  /** Moves so many of what is chosen to the other side: from a chest to the bag, from the bag to a chest. */
  const send = n => { const q = v.chosen; if (q.slot) { const ok = g.equip(q.slot, null, 'bag'); v.choose(null); return ok ? 'did' : 'no'; } if (q.bag) return move(stacks(g.bag)[q.i].items.slice(-n), v.home); const k = g.carry(q.kind, n, q.box, 'bag'); if (k) g.raft.tidy(); if (!inside(q)) v.choose(null); else v.split = null; return k ? 'did' : 'no'; };
  /** What you can do with what is chosen: { id, text, icon, off, act }. The first three are always there. */
  v.acts = () => {
    const q = v.chosen, kind = q.kind, k = THINGS[kind]; if (q.slot) return [{ id: 'all', text: q.slot === 'hand' ? 'Put away' : 'Take off', icon: 'down', off: !g.canBag(kind), act: () => send(1) }]; const n = inside(q), can = !q.bag ? g.canBag(kind) : g.raft.boxes().some(b => (!v.only || b === v.only) && g.raft.fits4(kind, b)), to = q.bag ? 'up' : 'down', out = [];
    out.push({ id: 'all', text: 'All', icon: to, off: !can, act: () => send(n) }, { id: 'one', text: 'One', icon: to, off: !can || n < 2, act: () => send(1) }, { id: 'split', text: 'Split', icon: 'split', off: !can || n < 2, act: () => { v.split = Math.ceil(n / 2); return 'tap'; } });
    if (GEAR(kind) && !q.slot && g.gear[GEAR(kind)] !== kind) out.push({ id: 'wear', text: 'Equip', act: did(() => { const ok = g.equip(GEAR(kind), kind); v.choose(ok ? { slot: GEAR(kind), kind } : null); return ok; }) });
    const mine = q.bag ? 'bag' : null; if (k.eat) out.push({ id: 'eat', icon: 'eat', off: !g.canEat(kind), act: did(() => g.eat(kind, mine)) }); if (['fish', 'mussels'].includes(kind) && g.own('hearth')) out.push({ id: 'cook', icon: 'cook', off: !g.raft.count('timber'), act: did(() => g.cook(kind, mine)) }); if (kind === 'water') out.push({ id: 'drink', icon: 'drink', off: !g.canDrink(), act: did(() => g.drink(mine)) });
    if (!k.gear) out.push({ id: 'bin', icon: 'trash', act: did(() => g.toss(kind, q.bag ? 'bag' : q.box)) }); return out;
  };
  /** foot: how much of the bottom the bar takes. strip: the height of the row of gear, which is drawn over the lower edge of this panel when the phone is upright. */
  v.draw = (u, dt, foot = 0, strip = 50) => {
    t.begin(dt); jolt = Math.max(0, jolt - dt * 1.6); if (v.only && !g.raft.boxes().includes(v.only)) v.only = null; if (v.chosen && !inside(v.chosen)) v.choose(null); if (v.chosen && v.split > inside(v.chosen)) v.split = null; const c = u.ctx(), { W, H, tall, safe } = u, p = 14, w = tall ? W - safe.left - safe.right : Math.min(410, W * 0.46), x = tall ? safe.left : W - safe.right - w;
    const cols = tall && w > 600 ? 9 : 6, gap = 6, cs = Math.min(tall ? 60 : 46, (w - p * 2 - gap * (cols - 1)) / cols), wide = cols * (cs + gap) - gap, bag = stacks(g.bag), room = g.room(), bagRows = Math.ceil(room / cols);
    // The chests, one under the other, each with its places. What fits nowhere is listed last.
    const boxes = g.raft.boxes(), show = v.only ? [v.only] : boxes, HEAD = 34, parts = show.map(b => { const goods = sorted(b.goods), many = g.raft.roomy ? Math.max(g.raft.places, (Math.ceil((goods.length + 1) / cols) + 1) * cols) : g.raft.places; return { box: b, goods, cells: Math.max(many, goods.length) }; }); { const l = v.only ? [] : loose(); if (l.length) parts.push({ box: null, goods: sorted(l), cells: l.length }); }
    const L = t.held?.load, goal = L && target(L, t.held.x, t.held.y); drops = []; const mark = (x, y, ok) => { const c = u.ctx(); c.strokeStyle = ok ? '#f2c46d' : '#ec8d74'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 1, y - 1, cs + 2, cs + 2, 8); c.stroke(); }, spot1 = (list, places) => { const most = bulk(L.kind), i = list.findIndex(q => q && q.kind === L.kind && (q.n ?? q.items.length) < most); return i >= 0 ? i : list.length < places ? list.length : -1; };
    let long = 0; for (const q of parts) { q.y = long; long += HEAD + Math.ceil(q.cells / cols) * (cs + gap) + 4; }
    const MID = 54, headH = v.only && boxes.length > 1 ? 42 : 8, low = MID + bagRows * (cs + gap) + (tall ? strip : 36), top0 = u.top + 4, h = tall ? Math.min(headH + long + low + 4, H - top0 - foot - 4) : H - 20, y = tall ? H - foot - 4 - h : 10; v.area = { x, y, w, h }; v.side = tall ? 'bottom' : 'right'; v.size = tall ? H - y : W - x; u.panel(x, y, w, h);
    const at0 = y; let tip = null;
    if (headH > 20) { const bw = u.wide('All chests', 14, 600) + 42; u.button({ x: x + p, y: at0 + 7, w: bw, h: 32, text: 'All chests', icon: 'back', down: t.on(x + p, at0 + 4, bw, 40) }); t.spot(x + p, at0 + 2, bw, 42, () => { v.only = null; v.choose(null); t.reset(); return 'tap'; }).id = 'all';
      // Held over it for a moment, it opens the other chests, and the load stays in the hand.
      if (L && inn({ x: x + p, y: at0 + 2, w: bw, h: 42 }, t.held.x, t.held.y)) { if ((wait += dt) > 0.35) { wait = 0; v.only = null; t.at = 0; } } else wait = 0; }
    const area = { x: x + 4, y: at0 + headH, w: w - 8, h: h - headH - low }, at = t.roll(area, long), where = new Map(); c.save(); c.beginPath(); c.rect(area.x, area.y, area.w, area.h); c.clip();
    for (const q of parts) {
      const deep = HEAD + Math.ceil(q.cells / cols) * (cs + gap), dy = area.y + q.y - at; if (q.box) { const a = Math.max(area.y, dy), b = Math.min(area.y + area.h, dy + deep); if (b > a) drops.push({ x, y: a, w, h: b - a, to: q.box }); } const aim = goal && goal.to === q.box && q.box ? (L.slot ? -2 : spot1(q.goods, g.raft.roomy ? 999 : g.raft.places)) : null; if (aim != null) { c.fillStyle = goal.ok ? '#f2c46d1c' : '#ec8d741c'; c.beginPath(); c.roundRect(x + 5, dy, w - 10, deep, 8); c.fill(); }
      const hy = area.y + q.y - at + HEAD / 2, full = q.box && !g.raft.roomy && q.goods.length >= g.raft.places; if (hy > area.y - 40 && hy < area.y + area.h + 20) {
        const name = q.box ? q.box.name : 'On deck', nw = u.wide(name, 16.5, 600); u.icon(q.box ? 'chest' : 'deck', x + p + 11, hy, 21, full && jolt ? 'bad' : 'gold'); u.text(name, x + p + 29, hy + 1, { size: 16.5, weight: 600 }); if (q.box) {
          const px = x + p + 40 + nw; u.icon('pencil', px + 8, hy, 16, 'dim'); if (!v.only && boxes.length > 1) t.spot(x + p, hy - 17, nw + 32, 34, () => { v.only = q.box; v.choose(null); t.reset(); return 'tap'; }, true).id = `open:${q.box.name}`; t.spot(px - 8, hy - 17, 40, 34, () => ({ rename: q.box }), true).id = 'rename'; }
      }
      for (let i = 0; i < q.cells; i++) { const s = q.goods[i], sx = x + p + (i % cols) * (cs + gap), sy = area.y + q.y - at + HEAD + Math.floor(i / cols) * (cs + gap); if (s && !where.has(s.kind)) where.set(s.kind, [sx + cs / 2, Math.max(area.y, Math.min(area.y + area.h, sy + cs / 2))]); if (sy > area.y + area.h || sy + cs < area.y) continue; const on = s && v.chosen?.kind === s.kind && v.chosen.box === q.box && v.chosen.i === i && !v.chosen.slot; if (on) tip = [sx, sy]; const gone = L && L.from === q.box && !L.slot && L.i === i; u.slot({ x: sx, y: sy, w: cs, h: cs, kind: gone ? null : s?.kind, n: s?.n, on }); if (aim === i) mark(sx, sy, goal.ok); if (s) { const z = t.spot(sx, sy, cs, cs, () => { v.choose(on ? null : { box: q.box, kind: s.kind, i }); return 'tap'; }, true); z.id = `in:${s.kind}`; z.load = { kind: s.kind, n: (on && v.split) || s.n, from: q.box, i }; } }
    }
    c.restore(); if (t.most > 0) { c.fillStyle = '#ffffff12'; c.fillRect(x + w - 6, area.y, 3, area.h); c.fillStyle = '#ffffff50'; c.fillRect(x + w - 6, area.y + area.h * at / (t.most + area.h), 3, area.h * area.h / (t.most + area.h)); }
    u.icon('close', x + w - 26, y + 24, 22); t.spot(x + w - 52, y, 52, 46, () => 'close');
    // Between chest and bag: what you can do with what is chosen. With nothing chosen, how laden the raft is, and the arrow that moves the whole bag up.
    const my = area.y + area.h + MID / 2; c.fillStyle = '#f2c46d14'; c.beginPath(); c.roundRect(x + 4, my, w - 8, y + h - my - 4, 8); c.fill(); if (v.chosen) strip2(u, x + p, my, w - p * 2); else { const q = x + p, load = g.raft.heavy(); u.icon('load', q + 9, my, 19, 'dim'); u.meter(q + 25, my, 62, load / 1.6, load > 1 ? 'gold' : 'good'); }
    const by0 = my + MID / 2, spot = i => [x + p + (i % cols) * (cs + gap) + cs / 2, by0 + Math.floor(i / cols) * (cs + gap) + cs / 2], home = v.home = it => spot(bag.findIndex(s => s.items.includes(it))); drops.push({ x, y: my - 20, w, h: y + h - my + 20, to: 'bag' }); const aim = goal?.to === 'bag' ? (L.slot ? -2 : spot1(bag, room)) : null; if (aim != null) { c.fillStyle = goal.ok ? '#f2c46d20' : '#ec8d7420'; c.beginPath(); c.roundRect(x + 4, my, w - 8, y + h - my - 4, 8); c.fill(); }
    for (let i = 0; i < room; i++) { const s = bag[i], [bx, by] = spot(i); const on = s && v.chosen?.bag && v.chosen.kind === s.kind && v.chosen.i === i; if (on) tip = [bx - cs / 2, by - cs / 2]; u.slot({ x: bx - cs / 2, y: by - cs / 2, w: cs, h: cs, kind: L?.from === 'bag' && L.i === i ? null : s?.kind, n: s?.items.length, on }); if (aim === i) mark(bx - cs / 2, by - cs / 2, goal.ok); if (s) { const z = t.spot(bx - cs / 2, by - cs / 2, cs, cs, () => { v.choose(on ? null : { bag: true, kind: s.kind, i }); return 'tap'; }); z.id = `bag:${s.kind}`; z.load = { kind: s.kind, n: (on && v.split) || s.items.length, from: 'bag', i }; } }
    if (!v.chosen) { const r = 21, ax = x + p + wide - r - 4, off = !g.bag.length; if (!off) t.spot(ax - 36, my - r - 1, 72, r * 2 + 2, () => move([...g.bag], home)).id = 'up'; u.button({ x: ax - r, y: my - r, w: r * 2, h: r * 2, icon: 'up', kind: 'main', off, down: t.on(ax - 36, my - r - 1, 72, r * 2 + 2), round: true }); }
    const ly = y + h - (tall ? strip : 36) / 2 - (tall ? 2 : 1); u.icon('bag', x + p + 11, ly, 22, 'gold'); u.text('Bag', x + p + 29, ly + 1, { size: 16.5, weight: 600 });
    if (tip && !L) { const name = THINGS[v.chosen.kind].name, nw = u.wide(name, 14, 600) + 20, tx = Math.max(x + 6, Math.min(x + w - nw - 6, tip[0] + cs / 2 - nw / 2)), ty = v.chosen.bag || tip[1] - 27 < y + 4 ? tip[1] + cs + 5 : tip[1] - 27; c.fillStyle = '#f2c46d'; c.beginPath(); c.roundRect(tx, ty, nw, 24, 6); c.fill(); u.text(name, tx + nw / 2, ty + 13, { size: 14, weight: 600, align: 'center', tone: 'dark' }); }
    for (const f of fly) { f.t += dt * 2.8; const k = Math.max(0, Math.min(1, f.t)), e = k * k * (3 - 2 * k), to = where.get(f.kind) || [x + w / 2, area.y + 30]; if (f.t > 0) u.find(f.kind, f.from[0] + (to[0] - f.from[0]) * e, f.from[1] + (to[1] - f.from[1]) * e - Math.sin(e * Math.PI) * 26, 34); } for (let i = fly.length; i--;) if (fly[i].t >= 1) fly.splice(i, 1);
  };
  /** What is in the hand, over everything else, and the slot it would go to. */
  v.over = u => { const h = t.held, L = h?.load; if (!L) return; const c = u.ctx(), q = target(L, h.x, h.y); if (q?.slot) { c.strokeStyle = q.ok ? '#f2c46d' : '#ec8d74'; c.lineWidth = 3; c.beginPath(); c.roundRect(q.to.x - 1, q.to.y - 1, q.to.w + 2, q.to.h + 2, 8); c.stroke(); } const s = 56, x = Math.max(s / 2 + 4, Math.min(u.W - s / 2 - 4, h.x)), y = Math.max(s, h.y - 44); c.globalAlpha = 0.96; u.slot({ x: x - s / 2, y: y - s / 2, w: s, h: s, kind: L.kind, n: L.n, on: true }); if (q?.to === 'sea') { const t = q.ok ? 'Drop' : 'Keep', w = u.wide(t, 14, 600) + 20; c.fillStyle = q.ok ? '#ec8d74' : '#3d4a5b'; c.beginPath(); c.roundRect(x - w / 2, y - s / 2 - 28, w, 24, 6); c.fill(); u.text(t, x, y - s / 2 - 15, { size: 14, weight: 600, align: 'center', tone: q.ok ? 'dark' : 'ink' }); } c.globalAlpha = 1; };
  /** The row of buttons for what is chosen: all of it, one, or some. Splitting, a slider says how many. */
  function strip2(u, x, y, w) {
    const c = u.ctx(), h = 42, gap = 6, top = y - h / 2, put = (bx, bw, a, kind = 'plain') => { u.button({ x: bx, y: top, w: bw, h, text: a.text, icon: a.icon, kind, off: a.off, down: !a.off && t.on(bx, top, bw, h) }); if (!a.off) t.spot(bx - 2, top - 4, bw + 4, h + 8, a.act).id = `do:${a.id}`; };
    if (v.split) {
      const most = inside(v.chosen), k = v.chosen.bag ? 'up' : 'down', mw = 84, x0 = x + 44, x1 = x + w - mw - 14 - 38, at = q => x0 + 34 + (x1 - x0 - 34) * (q - 1) / Math.max(1, most - 1); put(x, 38, { id: 'back', icon: 'close', act: () => { v.split = null; return 'tap'; } }, 'quiet');
      const held = t.held && t.held.on?.id === 'do:slide' ? t.held : null; if (held) v.split = Math.max(1, Math.min(most, Math.round(1 + (held.x - at(1)) / Math.max(1, at(most) - at(1)) * (most - 1))));
      c.fillStyle = '#060a1288'; c.beginPath(); c.roundRect(at(1) - 6, y - 4, at(most) - at(1) + 12, 8, 4); c.fill(); c.fillStyle = '#f2c46d'; c.beginPath(); c.roundRect(at(1) - 6, y - 4, at(v.split) - at(1) + 6, 8, 4); c.fill(); c.beginPath(); c.arc(at(v.split), y, 12, 0, 6.3); c.fill(); u.text(String(v.split), at(v.split), y + 1, { size: 14, weight: 700, align: 'center', tone: 'dark' });
      t.spot(at(1) - 16, top - 4, at(most) - at(1) + 32, h + 8, () => 'tap').id = 'do:slide'; u.text(`/ ${most}`, at(most) + 20, y + 1, { size: 14, weight: 600, tone: 'dim' }); put(x + w - mw, mw, { id: 'move', text: String(v.split), icon: k, act: () => send(v.split) }, 'main'); return;
    }
    const acts = v.acts(), wide = acts.filter(a => a.text), small = acts.filter(a => !a.text), sw = 40, bw = Math.min(wide.length > 1 ? 104 : 150, (w - small.length * (sw + gap) - gap * (wide.length - 1)) / wide.length); let bx = x; for (const a of wide) { put(bx, bw, a); bx += bw + gap; } bx = x + w - small.length * (sw + gap) + gap; for (const a of small) { put(bx, sw, a, 'quiet'); bx += sw + gap; }
  }
  return v;
}
