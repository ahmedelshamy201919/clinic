const out = {
  url: location.href,
  iframes: Array.from(document.querySelectorAll('iframe')).map((f) => f.src.slice(0, 120)),
  cm: document.querySelectorAll('.cm-content').length,
  monaco: document.querySelectorAll('.monaco-editor').length,
  textareas: Array.from(document.querySelectorAll('textarea')).map((t) => ({ cls: t.className, ph: t.placeholder, aria: t.getAttribute('aria-label'), vis: t.offsetParent !== null })),
  editables: Array.from(document.querySelectorAll('[contenteditable="true"]')).map((e) => ({ cls: e.className, aria: e.getAttribute('aria-label'), vis: e.offsetParent !== null })),
  buttons: Array.from(document.querySelectorAll('button')).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim()).filter(Boolean).slice(0, 40),
};
return JSON.stringify(out);
