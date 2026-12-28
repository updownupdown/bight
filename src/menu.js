// The title and pause menu, and the row at the top of the screen. It draws, and hands back what can be pressed.
import { SHOW_TREE } from './tech.js';

/** The menu over the paused game. s: { old, day, deck, quiet, hands, shape, why }. */
export function drawMenu(u, c, s) {
  const { W, H, tall } = u, out = [], mid = W / 2; u.shade(0.8);
  const y0 = Math.max(u.safe.top + 40, H * (tall ? 0.17 : 0.13)); u.text('Bight', mid, y0, { size: 42, weight: 600, align: 'center' }); u.text('An early test', mid, y0 + 36, { tone: 'dim', align: 'center' });
  const lines = s.old ? [`Day ${s.day}`] : ['Read the sky, sail, dive, build.', 'Work through the evening.']; lines.forEach((l, i) => u.text(l, mid, y0 + 70 + i * 23, { size: 16, align: 'center' }));
  const list = [['play', s.old ? 'Go on' : 'Play'], ['shape', tall ? 'Turn it sideways' : 'Turn it upright'], ['sound', s.quiet ? 'Sound is off' : 'Sound is on'], ['hands', s.hands ? 'Buttons are shown' : 'Touch only, no buttons']]; if (SHOW_TREE && s.deck) list.push(['tree', 'Tech tree']); if (s.old) list.push(['again', 'Start a new sea']);
  const w = tall ? Math.min(300, W - 60) : Math.min(170, (W - 40) / list.length - 10), n = list.length;
  list.forEach(([id, text], i) => { const b = tall ? { id, x: mid - w / 2, y: Math.min(H * 0.46, H - 64 - n * 64) + i * 64, w, h: 54 } : { id, x: mid - (n * (w + 10) - 10) / 2 + i * (w + 10), y: H * 0.6, w, h: 52 }; out.push(b); u.button({ ...b, text, kind: i ? 'plain' : 'main' }); });
  if (s.why) u.text('Plain version: this browser can\'t draw the full look.', mid, H - u.safe.bottom - 34, { size: 13, tone: 'gold', align: 'center' }); u.text(s.shape ? 'The shape stays as you set it.' : 'Turning the phone turns the picture too.', mid, H - u.safe.bottom - 12, { size: 13, tone: 'dim', align: 'center' });
  return out;
}
/** The row at the top while you play. s: { phase, above, why }. */
export function drawTop(u, c, s) {
  const y = u.safe.top, b = { id: 'menu', x: u.W - u.safe.right - 48, y, w: 48, h: 44 }, out = [b]; u.button({ ...b, icon: 'pause' });
  if (s.phase === 'sail') { const text = s.above ? 'From the deck' : 'From above', w = 60 + u.wide(text, 16, 600), a = { id: 'over', x: u.safe.left, y, w, h: 44 }; out.push(a); u.button({ ...a, text, icon: s.above ? 'deck' : 'map' }); }
  if (s.why) u.text('Plain version', u.safe.left, u.H - 9, { size: 11, tone: 'gold' }); return out;
}
