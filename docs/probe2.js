const out = { hasMonaco: !!window.monaco, len: -1, head: '', tail: '' };
try {
  if (window.monaco && window.monaco.editor) {
    const models = window.monaco.editor.getModels();
    out.models = models.length;
    if (models.length) {
      const v = models[0].getValue();
      out.len = v.length;
      out.head = v.slice(0, 100);
      out.tail = v.slice(-100);
    }
  }
} catch (e) {
  out.err = String(e);
}
return JSON.stringify(out);
