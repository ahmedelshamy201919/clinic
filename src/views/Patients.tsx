import React from 'react';
import { useStore } from '../store';
import { arDay, firstWords, money, todayISO, waLink } from '../lib';
import { Back, Btn, Chip, Empty, Field, SectionHead, TextArea, TextInput } from '../ui';
import { ToothChart } from '../ToothChart';
import type { Patient } from '../types';

export const PROCEDURES = ['كشف', 'حشو', 'حشو عصب', 'خلع', 'تنضيف جير', 'تبييض', 'تاج', 'زرع', 'أشعة'];
export const METHODS = ['كاش', 'فيزا', 'انستاباي', 'تحويل'];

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

export function Patients() {
    const s = useStore();
    const [q, setQ] = React.useState('');
    const [openId, setOpenId] = React.useState('');
    const [adding, setAdding] = React.useState(false);
    const open = openId ? s.patientById(openId) : undefined;

    if (open) return <PatientFile patient={open} onBack={() => setOpenId('')} />;

    const query = q.trim();
    const list = s.patients
        .filter((p) => !query || p.name.indexOf(query) >= 0 || (p.phone || '').indexOf(query) >= 0)
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name, 'ar'));

    return (
        <div className="cl-view">
            <SectionHead
                title={'المرضى (' + s.patients.length + ')'}
                action={
                    <Btn tone="primary" small onClick={() => setAdding(!adding)}>
                        {adding ? 'إغلاق' : '+ مريض جديد'}
                    </Btn>
                }
            />
            {adding ? (
                <NewPatient
                    onDone={(id) => {
                        setAdding(false);
                        setOpenId(id);
                    }}
                />
            ) : null}
            <TextInput placeholder="دوّر بالاسم أو الموبايل" value={q} onChange={(e) => setQ(e.target.value)} />
            {list.length === 0 ? (
                <Empty
                    title={query ? 'مفيش نتيجة للبحث' : 'لسه مفيش مرضى'}
                    hint={query ? 'جرّب اسم تاني أو رقم موبايل.' : 'ابدأ بإضافة أول مريض.'}
                />
            ) : (
                <ul className="cl-list">
                    {list.map((p) => {
                        const balance = s.balanceOf(p.id);
                        const lastVisit = s.visits
                            .filter((v) => v.patientId === p.id)
                            .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
                        return (
                            <li key={p.id}>
                                <button type="button" className="cl-row cl-row-btn" onClick={() => setOpenId(p.id)}>
                                    <div className="cl-row-main">
                                        <div className="cl-row-title">{p.name}</div>
                                        <div className="cl-row-meta">
                                            {p.phone || 'بدون رقم'}
                                            {lastVisit ? ' · آخر زيارة ' + arDay(lastVisit.date) : ' · مفيش زيارات'}
                                        </div>
                                    </div>
                                    {balance > 0 ? <Chip tone="red">{money(balance)}</Chip> : <Chip tone="teal">مظبوط</Chip>}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

export function NewPatient({ onDone, initial }: { onDone: (id: string) => void; initial?: Patient }) {
    const s = useStore();
    const [name, setName] = React.useState(initial ? initial.name : '');
    const [phone, setPhone] = React.useState(initial && initial.phone ? initial.phone : '');
    const [age, setAge] = React.useState(initial && initial.age ? initial.age : '');
    const [sex, setSex] = React.useState(initial && initial.sex === 'f' ? 'f' : 'm');
    const [alerts, setAlerts] = React.useState(initial && initial.alerts ? initial.alerts : '');
    const [notes, setNotes] = React.useState(initial && initial.notes ? initial.notes : '');
    const [err, setErr] = React.useState('');
    const save = () => {
        if (!name.trim()) {
            setErr('اكتب اسم المريض الأول.');
            return;
        }
        const id = s.savePatient({
            id: initial ? initial.id : undefined,
            name: name.trim(),
            phone: phone.trim(),
            age: age.trim(),
            sex: sex === 'f' ? 'f' : 'm',
            alerts: alerts.trim(),
            notes: notes.trim(),
        });
        onDone(id);
    };
    return (
        <div className="cl-form">
            <Field label="اسم المريض">
                <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: أحمد محمود" />
            </Field>
            <Field label="الموبايل">
                <TextInput value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01xxxxxxxxx" inputMode="tel" />
            </Field>
            <div className="cl-form-row">
                <Field label="السن">
                    <TextInput value={age} onChange={(e) => setAge(e.target.value)} inputMode="numeric" placeholder="34" />
                </Field>
                <Field label="النوع" group>
                    <Chips options={['ذكر', 'أنثى']} value={sex === 'f' ? 'أنثى' : 'ذكر'} onChange={(v) => setSex(v === 'أنثى' ? 'f' : 'm')} />
                </Field>
            </div>
            <Field label="تنبيهات طبية" hint="حساسية، ضغط، سكر، حمل...">
                <TextInput value={alerts} onChange={(e) => setAlerts(e.target.value)} placeholder="مثال: حساسية بنسلين" />
            </Field>
            <Field label="ملاحظات">
                <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
            {err ? <div className="cl-err">{err}</div> : null}
            <Btn tone="primary" onClick={save}>
                {initial ? 'حفظ التعديل' : 'حفظ المريض'}
            </Btn>
        </div>
    );
}

function PatientFile({ patient, onBack }: { patient: Patient; onBack: () => void }) {
    const s = useStore();
    const [addVisit, setAddVisit] = React.useState(false);
    const [addPay, setAddPay] = React.useState(false);
    const [confirmDelete, setConfirmDelete] = React.useState(false);
    const [editing, setEditing] = React.useState(false);
    const visits = s.visits
        .filter((v) => v.patientId === patient.id)
        .slice()
        .sort((a, b) => (a.date < b.date ? 1 : -1));
    const pays = s.pays
        .filter((p) => p.patientId === patient.id)
        .slice()
        .sort((a, b) => (a.date < b.date ? 1 : -1));
    const balance = s.balanceOf(patient.id);
    const totalCharges = visits.reduce((a, v) => a + (Number(v.charge) || 0), 0);
    const totalPaid = pays.reduce((a, p) => a + (Number(p.amount) || 0), 0);
    const reminder = 'أهلاً ' + firstWords(patient.name) + '، معاك ' + s.settings.clinicName + '. لو محتاج تحجز ميعاد كلمنا.';
    const doctor = s.role === 'doctor';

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
                    <Btn
                        small
                        tone="quiet"
                        onClick={() => {
                            setAddVisit(!addVisit);
                            setAddPay(false);
                            setEditing(false);
                        }}
                    >
                        + زيارة
                    </Btn>
                    {doctor ? (
                        <Btn
                            small
                            tone="quiet"
                            onClick={() => {
                                setAddPay(!addPay);
                                setAddVisit(false);
                                setEditing(false);
                            }}
                        >
                            + دفعة
                        </Btn>
                    ) : null}
                    <Btn
                        small
                        tone="plain"
                        onClick={() => {
                            setEditing(!editing);
                            setAddVisit(false);
                            setAddPay(false);
                        }}
                    >
                        تعديل
                    </Btn>
                </div>
            </div>

            {editing ? <NewPatient initial={patient} onDone={() => setEditing(false)} /> : null}
            {patient.alerts ? <div className="cl-alert">تنبيه: {patient.alerts}</div> : null}
            {patient.notes ? <div className="cl-note">{patient.notes}</div> : null}

            {doctor ? (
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
            ) : null}

            {addVisit ? <VisitForm patientId={patient.id} onDone={() => setAddVisit(false)} /> : null}
            {addPay ? <PayForm patientId={patient.id} onDone={() => setAddPay(false)} /> : null}

            <div>
                <SectionHead title={'الزيارات (' + visits.length + ')'} />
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
                                {doctor ? <div className="cl-row-value">{money(v.charge)}</div> : null}
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {doctor ? (
                <div>
                    <SectionHead title={'الدفعات (' + pays.length + ')'} />
                    {pays.length === 0 ? (
                        <Empty title="مفيش دفعات" hint="اضغط + دفعة لتسجيل مبلغ اتدفع." />
                    ) : (
                        <ul className="cl-list">
                            {pays.map((p) => (
                                <li key={p.id} className="cl-row">
                                    <div className="cl-row-main">
                                        <div className="cl-row-title">{money(p.amount)}</div>
                                        <div className="cl-row-meta">
                                            {arDay(p.date)} · {p.method}
                                            {p.note ? ' · ' + p.note : ''}
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            ) : null}

            {doctor ? (
                <div className="cl-danger-zone">
                    {confirmDelete ? (
                        <div className="cl-confirm">
                            <div>تحذف {patient.name} وكل زياراته ودفعاته؟</div>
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
            ) : null}
        </div>
    );
}

function VisitForm({ patientId, onDone }: { patientId: string; onDone: () => void }) {
    const s = useStore();
    const [date, setDate] = React.useState(todayISO());
    const [complaint, setComplaint] = React.useState('');
    const [teeth, setTeeth] = React.useState<number[]>([]);
    const [procedure, setProcedure] = React.useState('كشف');
    const [charge, setCharge] = React.useState('');
    const [paid, setPaid] = React.useState('');
    const [note, setNote] = React.useState('');
    const doctor = s.role === 'doctor';
    const save = () => {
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
    };
    return (
        <div className="cl-form">
            <div className="cl-form-title">زيارة جديدة</div>
            <div className="cl-form-row">
                <Field label="التاريخ">
                    <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </Field>
                <Field label="الإجراء" group>
                    <Chips options={PROCEDURES} value={procedure} onChange={setProcedure} />
                </Field>
            </div>
            <Field label="الشكوى">
                <TextInput value={complaint} onChange={(e) => setComplaint(e.target.value)} placeholder="مثال: ألم في الضرس" />
            </Field>
            <Field label="الأسنان" group hint={teeth.length ? 'مختار: ' + teeth.join('، ') : 'دوس على الضرس عشان تختاره'}>
                <ToothChart value={teeth} onChange={setTeeth} />
            </Field>
            {doctor ? (
                <div className="cl-form-row">
                    <Field label="التكلفة">
                        <TextInput value={charge} onChange={(e) => setCharge(e.target.value)} inputMode="decimal" placeholder="0" />
                    </Field>
                    <Field label="مدفوع الآن">
                        <TextInput value={paid} onChange={(e) => setPaid(e.target.value)} inputMode="decimal" placeholder="0" />
                    </Field>
                </div>
            ) : null}
            <Field label="ملاحظات">
                <TextInput value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <div className="cl-form-actions">
                <Btn tone="primary" onClick={save}>
                    حفظ الزيارة
                </Btn>
                <Btn tone="plain" onClick={onDone}>
                    إلغاء
                </Btn>
            </div>
        </div>
    );
}

function PayForm({ patientId, onDone }: { patientId: string; onDone: () => void }) {
    const s = useStore();
    const [date, setDate] = React.useState(todayISO());
    const [amount, setAmount] = React.useState('');
    const [method, setMethod] = React.useState('كاش');
    const [note, setNote] = React.useState('');
    const save = () => {
        const value = Number(amount) || 0;
        if (value <= 0) return;
        s.addPay({ patientId, date, amount: value, method, note: note.trim() });
        onDone();
    };
    return (
        <div className="cl-form">
            <div className="cl-form-title">تسجيل دفعة</div>
            <div className="cl-form-row">
                <Field label="المبلغ">
                    <TextInput value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0" />
                </Field>
                <Field label="التاريخ">
                    <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </Field>
            </div>
            <Field label="طريقة الدفع" group>
                <Chips options={METHODS} value={method} onChange={setMethod} />
            </Field>
            <Field label="ملاحظات">
                <TextInput value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <div className="cl-form-actions">
                <Btn tone="primary" onClick={save}>
                    حفظ الدفعة
                </Btn>
                <Btn tone="plain" onClick={onDone}>
                    إلغاء
                </Btn>
            </div>
        </div>
    );
}
