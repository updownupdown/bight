/** How long the graphics chip itself was busy with a picture, in ms, where the phone tells. Every 20th picture is timed. */
export function makeClock(gl) {
  const X = gl.getExtension?.('EXT_disjoint_timer_query'); if (!X?.createQueryEXT) return null; let q = null, busy = false, n = 0; const c = { ms: 0 };
  c.start = () => { if (q && !busy) { let done = false; try { done = X.getQueryObjectEXT(q, X.QUERY_RESULT_AVAILABLE_EXT); } catch { done = false; } if (done) { const v = X.getQueryObjectEXT(q, X.QUERY_RESULT_EXT) / 1e6; if (!gl.getParameter(X.GPU_DISJOINT_EXT) && v > 0 && v < 200) c.ms = c.ms ? c.ms * 0.7 + v * 0.3 : v; X.deleteQueryEXT(q); q = null; } } if (q || n++ % 20) return false; q = X.createQueryEXT(); X.beginQueryEXT(X.TIME_ELAPSED_EXT, q); busy = true; return true; };
  c.stop = () => { X.endQueryEXT(X.TIME_ELAPSED_EXT); busy = false; }; return c;
}
