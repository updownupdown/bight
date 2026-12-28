// The raft on its way: the helm, the sail, the anchor, what comes near, and what drifts by. The rules only.
//
// The raft is either held by its anchor (g.place says where) or loose. Loose, it moves whenever time goes by, whatever you are doing:
// steering, walking about, fishing or asleep. It stands still only while the game does.
// g.sail is there while the raft is loose, and whenever you stand at the helm: { x, y, heading, want, trim, up, speed, pull, into, drift, ... }.
//   up:   whether the sail is set. Down, the raft drifts, and at the helm you can still work it along with the oar, slowly.
//   into: the place you are coming in to, and what you want there. The last stretch goes by itself.
import { clamp, ramp } from './util.js';
import { thing } from './site.js';
import { hangCast } from './cast.js';
import { HOURS, NEAR, REACH, SHORE, adrift, sail as sailOn } from './sea.js';

const DRIFT = [11, 18];   // how long between things adrift: at a fair speed, about as many seconds
const IN = 1.5, MARK = 4, DOZE = 0.75;   // miles a second while coming in; miles between the marks of your track; how well the raft goes with nobody at the helm
const STOP = kind => (kind === 'island' ? SHORE + 0.04 : NEAR * 0.7);   // how close the raft lies in the end
export const hookReach = raft => raft.width / 2 + 4.4;   // metres from the middle of the raft

/** Gives a voyage its passage. own(step), say(type, more), dice(): the voyage's own luck, here(): looks where the anchor would hold and sets g.place and g.site. */
export function hangPassage(g, { own, say, dice, here }) {
  const spot = { x: { get: () => g.x, set: v => { g.x = v; }, enumerable: true }, y: { get: () => g.y, set: v => { g.y = v; }, enumerable: true } };
  const ensure = () => (g.sail ||= Object.defineProperties({ heading: g.look, want: g.look, trim: g.trim ?? 0, speed: 0, t: 0, gone: 0, lean: 0, pull: null, drift: [], next: 6, hook: null, from: null, near: null, up: false, into: null }, spot));
  g.loosen = ensure;
  /** Whether the raft is held, and whether it is under sail. */
  Object.defineProperty(g, 'loose', { get: () => !g.place && g.phase !== 'dive' && g.phase !== 'ashore' }); Object.defineProperty(g, 'under', { get: () => !!(g.sail?.up && !g.place) });
  g.canSail = () => g.phase === 'deck' && !g.asleep;
  /** To the wheel, with the anchor as it is. */
  g.helm = () => { if (!g.canSail()) return false; const s = ensure(); if (s.up) g.look = s.heading; else s.heading = s.want = g.look; g.phase = 'sail'; return true; };
  /** Away from the wheel. Lashed, it keeps its course, and the raft goes on. */
  g.leave = () => { if (g.phase !== 'sail') return false; const s = g.sail; g.look = s.heading; g.trim = s.trim; g.phase = 'deck'; if (g.place) { g.bringIn(); g.sail = null; } say('left'); return true; };
  /** Lifts the anchor. The raft lies loose. */
  g.weigh = () => { if (!g.place) return false; const s = ensure(); s.from = g.place.key; s.near = null; s.speed = 0; s.gone = 0; g.place = g.site = null; return true; };
  g.hoist = () => { if (!['deck', 'sail'].includes(g.phase) || g.asleep) return false; g.weigh(); const s = ensure(); if (s.up) return false; s.up = true; s.t = 0; s.into = null; say('sailing'); return true; };
  g.furl = () => { if (!g.sail?.up) return false; g.sail.up = false; say('furled'); return true; };
  /** Off you go: to the wheel, anchor up, sail set. */
  g.startSail = () => { if (!g.helm()) return false; g.hoist(); return true; };

  /** The nearest place the raft could come in to from here, or null. kind: only of that sort. */
  g.inReach = (kind = null) => { const far = p => Math.hypot(p.x - g.x, p.y - g.y), ok = p => p && (!kind || p.kind === kind) && far(p) < REACH[p.kind]; return ok(g.place) ? g.place : g.sea.near(g.x, g.y, REACH.island).find(ok) || null; };
  hangCast(g, { say, dice });
  const dock = () => { g.bringIn(); const s = g.sail; if (s) { g.x = s.x; g.y = s.y; g.look = s.heading ?? g.look; g.trim = s.trim ?? g.trim; } g.phase = 'deck'; g.sail = null; g.track.push([g.x, g.y]); return here(); };
  /** Comes in to the nearest place and drops anchor. act: what you want there, which is told with the news. Says whether there is anything to come in to. */
  g.comeIn = (act = null, why) => {
    if (!['deck', 'sail'].includes(g.phase) || g.asleep) return false; if (g.phase === 'sail') { const { x, y } = g.sail; g.x = x; g.y = y; } const p = g.inReach(act === 'land' ? 'island' : null);
    if (!p) { say('deep', { act }); return false; } if (g.place && g.place !== p) g.weigh(); const s = ensure(); if (Math.hypot(p.x - g.x, p.y - g.y) <= Math.max(NEAR, STOP(p.kind))) { say('anchored', { why, act, place: dock() }); return true; } s.into = { place: p, act, why }; s.up = false; return true;
  };
  g.anchor = why => (g.phase === 'sail' ? g.comeIn(null, why) : undefined);
  const comingIn = dt => {
    const s = g.sail, { place: p, act, why } = s.into, ox = p.x - s.x, oy = p.y - s.y, far = Math.hypot(ox, oy) || 1e-6, stop = STOP(p.kind), go = Math.min(far - stop, IN * dt);
    if (go > 0) { s.x += ox / far * go; s.y += oy / far * go; const to = Math.atan2(ox, oy) * 180 / Math.PI, by = ((to - s.heading + 540) % 360) - 180; s.heading = s.want = (s.heading + clamp(by, -160 * dt, 160 * dt) + 360) % 360; s.speed = 1.4; g.x = s.x; g.y = s.y; g.look = s.heading; } if (far - stop > 0.02) return; s.into = null; say('anchored', { why, act, place: dock() });
  };

  /** So many hours go by, and the raft goes where the wind and your hand take it. */
  g.drive = hours => {
    if (!g.loose || !(hours > 0)) return; const s = ensure(), r = g.raft, helm = g.phase === 'sail'; if (s.into) return;
    for (let left = hours; left > 1e-9 && !g.place;) {
      const h = Math.min(left, 0.05), was = s.gone || 0; left -= h; s.trim ??= 0; s.want ??= s.heading; s.speed ||= 0;
      sailOn(s, g.wind(), h / HOURS, { up: s.up, row: helm, leeboard: own('leeboard'), load: r.heavy() * (own('lashings') && !r.iso ? 0.6 : 1), slow: (g.asleep ? DOZE : s.near && helm ? 0.6 : 1) * (own('sail2') ? 1.3 : 1) * (r.iso ? r.drag() : 1 - 0.022 * (r.width - 5.8)), stiff: own('outrigger') ? 0.6 : 1 });
      const p = g.sea.near(s.x, s.y, SHORE + 0.3).find(q => q.kind === 'island'); if (p) { const ox = s.x - p.x, oy = s.y - p.y, q = Math.hypot(ox, oy) || 1e-6; if (q < SHORE) { s.x = p.x + ox / q * SHORE; s.y = p.y + oy / q * SHORE; s.speed *= 0.96; } }   // the shore turns you aside
      g.x = s.x; g.y = s.y; if (helm) g.look = s.heading; if (Math.floor(s.gone / MARK) !== Math.floor(was / MARK)) g.track.push([g.x, g.y]);
      // Asleep, whoever drifts onto a beach is held by it.
      if (g.asleep && p && Math.hypot(s.x - p.x, s.y - p.y) < SHORE + 0.05 && p.key !== s.from) { s.up = false; g.bringIn(); g.sail = null; g.track.push([g.x, g.y]); here(); g.asleep.beached = g.place; }
    }
  };

  /** What goes on round a loose raft while you are awake: what comes near, squalls, and things adrift. */
  g.passage = (dt, ask) => {
    const s = g.sail, r = g.raft, helm = g.phase === 'sail'; if (!s) return; s.t = (s.t || 0) + dt; if (!s.up && !helm && !s.into) s.speed *= Math.exp(-dt * 1.5); s.drift ||= []; s.next ??= 6; if (helm) { if (ask.trim != null) s.trim = clamp(ask.trim, -1, 1); if (ask.want != null) s.want = ask.want; }
    if (s.into) { comingIn(dt); if (!g.sail) return; } else if (!g.place) {
      const p = g.inReach(); if (s.from && !(p && p.key === s.from)) s.from = null; const fresh = p && p.key !== s.from; if (fresh && s.near !== p.key) { s.near = p.key; say('near', { place: p }); } if (!fresh) s.near = null;
      const wet = g.squall(); if (wet > 0 && !s.wet) { s.wet = true; say('squall'); if (r.iso) g.pour(2); else if (own('rain')) { for (let i = 0; i < 2; i++) r.stow(thing('water', 0, 0)); say('caught'); } } else if (!wet) s.wet = false;
    } else { const by = ((s.want - s.heading + 540) % 360) - 180; s.heading = g.look = (s.heading + clamp(by, -26 * dt, 26 * dt) + 360) % 360; s.speed = 0; }   // at anchor it only swings round
    // The swell, and leaning against it.
    if (helm) {
      const wet = g.place ? 0 : g.squall(), w = g.wind(), a = ((0.022 + 0.034 * w.force + 0.025 * (s.pull?.slide || 0)) * (own('sail2') ? 1.2 : 1) * (1 + 0.05 * g.out()) + 0.05 * wet) * ramp(s.t, 0, 2) * (g.place ? 0.3 : 1); s.lean = clamp(ask.lean ?? 0, -1, 1); const to = s.lean * (r.width / 2 - 0.3), run = 3.4 * dt; r.body += clamp(to - r.body, -run, run);
      if (r.iso) r.step(dt, { way: ask.way }); else r.step(dt, { swell: a * (Math.sin(s.t * 1.25) + 0.5 * Math.sin(s.t * 2.05 + g.day)), heave: a * 0.7 * Math.sin(s.t * 1.7) });
    }
    if (g.place) return; if (g.casting && r.iso) return g.drifting(dt, ask);
    // Things adrift come up on the bow and fall behind. There is more of it down the wind from something broken.
    const past = ((s.up ? 0.55 : 0.12) + s.speed * 0.95) * dt; g.ran = ((g.ran || 0) + past) % 256; for (const it of s.drift) it.x -= past; s.drift = s.drift.filter(it => it.x > -12 - r.width / 2); s.next -= dt * ((s.up ? 0.45 : 0.1) + s.speed * 0.35);
    if (s.next < 0) { const luck = dice(), rich = g.sea.near(s.x, s.y, 7).some(q => q.kind === 'wreck' || q.kind === 'town'); s.next = luck.range(...DRIFT) * (rich ? 0.6 : 1); s.drift.push(thing(adrift(luck.next()), 10 + r.width / 2, 0, { bob: luck.range(0, 6), off: luck.range(-3, 3) })); }
    if (s.hook) { s.hook.t += dt; const it = s.hook.it; if (s.hook.t > 0.75) { s.hook = null; if (s.drift.includes(it)) { s.drift.splice(s.drift.indexOf(it), 1); r.stow({ ...it, x: 0, y: 0 }); g.count.hooked++; say('hooked', { it }); } } }
  };
  /** The nearest thing adrift that the hook would reach. */
  g.reach = () => g.casting && g.raft.iso ? g.castAim()?.[0] || null : (g.sail?.drift || []).filter(it => Math.abs(it.x) <= hookReach(g.raft)).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0] || null;
  /** Throws the hook at something adrift. */
  g.hookAt = it => { const s = g.sail; if (g.casting && g.raft.iso) return !!it && g.throwAt(it); if (!s || s.hook || !it || Math.abs(it.x) > hookReach(g.raft)) return false; s.hook = { it, t: 0 }; say('hook'); return true; };

  /** About where a night like this would take you: { miles, to }. */
  g.adrift = () => { const s = g.sail; if (!g.loose || !s) return { miles: 0, to: 0 }; const h = g.hour < 17.2 ? 8 : 30 - g.hour, v = s.up ? s.speed * DOZE : 0.28 * g.wind().force; return { miles: v * h, to: s.up ? s.heading : g.wind().to }; };
  g.wayward = () => (g.sail && !g.place ? { h: +g.sail.heading.toFixed(1), w: +g.sail.want.toFixed(1), up: g.sail.up ? 1 : 0, v: +g.sail.speed.toFixed(2) } : null);
  g.wayBack = q => { const s = ensure(); s.heading = q.h; s.want = q.w; s.up = !!q.up; s.speed = q.v; g.place = g.site = null; };
}
