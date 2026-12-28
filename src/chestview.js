// What is in the chests, and what you can do with it. A panel over the raft: it draws and asks, the game decides.
import { THINGS } from './things.js';
import { STEPS } from './tech.js';
import { PIECES } from './build.js';
import { FREE } from './raft.js';
import { FOUND } from './run.js';
import { makeTouch } from './touch.js';

const ORDER = ['meal', 'fish', 'mussels', 'water', 'timber', 'cord', 'plastic', 'cloth', 'barrel', 'float', 'iron', 'copper', 'rock', 'clay', 'sand', 'pewter', 'bone', 'skin'], rank = k => { const i = ORDER.indexOf(k); return i < 0 ? 99 : i; };
/** What a find is still good for, the nearest first. */
export function uses(g, kind) {
  const near = STEPS.filter(s => s.now && !g.own(s.id)).map(s => [s, g.tech(s.id)]).filter(([, t]) => t.act), has = o => Object.keys(o).some(k => FOUND(k) === kind);
  return [...new Set([...near.filter(([s, t]) => has(t.act === 'make' ? s.build : s.study)).map(([s]) => s.name), ...PIECES.filter(p => !p.once && has(p.cost) && (!p.step || g.own(p.step))).map(p => p.name), ...near.filter(([s]) => has(s.build)).map(([s]) => s.name)])];
}
export function makeChest() {
  const t = makeTouch(), v = { open: false, side: 'bottom', size: 0, area: null, chosen: null, touch: t, full: false }, fly = []; let g = null;
  v.start = run => { g = run; g.raft.tidy(); v.open = true; v.chosen = null; fly.length = 0; t.reset(); }; v.busy = () => fly.length > 0 || t.held != null; v.stop = () => { v.open = false; t.held = null; };
  v.down = t.down; v.move = t.move; v.up = t.up;
  const list = () => [...g.raft.boxes().flatMap(b => b.goods.map(q => ({ kind: q.kind, n: q.n }))).sort((a, b) => rank(a.kind) - rank(b.kind) || b.n - a.n), ...g.raft.deck.filter(a => !a.goods && !THINGS[a.kind].stays).map(a => ({ kind: a.kind, n: a.n || 1, loose: true }))];
  const did = f => () => { const ok = f(); if (ok) g.raft.tidy(); return ok ? 'did' : 'no'; };
  /** From the bag to the chest: one thing, or all. Each is seen to go. */
  const move = (things, at) => { const was = [...g.bag], spots = new Map(things.map(it => [it, at(it)])); let n = 0; for (const it of things) n += g.unload(it); things.filter(it => !g.bag.includes(it)).forEach((it, i) => fly.push({ kind: it.kind, from: spots.get(it), t: -i * 0.07 })); return n === things.length ? 'did' : (was.length, 'full'); };
  /** The buttons that fit what is chosen. */
  v.acts = kind => {
    const k = THINGS[kind], out = [], raw = ['fish', 'mussels'].includes(kind); if (k.eat) out.push({ text: 'Eat', icon: 'eat', kind: 'main', off: g.fed >= 2, act: did(() => g.eat(kind)) });
    if (raw && g.own('hearth')) out.push({ text: 'Cook', icon: 'cook', off: !g.raft.count('timber'), act: did(() => g.cook(kind)) }); if (kind === 'water') out.push({ text: 'Drink', icon: 'drink', kind: 'main', off: g.drunk, act: did(() => g.drink()) });
    out.push({ text: out.length > 1 ? '' : 'Throw one out', icon: 'trash', kind: 'quiet', act: did(() => g.toss(kind)) }); return out;
  };
  v.draw = (u, dt, foot = 0) => {
    t.begin(dt); const c0 = u.ctx(), { W, H, tall, safe } = u, w = tall ? W - safe.left - safe.right : Math.min(410, W * 0.46), h = tall ? Math.min(g.bag.length ? 536 : 452, H - safe.top - 58 - foot) : H - 20, x = tall ? safe.left : W - safe.right - w, y = tall ? H - foot - 8 - h : 10; v.area = { x, y, w, h }; v.side = tall ? 'bottom' : 'right'; v.size = tall ? H - y : W - x;
    u.panel(x, y, w, h); const p = 14, all = list(), places = g.raft.room4(), used = g.raft.used(), loose = all.filter(q => q.loose).reduce((n, q) => n + q.n, 0), many = g.raft.boxes().length;
    u.icon('chest', x + p + 12, y + 26, 26, 'gold'); u.title(many > 1 ? `${many} chests` : 'Chest', x + p + 34, y + 27); u.text(loose ? 'Full' : `${used} of ${places} places`, x + p + 44 + u.wide(many > 1 ? `${many} chests` : 'Chest', 21, 600), y + 28, { size: 14, tone: loose ? 'bad' : 'dim' });
    u.icon('close', x + w - 28, y + 27, 24); t.spot(x + w - 54, y, 54, 52, () => 'close');
    // Today: eaten, drunk, and how low the raft sits.
    let q = x + p; const yy = y + 62, bit = (icon, text, tone) => { u.icon(icon, q + 9, yy, 18, tone); u.text(text, q + 23, yy + 1, { size: 13, tone }); q += 23 + u.wide(text, 13) + 14; }; bit('eat', g.fed >= 2 ? 'Fed today' : g.fed ? 'Half fed' : 'Not eaten', g.fed >= 2 ? 'good' : 'gold'); bit('drink', g.drunk ? 'Drunk today' : 'No water yet', g.drunk ? 'good' : 'gold');
    const low = g.raft.load().low / FREE; if (x + w - p - q > 70) { u.icon('load', q + 9, yy, 18, 'dim'); u.meter(q + 24, yy, Math.min(90, x + w - p - q - 24), low, low > 0.85 ? 'bad' : low > 0.65 ? 'gold' : 'good'); }
    // The bag, as long as there is something in it. A tap puts a thing in the chest.
    const room = g.room(), bagged = g.bag.length > 0, bs = bagged ? Math.min(46, (w - p * 2 - 5 * (room - 1)) / room) : 0, bagH = bagged ? bs + 42 : 0, pocket = i => [x + p + i * (bs + 5) + bs / 2, y + 106 + bs / 2]; if (bagged) { c0.fillStyle = '#f2c46d1a'; c0.beginPath(); c0.roundRect(x + 6, y + 79, w - 12, bagH, 14); c0.fill(); u.icon('bag', x + p + 9, y + 92, 17, 'gold'); u.text(`In your bag: ${g.bag.length} of ${room}. Tap one to move it.`, x + p + 23, y + 93, { size: 13, weight: 600, tone: 'gold' }); for (let i = 0; i < room; i++) { const it = g.bag[i], [bx, by] = pocket(i); u.pocket(bx - bs / 2, by - bs / 2, bs, it?.kind); if (it) t.spot(bx - bs / 2, by - bs / 2, bs, bs, () => move([it], q => pocket(g.bag.indexOf(q)))); } }
    // The places.
    const foot2 = tall ? 122 : bagged ? 66 : 116, cols = 4, gap = 7, cw = (w - p * 2 - gap * (cols - 1)) / cols, ch = Math.min(78, cw * (tall ? 0.88 : 0.72)), top = y + 82 + bagH, where = new Map(), area = { x: x + p - 4, y: top, w: w - p * 2 + 8, h: h - 82 - bagH - foot2 }, n = Math.max(places, used) + all.filter(a => a.loose).length, at = t.roll(area, Math.ceil(n / cols) * (ch + gap)), c = c0;
    c.save(); c.beginPath(); c.rect(area.x, area.y, area.w, area.h); c.clip(); const put = all.filter(a => !a.loose), cells = [...put, ...Array(Math.max(0, places - put.length)).fill(null), ...all.filter(a => a.loose)];
    cells.forEach((s, i) => { const sx = x + p + (i % cols) * (cw + gap), sy = top + 2 + Math.floor(i / cols) * (ch + gap) - at; if (s) where.set(s.kind, [sx + cw / 2, Math.max(area.y, Math.min(area.y + area.h, sy + ch / 2))]); if (sy > area.y + area.h || sy + ch < area.y) return; u.slot({ x: sx, y: sy, w: cw, h: ch, kind: s?.kind, n: s?.n, on: s && v.chosen === s.kind, name: s && (s.loose ? 'On deck' : THINGS[s.kind].name) }); if (s) t.spot(sx, sy, cw, ch, () => { v.chosen = v.chosen === s.kind ? null : s.kind; return 'tap'; }, true); });
    c.restore(); if (t.most > 0) { c.fillStyle = '#ffffff30'; c.fillRect(x + w - 7, area.y + area.h * at / (t.most + area.h), 3, area.h * area.h / (t.most + area.h)); }
    for (const f of fly) { f.t += dt * 2.6; const k = Math.max(0, Math.min(1, f.t)), e = k * k * (3 - 2 * k), to = where.get(f.kind) || [x + w / 2, area.y + 30]; u.find(f.kind, f.from[0] + (to[0] - f.from[0]) * e, f.from[1] + (to[1] - f.from[1]) * e - Math.sin(e * Math.PI) * 26, 34); } for (let i = fly.length; i--;) if (fly[i].t >= 1) fly.splice(i, 1);
    // What is chosen.
    const fy = y + h - foot2, wide1 = w - p * 2; c.fillStyle = '#ffffff18'; c.fillRect(x + p, fy + 4, wide1, 1);
    if (bagged && !v.chosen) { const bh = 46, by = y + h - bh - 11, tight = !tall; if (!tight) u.text(places - used < 1 ? 'The chest is full. Throw something out, or build another.' : low > 0.85 ? 'The raft is getting heavy. Keep only what you need.' : 'What you leave in the bag comes along on your next dive.', x + p, fy + 24, { size: 14, tone: 'dim', wide: wide1, most: 2 }); u.button({ x: x + p, y: by, w: wide1, h: bh, text: g.bag.length > 1 ? `Put all ${g.bag.length} in the chest` : 'Put it in the chest', icon: 'chest', kind: 'main', down: t.on(x + p, by, wide1, bh) }); t.spot(x + p, by, wide1, bh, () => move([...g.bag], q => pocket(g.bag.indexOf(q)))); return; }
    if (v.chosen && !g.raft.count(v.chosen)) v.chosen = null; if (!v.chosen) { u.text(loose ? `No room for ${loose > 1 ? `${loose} things` : 'one thing'}, so ${loose > 1 ? 'they lie' : 'it lies'} on deck and can slide off. Build another chest, or throw something out.` : low > 0.85 ? 'The raft is heavy and low in the water. Build it longer, lash a float under it, or throw something out.' : all.length ? 'Tap something to see what it is for.' : 'Nothing in it yet.', x + p, fy + 28, { size: 14.5, tone: loose || low > 0.85 ? 'ink' : 'dim', wide: wide1 }); return; }
    const k = THINGS[v.chosen], good = uses(g, v.chosen), what = [k.eat ? (k.eat > 1 ? 'A whole day\'s food.' : 'Half a day\'s food.') : v.chosen === 'water' ? 'Drink one a day.' : v.chosen === 'copper' ? 'Holds air: longer dives, up to three pots.' : '', good.length ? `For: ${good.slice(0, 3).join(', ')}${good.length > 3 ? ' and more' : ''}.` : k.eat || v.chosen === 'water' ? '' : 'Nothing you know needs it yet.'].filter(Boolean).join(' ');
    u.text(`${k.name} ×${g.raft.count(v.chosen)}`, x + p, fy + 23, { size: 16, weight: 600 }); u.text(what, x + p, fy + 43, { size: 13.5, tone: 'dim', wide: wide1, most: 2 });
    const acts = v.acts(v.chosen), bh = 42, by = y + h - bh - 9; let bx = x + p; const wide = acts.map(a => (a.text ? 0 : 52)), left = wide1 - wide.reduce((a, b) => a + b, 0) - 8 * (acts.length - 1), share = left / acts.filter(a => a.text).length;
    acts.forEach((a, i) => { const bw = Math.min(190, wide[i] || share); u.button({ x: bx, y: by, w: bw, h: bh, text: a.text, icon: a.icon, kind: a.kind || 'plain', off: a.off, down: t.on(bx, by, bw, bh) }); if (!a.off) t.spot(bx, by, bw, bh, a.act); bx += bw + 8; });
  };
  return v;
}
