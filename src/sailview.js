// What is on the glass at the helm: sail, anchor, going in, the hook. And the question before you sleep under sail. It draws and says what can be pressed.
import { castButton } from './castview.js';
import { ROUND, TONE } from './ui.js';
const WAY = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const wayOf = to => WAY[Math.round((((to % 360) + 360) % 360) / 45) % 8];

/** Two columns beside the wheel. Left: the sail and the anchor. Right: the hook, and above it what lies near enough to go to. o: { buttons, down, lift } */
export function drawSail(u, g, o) {
  const { W, H, safe } = u, s = g.sail, out = [], R = 38, r = 28, x = W - safe.right - R - 6, y = H - (o.lift || safe.bottom) - R - 26, lx = safe.left + r + 6, ly = y + R - r, gap = r * 2 + 30;
  const put = (id, px, py, q, a, live = !a.off && !a.idle) => { u.round({ x: px, y: py, r: q, ...a, down: o.down === id }); if (live) out.push({ id, x: px - q - 5, y: py - q - 5, w: q * 2 + 10, h: q * 2 + 26, quick: true }); };
  const p = g.inReach(), it = g.reach(); if (o.buttons && !g.place && g.casting) { if (!s.into) { put('cast', x, y, R, castButton(g, o.casting), true); if (s.haul?.held.length) u.badge(s.haul.held.length, x + R * 0.72, y - R * 0.72); } } else if (o.buttons && !g.place) put('hook', x, y, R, s.hook ? { kind: s.hook.it.kind, text: 'Hook', off: true } : it ? { kind: it.kind, text: 'Hook' } : { icon: 'hook', idle: true });
  put('sailset', lx, ly - gap, r, { icon: 'sail', text: s.up ? 'Lower' : 'Set sail', on: s.up });
  // The anchor always says how things stand, also when it can't hold.
  put('anchor', lx, ly, r, s.into ? { icon: 'anchor', text: 'Coming in', idle: true } : g.place ? { icon: 'anchor', text: 'Lift', on: true } : p ? { icon: 'anchor', text: 'Anchor', hot: true } : { icon: 'anchor', text: 'Too deep', off: true }, !s.into);
  if (p && !s.into) { const land = g.inReach('island'), gy = g.place || !o.buttons ? y + R - r : y - R - r - 34; put(land ? 'goland' : 'godive', x + R - r, gy, r, land ? { icon: 'ashore', text: 'Ashore', hot: true } : { icon: 'down', text: 'Dive', hot: true }); }
  return out;
}

/** Before you lie down with the sail up: where the raft would take you, and what to do about it. */
export function drawSleepAsk(u, g, { down } = {}) {
  const { W, H, safe } = u, c = u.ctx(), w = Math.min(348, W - 28), h = 276, x = (W - w) / 2, y = Math.max(safe.top + 8, Math.min(H - safe.bottom - h - 8, H * 0.52 - h / 2)), n = g.adrift(), out = []; u.shade(0.4); u.panel(x, y, w, h); u.icon('sail', x + 30, y + 32, 24, 'gold'); u.text('The sail is up', x + 52, y + 33, { size: 18, weight: 700 });
  const miles = Math.round(n.miles); u.text(miles > 1 ? `Asleep, you would sail on for about ${miles} miles to the ${wayOf(n.to)}. Nothing is lost, but nobody looks out.` : 'Asleep, you would sail on. Nothing is lost, but nobody looks out.', x + 20, y + 64, { size: 14.5, tone: 'dim', wide: w - 40, lead: 1.35 });
  [['restdown', 'Lower the sail and sleep', 'main', 44], ['reston', 'Sleep and sail on', 'plain', 40], ['restno', 'Not yet', 'plain', 34]].reduce((by, [id, text, kind, bh]) => { const b = { id, x: x + 14, y: by, w: w - 28, h: bh }; out.push(b); u.button({ ...b, text, kind, down: down === id }); return by + bh + 8; }, y + 132); return out;
}
