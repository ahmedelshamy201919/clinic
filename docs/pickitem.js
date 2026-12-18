const sels = Array.from(document.querySelectorAll('select'));
const sel = sels[sels.length - 1];
const opt = Array.from(sel.options).find((o) => o.text.trim() === 'بنج أزرق');
if (!opt) return 'NO_OPTION:' + Array.from(sel.options).map((o) => o.text).join('|');
sel.value = opt.value;
sel.dispatchEvent(new Event('change', { bubbles: true }));
await new Promise((r) => setTimeout(r, 300));
return 'SET:' + sel.value + ':' + sel.options[sel.selectedIndex].text;
