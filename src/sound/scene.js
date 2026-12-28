// How loud each bed of sound is, from the state of the game, and which packs that needs. Pure, so it can be tested.
import { clamp, lerp, ramp } from '../util.js';
import { TAKES } from './takes.js';

export const OFF = -90, BEDS = Object.keys(TAKES).filter(k => TAKES[k].loop), WET = new Set(['under', 'deep', 'crackle', 'dread']);

/** In dB, for every bed. Also how deep you are, whether you are under water, and how far the raft leans. */
export function scene(g, fear = 0) {
  const q = Object.fromEntries(BEDS.map(k => [k, OFF])), up = (k, v) => { q[k] = Math.max(q[k], v); }; if (!g) return { ...q, sea: -12, lap: -13, wind: -18, depth: 0, below: false, rock: 0 };
  if (g.phase === 'dive' && g.dive) return below(g, fear, q, up);
  const force = g.wind?.().force ?? 0.8, sq = g.squall?.() || 0, night = g.night || 0, s = g.phase === 'sail' || g.under ? g.sail : null, blow = clamp((force - 0.5) / 1.3, 0, 1);
  up('sea', lerp(-13, -7, blow) + 4 * sq - 2 * night); up('lap', -11 + (s ? 2 : 0) - 2 * night + 3 * sq); up('wind', lerp(-20, -9, blow) + 2 * sq - 2 * night); if (blow > 0.55 || sq > 0.02) up('gale', lerp(-26, -13, ramp(blow, 0.55, 1)) + 11 * sq);
  if (s) up('wake', lerp(-30, -7, Math.sqrt(clamp((s.speed || 0) / 2.4, 0, 1)))); if (sq > 0.02) up('rain', lerp(-20, 0, clamp(sq * 1.8, 0, 1))); if (g.rain > 0.05) up('rain', lerp(-34, -10, g.rain)); if (g.phase !== 'ashore' && !s && g.raft?.deck?.some(a => a.kind === 'hearth')) up('fire', lerp(-20, -12, night));
  if (g.phase === 'ashore' && g.walk) ashore(g, q, up, { blow, sq, night }); return { ...q, depth: 0, below: false, rock: g.phase === 'ashore' ? 0 : Math.abs(g.raft?.tilt || 0) };
}

function below(g, fear, q, up) {
  const d = g.dive, deep = clamp(d.y / 26, 0, 1), dark = Math.max(g.night || 0, g.sinking?.() || 0), t = g.place?.trait, k = g.place?.kind; up('under', lerp(-5, -17, deep) - 2 * dark); up('deep', lerp(-24, -9, Math.sqrt(deep))); if (fear > 0.03) up('dread', lerp(-26, -12, clamp(fear, 0, 1)));
  if (t === 'reef') up('crackle', lerp(-13, -19, deep)); else if (t === 'mussel' || t === 'rocky') up('crackle', -19); else if (k === 'shoal' || k === 'island') up('crackle', -24); return { ...q, depth: d.y, below: true, rock: 0 };
}

/** On land the raft falls silent behind you: first the beach, then the trees. */
function ashore(g, q, up, { blow, sq, night }) {
  const w = g.walk, solid = !!w.isle?.land, L = g.isle, inland = solid ? clamp(w.inland / 18, 0, 1) : clamp(Math.min(w.x, L.end - w.x) / 24, 0, 1), high = solid ? clamp(w.z / 11, 0, 1) : clamp(-w.y / 13, 0, 1), spring = L?.spots?.find(p => p.kind === 'spring'), t = g.place?.trait, trees = t === 'rocky' ? 0.1 : t === 'sandy' ? 0.35 : 1;
  q.sea -= 5 + 7 * inland; q.lap -= 26 * clamp(inland * 3, 0, 1); q.wind += 4 * high - 3 * inland; up('surf', lerp(-12, -29, Math.sqrt(inland)) + 3 * blow); up('leaves', lerp(-34, lerp(-17, -9, blow), inland * trees) + 3 * sq);
  if (night > 0.3 && !sq) up('crickets', lerp(-34, -19, inland * lerp(0.5, 1, trees)) + 4 * night - 4); if (spring) up('brook', lerp(-13, -44, clamp(Math.hypot(spring.x - w.x, spring.y - w.y) / 11, 0, 1)));
  if (!solid && L?.cellar && w.y > L.ruin.y + 1) for (const k of ['sea', 'lap', 'wind', 'gale', 'surf', 'leaves', 'crickets', 'brook', 'rain']) q[k] -= 14;
}

/** The packs that this moment, and the next, can ask for, most needed first. */
export function wanted(g) {
  const l = ['ui', 'sea', 'items', 'raft', 'work'], p = g?.phase, near = g?.place?.kind; if (!g) return l; if (p === 'dive') return ['dive', 'sea', 'items', 'ui']; if (p === 'ashore') return ['land', ...l]; if (p === 'fish') return ['fish', ...l];
  if (p === 'deck') { if (near === 'island') l.push('land'); l.push('fish', 'dive'); } else if (p === 'sail') l.push('land'); return l;
}
