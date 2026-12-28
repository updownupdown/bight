// What is in the chests, and what you can do with it. A panel over the raft: it draws and asks, the game decides.
import { THINGS } from './things.js';
import { STEPS } from './tech.js';
import { PIECES } from './build.js';
import { FREE } from './raft.js';
import { FOUND } from './run.js';
import { gearslot } from './plain.js';
import { iconOf } from './treeview.js';
import { makeTouch } from './touch.js';

const ORDER = ['meal', 'fish', 'mussels', 'water', 'timber', 'cord', 'plastic', 'cloth', 'barrel', 'float', 'iron', 'copper', 'rock', 'clay', 'sand', 'pewter', 'bone', 'skin'], rank = k => { const i = ORDER.indexOf(k); return i < 0 ? 99 : i; };
/** What a find is still good for, the nearest first: { name, icon } or { name, kind }. */
export function goodFor(g, kind) {
  const near = STEPS.filter(s => s.now && !g.own(s.id)).map(s => [s, g.tech(s.id)]).filter(([, t]) => t.act), has = o => Object.keys(o).some(k => FOUND(k) === kind), of = s => ({ name: s.name, icon: iconOf(s.id) });
  const all = [...near.filter(([s, t]) => has(t.act === 'make' ? s.build : s.study)).map(([s]) => of(s)), ...PIECES.filter(p => !p.once && has(p.cost) && (!p.step || g.own(p.step))).map(p => ({ name: p.name, icon: p.icon, kind: p.kind })), ...near.filter(([s]) => has(s.build)).map(([s]) => of(s))]; return all.filter((q, i) => all.findIndex(o => o.name === q.name) === i);
}
export const uses = (g, kind) => goodFor(g, kind).map(q => q.name);
export function makeChest() {
  const t = makeTouch(), v = { open: false, side: 'bottom', size: 0, area: null, chosen: null, touch: t }, fly = []; let g = null, bagged = false, jolt = 0;
  v.start = run => { g = run; g.raft.tidy(); v.open = true; v.chosen = null; bagged = g.bag.length > 0; jolt = fly.length = 0; t.reset(); }; v.busy = () => fly.length > 0 || t.held != null; v.stop = () => { v.open = false; t.held = null; };
  v.down = t.down; v.move = t.move; v.up = t.up;
  const list = () => [...g.raft.boxes().flatMap(b => b.goods.map(q => ({ kind: q.kind, n: q.n }))).sort((a, b) => rank(a.kind) - rank(b.kind) || b.n - a.n), ...g.raft.deck.filter(a => !a.goods && !THINGS[a.kind].stays).map(a => ({ kind: a.kind, n: a.n || 1, loose: true }))];
  const did = f => () => { const ok = f(); if (ok) g.raft.tidy(); return ok ? 'did' : 'no'; };
  /** From the bag to the chest: one thing, or all. Each is seen to go. */
  const move = (things, at) => { const spots = new Map(things.map(it => [it, at(it)])); for (const it of things) g.unload(it); const gone = things.filter(it => !g.bag.includes(it)); gone.forEach((it, i) => fly.push({ kind: it.kind, from: spots.get(it), t: -i * 0.07 })); if (gone.length < things.length) jolt = 1; return gone.length ? 'did' : 'no'; };
  /** What you can do with what is chosen, throwing it out aside. */
  v.acts = kind => {
    const k = THINGS[kind], out = []; if (k.eat) out.push({ text: 'Eat', icon: 'eat', kind: 'main', off: g.fed >= 2, act: did(() => g.eat(kind)) });
    if (['fish', 'mussels'].includes(kind) && g.own('hearth')) out.push({ text: 'Cook', icon: 'cook', off: !g.raft.count('timber'), act: did(() => g.cook(kind)) }); if (kind === 'water') out.push({ text: 'Drink', icon: 'drink', kind: 'main', off: g.drunk, act: did(() => g.drink()) }); return out;
  };
  v.draw = (u, dt, foot = 0) => {
    t.begin(dt); jolt = Math.max(0, jolt - dt * 1.6); if (g.bag.length) bagged = true; if (v.chosen && !g.raft.count(v.chosen)) v.chosen = null; const c = u.ctx(), { W, H, tall, safe } = u, p = 14, w = tall ? W - safe.left - safe.right : Math.min(410, W * 0.46), x = tall ? safe.left : W - safe.right - w;
    const all = list(), places = Math.min(g.raft.room4(), 1e6), used = g.raft.used(), loose = all.filter(q => q.loose), many = g.raft.boxes().length, cols = tall && w > 600 ? 9 : 6, gap = 6, cw = Math.min(tall ? 62 : 48, (w - p * 2 - gap * (cols - 1)) / cols), ch = cw, wide = cols * (cw + gap) - gap, many2 = places > 999 ? Math.max(12, Math.ceil((all.length + 1) / cols) * cols) : places, rows = Math.ceil((Math.max(many2, all.length - loose.length) + loose.length) / cols);
    const room = g.room(), bagH = bagged ? 34 + Math.ceil(room / cols) * (cw + gap) + 6 : 0, gearH = cw + 12, acts = v.chosen ? v.acts(v.chosen) : [], good = v.chosen ? goodFor(g, v.chosen) : [], more = v.chosen ? 44 + (good.length ? 34 : 0) + (acts.length ? 50 : 0) : 0;
    const top0 = tall ? safe.top + 54 : 10, full = 48 + gearH + bagH + 40 + Math.min(rows, tall ? 4 : 2) * (ch + gap) + 8, h = tall ? Math.min(full + more, H - top0 - foot - 8) : H - 20, y = tall ? H - foot - 8 - h : 10; v.area = { x, y, w, h }; v.side = tall ? 'bottom' : 'right'; v.size = tall ? H - y : W - x; u.panel(x, y, w, h);
    // What is chosen goes on top, so that nothing you just touched moves away. Sideways it lies along the bottom.
    let yy = y + 26; if (more && tall) { chosen(u, x + p, y, w - p * 2, acts, good, 40); c.fillStyle = '#ffffff18'; c.fillRect(x + p, y + more, w - p * 2, 1); yy += more; }
    // Eaten, drunk, and how low the raft sits.
    let q = x + p; q += u.pips('eat', q, yy, Math.min(2, g.fed), 2); q += u.pips('drink', q, yy, g.drunk ? 1 : 0, 1); const low = g.raft.load().low / FREE; u.icon('load', q + 9, yy, 19, low > 0.85 ? 'bad' : 'dim'); u.meter(q + 25, yy, Math.min(90, x + w - 58 - q - 25), low, low > 0.85 ? 'bad' : low > 0.65 ? 'gold' : 'good');
    u.icon('close', x + w - 28, (tall ? y + 26 : yy), 24); t.spot(x + w - 54, y, 54, 50, () => 'close');
    const label = (icon, name, n, of, ly, tone = 'ink') => { u.icon(icon, x + p + 11, ly, 22, tone === 'ink' ? 'gold' : tone); u.text(name, x + p + 29, ly + 1, { size: 17, weight: 600 }); u.text(of > 999 ? String(n) : `${n}/${of}`, x + p + 37 + u.wide(name, 17, 600), ly + 1, { size: 15, weight: 600, tone: tone === 'ink' ? 'dim' : tone }); };
    // The bag. A tap moves a thing over, the arrow moves them all.
    const by0 = yy + 22 + gearH, pocket = i => [x + p + (i % cols) * (cw + gap) + cw / 2, by0 + 34 + Math.floor(i / cols) * (cw + gap) + cw / 2], top = by0 + bagH + 40;
    // Gear: hand, face, feet and belt, in line with the places below. A tap changes what is there.
    { const gy = yy + 26; u.icon('hand', x + p + 11, gy + cw / 2, 22, 'gold'); u.text('Gear', x + p + 29, gy + cw / 2 + 1, { size: 17, weight: 600 }); ['hand', 'face', 'feet', 'belt'].forEach((slot, i) => { const sx = x + p + (cols - 4 + i) * (cw + gap), can = g.fits(slot), id = g.gear[slot], show = id || can[0] || { hand: 'spear', face: 'goggles', feet: 'fins', belt: 'rock' }[slot]; gearslot(u, { x: sx, y: gy, s: cw, icon: show === 'rock' ? null : show, kind: show === 'rock' ? 'rock' : null, empty: !id, off: !can.length, swap: can.length > 1, down: t.on(sx, gy, cw, cw) }); t.spot(sx, gy, cw, cw, () => (g.swap(slot) ? 'tap' : 'no')); }); }
    if (bagged) { c.fillStyle = '#f2c46d1a'; c.beginPath(); c.roundRect(x + 6, by0, w - 12, bagH, 14); c.fill(); label('bag', 'Bag', g.bag.length, room, by0 + 17); for (let i = 0; i < room; i++) { const it = g.bag[i], [bx, by] = pocket(i); u.slot({ x: bx - cw / 2, y: by - cw / 2, w: cw, h: cw, kind: it?.kind }); if (it) t.spot(bx - cw / 2, by - cw / 2, cw, cw, () => move([it], o => pocket(g.bag.indexOf(o)))); } }
    label('chest', many > 1 ? `${many} chests` : 'Chest', used, places, by0 + bagH + 20, used >= places || loose.length || jolt ? 'bad' : 'ink');
    // The places.
    const where = new Map(), area = { x: x + p - 4, y: top, w: w - p * 2 + 8, h: y + h - top - 6 - (tall ? 0 : more) }, at = t.roll(area, rows * (ch + gap)), put = all.filter(a => !a.loose), cells = [...put, ...Array(Math.max(0, many2 - put.length)).fill(null), ...loose]; c.save(); c.beginPath(); c.rect(area.x, area.y, area.w, area.h); c.clip();
    cells.forEach((s, i) => { const sx = x + p + (i % cols) * (cw + gap), sy = top + 2 + Math.floor(i / cols) * (ch + gap) - at; if (s) where.set(s.kind, [sx + cw / 2, Math.max(area.y, Math.min(area.y + area.h, sy + ch / 2))]); if (sy > area.y + area.h || sy + ch < area.y) return; u.slot({ x: sx, y: sy, w: cw, h: ch, kind: s?.kind, n: s?.n, on: s && v.chosen === s.kind }); if (s?.loose) { c.strokeStyle = '#ec8d74'; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.roundRect(sx + 1, sy + 1, cw - 2, ch - 2, 8); c.stroke(); c.setLineDash([]); } if (s) t.spot(sx, sy, cw, ch, () => { v.chosen = v.chosen === s.kind ? null : s.kind; return 'tap'; }, true); });
    c.restore(); if (t.most > 0) { c.fillStyle = '#ffffff30'; c.fillRect(x + w - 7, area.y + area.h * at / (t.most + area.h), 3, area.h * area.h / (t.most + area.h)); }
    if (bagged) { const r = 23, ax = x + p + wide - r - 6, ay = by0 + bagH + 13, off = !g.bag.length; if (!off) t.spot(ax - 36, ay - r - 1, 72, r * 2 + 2, () => move([...g.bag], o => pocket(g.bag.indexOf(o)))); const down = t.on(ax - 36, ay - r - 1, 72, r * 2 + 2); u.button({ x: ax - r, y: ay - r, w: r * 2, h: r * 2, icon: 'down', kind: 'main', off, down, round: true }); }
    for (const f of fly) { f.t += dt * 2.6; const k = Math.max(0, Math.min(1, f.t)), e = k * k * (3 - 2 * k), to = where.get(f.kind) || [x + w / 2, area.y + 30]; u.find(f.kind, f.from[0] + (to[0] - f.from[0]) * e, f.from[1] + (to[1] - f.from[1]) * e - Math.sin(e * Math.PI) * 26, 34); } for (let i = fly.length; i--;) if (fly[i].t >= 1) fly.splice(i, 1);
    if (more && !tall) { const cy = y + h - more; c.fillStyle = '#1b2333'; c.beginPath(); c.roundRect(x + 6, cy, w - 12, more - 6, 13); c.fill(); chosen(u, x + p, cy, w - p * 2, acts, good, 0); }
  };
  /** The thing you tapped: what it is worth, what it is good for, and what you can do with it. */
  function chosen(u, x, y, w, acts, good, clear) {
    const k = THINGS[v.chosen], c = u.ctx(); let q = x, at = y + 23; u.find(v.chosen, q + 13, at, 28); u.text(k.name, q + 34, at + 1, { size: 17, weight: 600 }); q += 34 + u.wide(k.name, 17, 600) + 12; if (k.eat) u.pips('eat', q, at, k.eat, k.eat); if (k.breath) { u.icon('air', q + 9, at, 19, 'good'); u.text(`+${k.breath} s`, q + 24, at + 1, { size: 14, weight: 600, tone: 'good' }); }
    const tx = x + w - clear - 40; u.button({ x: tx, y: at - 18, w: 40, h: 36, icon: 'trash', kind: 'quiet', down: t.on(tx, at - 18, 40, 36) }); t.spot(tx - 4, at - 22, 48, 44, did(() => g.toss(v.chosen))); at += 32;
    if (good.length) { let bx = x; for (const [i, o] of good.entries()) { const bw = u.wide(o.name, 13, 600) + 34, left = good.length - i; if (bx + bw > x + w - (left > 1 ? 34 : 0)) { u.text(`+${left}`, bx + 4, at + 1, { size: 13, weight: 600, tone: 'dim' }); break; } c.fillStyle = '#ffffff12'; c.beginPath(); c.roundRect(bx, at - 13, bw, 26, 9); c.fill(); if (o.icon) u.icon(o.icon, bx + 15, at, 18, 'dim'); else u.find(o.kind, bx + 15, at, 18); u.text(o.name, bx + 27, at + 1, { size: 13, weight: 600, tone: 'dim' }); bx += bw + 6; } at += 34; }
    if (acts.length) { const bh = 42, bw = Math.min(170, (w - 8 * (acts.length - 1)) / acts.length); acts.forEach((a, i) => { const bx = x + i * (bw + 8), by = at - 14; u.button({ x: bx, y: by, w: bw, h: bh, text: a.text, icon: a.icon, kind: a.kind || 'plain', off: a.off, down: t.on(bx, by, bw, bh) }); if (!a.off) t.spot(bx, by, bw, bh, a.act); }); }
  }
  return v;
}
