// The one typeface: Laila, by Indian Type Foundry, under the SIL Open Font License (src/fonts/OFL.txt). It is kept here, so it works offline.
export const FONT = 'Laila, system-ui, sans-serif';
/** Gets it ready, then goes on. It never holds the game up for more than a moment. */
export function loadFont(then) {
  if (!globalThis.FontFace || !globalThis.document?.fonts) return then(); let gone = false; const go = () => { if (!gone) { gone = true; then(); } }; setTimeout(go, 1500);
  Promise.all([500, 600, 700].map(w => new FontFace('Laila', `url(${new URL(`./fonts/laila-${w}.woff2`, import.meta.url)})`, { weight: String(w) }).load().then(f => document.fonts.add(f)))).then(go, go);
}
