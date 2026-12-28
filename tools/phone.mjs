// A pretend phone: runs the real page in Node with real touch events, and takes pictures.
// Needs @napi-rs/canvas (found through NODE_PATH or a local install).
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
let lib = null; try { lib = createRequire(import.meta.url)('@napi-rs/canvas'); } catch { /* pictures are left out */ }
function blank() { const own = { measureText: s => ({ width: String(s).length * 8 }) }, fade = { addColorStop() {} }, c = new Proxy(own, { get: (o, k) => (k in o ? o[k] : /^create/.test(k) ? () => fade : () => {}), set: (o, k, v) => { o[k] = v; return true; } }); return { width: 1, height: 1, getContext: () => c }; }
export async function phone(w = 412, h = 915, query = 'still&sea=1&adrift', kept = {}) {
  const hear = {}, on = (t, f) => { (hear[t] ||= []).push(f); }, fire = (t, e) => (hear[t] || []).forEach(f => f({ type: t, preventDefault() {}, ...e })), mk = () => (lib ? lib.createCanvas(8, 8) : blank());
  const cv = mk(); Object.defineProperty(cv, 'addEventListener', { value: on }); const store = { ...kept }; store['bight-core'] = JSON.stringify({ stick: 'free', ...JSON.parse(store['bight-core'] || '{}') });   // the tests put their thumbs anywhere
 
  Object.assign(globalThis, { innerWidth: w, innerHeight: h, devicePixelRatio: 2, location: { search: '?' + query, protocol: 'http:' }, addEventListener: on, requestAnimationFrame() {}, matchMedia: () => ({ matches: true }), localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } });
  globalThis.document = { hidden: false, addEventListener: on, documentElement: {}, getElementById: () => cv, createElement: mk };
  const m = await import(`../src/main.js?${Math.random()}`); let t = 0; const self = {
    get s() { return m.peek(); }, turn(a, b) { globalThis.innerWidth = a; globalThis.innerHeight = b; fire('resize', {}); },
    rate: 60, run(sec, each) { const r = self.rate; for (let i = 0; i < sec * r; i++) { t += 1000 / r; if (each && each(i / r) === false) break; m.frame(t); } },
    down: (id, x, y) => fire('pointerdown', { pointerId: id, clientX: x, clientY: y }), move: (id, x, y) => fire('pointermove', { pointerId: id, clientX: x, clientY: y }), up: (id, x, y) => fire('pointerup', { pointerId: id, clientX: x, clientY: y }),
    tap(x, y, id = 9) { self.down(id, x, y); self.run(0.1); self.up(id, x, y); self.run(0.05); },
    /** Opens the slices and taps one: 'sail', 'dive', 'fish', 'sleep', 'watch' or 'land'. slide: in one move, hold and let go. */
    act(id, slide = false) { const b = self.s.buttons.find(q => q.id === 'do'); if (!b) return false; const x = b.x + b.w / 2, y = b.y + b.h / 2; if (slide) { self.down(9, x, y); self.run(0.05); } else self.tap(x, y); self.run(0.05); const r = self.s.ring; if (!r?.k) return false; const i = r.list.findIndex(q => q.id === id), a = Math.PI * (1 + (i + 0.5) / r.list.length), R = (r.k.r + r.k.R) / 2, px = r.k.x + Math.cos(a) * R, py = r.k.y + Math.sin(a) * R; if (slide) { self.move(9, px, py); self.run(0.05); self.up(9, px, py); self.run(0.05); } else self.tap(px, py); return !r.list[i].off; },
    shot(file) { if (!lib) return; mkdirSync(file.replace(/[^/]*$/, '') || '.', { recursive: true }); writeFileSync(file, cv.toBuffer('image/png')); },
  }; self.run(0.05); return self;
}
