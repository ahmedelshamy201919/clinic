const b = Array.from(document.querySelectorAll('button')).find((x) => (x.innerText || '').trim() === 'Generate token');
if (!b) return 'NO_BTN';
b.scrollIntoView({ block: 'center' });
b.click();
return 'clicked';
