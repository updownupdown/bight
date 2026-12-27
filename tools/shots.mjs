// Plays a dive by touch and takes pictures: node tools/shots.mjs out 412 915 [sea]
import { phone } from './phone.mjs';
import { makeBot } from '../src/bot.js';
const [out = 'shots', w = 412, h = 915, sea = 1] = process.argv.slice(2), W = +w, H = +h, p = await phone(W, H, `still&sea=${sea}`), shot = n => p.shot(`${out}/${n}.png`);
const press = id => { const b = p.s.buttons.find(q => q.id === id); p.tap(b.x + b.w / 2, b.y + b.h / 2); }, at = (x, y) => { const { view: v } = p.s; return [(x - v.cam.x) * v.px + W / 2, (y - v.cam.y) * v.px + H * v.anchor]; };
const mark = id => p.tap(...at(...(m => [m.x, m.y])(p.s.view.marks(p.s.g).find(m => m.id === id))));
/** Swims by moving a real thumb the way the bot wants to go. */
function dive(o, tag) {
  mark('dive'); const d = p.s.g.dive, bot = makeBot(d, o), a = { x: 0, y: 0 }, bx = W * 0.3, by = H * 0.82; let hand = false, n = 0, next = 1.2; p.down(1, bx, by); let cool = 0;
  p.run(80, t => { if (p.s.g.phase !== 'dive') return false; bot(a); p.move(1, bx + a.x * 50, by + a.y * 50); cool -= 1 / 60; if (hand && !a.act) { p.up(2, W * 0.75, by); hand = false; cool = 0.3; } else if (!hand && (a.act || (a.tap && cool <= 0))) { p.down(2, W * 0.75, by); hand = true; } if (t > next) { shot(`${tag}-${String(n++).padStart(2, '0')}`); next += 3.5; } });
  if (hand) p.up(2, W * 0.75, by); p.up(1, bx, by); p.run(1.2); shot(`${tag}-deck`); return d;
}
shot('0-title'); press('play'); p.run(0.6); shot('1-start');
const d = dive({ nerve: 5, greed: 3.5 }, '2-dive'); console.log(d.done, d.t.toFixed(0), 's', p.s.g.haul.map(i => i.kind).join(', '));
let i = 0; while (p.s.g.haul.length && i < 6) { const { g, view } = p.s, it = g.haul[0], [hx, hy] = at(...view.haulAt(0, g.haul.length)), under = ['barrel', 'float'].includes(it.kind), gx = it.kind === 'timber' ? g.raft.width / 2 + 0.6 : [-1, 1.4, 0.4, -1.8][i % 4]; p.down(3, hx, hy); p.run(0.4); let to = at(gx, under ? 1.3 : it.kind === 'timber' ? -0.3 : -1.2); p.move(3, to[0], to[1] + 62); p.run(0.3); to = at(gx, under ? 1.3 : it.kind === 'timber' ? -0.3 : -1.2); p.move(3, to[0], to[1] + 62); p.run(0.1); shot(`3-stow-${i}`); p.up(3, to[0], to[1] + 62); p.run(0.8); i++; }
shot('4-stowed'); const r = p.s.g.raft; console.log('deck', r.deck.map(a => a.kind), 'under', r.under.map(a => a.kind), 'width', r.width, 'haul left', p.s.g.haul.length, 'tilt', r.tilt.toFixed(3));
mark('sail'); p.run(5); shot('5-sail'); p.run(12); shot('6-next'); console.log('crossings', p.s.g.n, 'phase', p.s.g.phase);
