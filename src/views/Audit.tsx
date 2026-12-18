import React from 'react';
import { useStore } from '../store';
import { Btn, Chip, Empty, Field, SectionHead, TextInput } from '../ui';

const TABLE_LABEL: Record<string, string> = {
    patients: 'ملف مريض',
    visits: 'زيارة',
    appts: 'ميعاد',
    pays: 'دفعة',
    clinic_settings: 'إعدادات العيادة',
    tooth_findings: 'حالة ضرس',
    treatment_plans: 'خطة علاج',
    plan_items: 'خطوة في خطة',
    invoices: 'فاتورة',
    prescriptions: 'روشتة',
    lab_cases: 'حالة معمل',
    recalls: 'متابعة',
    attachments: 'ملف / أشعة',
    procedures: 'إجراء',
    inv_items: 'صنف مخزون',
    inv_moves: 'حركة مخزون',
    proc_materials: 'ربط إجراء بمخزون',
    cash_moves: 'حركة خزينة',
};

const ACTION_LABEL: Record<string, string> = {
    insert: 'أضاف',
    update: 'عدّل',
    delete: 'مسح',
};

const HIDDEN = ['id', 'created_at', 'createdAt'];

function titleOf(entry: { before: Record<string, unknown> | null; after: Record<string, unknown> | null }): string {
    const row = entry.after || entry.before || {};
    const name = row.name || row.file_name || row.clinic_name || row.title || row.procedure_name || row.procedure;
    if (name) return String(name);
    if (row.amount) return 'مبلغ ' + String(row.amount);
    if (row.total) return 'إجمالي ' + String(row.total);
    return '';
}

function changes(entry: { before: Record<string, unknown> | null; after: Record<string, unknown> | null }) {
    const before = entry.before || {};
    const after = entry.after || {};
    const keys = Object.keys(after).concat(Object.keys(before).filter((k) => Object.keys(after).indexOf(k) < 0));
    return keys
        .filter((k) => HIDDEN.indexOf(k) < 0)
        .map((k) => ({ key: k, before: before[k], after: after[k] }))
        .filter((x) => JSON.stringify(x.before) !== JSON.stringify(x.after))
        .slice(0, 8);
}

function show(v: unknown): string {
    if (v === null || v === undefined || v === '') return '—';
    if (typeof v === 'boolean') return v ? 'أيوه' : 'لأ';
    if (typeof v === 'object') return JSON.stringify(v).slice(0, 90);
    return String(v).slice(0, 90);
}

export function Audit() {
    const s = useStore();
    const [table, setTable] = React.useState('');
    const [action, setAction] = React.useState('');
    const [q, setQ] = React.useState('');
    const [open, setOpen] = React.useState<number | null>(null);
    // pull the server's log once when the screen opens, so it is never stale
    const loadAudit = s.refreshAudit;
    React.useEffect(() => {
        loadAudit();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const query = q.trim();
    const rows = s.audit
        .filter((e) => (!table || e.table_name === table) && (!action || e.action === action))
        .filter((e) => {
            if (!query) return true;
            const hay = (e.actor_email || '') + ' ' + titleOf(e) + ' ' + JSON.stringify(e.after || e.before || {});
            return hay.indexOf(query) >= 0;
        })
        .slice(0, 120);

    return (
        <div className="cl-view">
            <SectionHead
                title="سجل التغييرات"
                action={
                    <Btn tone="plain" small onClick={s.refreshAudit}>
                        تحديث
                    </Btn>
                }
            />
            <p className="cl-help">
                كل إضافة أو تعديل أو مسح بيتسجل على السيرفر باسم اللي عمله، ومعاه الصف قبل وبعد. السجل مش بيتعدل ولا بيتمسح من التطبيق.
            </p>

            <div className="cl-form-row">
                <Field label="النوع">
                    <select className="cl-input" value={table} onChange={(e) => setTable(e.target.value)}>
                        <option value="">كل الأنواع</option>
                        {Object.keys(TABLE_LABEL).map((t) => (
                            <option key={t} value={t}>
                                {TABLE_LABEL[t]}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="العملية">
                    <select className="cl-input" value={action} onChange={(e) => setAction(e.target.value)}>
                        <option value="">الكل</option>
                        <option value="insert">إضافة</option>
                        <option value="update">تعديل</option>
                        <option value="delete">مسح</option>
                    </select>
                </Field>
            </div>
            <TextInput placeholder="دوّر باسم الحساب أو نص في التغيير" value={q} onChange={(e) => setQ(e.target.value)} />

            {rows.length === 0 ? (
                <Empty
                    title={s.mode === 'cloud' ? 'مفيش حركات مسجلة' : 'السجل بيشتغل على السيرفر'}
                    hint={s.mode === 'cloud' ? 'أول ما حد يضيف أو يعدل أو يمسح حاجة هتظهر هنا.' : 'في وضع الجهاز مفيش سجل مشترك.'}
                />
            ) : (
                <ul className="cl-list">
                    {rows.map((e) => {
                        const name = titleOf(e);
                        const isOpen = open === e.id;
                        return (
                            <li key={e.id}>
                                <button type="button" className="cl-row cl-row-btn" onClick={() => setOpen(isOpen ? null : e.id)}>
                                    <div className="cl-row-main">
                                        <div className="cl-row-title">
                                            {ACTION_LABEL[e.action] || e.action} {TABLE_LABEL[e.table_name] || e.table_name}
                                            {name ? ' · ' + name : ''}
                                        </div>
                                        <div className="cl-row-meta">
                                            {e.ts.slice(0, 16).replace('T', ' ')}
                                            {' · '}
                                            {e.actor_email || 'حساب غير معروف'}
                                        </div>
                                    </div>
                                    <Chip tone={e.action === 'delete' ? 'red' : e.action === 'insert' ? 'teal' : 'muted'}>
                                        {ACTION_LABEL[e.action] || e.action}
                                    </Chip>
                                </button>
                                {isOpen ? (
                                    <div className="pf-inline-form">
                                        {changes(e).length === 0 ? (
                                            <p className="cl-help">مفيش تفاصيل إضافية.</p>
                                        ) : (
                                            <ul className="cl-list">
                                                {changes(e).map((c) => (
                                                    <li key={c.key} className="audit-change">
                                                        <span className="audit-key">{c.key}</span>
                                                        <span className="audit-old">{show(c.before)}</span>
                                                        <span className="audit-arrow">←</span>
                                                        <span className="audit-new">{show(c.after)}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                        <div className="cl-row-meta">رقم الصف: {e.row_id || '—'}</div>
                                    </div>
                                ) : null}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
