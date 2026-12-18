const btns = Array.from(document.querySelectorAll('button, input[type=submit]')).map((b) => (b.innerText || b.value || '').trim()).filter(Boolean);
const forms = Array.from(document.querySelectorAll('form')).map((f) => f.getAttribute('action'));
return JSON.stringify({ btns: btns.slice(-12), forms });
