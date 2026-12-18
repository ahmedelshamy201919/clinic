import React from 'react';
import { useStore } from '../store';
import { arDay, firstWords, money, num, todayISO, uid, waLink } from '../lib';
import { Back, Btn, Chip, Empty, Field, SectionHead, TextArea, TextInput } from '../ui';
import { ToothChart, ChartLegend } from '../ToothChart';
import { PROCEDURES, RECALL_REASONS, STATUS_ORDER, STATUS_STYLE, TOOTH_NAME, LAB_WORKS, SURFACES } from '../dental';
import type { Attachment, Invoice, InvoiceItem, LabCase, Patient, Recall, ToothStatus } from '../types';

type Tab = 'overview' | 'chart' | 'plan' | 'invoices' | 'rx' | 'lab' | 'files' | 'recalls';

const TABS: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'نظرة عامة' },
    { id: 'chart', label: 'الأسنان' },
    { id: 'plan', label: 'الخطة' },
    { id: 'invoices', label: 'الفواتير' },
    { id: 'rx', label: 'الروشتات' },
    { id: 'lab', label: 'المعمل' },
    { id: 'files', label: 'الأشعة' },
    { id: 'recalls', label: 'المتابعة' },
];

function Chips({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
    return (
        <div className="cl-chips">
            {options.map((o) => (
                <button type="button" key={o} className={'cl-opt' + (value === o ? ' is-on' : '')} onClick={() => onChange(o)}>
                    {o}
                </button>
            ))}
        </div>
    );
}

export function PatientFile({ patient, onBack }: { patient: Patient; onBack: () => void }) {
    const s = useStore();
    const [tab, setTab] = React.useState<Tab>('overview');
    const [editing, setEditing] = React.useState(false);
    const [confirmDelete, setConfirmDelete] = React.useState(false);

    const visits = s.visits.filter((v) => v.patientId === patient.id).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    const pays = s.pays.filter((p) => p.patientId === patient.id).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    const findings = s.findings.filter((f) => f.patient_id === patient.id);
    const plans = s.plans.filter((p) => p.patient_id === patient.id);
    const items = s.items.filter((i) => i.patient_id === patient.id);
    const invoices = s.invoices.filter((i) => i.patient_id === patient.id);
    const prescriptions = s.prescriptions.filter((p) => p.patient_id === patient.id);
    const labs = s.labs.filter((l) => l.patient_id === patient.id);
    const files = s.files.filter((f) => f.patient_id === patient.id);
    const recalls = s.recalls.filter((r) => r.patient_id === patient.id);
    const balance = s.balanceOf(patient.id);
    const totalCharges = s.chargesOf(patient.id);
    const totalPaid = s.paidOf(patient.id);
    const reminder = 'أهلاً ' + firstWords(patient.name) + '، معاك ' + s.settings.clinicName + '. لو محتاج تحجز ميعاد كلمنا.';
    const pendingRecall = recalls.filter((r) => r.status === 'pending').sort((a, b) => (a.due_date < b.due_date ? -1 : 1))[0];

    return (
        <div className="cl-view">
            <Back onClick={onBack} label="كل المرضى" />

            <div className="cl-phead">
                <div className="cl-pname">{patient.name}</div>
                <div className="cl-pmeta">
                    {patient.age ? patient.age + ' سنة' : 'السن غير مسجل'}
                    {' · '}
                    {patient.sex === 'f' ? 'أنثى' : 'ذكر'}
                    {patient.phone ? ' · ' + patient.phone : ''}
                    {patient.last_visit ? ' · آخر زيارة ' + arDay(patient.last_visit) : ''}
                </div>
                <div className="cl-pactions">
                    {patient.phone ? (
                        <a className="cl-btn cl-btn-plain cl-btn-small" href={'tel:' + patient.phone}>
                            اتصال
                        </a>
                    ) : null}
                    {patient.phone ? (
                        <a className="cl-btn cl-btn-plain cl-btn-small" href={waLink(patient.phone, reminder)} target="_blank" rel="noreferrer">
                            واتساب
                        </a>
                    ) : null}
                    <Btn small tone="plain" onClick={() => setEditing(!editing)}>
                        تعديل
                    </Btn>
                </div>
            </div>

            {patient.alerts || patient.allergies ? (
                <div className="cl-alert">تنبيه: {[patient.alerts, patient.allergies].filter(Boolean).join(' · ')}</div>
            ) : null}

            <div className="cl-grid3">
                <div className="cl-stat">
                    <div className="cl-stat-label">إجمالي</div>
                    <div className="cl-stat-value">{money(totalCharges)}</div>
                </div>
                <div className="cl-stat">
                    <div className="cl-stat-label">مدفوع</div>
                    <div className="cl-stat-value">{money(totalPaid)}</div>
                </div>
                <div className="cl-stat">
                    <div className="cl-stat-label">متبقي</div>
                    <div className="cl-stat-value">{money(balance)}</div>
                </div>
            </div>

            {editing ? <PatientForm patient={patient} onDone={() => setEditing(false)} /> : null}

            <div className="pf-tabs" role="tablist">
                {TABS.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={tab === t.id}
                        className={'pf-tab' + (tab === t.id ? ' is-on' : '')}
                        onClick={() => setTab(t.id)}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {tab === 'overview' ? (
                <Overview patient={patient} visits={visits} pays={pays} pendingRecall={pendingRecall} onTab={setTab} />
            ) : null}
            {tab === 'chart' ? <Chart patientId={patient.id} findings={findings} /> : null}
            {tab === 'plan' ? <Plans patientId={patient.id} plans={plans} items={items} /> : null}
            {tab === 'invoices' ? <Invoices patientId={patient.id} invoices={invoices} pays={pays} /> : null}
            {tab === 'rx' ? <Prescriptions patientId={patient.id} rows={prescriptions} /> : null}
            {tab === 'lab' ? <Labs patientId={patient.id} rows={labs} /> : null}
            {tab === 'files' ? <Files patientId={patient.id} rows={files} /> : null}
            {tab === 'recalls' ? <Recalls patientId={patient.id} rows={recalls} /> : null}

            <div className="cl-danger-zone">
                {confirmDelete ? (
                    <div className="cl-confirm">
                        <div>تحذف {patient.name} وكل ملفه (زيارات، خطة، فواتير، أشعة)؟</div>
                        <div className="cl-confirm-actions">
                            <Btn
                                small
                                tone="danger"
                                onClick={() => {
                                    s.deletePatient(patient.id);
                                    onBack();
                                }}
                            >
                                احذف نهائي
                            </Btn>
                            <Btn small tone="plain" onClick={() => setConfirmDelete(false)}>
                                إلغاء
                            </Btn>
                        </div>
                    </div>
                ) : (
                    <Btn small tone="plain" onClick={() => setConfirmDelete(true)}>
                        حذف المريض
                    </Btn>
                )}
            </div>
        </div>
    );
}

/* ---------------------------------------------------------------- overview */

function Overview({
    patient,
    visits,
    pays,
    pendingRecall,
    onTab,
}: {
    patient: Patient;
    visits: { id: string; date: string; procedure?: string; charge: number; teeth: number[]; complaint?: string }[];
    pays: { id: string; date: string; amount: number; method: string }[];
    pendingRecall?: Recall;
    onTab: (t: Tab) => void;
}) {
    const [adding, setAdding] = React.useState(false);
    const profile: [string, string][] = [
        ['تاريخ الميلاد', patient.birth_date || '—'],
        ['العنوان', patient.address || '—'],
        ['الوظيفة', patient.occupation || '—'],
        ['التاريخ المرضي', patient.medical_history || '—'],
        ['الحساسية', patient.allergies || '—'],
        ['أدوية مزمنة', patient.medications || '—'],
        ['مدخن', patient.smoker ? 'نعم' : 'لا'],
        ['حامل', patient.pregnant ? 'نعم' : 'لا'],
        ['محوّل من', patient.referring_doctor || '—'],
        ['ملاحظات', patient.notes || '—'],
    ];

    return (
        <>
            <div className="pf-card">
                <div className="pf-card-head">
                    <div className="pf-card-title">الملف الطبي</div>
                    <button type="button" className="cl-link cl-link-btn" onClick={() => onTab('chart')}>
                        خريطة الأسنان
                    </button>
                </div>
                <dl className="pf-facts">
                    {profile.map(([k, v]) => (
                        <div key={k} className="pf-fact">
                            <dt>{k}</dt>
                            <dd>{v}</dd>
                        </div>
                    ))}
                </dl>
            </div>

            {pendingRecall ? (
                <div className="pf-note-card">
                    متابعة مستحقة: {pendingRecall.reason} — {arDay(pendingRecall.due_date)}
                </div>
            ) : null}

            <div>
                <SectionHead
                    title={'الزيارات (' + visits.length + ')'}
                    action={
                        <Btn tone="primary" small onClick={() => setAdding(!adding)}>
                            {adding ? 'إغلاق' : '+ زيارة'}
                        </Btn>
                    }
                />
                {adding ? <VisitForm patientId={patient.id} onDone={() => setAdding(false)} /> : null}
                {visits.length === 0 ? (
                    <Empty title="لسه مفيش زيارات" hint="اضغط + زيارة لتسجيل أول زيارة." />
                ) : (
                    <ul className="cl-list">
                        {visits.map((v) => (
                            <li key={v.id} className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">{v.procedure || 'زيارة'}</div>
                                    <div className="cl-row-meta">
                                        {arDay(v.date)}
                                        {v.teeth && v.teeth.length ? ' · أسنان ' + v.teeth.join('، ') : ''}
                                        {v.complaint ? ' · ' + v.complaint : ''}
                                    </div>
                                </div>
                                <div className="cl-row-value">{money(v.charge)}</div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <div>
                <SectionHead title={'الدفعات (' + pays.length + ')'} />
                {pays.length === 0 ? (
                    <Empty title="مفيش دفعات" hint="تقدر تسجل دفعة من تبويب الفواتير." />
                ) : (
                    <ul className="cl-list">
                        {pays.map((p) => (
                            <li key={p.id} className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">{money(p.amount)}</div>
                                    <div className="cl-row-meta">
                                        {arDay(p.date)} · {p.method}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}

/* ------------------------------------------------------------------- chart */

function Chart({ patientId, findings }: { patientId: string; findings: { id: string; tooth: number; status: ToothStatus; surfaces: string; note: string; recorded_at: string }[] }) {
    const s = useStore();
    const [picked, setPicked] = React.useState<number | null>(null);
    const [status, setStatus] = React.useState<ToothStatus>('caries');
    const [surfaces, setSurfaces] = React.useState('');
    const [note, setNote] = React.useState('');

    const latest: Record<number, ToothStatus> = {};
    const latestSurf: Record<number, string> = {};
    const sorted = findings.slice().sort((a, b) => (a.recorded_at < b.recorded_at ? -1 : 1));
    sorted.forEach((f) => {
        latest[f.tooth] = f.status;
        latestSurf[f.tooth] = f.surfaces || '';
    });
    const counts: Partial<Record<ToothStatus, number>> = {};
    Object.keys(latest).forEach((k) => {
        const st = latest[Number(k)];
        counts[st] = (counts[st] || 0) + 1;
    });
    const toothHistory = picked ? findings.filter((f) => f.tooth === picked).slice().sort((a, b) => (a.recorded_at < b.recorded_at ? 1 : -1)) : [];

    const save = () => {
        if (!picked) return;
        s.addFinding({
            patient_id: patientId,
            tooth: picked,
            status,
            surfaces: surfaces.trim(),
            note: note.trim(),
            recorded_at: todayISO(),
        });
        setNote('');
        setSurfaces('');
    };

    return (
        <>
            <div className="pf-card">
                <div className="pf-card-head">
                    <div className="pf-card-title">خريطة الأسنان</div>
                    <span className="pf-card-hint">دوس على أي ضرس تسجّل حالته</span>
                </div>
                <ToothChart statuses={latest} surfaces={latestSurf} selected={picked} onPick={setPicked} />
                <ChartLegend counts={counts} />
            </div>

            {picked ? (
                <div className="pf-card">
                    <div className="pf-card-head">
                        <div className="pf-card-title">
                            ضرس {picked} <span className="pf-card-hint">{TOOTH_NAME[picked]}</span>
                        </div>
                        <button type="button" className="cl-link cl-link-btn" onClick={() => setPicked(null)}>
                            إغلاق
                        </button>
                    </div>
                    <div className="dc-status-grid">
                        {STATUS_ORDER.map((st) => (
                            <button
                                key={st}
                                type="button"
                                className={'dc-status' + (status === st ? ' is-on' : '')}
                                style={{
                                    borderColor: STATUS_STYLE[st].color,
                                    background: status === st ? STATUS_STYLE[st].wash : '#fff',
                                    color: STATUS_STYLE[st].color,
                                }}
                                onClick={() => setStatus(st)}
                            >
                                {STATUS_STYLE[st].label}
                            </button>
                        ))}
                    </div>
                    <Field label="الأسطح" group hint="اختياري — M D B L O">
                        <Chips options={SURFACES} value={surfaces} onChange={setSurfaces} />
                    </Field>
                    <Field label="ملاحظة">
                        <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: تسوس سطحي" />
                    </Field>
                    <div className="cl-form-actions">
                        <Btn tone="primary" onClick={save}>
                            سجّل الحالة
                        </Btn>
                    </div>

                    {toothHistory.length ? (
                        <ul className="cl-list">
                            {toothHistory.map((f) => (
                                <li key={f.id} className="cl-row">
                                    <div className="cl-row-main">
                                        <div className="cl-row-title">{STATUS_STYLE[f.status].label}</div>
                                        <div className="cl-row-meta">
                                            {arDay(f.recorded_at)}
                                            {f.surfaces ? ' · ' + f.surfaces : ''}
                                            {f.note ? ' · ' + f.note : ''}
                                        </div>
                                    </div>
                                    <button type="button" className="cl-opt cl-opt-sm cl-opt-x" onClick={() => s.deleteFinding(f.id)}>
                                        حذف
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="cl-help">مفيش تاريخ للضرس ده لسه.</p>
                    )}
                </div>
            ) : (
                <p className="cl-help">اختار ضرس من الخريطة فوق عشان تسجل حالته وتشوف تاريخه.</p>
            )}
        </>
    );
}

/* -------------------------------------------------------------------- plan */

function Plans({
    patientId,
    plans,
    items,
}: {
    patientId: string;
    plans: { id: string; title: string; status: 'planned' | 'active' | 'done' | 'cancelled'; notes: string; created_at: string }[];
    items: { id: string; plan_id: string; tooth: number | null; procedure: string; status: 'planned' | 'in_progress' | 'done' | 'skipped'; cost: number; note: string }[];
}) {
    const s = useStore();
    const [creating, setCreating] = React.useState(false);
    const [title, setTitle] = React.useState('خطة العلاج');

    const addPlan = () => {
        s.addPlan({ patient_id: patientId, title: title.trim() || 'خطة العلاج', status: 'active', notes: '', created_at: todayISO() });
        setCreating(false);
        setTitle('خطة العلاج');
    };

    return (
        <>
            <SectionHead
                title={'خطط العلاج (' + plans.length + ')'}
                action={
                    <Btn tone="primary" small onClick={() => setCreating(!creating)}>
                        {creating ? 'إغلاق' : '+ خطة'}
                    </Btn>
                }
            />
            {creating ? (
                <div className="cl-form">
                    <Field label="اسم الخطة">
                        <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
                    </Field>
                    <div className="cl-form-actions">
                        <Btn tone="primary" onClick={addPlan}>
                            أنشئ الخطة
                        </Btn>
                    </div>
                </div>
            ) : null}

            {plans.length === 0 ? (
                <Empty title="مفيش خطة علاج" hint="اعمل خطة وحط فيها خطوات العلاج بالتكلفة." />
            ) : (
                plans.map((plan) => {
                    const planItems = items.filter((i) => i.plan_id === plan.id);
                    const total = planItems.reduce((a, i) => a + (Number(i.cost) || 0), 0);
                    const done = planItems.filter((i) => i.status === 'done');
                    return (
                        <div key={plan.id} className="pf-card">
                            <div className="pf-card-head">
                                <div className="pf-card-title">{plan.title}</div>
                                <Chip tone={plan.status === 'done' ? 'teal' : 'muted'}>
                                    {plan.status === 'active' ? 'جارية' : plan.status === 'done' ? 'خلصت' : plan.status === 'planned' ? 'مخططة' : 'ملغية'}
                                </Chip>
                            </div>
                            <div className="pf-card-hint">
                                {num(done.length)} من {num(planItems.length)} خطوة · {money(total)}
                            </div>
                            <div className="pf-progress">
                                <span style={{ width: planItems.length ? (done.length / planItems.length) * 100 + '%' : '0%' }} />
                            </div>

                            {planItems.length ? (
                                <ul className="cl-list">
                                    {planItems.map((it) => (
                                        <li key={it.id} className="cl-row">
                                            <div className="cl-row-main">
                                                <div className="cl-row-title">
                                                    {it.tooth ? 'ضرس ' + it.tooth + ' · ' : ''}
                                                    {it.procedure}
                                                </div>
                                                <div className="cl-row-meta">{money(it.cost)}</div>
                                            </div>
                                            <div className="pf-item-actions">
                                                <button
                                                    type="button"
                                                    className={'cl-opt cl-opt-sm' + (it.status === 'done' ? ' is-on' : '')}
                                                    onClick={() => s.setItemStatus(it.id, it.status === 'done' ? 'planned' : 'done')}
                                                >
                                                    {it.status === 'done' ? 'خلص' : 'لسه'}
                                                </button>
                                                <button type="button" className="cl-opt cl-opt-sm cl-opt-x" onClick={() => s.deleteItem(it.id)}>
                                                    حذف
                                                </button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : null}

                            <PlanItemForm planId={plan.id} patientId={patientId} />

                            <div className="cl-form-actions">
                                {plan.status !== 'done' ? (
                                    <Btn small tone="plain" onClick={() => s.setPlanStatus(plan.id, 'done')}>
                                        خلّص الخطة
                                    </Btn>
                                ) : (
                                    <Btn small tone="plain" onClick={() => s.setPlanStatus(plan.id, 'active')}>
                                        رجّعها جارية
                                    </Btn>
                                )}
                            </div>
                        </div>
                    );
                })
            )}
        </>
    );
}

function PlanItemForm({ planId, patientId }: { planId: string; patientId: string }) {
    const s = useStore();
    const [open, setOpen] = React.useState(false);
    const [tooth, setTooth] = React.useState('');
    const [procedure, setProcedure] = React.useState(PROCEDURES[1]);
    const [cost, setCost] = React.useState('');

    const add = () => {
        s.addItem({
            plan_id: planId,
            patient_id: patientId,
            tooth: tooth.trim() ? Number(tooth) : null,
            procedure,
            status: 'planned',
            cost: Number(cost) || 0,
            seq: Date.now() % 100000,
            note: '',
        });
        setTooth('');
        setCost('');
        setOpen(false);
    };

    if (!open)
        return (
            <button type="button" className="cl-link cl-link-btn" onClick={() => setOpen(true)}>
                + خطوة في الخطة
            </button>
        );

    return (
        <div className="pf-inline-form">
            <div className="cl-form-row">
                <Field label="الضرس">
                    <TextInput value={tooth} onChange={(e) => setTooth(e.target.value)} inputMode="numeric" placeholder="46" />
                </Field>
                <Field label="التكلفة">
                    <TextInput value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="0" />
                </Field>
            </div>
            <Field label="الإجراء" group>
                <Chips options={PROCEDURES} value={procedure} onChange={setProcedure} />
            </Field>
            <div className="cl-form-actions">
                <Btn small tone="primary" onClick={add}>
                    إضافة
                </Btn>
                <Btn small tone="plain" onClick={() => setOpen(false)}>
                    إلغاء
                </Btn>
            </div>
        </div>
    );
}

/* ---------------------------------------------------------------- invoices */

function Invoices({
    patientId,
    invoices,
    pays,
}: {
    patientId: string;
    invoices: Invoice[];
    pays: { id: string; amount: number; date: string; invoice_id?: string }[];
}) {
    const s = useStore();
    const [open, setOpen] = React.useState(false);
    const [lines, setLines] = React.useState<InvoiceItem[]>([{ desc: 'كشف', qty: 1, price: 0 }]);
    const [payAmount, setPayAmount] = React.useState('');
    const [payMethod, setPayMethod] = React.useState('كاش');
    const [payOn, setPayOn] = React.useState('بدون فاتورة');

    const labelOf = (inv: Invoice, i: number) => i + 1 + ') ' + arDay(inv.date) + ' · ' + money(inv.total);
    const paidOf = (id: string) => pays.filter((p) => p.invoice_id === id).reduce((a, p) => a + p.amount, 0);
    const invOptions = ['بدون فاتورة'].concat(invoices.map(labelOf));
    const linked = invoices.filter((inv, i) => labelOf(inv, i) === payOn)[0];

    const total = lines.reduce((a, l) => a + (Number(l.price) || 0) * (Number(l.qty) || 1), 0);

    const create = () => {
        s.addInvoice({
            patient_id: patientId,
            date: todayISO(),
            status: 'unpaid',
            total,
            items: lines.filter((l) => l.desc.trim()),
            note: '',
        });
        setLines([{ desc: 'كشف', qty: 1, price: 0 }]);
        setOpen(false);
    };

    return (
        <>
            <SectionHead
                title={'الفواتير (' + invoices.length + ')'}
                action={
                    <Btn tone="primary" small onClick={() => setOpen(!open)}>
                        {open ? 'إغلاق' : '+ فاتورة'}
                    </Btn>
                }
            />
            {open ? (
                <div className="cl-form">
                    <div className="cl-form-title">فاتورة جديدة</div>
                    {lines.map((l, idx) => (
                        <div key={idx} className="pf-line">
                            <TextInput
                                value={l.desc}
                                placeholder="البند"
                                onChange={(e) => setLines(lines.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))}
                            />
                            <TextInput
                                value={String(l.qty)}
                                inputMode="numeric"
                                onChange={(e) => setLines(lines.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) || 1 } : x)))}
                            />
                            <TextInput
                                value={String(l.price)}
                                inputMode="decimal"
                                onChange={(e) => setLines(lines.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) || 0 } : x)))}
                            />
                        </div>
                    ))}
                    <div className="cl-form-actions">
                        <Btn small tone="plain" onClick={() => setLines(lines.concat([{ desc: '', qty: 1, price: 0 }]))}>
                            + بند
                        </Btn>
                        <span className="pf-total">الإجمالي {money(total)}</span>
                    </div>
                    <div className="cl-form-actions">
                        <Btn tone="primary" onClick={create}>
                            حفظ الفاتورة
                        </Btn>
                    </div>
                </div>
            ) : null}

            {invoices.length === 0 ? (
                <Empty title="مفيش فواتير" hint="اعمل فاتورة بالبنود والتكلفة." />
            ) : (
                <ul className="cl-list">
                    {invoices.map((inv) => {
                        const paid = paidOf(inv.id);
                        const state =
                            inv.status === 'paid' || (inv.total > 0 && paid >= inv.total)
                                ? 'paid'
                                : paid > 0
                                  ? 'partial'
                                  : inv.status === 'draft'
                                    ? 'draft'
                                    : 'unpaid';
                        return (
                        <li key={inv.id} className="pf-invoice">
                            <div className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">{money(inv.total)}</div>
                                    <div className="cl-row-meta">
                                        {arDay(inv.date)} · {inv.items.length} بند
                                        {paid > 0 && state !== 'paid' ? ' · اتدفع ' + money(paid) : ''}
                                    </div>
                                </div>
                                <Chip tone={state === 'paid' ? 'teal' : state === 'partial' ? 'ink' : state === 'draft' ? 'muted' : 'red'}>
                                    {state === 'paid'
                                        ? 'مدفوعة'
                                        : state === 'partial'
                                          ? 'متبقي ' + money(Math.max(inv.total - paid, 0))
                                          : state === 'draft'
                                            ? 'مسودة'
                                            : 'غير مدفوعة'}
                                </Chip>
                            </div>
                            <div className="cl-appt-actions">
                                {state !== 'paid' ? (
                                    <button type="button" className="cl-opt cl-opt-sm" onClick={() => s.setInvoiceStatus(inv.id, 'paid')}>
                                        خلّيها مدفوعة
                                    </button>
                                ) : null}
                                <button type="button" className="cl-opt cl-opt-sm cl-opt-x" onClick={() => s.deleteInvoice(inv.id)}>
                                    حذف
                                </button>
                            </div>
                        </li>
                        );
                    })}
                </ul>
            )}

            <div className="pf-card">
                <div className="pf-card-head">
                    <div className="pf-card-title">تسجيل دفعة</div>
                </div>
                <div className="cl-form-row">
                    <Field label="المبلغ">
                        <TextInput value={payAmount} onChange={(e) => setPayAmount(e.target.value)} inputMode="decimal" placeholder="0" />
                    </Field>
                    <Field label="الطريقة" group>
                        <Chips options={['كاش', 'فيزا', 'انستاباي', 'تحويل']} value={payMethod} onChange={setPayMethod} />
                    </Field>
                </div>
                {invoices.length ? (
                    <div className="cl-form-col">
                        <span className="cl-form-label">الدفعة على فاتورة</span>
                        <Chips options={invOptions} value={payOn} onChange={setPayOn} />
                    </div>
                ) : null}
                <div className="cl-form-actions">
                    <Btn
                        tone="primary"
                        onClick={() => {
                            const value = Number(payAmount) || 0;
                            if (value <= 0) return;
                            s.addPay({
                                patientId,
                                date: todayISO(),
                                amount: value,
                                method: payMethod,
                                note: '',
                                invoice_id: linked ? linked.id : '',
                            });
                            if (linked) {
                                const paid = paidOf(linked.id) + value;
                                s.setInvoiceStatus(linked.id, linked.total > 0 && paid >= linked.total ? 'paid' : 'partial');
                            }
                            setPayAmount('');
                        }}
                    >
                        حفظ الدفعة
                    </Btn>
                    <span className="pf-total">اتدفع قبل كده {money(pays.reduce((a, p) => a + p.amount, 0))}</span>
                </div>
            </div>
        </>
    );
}

/* ----------------------------------------------------------- prescriptions */

function Prescriptions({ patientId, rows }: { patientId: string; rows: { id: string; date: string; diagnosis: string; drugs: string; note: string }[] }) {
    const s = useStore();
    const [open, setOpen] = React.useState(false);
    const [diagnosis, setDiagnosis] = React.useState('');
    const [drugs, setDrugs] = React.useState('');
    const [note, setNote] = React.useState('');

    return (
        <>
            <SectionHead
                title={'الروشتات (' + rows.length + ')'}
                action={
                    <Btn tone="primary" small onClick={() => setOpen(!open)}>
                        {open ? 'إغلاق' : '+ روشتة'}
                    </Btn>
                }
            />
            {open ? (
                <div className="cl-form">
                    <Field label="التشخيص">
                        <TextInput value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="مثال: التهاب لب" />
                    </Field>
                    <Field label="الأدوية" hint="دواء في كل سطر">
                        <TextArea value={drugs} onChange={(e) => setDrugs(e.target.value)} placeholder={'أوجمنتين 1 جم — قرص كل 12 ساعة\nبروفين 400 — عند اللزوم'} />
                    </Field>
                    <Field label="ملاحظات">
                        <TextInput value={note} onChange={(e) => setNote(e.target.value)} />
                    </Field>
                    <div className="cl-form-actions">
                        <Btn
                            tone="primary"
                            onClick={() => {
                                if (!drugs.trim()) return;
                                s.addPrescription({ patient_id: patientId, date: todayISO(), diagnosis: diagnosis.trim(), drugs: drugs.trim(), note: note.trim() });
                                setDiagnosis('');
                                setDrugs('');
                                setNote('');
                                setOpen(false);
                            }}
                        >
                            حفظ الروشتة
                        </Btn>
                    </div>
                </div>
            ) : null}

            {rows.length === 0 ? (
                <Empty title="مفيش روشتات" hint="سجّل الروشتة عشان تفضل في ملف المريض." />
            ) : (
                rows.map((r) => (
                    <div key={r.id} className="pf-card">
                        <div className="pf-card-head">
                            <div className="pf-card-title">{r.diagnosis || 'روشتة'}</div>
                            <span className="pf-card-hint">{arDay(r.date)}</span>
                        </div>
                        <div className="pf-rx">{r.drugs}</div>
                        {r.note ? <div className="pf-card-hint">{r.note}</div> : null}
                        <div className="cl-form-actions">
                            <button type="button" className="cl-opt cl-opt-sm cl-opt-x" onClick={() => s.deletePrescription(r.id)}>
                                حذف
                            </button>
                        </div>
                    </div>
                ))
            )}
        </>
    );
}

/* --------------------------------------------------------------------- lab */

function Labs({ patientId, rows }: { patientId: string; rows: LabCase[] }) {
    const s = useStore();
    const [open, setOpen] = React.useState(false);
    const [lab, setLab] = React.useState('');
    const [work, setWork] = React.useState(LAB_WORKS[0]);
    const [tooth, setTooth] = React.useState('');
    const [due, setDue] = React.useState(todayISO());
    const [cost, setCost] = React.useState('');

    return (
        <>
            <SectionHead
                title={'شغل المعمل (' + rows.length + ')'}
                action={
                    <Btn tone="primary" small onClick={() => setOpen(!open)}>
                        {open ? 'إغلاق' : '+ حالة'}
                    </Btn>
                }
            />
            {open ? (
                <div className="cl-form">
                    <div className="cl-form-row">
                        <Field label="المعمل">
                            <TextInput value={lab} onChange={(e) => setLab(e.target.value)} placeholder="اسم المعمل" />
                        </Field>
                        <Field label="الضرس">
                            <TextInput value={tooth} onChange={(e) => setTooth(e.target.value)} placeholder="46" />
                        </Field>
                    </div>
                    <Field label="نوع الشغل" group>
                        <Chips options={LAB_WORKS} value={work} onChange={setWork} />
                    </Field>
                    <div className="cl-form-row">
                        <Field label="التسليم">
                            <TextInput type="date" value={due} onChange={(e) => setDue(e.target.value)} />
                        </Field>
                        <Field label="التكلفة">
                            <TextInput value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="0" />
                        </Field>
                    </div>
                    <div className="cl-form-actions">
                        <Btn
                            tone="primary"
                            onClick={() => {
                                s.addLab({
                                    patient_id: patientId,
                                    lab_name: lab.trim(),
                                    work_type: work,
                                    tooth: tooth.trim(),
                                    sent_date: todayISO(),
                                    due_date: due,
                                    received_date: '',
                                    cost: Number(cost) || 0,
                                    status: 'sent',
                                    note: '',
                                });
                                setLab('');
                                setTooth('');
                                setCost('');
                                setOpen(false);
                            }}
                        >
                            حفظ الحالة
                        </Btn>
                    </div>
                </div>
            ) : null}

            {rows.length === 0 ? (
                <Empty title="مفيش شغل معمل" hint="سجّل التاج أو الطقم اللي عند المعمل." />
            ) : (
                <ul className="cl-list">
                    {rows.map((l) => (
                        <li key={l.id} className="cl-row">
                            <div className="cl-row-main">
                                <div className="cl-row-title">
                                    {l.work_type}
                                    {l.tooth ? ' · ضرس ' + l.tooth : ''}
                                </div>
                                <div className="cl-row-meta">
                                    {l.lab_name || 'بدون معمل'} · تسليم {arDay(l.due_date)}
                                </div>
                            </div>
                            <div className="pf-item-actions">
                                <Chip tone={l.status === 'received' || l.status === 'fitted' ? 'teal' : 'muted'}>
                                    {l.status === 'sent' ? 'اتبعت' : l.status === 'in_lab' ? 'عند المعمل' : l.status === 'received' ? 'وصل' : l.status === 'fitted' ? 'اتركّب' : 'ملغي'}
                                </Chip>
                                {l.status !== 'received' ? (
                                    <button type="button" className="cl-opt cl-opt-sm" onClick={() => s.setLabStatus(l.id, 'received')}>
                                        وصل
                                    </button>
                                ) : null}
                                <button type="button" className="cl-opt cl-opt-sm cl-opt-x" onClick={() => s.deleteLab(l.id)}>
                                    حذف
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}

/* ------------------------------------------------------------------- files */

function Files({ patientId, rows }: { patientId: string; rows: Attachment[] }) {
    const s = useStore();
    const [kind, setKind] = React.useState<Attachment['kind']>('xray');
    const [note, setNote] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState('');
    const inputRef = React.useRef<HTMLInputElement | null>(null);

    const pick = async (file: File | null) => {
        if (!file) return;
        setBusy(true);
        setError('');
        try {
            await s.upload(patientId, file, kind, note.trim());
            setNote('');
        } catch (e) {
            setError((e as Error).message || 'الرفع فشل.');
        } finally {
            setBusy(false);
            if (inputRef.current) inputRef.current.value = '';
        }
    };

    return (
        <>
            <div className="pf-card">
                <div className="pf-card-head">
                    <div className="pf-card-title">إضافة أشعة أو صورة</div>
                </div>
                <Field label="النوع" group>
                    <Chips
                        options={['أشعة', 'صورة', 'مستند']}
                        value={kind === 'xray' ? 'أشعة' : kind === 'photo' ? 'صورة' : 'مستند'}
                        onChange={(v) => setKind(v === 'أشعة' ? 'xray' : v === 'صورة' ? 'photo' : 'document')}
                    />
                </Field>
                <Field label="ملاحظة">
                    <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: أشعة بانوراما" />
                </Field>
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="pf-file"
                    onChange={(e) => pick(e.target.files ? e.target.files[0] : null)}
                />
                <div className="cl-form-actions">
                    <Btn tone="primary" disabled={busy} onClick={() => inputRef.current && inputRef.current.click()}>
                        {busy ? 'بيرفع…' : 'اختار ملف'}
                    </Btn>
                </div>
                {error ? <div className="cl-err">{error}</div> : null}
            </div>

            {rows.length === 0 ? (
                <Empty title="مفيش أشعة" hint="ارفع الأشعة والصور هنا تفضل في ملف المريض." />
            ) : (
                <div className="pf-files">
                    {rows.map((f) => (
                        <FileTile key={f.id} file={f} />
                    ))}
                </div>
            )}
        </>
    );
}

function FileTile({ file }: { file: Attachment }) {
    const s = useStore();
    const [url, setUrl] = React.useState('');
    const [error, setError] = React.useState('');
    const isImage = file.mime.indexOf('image') === 0;

    React.useEffect(() => {
        let alive = true;
        s.openFile(file.storage_path)
            .then((u) => {
                if (alive) setUrl(u);
            })
            .catch((e: Error) => {
                if (alive) setError(e.message);
            });
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [file.storage_path]);

    return (
        <div className="pf-file-tile">
            {isImage && url ? <img src={url} alt={file.note || file.file_name} /> : <div className="pf-file-doc">ملف</div>}
            <div className="pf-file-meta">
                <div className="pf-file-name">{file.note || file.file_name}</div>
                <div className="pf-card-hint">
                    {arDay(file.created_at)}
                    {file.size ? ' · ' + Math.round(file.size / 1024) + ' ك.ب' : ''}
                </div>
            </div>
            <div className="pf-item-actions">
                {url ? (
                    <a className="cl-opt cl-opt-sm" href={url} target="_blank" rel="noreferrer" download={file.file_name}>
                        فتح
                    </a>
                ) : null}
                <button type="button" className="cl-opt cl-opt-sm cl-opt-x" onClick={() => s.deleteFile(file.id)}>
                    حذف
                </button>
            </div>
            {error ? <div className="cl-err">{error}</div> : null}
        </div>
    );
}

/* ----------------------------------------------------------------- recalls */

function Recalls({ patientId, rows }: { patientId: string; rows: Recall[] }) {
    const s = useStore();
    const [open, setOpen] = React.useState(false);
    const [reason, setReason] = React.useState(RECALL_REASONS[0]);
    const [due, setDue] = React.useState(todayISO());
    const [note, setNote] = React.useState('');
    const today = todayISO();

    return (
        <>
            <SectionHead
                title={'المتابعة (' + rows.length + ')'}
                action={
                    <Btn tone="primary" small onClick={() => setOpen(!open)}>
                        {open ? 'إغلاق' : '+ متابعة'}
                    </Btn>
                }
            />
            {open ? (
                <div className="cl-form">
                    <Field label="السبب" group>
                        <Chips options={RECALL_REASONS} value={reason} onChange={setReason} />
                    </Field>
                    <div className="cl-form-row">
                        <Field label="الميعاد">
                            <TextInput type="date" value={due} onChange={(e) => setDue(e.target.value)} />
                        </Field>
                        <Field label="ملاحظة">
                            <TextInput value={note} onChange={(e) => setNote(e.target.value)} />
                        </Field>
                    </div>
                    <div className="cl-form-actions">
                        <Btn
                            tone="primary"
                            onClick={() => {
                                s.addRecall({ patient_id: patientId, reason, due_date: due, status: 'pending', note: note.trim(), done_at: '' });
                                setNote('');
                                setOpen(false);
                            }}
                        >
                            حفظ المتابعة
                        </Btn>
                    </div>
                </div>
            ) : null}

            {rows.length === 0 ? (
                <Empty title="مفيش متابعات" hint="حدد ميعاد متابعة للمريض." />
            ) : (
                <ul className="cl-list">
                    {rows
                        .slice()
                        .sort((a, b) => (a.due_date < b.due_date ? -1 : 1))
                        .map((r) => (
                            <li key={r.id} className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">{r.reason}</div>
                                    <div className="cl-row-meta">
                                        {arDay(r.due_date)}
                                        {r.note ? ' · ' + r.note : ''}
                                    </div>
                                </div>
                                <div className="pf-item-actions">
                                    {r.status === 'pending' && r.due_date < today ? <Chip tone="red">متأخرة</Chip> : null}
                                    <button
                                        type="button"
                                        className={'cl-opt cl-opt-sm' + (r.status === 'done' ? ' is-on' : '')}
                                        onClick={() => s.setRecallStatus(r.id, r.status === 'done' ? 'pending' : 'done')}
                                    >
                                        {r.status === 'done' ? 'اتعملت' : 'خلصها'}
                                    </button>
                                    <button type="button" className="cl-opt cl-opt-sm cl-opt-x" onClick={() => s.deleteRecall(r.id)}>
                                        حذف
                                    </button>
                                </div>
                            </li>
                        ))}
                </ul>
            )}
        </>
    );
}

/* ------------------------------------------------------------------- forms */

export function PatientForm({ patient, onDone }: { patient?: Patient; onDone: (id: string) => void }) {
    const s = useStore();
    const [form, setForm] = React.useState({
        name: patient ? patient.name : '',
        phone: patient && patient.phone ? patient.phone : '',
        age: patient && patient.age ? patient.age : '',
        sex: patient && patient.sex === 'f' ? 'f' : 'm',
        alerts: patient && patient.alerts ? patient.alerts : '',
        notes: patient && patient.notes ? patient.notes : '',
        birth_date: patient && patient.birth_date ? patient.birth_date : '',
        address: patient && patient.address ? patient.address : '',
        occupation: patient && patient.occupation ? patient.occupation : '',
        medical_history: patient && patient.medical_history ? patient.medical_history : '',
        allergies: patient && patient.allergies ? patient.allergies : '',
        medications: patient && patient.medications ? patient.medications : '',
        referring_doctor: patient && patient.referring_doctor ? patient.referring_doctor : '',
        smoker: !!(patient && patient.smoker),
        pregnant: !!(patient && patient.pregnant),
    });
    const [err, setErr] = React.useState('');
    const set = (k: keyof typeof form, v: string | boolean) => setForm({ ...form, [k]: v });

    const save = () => {
        if (!form.name.trim()) {
            setErr('اكتب اسم المريض الأول.');
            return;
        }
        const id = s.savePatient({
            id: patient ? patient.id : undefined,
            name: form.name.trim(),
            phone: form.phone.trim(),
            age: form.age.trim(),
            sex: form.sex === 'f' ? 'f' : 'm',
            alerts: form.alerts.trim(),
            notes: form.notes.trim(),
            birth_date: form.birth_date,
            address: form.address.trim(),
            occupation: form.occupation.trim(),
            medical_history: form.medical_history.trim(),
            allergies: form.allergies.trim(),
            medications: form.medications.trim(),
            referring_doctor: form.referring_doctor.trim(),
            smoker: form.smoker,
            pregnant: form.pregnant,
        });
        onDone(id);
    };

    return (
        <div className="cl-form">
            <div className="cl-form-title">{patient ? 'تعديل بيانات المريض' : 'مريض جديد'}</div>
            <Field label="اسم المريض">
                <TextInput value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="مثال: أحمد محمود" />
            </Field>
            <div className="cl-form-row">
                <Field label="الموبايل">
                    <TextInput value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="01xxxxxxxxx" inputMode="tel" />
                </Field>
                <Field label="السن">
                    <TextInput value={form.age} onChange={(e) => set('age', e.target.value)} inputMode="numeric" placeholder="34" />
                </Field>
            </div>
            <div className="cl-form-row">
                <Field label="تاريخ الميلاد">
                    <TextInput type="date" value={form.birth_date} onChange={(e) => set('birth_date', e.target.value)} />
                </Field>
                <Field label="النوع" group>
                    <Chips options={['ذكر', 'أنثى']} value={form.sex === 'f' ? 'أنثى' : 'ذكر'} onChange={(v) => set('sex', v === 'أنثى' ? 'f' : 'm')} />
                </Field>
            </div>
            <Field label="العنوان">
                <TextInput value={form.address} onChange={(e) => set('address', e.target.value)} />
            </Field>
            <div className="cl-form-row">
                <Field label="الوظيفة">
                    <TextInput value={form.occupation} onChange={(e) => set('occupation', e.target.value)} />
                </Field>
                <Field label="محوّل من">
                    <TextInput value={form.referring_doctor} onChange={(e) => set('referring_doctor', e.target.value)} />
                </Field>
            </div>
            <Field label="التاريخ المرضي" hint="ضغط، سكر، قلب، عمليات...">
                <TextArea value={form.medical_history} onChange={(e) => set('medical_history', e.target.value)} />
            </Field>
            <div className="cl-form-row">
                <Field label="حساسية">
                    <TextInput value={form.allergies} onChange={(e) => set('allergies', e.target.value)} placeholder="بنسلين" />
                </Field>
                <Field label="أدوية مزمنة">
                    <TextInput value={form.medications} onChange={(e) => set('medications', e.target.value)} />
                </Field>
            </div>
            <Field label="تنبيهات طبية" hint="تظهر في أول ملف المريض">
                <TextInput value={form.alerts} onChange={(e) => set('alerts', e.target.value)} placeholder="مثال: حساسية بنسلين" />
            </Field>
            <div className="cl-form-row">
                <Field label="مدخن" group>
                    <Chips options={['لا', 'نعم']} value={form.smoker ? 'نعم' : 'لا'} onChange={(v) => set('smoker', v === 'نعم')} />
                </Field>
                <Field label="حامل" group>
                    <Chips options={['لا', 'نعم']} value={form.pregnant ? 'نعم' : 'لا'} onChange={(v) => set('pregnant', v === 'نعم')} />
                </Field>
            </div>
            <Field label="ملاحظات">
                <TextArea value={form.notes} onChange={(e) => set('notes', e.target.value)} />
            </Field>
            {err ? <div className="cl-err">{err}</div> : null}
            <Btn tone="primary" onClick={save}>
                {patient ? 'حفظ التعديل' : 'حفظ المريض'}
            </Btn>
        </div>
    );
}

function VisitForm({ patientId, onDone }: { patientId: string; onDone: () => void }) {
    const s = useStore();
    const [date, setDate] = React.useState(todayISO());
    const [complaint, setComplaint] = React.useState('');
    const [teeth, setTeeth] = React.useState<number[]>([]);
    const catalog = s.procedures.length ? s.procedures.filter((p) => p.active !== false).map((p) => p.name) : PROCEDURES;
    const [procedure, setProcedure] = React.useState(catalog[0] || 'كشف');
    const [charge, setCharge] = React.useState('');
    const [paid, setPaid] = React.useState('');
    const [note, setNote] = React.useState('');
    const id = uid('vs-');
    void id;

    return (
        <div className="cl-form">
            <div className="cl-form-title">زيارة جديدة</div>
            <div className="cl-form-row">
                <Field label="التاريخ">
                    <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </Field>
                <Field label="الإجراء" group>
                    <Chips options={catalog} value={procedure} onChange={setProcedure} />
                </Field>
            </div>
            {s.materialsFor(procedure).length ? (
                <p className="cl-help">
                    هيتخصم من المخزن:{' '}
                    {s
                        .materialsFor(procedure)
                        .map((m) => {
                            const item = s.invItems.filter((i) => i.id === m.item_id)[0];
                            return (item ? item.name : 'صنف') + ' × ' + m.qty;
                        })
                        .join(' · ')}
                </p>
            ) : null}
            <Field label="الشكوى">
                <TextInput value={complaint} onChange={(e) => setComplaint(e.target.value)} placeholder="مثال: ألم في الضرس" />
            </Field>
            <Field label="الأسنان" group hint={teeth.length ? 'مختار: ' + teeth.join('، ') : 'دوس على الضرس عشان تختاره'}>
                <ToothChart
                    statuses={{}}
                    selected={null}
                    onPick={(n) => setTeeth(teeth.indexOf(n) >= 0 ? teeth.filter((x) => x !== n) : teeth.concat([n]).sort((a, b) => a - b))}
                />
            </Field>
            <div className="cl-form-row">
                <Field label="التكلفة">
                    <TextInput value={charge} onChange={(e) => setCharge(e.target.value)} inputMode="decimal" placeholder="0" />
                </Field>
                <Field label="مدفوع الآن">
                    <TextInput value={paid} onChange={(e) => setPaid(e.target.value)} inputMode="decimal" placeholder="0" />
                </Field>
            </div>
            <Field label="ملاحظات">
                <TextInput value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <div className="cl-form-actions">
                <Btn
                    tone="primary"
                    onClick={() => {
                        s.addVisit({
                            patientId,
                            date,
                            complaint: complaint.trim(),
                            teeth,
                            procedure,
                            charge: Number(charge) || 0,
                            note: note.trim(),
                            paid: Number(paid) || 0,
                        });
                        onDone();
                    }}
                >
                    حفظ الزيارة
                </Btn>
                <Btn tone="plain" onClick={onDone}>
                    إلغاء
                </Btn>
            </div>
        </div>
    );
}
