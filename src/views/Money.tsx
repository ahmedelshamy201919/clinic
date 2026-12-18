import React from 'react';
import { useStore } from '../store';
import { addMonths, arDay, arMonth, money, monthKey, num, todayISO } from '../lib';
import { Btn, Chip, Empty, Field, PatientLink, PatientPicker, SectionHead, Stat, TextInput } from '../ui';
import { METHODS } from './Patients';

export function Money() {
    const s = useStore();
    const [month, setMonth] = React.useState(monthKey(todayISO()));
    const [adding, setAdding] = React.useState(false);

    const monthPays = s.pays
        .filter((p) => monthKey(p.date) === month)
        .slice()
        .sort((a, b) => (a.date < b.date ? 1 : -1));
    const income = monthPays.reduce((a, p) => a + (Number(p.amount) || 0), 0);
    const monthVisits = s.visits.filter((v) => monthKey(v.date) === month);
    const charges = monthVisits.reduce((a, v) => a + (Number(v.charge) || 0), 0);
    const outstanding = s.patients.reduce((a, p) => a + Math.max(0, s.balanceOf(p.id)), 0);
    const balances = s.patients
        .map((p) => ({ patient: p, balance: s.balanceOf(p.id) }))
        .filter((x) => x.balance > 0)
        .sort((a, b) => b.balance - a.balance);

    return (
        <div className="cl-view">
            <SectionHead
                title="الحسابات"
                action={
                    <Btn tone="primary" small onClick={() => setAdding(!adding)}>
                        {adding ? 'إغلاق' : '+ دفعة'}
                    </Btn>
                }
            />

            <div className="cl-datebar">
                <button
                    type="button"
                    className="cl-navbtn"
                    aria-label="الشهر السابق"
                    onClick={() => setMonth(monthKey(addMonths(month + '-01', -1)))}
                >
                    <span dir="ltr">›</span>
                </button>
                <div className="cl-datebar-mid">
                    <div className="cl-datebar-date">{arMonth(month + '-01')}</div>
                </div>
                <button
                    type="button"
                    className="cl-navbtn"
                    aria-label="الشهر التالي"
                    onClick={() => setMonth(monthKey(addMonths(month + '-01', 1)))}
                >
                    <span dir="ltr">‹</span>
                </button>
            </div>

            {adding ? <NewPay onDone={() => setAdding(false)} /> : null}

            <div className="cl-grid2">
                <Stat label="المتحصل" value={money(income)} hint={num(monthPays.length) + ' دفعة'} />
                <Stat label="قيمة الزيارات" value={money(charges)} hint={num(monthVisits.length) + ' زيارة'} />
                <Stat label="متأخرات (كل الوقت)" value={money(outstanding)} />
                <Stat label="مرضى عليهم فلوس" value={num(balances.length)} />
            </div>

            <div>
                <SectionHead title="دفعات الشهر" />
                {monthPays.length === 0 ? (
                    <Empty title="مفيش دفعات في الشهر ده" hint="اضغط + دفعة عشان تسجل مبلغ اتدفع." />
                ) : (
                    <ul className="cl-list">
                        {monthPays.map((p) => {
                            const patient = s.patientById(p.patientId);
                            return (
                                <li key={p.id} className="cl-row">
                                    <div className="cl-row-main">
                                        <div className="cl-row-title">
                                            {patient ? <PatientLink id={patient.id} name={patient.name} /> : 'مريض محذوف'}
                                        </div>
                                        <div className="cl-row-meta">
                                            {arDay(p.date)} · {p.method}
                                            {p.note ? ' · ' + p.note : ''}
                                        </div>
                                    </div>
                                    <div className="cl-row-value">{money(p.amount)}</div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            <div>
                <SectionHead title="المتأخرات" />
                {balances.length === 0 ? (
                    <Empty title="مفيش متأخرات" hint="كل المرضى دفعوا." />
                ) : (
                    <ul className="cl-list">
                        {balances.map((x) => (
                            <li key={x.patient.id} className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">
                                        <PatientLink id={x.patient.id} name={x.patient.name} />
                                    </div>
                                    <div className="cl-row-meta">{x.patient.phone || 'بدون رقم'}</div>
                                </div>
                                <Chip tone="red">{money(x.balance)}</Chip>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}

function NewPay({ onDone }: { onDone: () => void }) {
    const s = useStore();
    const [patientId, setPatientId] = React.useState('');
    const [amount, setAmount] = React.useState('');
    const [method, setMethod] = React.useState('كاش');
    const [date, setDate] = React.useState(todayISO());
    const [err, setErr] = React.useState('');
    const save = () => {
        if (!patientId) {
            setErr('اختار المريض.');
            return;
        }
        const value = Number(amount) || 0;
        if (value <= 0) {
            setErr('اكتب مبلغ أكبر من صفر.');
            return;
        }
        s.addPay({ patientId, date, amount: value, method, note: '' });
        onDone();
    };
    return (
        <div className="cl-form">
            <div className="cl-form-title">تسجيل دفعة</div>
            <PatientPicker patients={s.patients} value={patientId} onChange={setPatientId} />
            <div className="cl-form-row">
                <Field label="المبلغ">
                    <TextInput value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0" />
                </Field>
                <Field label="التاريخ">
                    <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </Field>
            </div>
            <Field label="طريقة الدفع" group>
                <div className="cl-chips">
                    {METHODS.map((m) => (
                        <button type="button" key={m} className={'cl-opt' + (method === m ? ' is-on' : '')} onClick={() => setMethod(m)}>
                            {m}
                        </button>
                    ))}
                </div>
            </Field>
            {err ? <div className="cl-err">{err}</div> : null}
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
