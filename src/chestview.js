// The inventory: every chest on the raft, or the one you tapped, with your bag below it. A panel over the raft: it draws and asks, the game decides.
import { THINGS, bulk, stacks } from './things.js';
import { STEPS } from './tech.js';
import { PIECES } from './build.js';
import { FOUND } from './run.js';
import { iconOf } from './treeview.js';
import { makeTouch } from './touch.js';

const ORDER = ['meal', 'fish', 'mussels', 'water', 'timber', 'cord', 'plastic', 'cloth', 'barrel', 'float', 'iron', 'copper', 'rock', 'clay', 'sand', 'pewter', 'bone', 'skin'], rank = k => { const i = ORDER.indexOf(k); return i < 0 ? 99 : i; };
/** What a find is still good for, the nearest first: { name, icon } or { name, kind }. */
export function goodFor(g, kind) {
  const near = STEPS.filter(s => s.now && !g.own(s.id)).map(s => [s, g.tech(s.id)]).filter(([, t]) => t.act), has = o => Object.keys(o).some(k => FOUND(k) === kind), of = s => ({ name: s.name, icon: iconOf(s.id) });
  const all = [...near.filter(([s, t]) => has(t.act === 'make' ? s.build : s.study)).map(([s]) => of(s)), ...PIECES.filter(p => !p.once && !p.gone && has(p.cost) && (!p.step || g.own(p.step))).map(p => ({ name: p.name, icon: p.icon, kind: p.kind })), ...near.filter(([s]) => has(s.build)).map(([s]) => of(s))]; return all.filter((q, i) => all.findIndex(o => o.name === q.name) === i);
}
export const uses = (g, kind) => goodFor(g, kind).map(q => q.name);
export function makeChest() {
  // only: the one chest it shows, or null for all. chosen: { box, kind }, with box null for what lies loose on deck.
  const t = makeTouch(), v = { open: false, side: 'bottom', size: 0, area: null, only: null, chosen: null, touch: t }, fly = []; let g = null, jolt = 0;
  v.start = (run, box = null) => { g = run; g.raft.tidy(); v.open = true; v.only = box; v.chosen = null; jolt = fly.length = 0; t.reset(); }; v.busy = () => fly.length > 0 || t.held != null; v.stop = () => { v.open = false; t.held = null; };
  v.down = t.down; v.move = t.move; v.up = t.up;
  const did = f => () => { const ok = f(); if (ok) g.raft.tidy(); return ok ? 'did' : 'no'; }, sorted = l => [...l].sort((a, b) => rank(a.kind) - rank(b.kind) || b.n - a.n), loose = () => g.raft.deck.filter(a => !a.goods && !THINGS[a.kind].stays).map(a => ({ kind: a.kind, n: a.n || 1 }));
  const inside = q => (q.box ? q.box.goods.reduce((n, a) => n + (a.kind === q.kind ? a.n : 0), 0) : loose().reduce((n, a) => n + (a.kind === q.kind ? a.n : 0), 0));
  /** From the bag to a chest: some things, or all. Each is seen to go. */
  const move = (things, at) => { const spots = new Map(things.map(it => [it, at(it)])); g.unload(things, v.only); const gone = things.filter(it => !g.bag.includes(it)); gone.forEach((it, i) => fly.push({ kind: it.kind, from: spots.get(it), t: -i * 0.05 })); if (gone.length < things.length) jolt = 1; return gone.length ? 'did' : 'no'; };
  /** What you can do with what is chosen, throwing it out aside. */
  v.acts = ({ box, kind }) => {
    const k = THINGS[kind], out = []; if (k.eat) out.push({ text: 'Eat', icon: 'eat', kind: 'main', off: g.fed >= 2, act: did(() => g.eat(kind)) });
    if (['fish', 'mussels'].includes(kind) && g.own('hearth')) out.push({ text: 'Cook', icon: 'cook', off: !g.raft.count('timber'), act: did(() => g.cook(kind)) }); if (kind === 'water') out.push({ text: 'Drink', icon: 'drink', kind: 'main', off: g.drunk, act: did(() => g.drink()) });
    if (box) out.push({ text: 'To bag', icon: 'down', off: !g.canBag(kind), act: did(() => g.fill(kind, box, bulk(kind))) }); return out;
  };
  /** foot: how much of the bottom the bar takes. strip: the height of the row of gear, which is drawn over the lower edge of this panel when the phone is upright. */
  v.draw = (u, dt, foot = 0, strip = 50) => {
    t.begin(dt); jolt = Math.max(0, jolt - dt * 1.6); if (v.only && !g.raft.boxes().includes(v.only)) v.only = null; if (v.chosen && !inside(v.chosen)) v.chosen = null; const c = u.ctx(), { W, H, tall, safe } = u, p = 14, w = tall ? W - safe.left - safe.right : Math.min(410, W * 0.46), x = tall ? safe.left : W - safe.right - w;
    const cols = tall && w > 600 ? 9 : 6, gap = 6, cs = Math.min(tall ? 60 : 46, (w - p * 2 - gap * (cols - 1)) / cols), wide = cols * (cs + gap) - gap, bag = stacks(g.bag), room = g.room(), bagRows = Math.ceil(room / cols);
    // The chests, one under the other, each with its places. What fits nowhere is listed last.
    const boxes = g.raft.boxes(), show = v.only ? [v.only] : boxes, HEAD = 34, parts = show.map(b => { const goods = sorted(b.goods), many = g.raft.roomy ? Math.max(12, Math.ceil((goods.length + 1) / cols) * cols) : g.raft.places; return { box: b, goods, cells: Math.max(many, goods.length) }; }); { const l = v.only ? [] : loose(); if (l.length) parts.push({ box: null, goods: sorted(l), cells: l.length }); }
    let long = 0; for (const q of parts) { q.y = long; long += HEAD + Math.ceil(q.cells / cols) * (cs + gap) + 4; }
    const acts = v.chosen ? v.acts(v.chosen) : [], good = v.chosen ? goodFor(g, v.chosen.kind) : [], more = v.chosen ? 44 + (good.length ? 34 : 0) + (acts.length ? 50 : 0) : 0, headH = v.only && boxes.length > 1 ? 42 : 8, low = 46 + bagRows * (cs + gap) + (tall ? strip : 36), top0 = safe.top + 50, h = tall ? Math.min(more + headH + long + low + 4, H - top0 - foot - 4) : H - 20, y = tall ? H - foot - 4 - h : 10; v.area = { x, y, w, h }; v.side = tall ? 'bottom' : 'right'; v.size = tall ? H - y : W - x; u.panel(x, y, w, h);
    let at0 = y; if (more) { chosen(u, x + p, y, w - p * 2, acts, good, 40); c.fillStyle = '#ffffff18'; c.fillRect(x + p, y + more, w - p * 2, 1); at0 += more; }
    if (headH > 20) { const bw = u.wide('All chests', 14, 600) + 42; u.button({ x: x + p, y: at0 + 7, w: bw, h: 32, text: 'All chests', icon: 'back', down: t.on(x + p, at0 + 4, bw, 40) }); t.spot(x + p, at0 + 2, bw, 42, () => { v.only = v.chosen = null; t.reset(); return 'tap'; }).id = 'all'; }
    const area = { x: x + 4, y: at0 + headH, w: w - 8, h: h - more - headH - low }, at = t.roll(area, long), where = new Map(); c.save(); c.beginPath(); c.rect(area.x, area.y, area.w, area.h); c.clip();
    for (const q of parts) {
      const hy = area.y + q.y - at + HEAD / 2, full = q.box && !g.raft.roomy && q.goods.length >= g.raft.places; if (hy > area.y - 40 && hy < area.y + area.h + 20) {
        const name = q.box ? q.box.name : 'On deck', nw = u.wide(name, 16.5, 600); u.icon(q.box ? 'chest' : 'deck', x + p + 11, hy, 21, full && jolt ? 'bad' : 'gold'); u.text(name, x + p + 29, hy + 1, { size: 16.5, weight: 600 }); if (q.box) { u.text(g.raft.roomy ? String(q.goods.length) : `${q.goods.length}/${g.raft.places}`, x + p + 37 + nw, hy + 1, { size: 14, weight: 600, tone: full ? 'gold' : 'dim' });
          const px = x + p + 82 + nw; u.icon('pencil', px + 8, hy, 16, 'dim'); if (!v.only && boxes.length > 1) t.spot(x + p, hy - 17, nw + 74, 34, () => { v.only = q.box; v.chosen = null; t.reset(); return 'tap'; }, true).id = `open:${q.box.name}`; t.spot(px - 8, hy - 17, 40, 34, () => ({ rename: q.box }), true).id = 'rename'; }
      }
      for (let i = 0; i < q.cells; i++) { const s = q.goods[i], sx = x + p + (i % cols) * (cs + gap), sy = area.y + q.y - at + HEAD + Math.floor(i / cols) * (cs + gap); if (s && !where.has(s.kind)) where.set(s.kind, [sx + cs / 2, Math.max(area.y, Math.min(area.y + area.h, sy + cs / 2))]); if (sy > area.y + area.h || sy + cs < area.y) continue; const on = s && v.chosen?.kind === s.kind && v.chosen.box === q.box; u.slot({ x: sx, y: sy, w: cs, h: cs, kind: s?.kind, n: s?.n, on }); if (s) t.spot(sx, sy, cs, cs, () => { v.chosen = on ? null : { box: q.box, kind: s.kind }; return 'tap'; }, true).id = `in:${s.kind}`; }
    }
    c.restore(); if (t.most > 0) { c.fillStyle = '#ffffff12'; c.fillRect(x + w - 6, area.y, 3, area.h); c.fillStyle = '#ffffff50'; c.fillRect(x + w - 6, area.y + area.h * at / (t.most + area.h), 3, area.h * area.h / (t.most + area.h)); }
    if (!more) { u.icon('close', x + w - 26, y + 24, 22); t.spot(x + w - 52, y, 52, 46, () => 'close'); }
    // Between chest and bag: what you have eaten and drunk, how laden the raft is, and the arrow that moves it all up.
    const my = area.y + area.h + 23; c.fillStyle = '#f2c46d14'; c.beginPath(); c.roundRect(x + 4, my, w - 8, y + h - my - 4, 8); c.fill(); let q = x + p; q += u.pips('eat', q, my, Math.min(2, g.fed), 2); q += u.pips('drink', q, my, g.drunk ? 1 : 0, 1); const load = g.raft.heavy(); u.icon('load', q + 9, my, 19, 'dim'); u.meter(q + 25, my, 62, load / 1.6, load > 1 ? 'gold' : 'good');
    const by0 = my + 23, spot = i => [x + p + (i % cols) * (cs + gap) + cs / 2, by0 + Math.floor(i / cols) * (cs + gap) + cs / 2], home = it => spot(bag.findIndex(s => s.items.includes(it)));
    for (let i = 0; i < room; i++) { const s = bag[i], [bx, by] = spot(i); u.slot({ x: bx - cs / 2, y: by - cs / 2, w: cs, h: cs, kind: s?.kind, n: s?.items.length }); if (s) t.spot(bx - cs / 2, by - cs / 2, cs, cs, () => move(s.items, home)).id = `bag:${s.kind}`; }
    { const r = 21, ax = x + p + wide - r - 4, off = !g.bag.length; if (!off) t.spot(ax - 36, my - r - 1, 72, r * 2 + 2, () => move([...g.bag], home)).id = 'up'; u.button({ x: ax - r, y: my - r, w: r * 2, h: r * 2, icon: 'up', kind: 'main', off, down: t.on(ax - 36, my - r - 1, 72, r * 2 + 2), round: true }); }
    const ly = y + h - (tall ? strip : 36) / 2 - (tall ? 2 : 1); u.icon('bag', x + p + 11, ly, 22, 'gold'); u.text('Bag', x + p + 29, ly + 1, { size: 16.5, weight: 600 }); u.text(`${bag.length}/${room}`, x + p + 37 + u.wide('Bag', 16.5, 600), ly + 1, { size: 14, weight: 600, tone: 'dim' });
    for (const f of fly) { f.t += dt * 2.8; const k = Math.max(0, Math.min(1, f.t)), e = k * k * (3 - 2 * k), to = where.get(f.kind) || [x + w / 2, area.y + 30]; if (f.t > 0) u.find(f.kind, f.from[0] + (to[0] - f.from[0]) * e, f.from[1] + (to[1] - f.from[1]) * e - Math.sin(e * Math.PI) * 26, 34); } for (let i = fly.length; i--;) if (fly[i].t >= 1) fly.splice(i, 1);
  };
  /** The thing you tapped: what it is worth, what it is good for, and what you can do with it. */
  function chosen(u, x, y, w, acts, good, clear) {
    const kind = v.chosen.kind, k = THINGS[kind], c = u.ctx(); let q = x, at = y + 23; u.find(kind, q + 13, at, 28); u.text(k.name, q + 34, at + 1, { size: 17, weight: 600 }); q += 34 + u.wide(k.name, 17, 600) + 12; if (k.eat) u.pips('eat', q, at, k.eat, k.eat); if (k.breath) { u.icon('air', q + 9, at, 19, 'good'); u.text(`+${k.breath} s`, q + 24, at + 1, { size: 14, weight: 600, tone: 'good' }); }
    u.icon('close', x + w - 12, at, 20, 'dim'); t.spot(x + w - 36, at - 22, 50, 44, () => { v.chosen = null; return 'tap'; }); const tx = x + w - clear - 42; u.button({ x: tx, y: at - 18, w: 40, h: 36, icon: 'trash', kind: 'quiet', down: t.on(tx, at - 18, 40, 36) }); t.spot(tx - 4, at - 22, 48, 44, did(() => g.toss(kind))); at += 32;
    if (good.length) { let bx = x; for (const [i, o] of good.entries()) { const bw = u.wide(o.name, 13, 600) + 34, left = good.length - i; if (bx + bw > x + w - (left > 1 ? 34 : 0)) { u.text(`+${left}`, bx + 4, at + 1, { size: 13, weight: 600, tone: 'dim' }); break; } c.fillStyle = '#ffffff12'; c.beginPath(); c.roundRect(bx, at - 13, bw, 26, 6); c.fill(); if (o.icon) u.icon(o.icon, bx + 15, at, 18, 'dim'); else u.find(o.kind, bx + 15, at, 18); u.text(o.name, bx + 27, at + 1, { size: 13, weight: 600, tone: 'dim' }); bx += bw + 6; } at += 34; }
    if (acts.length) { const bh = 42, bw = Math.min(170, (w - 8 * (acts.length - 1)) / acts.length); acts.forEach((a, i) => { const bx = x + i * (bw + 8), by = at - 14; u.button({ x: bx, y: by, w: bw, h: bh, text: a.text, icon: a.icon, kind: a.kind || 'plain', off: a.off, down: t.on(bx, by, bw, bh) }); if (!a.off) t.spot(bx, by, bw, bh, a.act).id = a.text; }); }
  }
  return v;
}
