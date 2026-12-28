// Just enough sound to feel the dive: water that dulls with depth, a heart, a breath.
import { lerp } from './util.js';
export function makeSound() {
  let a = null, noise, low, vol, next = 0; const s = { on: true };
  s.start = () => {
    if (a) { a.resume?.(); return; } const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; a = new AC();
    vol = a.createGain(); vol.connect(a.destination); vol.gain.value = s.on ? 0.8 : 0; const N = a.sampleRate * 9 | 0, F = a.sampleRate * 2 | 0, b = a.createBuffer(1, N, a.sampleRate), d = b.getChannelData(0), raw = new Float32Array(N + F);
    // The end is mixed into the beginning, so the loop has no seam: it used to fade to silence every three seconds.
    let q = 0; for (let i = 0; i < raw.length; i++) { q = q * 0.97 + (Math.random() * 2 - 1) * 0.03; raw[i] = q * 6; } for (let i = 0; i < N; i++) { const f = i < F ? i / F : 1; d[i] = raw[i] * Math.sqrt(f) + (i < F ? raw[N + i] * Math.sqrt(1 - f) : 0); }
    noise = a.createBufferSource(); noise.buffer = b; noise.loop = true; low = a.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 420; const g = a.createGain(); g.gain.value = 0.034; noise.connect(low).connect(g).connect(vol); noise.start();
    // Slow swells that never line up, so it breathes instead of hissing.
    for (const [f, k] of [[0.071, 0.012], [0.113, 0.009]]) { const o = a.createOscillator(), h = a.createGain(); o.frequency.value = f; h.gain.value = k; o.connect(h).connect(g.gain); o.start(); }
  };
  s.set = on => { s.on = on; if (a) vol.gain.setTargetAtTime(on ? 0.8 : 0, a.currentTime, 0.05); };
  s.sleep = off => { if (a) off ? a.suspend?.() : a.resume?.(); };
  const tone = (f0, f1, len, loud, type = 'sine', wait = 0) => { if (!a) return; const t = a.currentTime + wait, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(vol); o.start(t); o.stop(t + len + 0.02); };
  const gasp = () => { if (!a) return; const t = a.currentTime, n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); n.buffer = noise.buffer; f.type = 'bandpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(2200, t + 0.5); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(1.6, t + 0.25); g.gain.linearRampToValueAtTime(0.001, t + 0.6); n.connect(f).connect(g).connect(vol); n.start(t, 1, 0.7); };
  const buzz = p => { if (s.on) try { navigator.vibrate?.(p); } catch { /* not on this phone */ } };
  s.play = e => {
    const metal = { iron: 1, copper: 1 }[e.it?.kind];
    if (e.type === 'take') { tone(metal ? 520 : 190, metal ? 380 : 120, metal ? 0.5 : 0.16, 0.25, metal ? 'triangle' : 'sine'); buzz(18); }
    if (e.type === 'drop') tone(150, 60, 0.3, 0.3); if (e.type === 'pry') tone(90, 70, 0.2, 0.25, 'triangle'); if (e.type === 'glow') { tone(660, 990, 0.5, 0.12); tone(990, 1320, 0.6, 0.08, 'sine', 0.12); }
    if (e.type === 'locked') { tone(200, 170, 0.09, 0.3, 'triangle'); buzz([12, 40, 12]); } if (e.type === 'opened') { tone(120, 300, 0.4, 0.3, 'triangle'); buzz(50); } if (e.type === 'killed') { tone(200, 40, 0.9, 0.4, 'sawtooth'); buzz([40, 30, 120]); } if (e.type === 'squall') { tone(70, 45, 1.4, 0.35, 'sawtooth'); buzz([30, 50, 60]); }
    if (e.type === 'sting') { tone(1400, 200, 0.25, 0.2, 'sawtooth'); buzz([30, 30, 30]); } if (e.type === 'hunted') { tone(95, 55, 1.1, 0.35, 'sawtooth'); buzz([20, 60, 40]); } if (e.type === 'bitten') { tone(260, 50, 0.4, 0.5, 'sawtooth'); buzz([60, 30, 90]); }
    if (e.type === 'breathe' || e.type === 'home') gasp(); if (e.type === 'blackout') { tone(70, 30, 1.6, 0.6); buzz(300); }
    if (e.type === 'place') { tone(140, 90, 0.14, 0.35); buzz(12); } if (e.type === 'overboard') { tone(240, 60, 0.35, 0.35, 'triangle'); buzz(40); } if (e.type === 'arrive') { tone(330, 330, 0.7, 0.1); tone(440, 440, 0.9, 0.1, 'sine', 0.2); }
  };
  s.tick = (dt, depth, fear) => {
    if (a) low.frequency.setTargetAtTime(depth == null ? 420 : lerp(360, 120, Math.min(1, depth / 30)), a.currentTime, 0.2);
    if (!(fear > 0.08)) { next = 0; return; } next -= dt; if (next <= 0) { next = lerp(1.05, 0.42, fear); const l = 0.35 + 0.6 * fear; tone(62, 40, 0.16, l); tone(54, 36, 0.18, l * 0.7, 'sine', 0.17); buzz(fear > 0.45 ? [14, 90, 10] : 9); }
  };
  return s;
}
