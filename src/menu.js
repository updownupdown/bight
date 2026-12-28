// The title and pause menu, and the row at the top of the screen. It draws, and hands back what can be pressed.
import { logo } from './plain.js';

const SHAPES = [['auto', 'Auto'], ['up', 'Upright'], ['side', 'Sideways']];
/** The menu over the paused game. s: { old, day, sound, hands, shape, hints, seen, dev, version, why, ask, hold, last }. ask: whether it asks about a new sea, hold: how far that button is held, 0 to 1. */
export function drawMenu(u, c, s) {
  const { W, H, tall, safe } = u, out = []; u.shade(0.22); { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(8,12,20,.42)'); g.addColorStop(tall ? 0.36 : 0.3, 'rgba(8,12,20,.66)'); g.addColorStop(1, 'rgba(8,12,20,.90)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  const rowH = tall ? 50 : Math.min(45, (H - 74) / 7), w = tall ? Math.min(360, W - 36) : Math.min(420, W * 0.5), x = tall ? (W - w) / 2 : W - safe.right - w - 8, mid = tall ? W / 2 : (safe.left + x) / 2, big = tall ? 60 : 50, rows = 7, foot = tall ? safe.bottom + 34 : safe.bottom, bottom = H - foot - big, deep = rows * rowH, top = tall ? bottom - 14 - deep : Math.max(8, bottom - 8 - deep), put = b => { out.push(b); return b; };
  const ty = tall ? Math.max(safe.top + 60, (safe.top + top) / 2 - 26) : H * 0.36; logo(u, mid, ty, tall ? 220 : 200); if (s.old) u.text(`Day ${s.day}`, mid, ty + (tall ? 82 : 74), { size: 19, weight: 600, align: 'center' });
  const end = tall ? H - safe.bottom - 8 : H - safe.bottom - 4; u.text(s.version, mid, end, { size: 13, tone: 'faint', align: 'center' }); if (s.why) u.text('Plain version: this browser can\'t draw the full look.', mid, tall ? end - 18 : end - 20, { size: 12.5, tone: 'gold', align: 'center' });
  if (s.ask) return asks();
  u.panel(x, top, w, deep); const line = (i, icon, text, on = true) => { const y = top + i * rowH, m = y + rowH / 2; if (i) { c.fillStyle = '#ffffff12'; c.fillRect(x + 12, y, w - 24, 1); } u.icon(icon, x + 26, m, 23, on ? 'gold' : 'dim'); u.text(text, x + 50, m + 1, { size: 16.5, weight: 600 }); return m; };
  const flip = (i, id, icon, text, on) => { const m = line(i, icon, text, on); u.switch(x + w - 52, m, on); put({ id, x, y: m - rowH / 2, w, h: rowH }); return m; };
  flip(0, 'sound', s.sound ? 'sound' : 'mute', 'Sound', s.sound); flip(1, 'hands', 'take', 'Buttons on screen', s.hands);
  { const m = flip(2, 'hints', 'hint', 'Hints', s.hints); if (s.hints && s.seen) { const bw = 104, b = put({ id: 'rehint', x: x + w - 66 - bw, y: m - 16, w: bw, h: 32 }); out.unshift(out.pop()); u.button({ ...b, text: 'Show again', down: s.down === 'rehint' }); } }
  const pick = (n, icon, text, key, now, all) => { const m = line(n, icon, text), bw = Math.min(all.length * 71 + 1, w - 150), x0 = x + w - 12 - bw, q = bw / all.length; c.fillStyle = '#00000040'; c.beginPath(); c.roundRect(x0, m - 16, bw, 32, 7); c.fill(); all.forEach(([id, name], i) => { const on = now === id, b = put({ id: `${key}:${id}`, x: x0 + i * q, y: m - 20, w: q, h: 40 }); if (on) { c.fillStyle = '#f2c46d'; c.beginPath(); c.roundRect(b.x + 2, m - 14, q - 4, 28, 6); c.fill(); } u.text(name, b.x + q / 2, m + 1, { size: 13, weight: 600, align: 'center', tone: on ? 'dark' : 'ink' }); }); };
  pick(3, tall ? 'upright' : 'sideways', 'Screen', 'shape', s.shape, SHAPES); pick(4, 'frames', 'Frames a second', 'fps', s.fps, [[45, '45'], [60, '60']]);
  flip(5, 'dev', 'dev', 'Dev mode', s.dev);
  { const m = line(6, 'again', 'New sea', false); u.icon('next', x + w - 24, m, 18, 'dim'); if (s.old || s.last) put({ id: 'ask', x, y: m - rowH / 2, w, h: rowH }); else u.icon('check', x + w - 24, m, 0); }
  u.button({ ...put({ id: 'play', x, y: bottom, w, h: big }), text: s.old ? 'Resume' : 'Play', kind: 'main', down: s.down === 'play' }); return out;

  /** A new sea is a step away, and takes a long press. The voyage before it is kept, once. */
  function asks() {
    const deep = (tall ? 194 : 180) + (s.last ? 56 : 0), y0 = bottom - 12 - deep; u.panel(x, y0, w, deep); let y = y0 + 30; u.text('Start on a new sea?', x + 18, y, { size: 19, weight: 600 }); y += 34; y += u.text(s.old ? `Your voyage of ${s.day} ${s.day > 1 ? 'days' : 'day'} is put away. You can go back to it from here, until you start another.` : 'Another sea, laid out anew.', x + 18, y, { size: 15, tone: 'dim', wide: w - 36, lead: 1.35 }) + 10;
    const b = put({ id: 'again', x: x + 14, y, w: w - 28, h: 50, quick: true }); u.button({ ...b, text: 'Hold for a new sea', icon: 'again', down: s.hold > 0 }); if (s.hold > 0) { c.save(); c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 8); c.clip(); c.fillStyle = '#f0927c73'; c.fillRect(b.x, b.y, b.w * Math.min(1, s.hold), b.h); c.restore(); } y += 62;
    if (s.last) u.button({ ...put({ id: 'lastsea', x: x + 14, y, w: w - 28, h: 46 }), text: `Back to the voyage before, day ${s.last}`, kind: 'plain', down: s.down === 'lastsea' });
    u.button({ ...put({ id: 'unask', x, y: bottom, w, h: big }), text: 'Keep this voyage', kind: 'main', down: s.down === 'unask' }); return out;
  }
}
/** The row at the top while you play. s: { phase, above, why }. */
export function drawTop(u, c, s) {
  const y = u.safe.top, b = { id: 'menu', x: u.W - u.safe.right - 48, y, w: 48, h: 44 }, out = [b]; u.button({ ...b, icon: 'pause' });
  if (s.phase === 'sail') { const a = { id: 'over', x: u.safe.left, y, w: 48, h: 44 }; out.push(a); u.button({ ...a, icon: s.above ? 'deck' : 'map' }); }
  if (s.dev) { const x = u.safe.left + (s.phase === 'sail' ? 56 : 0); if (s.phase === 'deck') { const q = { id: 'devs', x, y, w: 88, h: 44 }; out.push(q); u.button({ ...q, text: 'Dev', icon: 'dev', down: s.down === 'devs' }); } else u.pill('Dev', s.phase === 'dive' ? u.safe.left : x, s.phase === 'dive' ? u.H - u.safe.bottom - 6 : y + 22, 'gold'); }
  if (s.why) u.text('Plain version', u.safe.left, u.H - 9, { size: 11, tone: 'gold' }); return out;
}
