const el = document.querySelector('.dc-chart');
if (el) el.scrollIntoView({ block: 'center' });
await new Promise((r) => setTimeout(r, 400));
return el ? 'ok' : 'no chart';
