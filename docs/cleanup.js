const sql = [
  "delete from public.inv_items;",
  "delete from public.cash_moves;",
  "delete from public.audit_log;",
  "select 'patients' t, count(*) n from public.patients",
  "union all select 'visits', count(*) from public.visits",
  "union all select 'appts', count(*) from public.appts",
  "union all select 'pays', count(*) from public.pays",
  "union all select 'inv_items', count(*) from public.inv_items",
  "union all select 'inv_moves', count(*) from public.inv_moves",
  "union all select 'proc_materials', count(*) from public.proc_materials",
  "union all select 'cash_moves', count(*) from public.cash_moves",
  "union all select 'audit_log', count(*) from public.audit_log",
  "union all select 'tooth_findings', count(*) from public.tooth_findings;",
].join('\n');
const m = window.monaco.editor.getModels()[0];
m.setValue(sql);
await new Promise((r) => setTimeout(r, 500));
return 'set:' + m.getValue().length;
