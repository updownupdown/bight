// Shows the tech tree and lets a thumb move about in it. Reads tech.js, knows nothing of the game.
import { clamp } from './util.js';
import { STEPS, PATHS, step, leadsTo, before, state, list } from './tech.js';

const NW = 128, NH = 66, GX = 8, GY = 24, GAP = 30, TOP = 58, HEAD = 34, FONT = 'system-ui, sans-serif';
const INK = '#07151a', PALE = '#e6efe9', SOFT = '#b3c4bd';

export function makeTree() {
  // Each path is a column or two, side by side.
  const place = new Map(), paths = []; let x = 8;
  for (const p of PATHS) { const own = STEPS.filter(s => s.path === p.id), cols = Math.max(...own.map(s => s.col)) + 1, w = cols * NW + (cols - 1) * GX; paths.push({ ...p, x, w }); for (const s of own) place.set(s.id, { s, p, x: x + s.col * (NW + GX), y: s.row * (NH + GY) }); x += w + GAP; }
  const wide = x - GAP + 8, high = (Math.max(...STEPS.map(s => s.row)) + 1) * (NH + GY) - GY + 18;
  const v = { open: false, chosen: null, moved: false, W: 412, H: 915, tall: true }, cam = { x: 0, y: 0, vx: 0, vy: 0, tx: null, ty: null }; let touch = null, spots = [], sheet = null, c = null, g = null;
  /** The run in hand, so the tree can say what is yours and what you could do tonight. */
  v.run = run => { g = run; };
  const mine = s => (g ? g.tech(s.id) : { state: s.now ? 'open' : 'planned' }), WORDS = { yours: 'Yours', known: 'Ready to make', open: 'To learn', locked: 'To learn' }, stateOf = s => (s.now ? WORDS[mine(s).state] : state(s));

  const tabs = () => (v.tall ? 58 : 46), area = () => { const x1 = v.W - (v.chosen && !v.tall ? sheetWide() : 0), y0 = TOP + HEAD; return { x0: 0, x1, y0, y1: v.H - tabs() - (v.chosen && v.tall ? (sheet?.h || 280) + 8 : 0) }; };
  const sheetWide = () => Math.min(400, v.W * 0.44);
  const most = () => { const a = area(); return [Math.max(0, wide - (a.x1 - a.x0)), Math.max(0, high - (a.y1 - a.y0))]; };
  /** Brings a step into the free part of the screen. */
  const show = id => { const n = place.get(id), a = area(), [mx, my] = most(); cam.tx = clamp(n.x + NW / 2 - (a.x1 - a.x0) / 2, 0, mx); cam.ty = clamp(n.y + NH / 2 - (a.y1 - a.y0) / 2, 0, my); cam.vx = cam.vy = 0; };
  v.resize = (W, H) => { v.W = W; v.H = H; v.tall = H >= W; touch = null; if (v.chosen) { sheet = null; cam.want = true; } };
  v.choose = id => { v.chosen = id; sheet = null; cam.want = !!id; };
  v.go = id => { const p = paths.find(q => q.id === id), a = area(); v.choose(null); cam.tx = clamp(p.x + p.w / 2 - (v.W - a.x0) / 2, 0, Math.max(0, wide - v.W)); cam.ty = 0; cam.vx = cam.vy = 0; };
  v.start = () => { v.open = true; touch = null; };
  v.stop = () => { v.open = false; touch = null; };

  // ---- thumbs: drag to look about, tap to choose
  v.down = (id, x, y) => { if (touch) return; cam.tx = cam.ty = null; cam.vx = cam.vy = 0; touch = { id, x, y, x0: x, y0: y, far: 0, t: v.clock }; };
  v.move = (id, x, y) => { if (touch?.id !== id) return; const dx = x - touch.x, dy = y - touch.y; touch.far = Math.max(touch.far, Math.hypot(x - touch.x0, y - touch.y0)); if (touch.far > 9) { cam.x -= dx; cam.y -= dy; touch.dx = (touch.dx || 0) + dx; touch.dy = (touch.dy || 0) + dy; v.moved = true; } touch.x = x; touch.y = y; };
  v.up = (id, x, y, lost) => {
    if (touch?.id !== id) return null; const t = touch; touch = null; if (t.far > 9 || lost) return null;
    const hit = spots.find(s => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h); if (hit) return hit.act(); if (v.chosen) v.choose(null); return null;
  };

  // ---- drawing
  const type = (size, weight = 500) => { c.font = `${weight} ${size}px ${FONT}`; };
  const words = (t, x, y, size, color, weight = 500, align = 'left') => { type(size, weight); c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(t, x, y); };
  const wrap = (t, size, room, weight = 500) => { type(size, weight); const out = []; let row = ''; for (const w of t.split(' ')) { const next = row ? `${row} ${w}` : w; if (row && c.measureText(next).width > room) { out.push(row); row = w; } else row = next; } out.push(row); return out; };
  const box = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const spot = (x, y, w, h, act) => spots.push({ x, y, w, h, act });

  function node(n, ox, oy, chain, next) {
    const { s, p } = n, x = n.x - ox, y = n.y - oy, a = area(), on = v.chosen === s.id, faint = v.chosen && !on && !chain.has(s.id) && !next.has(s.id); if (x > a.x1 || x + NW < 0 || y > v.H || y + NH < 0) return;
    c.globalAlpha = faint ? 0.38 : 1; box(x, y, NW, NH, 11);
    const own = s.now && mine(s), has = own?.state === 'yours';
    if (has) { c.fillStyle = p.color; c.fill(); } else if (s.now) { c.fillStyle = own.ok ? '#1f4a4e' : '#12303a'; c.fill(); c.strokeStyle = p.color; c.lineWidth = own.ok ? 3 : 2; c.stroke(); } else { c.fillStyle = '#0d2229'; c.fill(); c.strokeStyle = p.color; c.globalAlpha *= s.later ? 0.45 : 0.75; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.stroke(); c.setLineDash([]); c.globalAlpha = faint ? 0.38 : 1; }
    if (on) { box(x - 4, y - 4, NW + 8, NH + 8, 14); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); }
    const away = s.needs.map(step).filter(q => q.path !== s.path), ink = has ? INK : PALE; let size = 15; type(size, 600); while (c.measureText(s.name).width > NW - 16 && size > 12) type(--size, 600);
    words(s.name, x + NW / 2, y + (away.length ? 17 : 24), size, ink, 600, 'center'); words(own?.ok ? (own.act === 'make' ? 'Can make now' : 'Can learn now') : stateOf(s), x + NW / 2, y + (away.length ? 35 : 44), 12, has ? '#07151acc' : own?.ok ? '#fff' : SOFT, 500, 'center');
    if (away.length) { let t = `after ${away.map(q => q.name).join(', ')}`; type(11.5); if (c.measureText(t).width > NW - 8) t = `after ${away.length} other paths`; words(t, x + NW / 2, y + 52, 11.5, has ? INK : PATHS.find(q => q.id === away[0].path).color, 500, 'center'); }
    c.globalAlpha = 1; if (y + NH > a.y0 && y < a.y1) spot(Math.max(0, x), Math.max(a.y0, y), Math.min(NW, a.x1 - x), Math.min(y + NH, a.y1) - Math.max(a.y0, y), () => { v.choose(on ? null : s.id); return 'tap'; });
  }
  function link(from, to, ox, oy, color, width) { const x0 = from.x - ox + NW / 2, y0 = from.y - oy + NH, x1 = to.x - ox + NW / 2, y1 = to.y - oy, m = Math.max(14, Math.min(70, (y1 - y0) * 0.6)); c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0, y0 + m, x1, y1 - m, x1, y1); c.stroke(); }

  /** Everything about the chosen step. Called once to measure it and once to draw it. */
  function detail(s, x, y, w, draw, fit = 1) {
    const p = PATHS.find(q => q.id === s.path), pad = 16, k = v.tall ? 1 : 0.92 * fit, tight = v.tall ? 1 : 0.6, room = w - pad * 2, left = x + pad; let at = y + (v.tall ? 26 : 22); const say = (t, size, color, weight = 500) => { size *= k; const gap = size * 1.34; for (const row of wrap(t, size, room, weight)) { if (draw) words(row, left, at, size, color, weight); at += gap; } };
    if (draw) { words(s.name, left, at, 20, PALE, 600); type(20, 600); const nx = left + c.measureText(s.name).width + 12, label = stateOf(s); type(12.5, 600); const lw = c.measureText(label).width + 18; box(nx, at - 11, lw, 22, 11); const has = s.now && mine(s).state === 'yours'; if (has) { c.fillStyle = p.color; c.fill(); } else { c.strokeStyle = p.color; c.lineWidth = 1.5; c.stroke(); } words(label, nx + 9, at + 0.5, 12.5, has ? INK : PALE, 600); }
    at += v.tall ? 29 : 25; say(s.does, 15.5, PALE); at += 3; say(s.cost, 15, '#e3b9a0'); at += 5;
    const t = s.now ? mine(s) : null; if (t?.state === 'yours') say(s.how, 15, SOFT); else { if (t?.state !== 'known') say(`Learn: take apart ${list(s.study)}`, 14.5, t?.ok ? PALE : SOFT); say(`Make: ${list(s.build)}`, 14.5, t?.state === 'known' ? PALE : SOFT); }
    if (t?.act) {
      const make = t.act === 'make', lack = t.lacks.map(([q, n]) => (n > 1 ? `${n} more ${q}` : `1 more ${q}`)).join(', '), text = t.ok ? (make ? 'Make it' : 'Take them apart') + ` · ${t.hours} hours` : t.why === 'lacks' ? `Needs ${lack}` : t.why === 'late' ? 'Too late tonight' : ''; at += 6 * tight; const h = v.tall ? 44 : 38 * fit;
      if (draw) { box(left, at - 6, room, h, 12); if (t.ok) { c.fillStyle = p.color; c.fill(); spot(left, at - 8, room, h + 4, () => { if (make) g.make(s.id); else g.study(s.id); sheet = null; return 'did'; }); } else { c.strokeStyle = '#ffffff30'; c.lineWidth = 1.2; c.stroke(); } words(text, x + w / 2, at - 6 + h / 2, t.ok ? 16 : 14, t.ok ? INK : SOFT, 600, 'center'); } at += h + (v.tall ? 8 : 4);
    }
    for (const [label, all] of [['After', s.needs.map(step)], ['Opens', leadsTo(s.id)]]) {
      if (!all.length) continue; at += 8 * tight; const lab = 50; let cx = left + lab; if (draw) words(label, left, at + 13, 13.5, SOFT);
      for (const q of all) { type(14, 600); const cw = c.measureText(q.name).width + 22; if (cx + cw > left + room && cx > left + lab) { cx = left + lab; at += v.tall ? 40 : 37 * fit; } if (draw) { const col = PATHS.find(k => k.id === q.path).color; box(cx, at - 4, cw, 34, 17); c.strokeStyle = col; c.lineWidth = 1.5; const has = q.now && mine(q).state === 'yours'; if (has) { c.fillStyle = col; c.fill(); } else c.stroke(); words(q.name, cx + 11, at + 13.5, 14, has ? INK : PALE, 600); spot(cx - 3, at - 8, cw + 6, 42, () => { v.choose(q.id); return 'tap'; }); } cx += cw + 8; }
      at += v.tall ? 34 : 32 * fit;
    }
    return at + (v.tall ? 6 : 2) - y;
  }

  v.clock = 0;
  v.draw = (ctx, dt) => {
    c = ctx; v.clock += dt; spots = []; const s = v.chosen && step(v.chosen), W = v.W, H = v.H, tab = tabs();
    if (s && !sheet) { const w = v.tall ? W - 12 : sheetWide() - 6; sheet = { w, fit: 1, h: detail(s, 0, 0, w, false) }; while (sheet.h > H - tab - 62 && sheet.fit > 0.7) sheet.h = detail(s, 0, 0, w, false, sheet.fit -= 0.04); } if (cam.want) { cam.want = false; show(v.chosen); }
    // Gliding on after a flick, and easing towards a chosen step.
    if (touch) { if (dt > 0) { const k = 1 - Math.exp(-dt * 18); cam.vx += (-(touch.dx || 0) / dt - cam.vx) * k; cam.vy += (-(touch.dy || 0) / dt - cam.vy) * k; } touch.dx = touch.dy = 0; }
    else if (cam.tx != null) { const k = 1 - Math.exp(-dt * 11); cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; if (Math.abs(cam.tx - cam.x) + Math.abs(cam.ty - cam.y) < 0.3) { cam.x = cam.tx; cam.y = cam.ty; cam.tx = null; } }
    else { cam.x += cam.vx * dt; cam.y += cam.vy * dt; const k = Math.exp(-dt * 4.2); cam.vx *= k; cam.vy *= k; }
    const [mx, my] = most(); cam.x = clamp(cam.x, 0, mx); cam.y = clamp(cam.y, 0, my);
    // Deeper is later: the sea darkens towards the last steps.
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1c4a52'); g.addColorStop(0.45, '#0d272f'); g.addColorStop(1, '#050d11'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const a = area(), ox = cam.x, oy = cam.y - a.y0 - 8, chain = s ? before(s.id) : new Set(), next = new Set(s ? leadsTo(s.id).map(q => q.id) : []);
    c.save(); c.beginPath(); c.rect(0, a.y0, a.x1, H - a.y0 - tab); c.clip();
    for (const n of place.values()) for (const id of n.s.needs) { const m = place.get(id), lit = s && ((n.s.id === s.id || chain.has(n.s.id)) || id === s.id); if (!lit && m.p.id === n.p.id) link(m, n, ox, oy, `${n.p.color}${s ? '30' : '80'}`, 2); }
    if (s) for (const n of place.values()) for (const id of n.s.needs) { const m = place.get(id); if (n.s.id === s.id || chain.has(n.s.id)) link(m, n, ox, oy, '#ffffffd0', 2.5); else if (id === s.id) link(m, n, ox, oy, `${n.p.color}c0`, 2); }
    for (const n of place.values()) node(n, ox, oy, chain, next); c.restore();
    // The names of the paths stay in sight at the top, and in reach of a thumb at the bottom.
    for (const p of paths) { const x = p.x - cam.x; if (x > a.x1 || x + p.w < 0) continue; c.save(); c.beginPath(); c.rect(0, TOP, a.x1, HEAD); c.clip(); words(p.name, clamp(x + p.w / 2, Math.min(34, x + p.w - 30), Math.max(a.x1 - 34, x + 30)), TOP + 17, 16, p.color, 600, 'center'); c.restore(); }
    words('Tech tree', 16, 28, 20, PALE, 600); { let lx = 114; const key = (t, how) => { box(lx, 21, 15, 13, 4); c.strokeStyle = c.fillStyle = '#d5dfd9'; c.lineWidth = 1.5; if (how === 'full') c.fill(); else { c.setLineDash(how === 'dash' ? [2.5, 2.5] : []); c.stroke(); c.setLineDash([]); } words(t, lx + 20, 27.5, 12.5, SOFT); type(12.5); lx += 20 + c.measureText(t).width + 10; }; key('yours', 'full'); key('to learn', 'line'); key('planned', 'dash'); }
    c.strokeStyle = PALE; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(W - 37, 20); c.lineTo(W - 21, 36); c.moveTo(W - 21, 20); c.lineTo(W - 37, 36); c.stroke(); c.lineCap = 'butt'; spots.unshift({ x: W - 60, y: 0, w: 60, h: 56, act: () => 'close' });
    c.fillStyle = '#04090cee'; c.fillRect(0, H - tab, W, tab); const mid = (mx ? cam.x / mx : 0) * (wide - 60) + 30, tw = W / paths.length, near = paths.reduce((b, p) => (Math.abs(p.x + p.w / 2 - mid) < Math.abs(b.x + b.w / 2 - mid) ? p : b));
    const lit = s ? s.path : cam.tx == null ? near.id : null; paths.forEach((p, i) => { if (p.id === lit) { c.fillStyle = `${p.color}2e`; box(i * tw + 3, H - tab + 6, tw - 6, tab - 14, 10); c.fill(); } words(p.name, (i + 0.5) * tw, H - tab / 2 - 1, W < 500 ? 13.5 : 15, p.id === lit ? '#fff' : p.color, 600, 'center'); spots.unshift({ x: i * tw, y: H - tab, w: tw, h: tab, act: () => { v.go(p.id); return 'tap'; } }); });
    if (s) { const { w, h, fit } = sheet, x = v.tall ? 6 : W - w - 6, y = v.tall ? H - tab - h - 6 : Math.max(56, H - tab - h - 5), over = spots.length; c.fillStyle = '#0a1b21f8'; c.strokeStyle = '#ffffff30'; c.lineWidth = 1; box(x, y, w, h, 16); c.fill(); c.stroke(); detail(s, x, y, w, true, fit); const chips = spots.splice(over); spots.unshift(...chips, { x, y, w, h, act: () => null }); }
    else if (!v.moved) { const t = 'Drag to look around. Tap a step to read it.'; type(14.5); const w = c.measureText(t).width + 28; c.fillStyle = '#04090cd0'; box(W / 2 - w / 2, H - tab - 46, w, 34, 12); c.fill(); words(t, W / 2, H - tab - 28.5, 14.5, PALE, 500, 'center'); }
  };
  v.peek = () => ({ cam, place, spots, sheet, area: area(), wide, high });
  return v;
}
