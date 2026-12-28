// A newer version, when you ask for it. sw.js fetches a release as one set and takes over; here we ask it to look, and start the game again once it has.
// state: '' | 'looking' | 'loading' | 'ready' | 'newest' | 'offline'.
/** nav: the browser's navigator. keep: puts the voyage away, false if it can't just now. again: starts the page anew. now: milliseconds. */
export function makeUpdate({ nav, keep, again, now = Date.now }) {
  const sw = nav?.serviceWorker; let wanted = false, last = -Infinity, busy = false;
  const v = {
    state: '',
    /** A newer set has taken over while this page still runs the old one. */
    came() { v.state = 'ready'; if (wanted) v.go(); },
    go() { wanted = false; if (keep() === false) return false; again(); return true; },
    /** Looks for one. quiet: by itself, at most every ten minutes, and it says only when there is one. */
    async look(quiet = false) {
      if (busy || v.state === 'ready' || (quiet && now() - last < 6e5)) return v.state; busy = true; last = now(); if (!quiet) v.state = 'looking';
      const set = s => { if (v.state !== 'ready') v.state = quiet && s !== 'ready' ? '' : s; };
      try {
        const reg = await sw?.getRegistration(); if (!reg) { set('newest'); if (!quiet) v.go(); return v.state; }
        await reg.update(); const next = reg.installing || reg.waiting; if (!next) { set('newest'); return v.state; }
        if (!quiet && v.state !== 'ready') v.state = 'loading'; await new Promise((ok, no) => { const see = () => { if (next.state === 'activated') ok(); if (next.state === 'redundant') no(new Error('not whole')); }; next.addEventListener('statechange', see); see(); });
        if (v.state !== 'ready') v.came();
      } catch { set('offline'); } finally { busy = false; if (v.state !== 'ready') wanted = false; }
      return v.state;
    },
    /** The button. */
    press() { if (v.state === 'ready') return v.go(); wanted = true; return v.look(); },
  }; return v;
}
