const sql = "select patient_id, tooth, status, surfaces, recorded_at from public.tooth_findings order by recorded_at;";
const m = window.monaco.editor.getModels()[0];
m.setValue(sql);
await new Promise((r) => setTimeout(r, 400));
return 'ok';
