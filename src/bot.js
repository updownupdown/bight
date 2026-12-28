// A diver that plays by itself, to test the numbers: it swims to the best thing it
// can reach and turns for home when its breath is down to a margin it is happy with.
import { THINGS, hasRoom } from './things.js';
import { HALF } from './site.js';
const WORTH = { barrel: 6, float: 3, copper: 5, iron: 4, timber: 2, mussels: 3, fish: 2, pewter: 7, bone: 4, skin: 8, chest: 9, cloth: 3, cord: 3, clay: 2, sand: 1.5, rock: 1.5, plastic: 1 };

/** Swimming distance from every spot to one place, on a half-metre grid. */
export function routes(site, gx, gy, body = 0.5) {
  const C = 0.5, W = Math.round(HALF * 2 / C), H = Math.ceil((site.deep * 1.5 + 8) / C), far = new Int32Array(W * H).fill(-1), at = (x, y) => Math.floor((x + HALF) / C) + W * Math.floor(y / C);
  const open = i => { const x = (i % W + 0.5) * C - HALF, y = (Math.floor(i / W) + 0.5) * C; if (y > site.ground(x) - body + 0.2) return false; return !site.slabs.some(s => x > s.x - body && x < s.x + s.w + body && y > s.y - body && y < s.y + s.h + body); };
  let edge = []; const g = at(gx, gy); for (let r = 0; r < 4 && !edge.length; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const i = g + a + b * W; if (i >= 0 && i < far.length && open(i) && far[i] < 0) { far[i] = 0; edge.push(i); } }
  for (let n = 1; edge.length; n++) { const next = []; for (const i of edge) for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < far.length && Math.abs(j % W - i % W) < 2 && far[j] < 0 && open(j)) { far[j] = n; next.push(j); } edge = next; }
  const near = (x, y) => { const i = at(x, Math.max(0.1, y)); let b = -1, bv = 1e9; for (let r = 0; r < 4 && b < 0; r++) for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { const j = i + a + c * W; if (far[j] >= 0 && far[j] < bv) { bv = far[j]; b = j; } } return b; };
  return {
    steps: (x, y) => { const i = near(x, y); return i < 0 ? Infinity : far[i] * C; },
    /** A point a little further along the way. */
    next(x, y, ahead = 3) { let i = near(x, y); if (i < 0) return [gx, gy]; for (let k = 0; k < ahead && far[i] > 0; k++) { let b = i; for (const j of [i - W - 1, i - W + 1, i + W - 1, i + W + 1, i - 1, i + 1, i - W, i + W]) if (far[j] >= 0 && far[j] < far[b]) b = j; i = b; } return [(i % W + 0.5) * C - HALF, (Math.floor(i / W) + 0.5) * C]; },
  };
}

/** nerve: spare breath it keeps, in seconds. greed: how much pull it accepts before leaving. */
export function makeBot(d, { nerve = 5, greed = 3, most = 8, want = null, wish = null } = {}) {
  let goal = null, way = null, stuck = 0, home = false, wiggle = 0; const tried = new Set(), up = routes(d.site, 0, 0.6), known = new Map(), bell = d.bell && routes(d.site, d.bell.x, d.bell.y); let sip = false;
  const value = it => (WORTH[it.kind] || 1) * (want === 'food' && THINGS[it.kind].food ? 4 : 1) * (wish?.(it.kind) || 1);
  const to = it => { if (!known.has(it.id) || it.kind === 'fish' || it.loose) known.set(it.id, routes(d.site, it.x, it.y)); return known.get(it.id); };
  return ask => {
    ask.act = ask.hold = false; const stone = !!d.stone; stuck = Math.hypot(d.vx, d.vy) < 0.25 ? stuck + 1 : 0;
    if (goal && !home && (stuck > 100 || !(d.site.things.includes(goal) || d.site.fish.includes(goal)))) { if (stuck > 100) tried.add(goal.id); goal = null; stuck = 0; }
    if (goal && !home && stuck > 12 && d.near && d.near !== goal && d.near.kind !== 'chest' && hasRoom(d.held, d.near.kind, d.room)) goal = d.near;   // two things in one corner: whichever is in the way
    // A hunter that comes close gets the spear: arm back, and let go. What is on the line is pulled in while it rests.
    const S = d.sp; if (S) { const h = d.site.hunters.find(q => (q.mood >= 0.5 || q.warn > 0) && !q.full && Math.hypot(q.x - d.x, q.y - d.y) < 4.5), busy = S.stage === 'aim' || S.stage === 'fight'; ask.spear = { down: S.stage === 'fight' ? !(S.fight.run > 0) : S.stage === 'aim' ? S.k < 1 : !!h }; if (busy || h) { ask.x = ask.y = 0; ask.tap = false; return ask; } }
    // The barrel under the raft is nearer than the sky: breathe there and go on, while it lasts and the cord has room.
    const airy = bell && d.bell.air > 12, over = airy ? bell.steps(d.x, d.y) / 1.9 : 0; if (airy && !home && !stone && d.y > 6 && d.air - over < nerve + 9) sip = true; if (sip && (!(d.bell.air > 0) || d.air > d.breath * 0.95)) sip = false;
    if (sip) { const [bx, by] = bell.next(d.x, d.y, 4), dx = bx - d.x, dy = by - d.y, q = Math.hypot(dx, dy) || 1, k = d.inBell ? 0.15 : 1; ask.x = dx / q * k; ask.y = dy / q * k; ask.tap = false; if (!d.inBell && d.air - over < 0.5 && d.held.length > 0) d.letGo(); goal = null; return ask; }
    const back = airy ? Math.min(up.steps(d.x, d.y) / 1.9 - d.y / 2, 0) : up.steps(d.x, d.y) / 1.9 - d.y / 2; if ((!airy && d.slack - Math.max(0, back) * 0.5 < nerve) || d.pull() - (stone ? THINGS.stone.wet : 0) > greed || d.held.length >= most || !hasRoom(d.held, 'none', d.room)) home = true;
    if (!home && !goal) {
      let best = 0; for (const it of [...d.site.things, ...d.site.fish]) {
        if (it.kind === 'chest' && !d.bar) continue; if (tried.has(it.id) || it.fresh > 0 || it.y < 1.5) continue; const crow = Math.hypot(it.x - d.x, it.y - d.y); if (crow > 30) continue; const v0 = value(it) / (4 + crow * 0.7); if (v0 < best) continue;
        const far = to(it).steps(d.x, d.y); if (far / 2 + (airy ? bell.steps(it.x, it.y) / 1.9 : it.y / 2) + 2 > d.air - nerve) continue; const v = value(it) / (4 + far); if (v > best) { best = v; goal = it; }
      }
      if (goal) way = to(goal); else home = true;
    }
    const [gx, gy] = home ? up.next(d.x, d.y, 4) : way.next(d.x, d.y), close = !home && d.near === goal, dx = (close ? goal.x : gx) - d.x, dy = (close ? goal.y : gy) - d.y, q = Math.hypot(dx, dy) || 1, go = goal && !home && goal.kind === 'fish' && Math.hypot(goal.x - d.x, goal.y - d.y) < 7 ? 0.5 : 1;
    ask.x = dx / q * go; ask.y = dy / q * go; if (home && d.y < 1.2) ask.y = -0.3;
    if (stuck > 25 && !d.work) { const a = wiggle += 0.03; ask.x = Math.cos(a); ask.y = Math.sin(a * 1.7); }
    ask.tap = false;
    if (stone && !home && !close) ask.tap = goal.y - d.y < 3.5;
    else if (close) { ask.x *= 0.3; ask.y *= 0.3; ask.hold = true; ask.tap = false; }
    if (home && d.slack < 0.5 && d.held.length > 0 && !((d.t * 60 | 0) % 24)) d.letGo();   // better light than drowned
    return ask;
  };
}
export const worth = list => list.reduce((s, it) => s + (WORTH[it.kind] || 0), 0);
