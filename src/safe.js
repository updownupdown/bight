// How far in from each edge the camera hole, round corners and gesture bar reach, in the picture's own directions.
// Some phones report nothing in full screen, so a touch screen always keeps a little more than a bare edge.
let probe = null;
function insets() {
  try {
    if (!globalThis.getComputedStyle || !document.body?.appendChild) return [0, 0, 0, 0];
    if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(probe); }
    const s = getComputedStyle(probe); return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(v => parseFloat(v) || 0);
  } catch { return [0, 0, 0, 0]; }
}
export function safeArea(turned = false, back = false) {
  const touch = (globalThis.navigator?.maxTouchPoints ?? 1) > 0, up = innerHeight >= innerWidth, d = insets(), least = touch ? (up ? [50, 12, 18, 12] : [12, 50, 16, 50]) : [12, 12, 14, 12];
  const [t, r, b, l] = d.map((v, i) => Math.max(least[i], v ? v + 6 : 0)); return !turned ? { top: t, right: r, bottom: b, left: l } : back ? { top: l, right: t, bottom: r, left: b } : { top: r, right: b, bottom: l, left: t };
}
