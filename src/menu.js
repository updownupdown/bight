// The title and pause menu, and the row at the top of the screen. It draws, and hands back what can be pressed.
import { logo } from './plain.js';
import { ICONS } from './ui.js';
ICONS.settings = ['M3 6.5L21 6.5', 'M3 12L21 12', 'M3 17.5L21 17.5', '!O15.5 6.5 2.6', '!O8 12 2.6', '!O14 17.5 2.6'];

const STICKS = [['fixed', 'Fixed'], ['free', 'Under thumb']];
const SHAPES = [['auto', 'Auto'], ['up', 'Upright'], ['side', 'Sideways']];
const NEWER = { looking: 'Looking…', loading: 'Loading…', ready: 'Update', newest: 'Newest', offline: 'No signal' };
/** The menu over the paused game: what matters in play, and settings on a page of their own.
 * s: { page: null | 'settings' | 'voyage', old, day, tally: [[icon, n, what]], sound, hands, stick, shape, fps, hints, seen, dev, version, newer, stay, why, hold, last, down }.
 * newer: what is known of a newer version. stay: it can't start again just now. hold: how far the button for a new sea is held, 0 to 1. */
export function drawMenu(u, c, s) {
  const { W, H, tall, safe } = u, out = []; u.shade(0.22); { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(8,12,20,.42)'); g.addColorStop(tall ? 0.36 : 0.3, 'rgba(8,12,20,.66)'); g.addColorStop(1, 'rgba(8,12,20,.90)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  const sets = s.page === 'settings', ready = s.newer === 'ready', any = s.old || s.last, rows = sets ? 8 : (s.tally ? 1 : 0) + (ready ? 1 : 0) + (any ? 1 : 0) + 1, rowH = sets ? (tall ? 50 : Math.min(45, (H - 24 - safe.bottom - 50) / rows)) : 54, w = tall ? Math.min(360, W - 36) : Math.min(420, W * 0.5), x = tall ? (W - w) / 2 : W - safe.right - w - 8, mid = tall ? W / 2 : (safe.left + x) / 2, big = tall ? 60 : 50, foot = tall ? safe.bottom + 34 : safe.bottom, bottom = H - foot - big, deep = rows * rowH, top = tall ? bottom - 14 - deep : Math.max(8, bottom - 8 - deep), put = b => { out.push(b); return b; };
  const ty = tall ? Math.max(safe.top + 60, (safe.top + Math.min(top, bottom - 330)) / 2 - 26) : H * 0.36; logo(u, mid, ty, tall ? 220 : 200); if (s.old) u.text(`Day ${s.day}`, mid, ty + (tall ? 82 : 74), { size: 19, weight: 600, align: 'center' });
  const end = tall ? H - safe.bottom - 8 : H - safe.bottom - 4; if (!sets) u.text(s.version, mid, end, { size: 13, tone: 'faint', align: 'center' }); if (s.why) u.text('Plain version: this browser can\'t draw the full look.', mid, tall ? end - 18 : end - 20, { size: 12.5, tone: 'gold', align: 'center' });
  if (s.page === 'voyage') return asks();
  u.panel(x, top, w, deep); let n = 0;
  const line = (icon, text, on = true) => { const y = top + n * rowH, m = y + rowH / 2; if (n++) { c.fillStyle = '#ffffff12'; c.fillRect(x + 12, y, w - 24, 1); } u.icon(icon, x + 26, m, 23, on ? 'gold' : 'dim'); u.text(text, x + 50, m + 1, { size: 16.5, weight: 600 }); return m; }, all = (id, m) => put({ id, x, y: m - rowH / 2, w, h: rowH });
  const flip = (id, icon, text, on) => { const m = line(icon, text, on); u.switch(x + w - 52, m, on); all(id, m); return m; }, open = (id, icon, text) => { const m = line(icon, text); u.icon('next', x + w - 24, m, 18, 'dim'); all(id, m); };
  const newer = (icon, text) => { const m = line(icon, text), bw = 104, go = !['looking', 'loading'].includes(s.newer), b = { id: 'update', x: x + w - 12 - bw, y: m - 18, w: bw, h: 36 }; u.button({ ...b, text: NEWER[s.newer] || 'Update', kind: ready && !s.stay ? 'main' : 'plain', off: !go || (ready && s.stay), down: s.down === 'update' }); if (go && !(ready && s.stay)) put(b); };
  if (!sets) {
    if (s.tally) { n = 1; const m = top + rowH / 2, q = w / s.tally.length; s.tally.forEach(([icon, k, what], i) => { const t = String(k), tw = u.wide(t, 18, 700), ww = u.wide(what, 13, 500), x0 = x + q * (i + 0.5) - (24 + 6 + tw + 5 + ww) / 2; u.icon(icon, x0 + 11, m, 21, 'dim'); u.text(t, x0 + 30, m + 1, { size: 18, weight: 700 }); u.text(what, x0 + 35 + tw, m + 2, { size: 13, tone: 'dim' }); }); }
    if (ready) newer('ready', s.stay ? 'New version, once you are back up' : 'New version'); if (any) open('ask', 'again', 'New sea'); open('settings', 'settings', 'Settings');
    u.button({ ...put({ id: 'play', x, y: bottom, w, h: big }), text: s.old ? 'Resume' : 'Play', kind: 'main', down: s.down === 'play' }); return out;
  }
  const pick = (icon, text, key, now, list, each = 71) => { const m = line(icon, text), bw = Math.min(list.length * each + 1, w - 150), x0 = x + w - 12 - bw, q = bw / list.length; c.fillStyle = '#00000040'; c.beginPath(); c.roundRect(x0, m - 16, bw, 32, 7); c.fill(); list.forEach(([id, name], i) => { const on = now === id, b = put({ id: `${key}:${id}`, x: x0 + i * q, y: m - 20, w: q, h: 40 }); if (on) { c.fillStyle = '#f2c46d'; c.beginPath(); c.roundRect(b.x + 2, m - 14, q - 4, 28, 6); c.fill(); } u.text(name, b.x + q / 2, m + 1, { size: 13, weight: 600, align: 'center', tone: on ? 'dark' : 'ink' }); }); };
  flip('sound', s.sound ? 'sound' : 'mute', 'Sound', s.sound);
  { const m = flip('hints', 'hint', 'Hints', s.hints); if (s.hints && s.seen) { const bw = 104, b = put({ id: 'rehint', x: x + w - 66 - bw, y: m - 16, w: bw, h: 32 }); out.unshift(out.pop()); u.button({ ...b, text: 'Show again', down: s.down === 'rehint' }); } }
  flip('hands', 'take', 'Buttons on screen', s.hands); pick('move', 'Stick', 'stick', s.stick, STICKS, 90);
  pick(tall ? 'upright' : 'sideways', 'Screen', 'shape', s.shape, SHAPES); pick('frames', 'Frames a second', 'fps', s.fps, [[45, '45'], [60, '60']]); flip('dev', 'dev', 'Dev mode', s.dev); newer('again', `Version ${s.version}`);
  u.button({ ...put({ id: 'unset', x, y: bottom, w, h: big }), text: 'Back', kind: 'plain', down: s.down === 'unset' }); return out;

  /** A new sea is a step away, and takes a long press. The voyage before it is kept, once. */
  function asks() {
    const deep = (tall ? 194 : 180) + (s.last ? 56 : 0), y0 = bottom - 12 - deep; u.panel(x, y0, w, deep); let y = y0 + 30; u.text('Start on a new sea?', x + 18, y, { size: 19, weight: 600 }); y += 34; y += u.text(s.old ? `Your voyage of ${s.day} ${s.day > 1 ? 'days' : 'day'} is put away. You can go back to it from here, until you start another.` : 'Another sea, laid out anew.', x + 18, y, { size: 15, tone: 'dim', wide: w - 36, lead: 1.35 }) + 10;
    const b = put({ id: 'again', x: x + 14, y, w: w - 28, h: 50, quick: true }); u.button({ ...b, text: 'Hold for a new sea', icon: 'again', down: s.hold > 0 }); if (s.hold > 0) { c.save(); c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 8); c.clip(); c.fillStyle = '#f0927c73'; c.fillRect(b.x, b.y, b.w * Math.min(1, s.hold), b.h); c.restore(); } y += 62;
    if (s.last) u.button({ ...put({ id: 'lastsea', x: x + 14, y, w: w - 28, h: 46 }), text: `Back to the voyage before, day ${s.last}`, kind: 'plain', down: s.down === 'lastsea' });
    u.button({ ...put({ id: 'unask', x, y: bottom, w, h: big }), text: 'Keep this voyage', kind: 'main', down: s.down === 'unask' }); return out;
  }
}
/** Under the top bar while you play: the way to the map and back under sail, and Dev mode's button. s: { phase, above, chart, why }. chart: the map was opened from the deck, and closes to it. */
export function drawTop(u, c, s) {
  const y = u.top, out = [];
  let left = u.safe.left; if (s.phase === 'sail') { const b = { id: 'leave', x: left, y, w: 92, h: 44 }; out.push(b); u.button({ ...b, text: 'Raft', icon: 'back', down: s.down === 'leave' }); left += 100; if (!s.chart) { const a = { id: 'over', x: left, y, w: 48, h: 44 }; out.push(a); u.button({ ...a, icon: s.above ? 'deck' : 'map', down: s.down === 'over' }); left += 56; } }
  if (s.dev) { const x = left; if (s.phase === 'deck') { const q = { id: 'devs', x, y, w: 88, h: 44 }; out.push(q); u.button({ ...q, text: 'Dev', icon: 'dev', down: s.down === 'devs' }); } else u.pill('Dev', s.phase === 'dive' ? u.safe.left : x, s.phase === 'dive' ? u.H - u.safe.bottom - 6 : y + 22, 'gold'); }
  if (s.why) u.text('Plain version', u.safe.left, u.H - 9, { size: 11, tone: 'gold' }); return out;
}
