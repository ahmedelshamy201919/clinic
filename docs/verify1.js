const sql = [
  "select 'procedures' t, count(*) n from public.procedures",
  "union all select 'inv_items', count(*) from public.inv_items",
  "union all select 'inv_moves', count(*) from public.inv_moves",
  "union all select 'proc_materials', count(*) from public.proc_materials",
  "union all select 'cash_moves', count(*) from public.cash_moves",
  "union all select 'audit_log', count(*) from public.audit_log;",
].join('\n');
const m = window.monaco.editor.getModels()[0];
m.setValue(sql);
await new Promise((r) => setTimeout(r, 600));
return 'set:' + m.getValue().length;
