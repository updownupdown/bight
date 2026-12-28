// Makes the sounds away from the game's own thread, one by one.
import { ORDER, bake, reverb } from './bank.js';
const post = (m, l) => globalThis.postMessage(m, l.map(c => c.buffer)); const ch = reverb(); post({ name: 'room', take: 0, ch }, ch);
let i = 0; const next = () => { if (i >= ORDER.length) return globalThis.close?.(); const [name, take] = ORDER[i++], b = bake(name, take); post({ name, take, ...b }, b.ch); setTimeout(next, 0); }; next();
