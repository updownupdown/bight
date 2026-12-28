// The one place where you type: a small box over the game, with the phone's own keyboard. Without a page to put it in, it does nothing.
export function askName(now, done) {
  const d = globalThis.document; if (!d?.body?.append) return false; const back = d.createElement('div'), form = d.createElement('form'), field = d.createElement('input'), ok = d.createElement('button');
  back.style.cssText = 'position:absolute;inset:0;background:#080c1499;z-index:5;touch-action:none'; form.style.cssText = 'position:absolute;left:50%;top:16%;transform:translateX(-50%);display:flex;gap:8px;padding:12px;background:#1a202af5;border:1px solid #f6eddc2e;border-radius:10px;width:min(320px,86vw);box-sizing:border-box';
  field.value = now; field.maxLength = 16; field.autocomplete = 'off'; field.enterKeyHint = 'done'; field.setAttribute('aria-label', 'Name of this chest'); field.style.cssText = 'flex:1;min-width:0;font:600 17px Laila,sans-serif;color:#f3ead8;background:#0b0f16;border:1px solid #f6eddc2e;border-radius:7px;padding:10px;outline:none;-webkit-user-select:text;user-select:text';
  ok.textContent = 'Save'; ok.style.cssText = 'font:600 16px Laila,sans-serif;color:#1a1d24;background:#f2c46d;border:0;border-radius:7px;padding:0 16px'; form.append(field, ok); back.append(form); d.body.append(back);
  const shut = name => { if (!back.parentNode) return; back.remove(); if (name != null) done(name); }; for (const n of ['keydown', 'keyup']) back.addEventListener(n, e => { e.stopPropagation(); if (n === 'keydown' && e.key === 'Escape') shut(null); });
  form.addEventListener('submit', e => { e.preventDefault(); shut(field.value); }); back.addEventListener('pointerdown', e => { if (e.target === back) { e.preventDefault(); shut(null); } }); field.focus(); field.select(); return true;
}
