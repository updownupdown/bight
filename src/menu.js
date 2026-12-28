// The title and pause menu, and the row at the top of the screen. It draws, and hands back what can be pressed.
import { SHOW_TREE } from './tech.js';

/** The name, over a line of water. */
function name(u, c, x, y, size) {
  u.text('Bight', x, y, { size, weight: 700, align: 'center' }); const w = u.wide('Bight', size, 700) * 0.62; c.strokeStyle = '#f2c46d'; c.lineWidth = Math.max(2, size * 0.045); c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i <= 40; i++) { const q = i / 40, px = x - w + 2 * w * q, py = y + size * 0.62 + Math.sin(q * 6.2832 * 2.5) * size * 0.05 * Math.sin(q * 3.1416); if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
}
/** The menu over the paused game. s: { old, day, deck, quiet, hands, shape, why }. */
export function drawMenu(u, c, s) {
  const { W, H, tall, safe } = u, out = []; u.shade(0.22); { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(8,12,20,.30)'); g.addColorStop(tall ? 0.42 : 0.3, 'rgba(8,12,20,.62)'); g.addColorStop(1, 'rgba(8,12,20,.90)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  const w = tall ? Math.min(340, W - 48) : Math.min(400, W * 0.46), x = tall ? (W - w) / 2 : W - safe.right - w - 14, mid = tall ? W / 2 : (safe.left + x) / 2, tiles = [['sound', s.quiet ? 'mute' : 'sound', 'Sound', s.quiet ? 'Off' : 'On', !s.quiet], ['hands', 'take', 'Buttons', s.hands ? 'Shown' : 'Touch only', !!s.hands], ['shape', tall ? 'upright' : 'sideways', 'Screen', tall ? 'Upright' : 'Sideways', true]]; if (SHOW_TREE && s.deck) tiles.push(['tree', 'tree', 'Tech tree', '', true]);
  const rows = Math.ceil(tiles.length / 2), th = tall ? 64 : 58, deep = 60 + 14 + rows * (th + 10) + (s.old ? 46 : 0), top = tall ? Math.max(H * 0.44, safe.top + 230) : Math.max(safe.top, (H - deep) / 2 - 6), ty = tall ? Math.max(safe.top + 74, H * 0.2) : H * 0.36;
  name(u, c, mid, ty, tall ? 66 : 60); const say = tall ? ty + 86 : ty + 78; if (s.old) u.text(`Day ${s.day}`, mid, say, { size: 20, weight: 600, align: 'center' }); else ['Read the sky, sail, dive, build.', 'Work through the evening.'].forEach((l, i) => u.text(l, mid, say + i * 23, { size: 16, align: 'center' }));
  const put = (b, draw) => { out.push(b); draw(b); }; put({ id: 'play', x, y: top, w, h: 60 }, b => u.button({ ...b, text: s.old ? 'Go on' : 'Play', kind: 'main' }));
  tiles.forEach(([id, icon, text, state, on], i) => put({ id, x: x + (i % 2) * ((w + 10) / 2), y: top + 74 + Math.floor(i / 2) * (th + 10), w: (w - 10) / 2, h: th }, b => u.tile({ ...b, icon, text, state, on })));
  if (s.old) put({ id: 'again', x: x + w / 2 - 95, y: top + 74 + rows * (th + 10) - 2, w: 190, h: 44 }, b => u.button({ ...b, text: 'Start a new sea', icon: 'again', kind: 'quiet' }));
  const foot = H - safe.bottom - 10; u.text(s.shape ? 'The screen stays as you set it.' : 'Turn the phone and the picture turns too.', mid, foot, { size: 13, tone: 'dim', align: 'center' }); u.text('An early test', mid, tall ? foot - 22 : foot - 20, { size: 13, tone: 'faint', align: 'center' }); if (s.why) u.text('Plain version: this browser can\'t draw the full look.', mid, foot - 44, { size: 13, tone: 'gold', align: 'center' });
  return out;
}
/** The row at the top while you play. s: { phase, above, why }. */
export function drawTop(u, c, s) {
  const y = u.safe.top, b = { id: 'menu', x: u.W - u.safe.right - 48, y, w: 48, h: 44 }, out = [b]; u.button({ ...b, icon: 'pause' });
  if (s.phase === 'sail') { const text = s.above ? 'From the deck' : 'From above', w = 60 + u.wide(text, 16, 600), a = { id: 'over', x: u.safe.left, y, w, h: 44 }; out.push(a); u.button({ ...a, text, icon: s.above ? 'deck' : 'map' }); }
  if (s.why) u.text('Plain version', u.safe.left, u.H - 9, { size: 11, tone: 'gold' }); return out;
}
