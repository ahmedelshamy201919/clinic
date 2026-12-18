import React from 'react';
import { useStore } from '../store';
import { addMonths, arMonth, money, monthKey, num, todayISO } from '../lib';
import { Btn, Chip, Empty, Field, PatientLink, SectionHead, Stat, TextInput } from '../ui';
import { METHODS } from './Patients';

const EXPENSE_CATS = ['معمل', 'مستلزمات', 'مرتبات', 'إيجار', 'كهرباء ومياه', 'صيانة', 'مواصلات', 'تسويق', 'أخرى'];

export function Treasury() {
    const s = useStore();
    const [month, setMonth] = React.useState(monthKey(todayISO()));
    const [adding, setAdding] = React.useState<'' | 'out' | 'in'>('');

    const inMonth = (d: string) => monthKey(d) === month;
    const pays = s.pays.filter((p) => inMonth(p.date));
    const cashIn = s.cash.filter((c) => c.kind === 'in' && inMonth(c.date));
    const cashOut = s.cash.filter((c) => c.kind === 'out' && inMonth(c.date));

    const income = pays.reduce((a, p) => a + (Number(p.amount) || 0), 0) + cashIn.reduce((a, c) => a + (Number(c.amount) || 0), 0);
    const expenses = cashOut.reduce((a, c) => a + (Number(c.amount) || 0), 0);
    const balance =
        s.pays.reduce((a, p) => a + (Number(p.amount) || 0), 0) +
        s.cash.reduce((a, c) => a + (c.kind === 'in' ? Number(c.amount) || 0 : -(Number(c.amount) || 0)), 0);

    type Entry = { id: string; date: string; label: string; sub: string; amount: number; kind: 'in' | 'out'; link?: string; cashId?: string };
    const entries: Entry[] = [
        ...pays.map((p) => {
            const patient = s.patientById(p.patientId);
            return {
                id: p.id,
                date: p.date,
                label: patient ? patient.name : 'مريض محذوف',
                sub: 'دفعة · ' + p.method + (p.note ? ' · ' + p.note : ''),
                amount: Number(p.amount) || 0,
                kind: 'in' as const,
                link: patient ? patient.id : undefined,
            };
        }),
        ...cashIn.map((c) => ({
            id: c.id,
            date: c.date,
            label: c.category || 'إيداع نقدي',
            sub: c.method + (c.note ? ' · ' + c.note : '') + (c.created_by ? ' · ' + c.created_by : ''),
            amount: Number(c.amount) || 0,
            kind: 'in' as const,
            cashId: c.id,
        })),
        ...cashOut.map((c) => ({
            id: c.id,
            date: c.date,
            label: c.category || 'مصروف',
            sub: c.method + (c.note ? ' · ' + c.note : '') + (c.created_by ? ' · ' + c.created_by : ''),
            amount: Number(c.amount) || 0,
            kind: 'out' as const,
            cashId: c.id,
        })),
    ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

    const byCat = EXPENSE_CATS.map((cat) => ({
        cat,
        total: cashOut.filter((c) => (c.category || 'أخرى') === cat).reduce((a, c) => a + (Number(c.amount) || 0), 0),
    })).filter((x) => x.total > 0);

    return (
        <div className="cl-view">
            <SectionHead
                title="الخزينة"
                action={
                    <div className="cl-form-actions">
                        <Btn tone="primary" small onClick={() => setAdding(adding === 'out' ? '' : 'out')}>
                            {adding === 'out' ? 'إغلاق' : '+ مصروف'}
                        </Btn>
                        <Btn tone="plain" small onClick={() => setAdding(adding === 'in' ? '' : 'in')}>
                            + إيداع
                        </Btn>
                    </div>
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

            {adding ? <NewCash kind={adding} onDone={() => setAdding('')} /> : null}

            <div className="cl-grid2">
                <Stat label="رصيد الخزينة" value={money(balance)} hint="كل الحركات" />
                <Stat label="دخل الشهر" value={money(income)} hint={num(pays.length + cashIn.length) + ' حركة'} />
                <Stat label="مصاريف الشهر" value={money(expenses)} hint={num(cashOut.length) + ' مصروف'} />
                <Stat label="صافي الشهر" value={money(income - expenses)} />
            </div>

            {byCat.length ? (
                <div className="cl-form">
                    <div className="cl-form-title">المصاريف على إيه</div>
                    <ul className="cl-list">
                        {byCat.map((x) => (
                            <li key={x.cat} className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">{x.cat}</div>
                                </div>
                                <div className="cl-row-value">{money(x.total)}</div>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}

            <div>
                <SectionHead title="حركة الخزينة" />
                {entries.length === 0 ? (
                    <Empty title="مفيش حركة في الشهر ده" hint="الدفعات اللي بتتسجل في الحسابات بتظهر هنا، وتقدر تضيف مصروف أو إيداع." />
                ) : (
                    <ul className="cl-list">
                        {entries.map((e) => (
                            <li key={e.id} className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">
                                        {e.link ? <PatientLink id={e.link} name={e.label} /> : e.label}
                                    </div>
                                    <div className="cl-row-meta">
                                        {e.date} · {e.sub}
                                    </div>
                                </div>
                                <div className="inv-actions">
                                    <Chip tone={e.kind === 'in' ? 'teal' : 'red'}>
                                        {e.kind === 'in' ? '+' : '−'} {money(e.amount)}
                                    </Chip>
                                    {e.cashId ? (
                                        <button
                                            type="button"
                                            className="cl-opt cl-opt-sm cl-opt-x"
                                            onClick={() => s.deleteCash(e.cashId as string)}
                                        >
                                            حذف
                                        </button>
                                    ) : null}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}

function NewCash({ kind, onDone }: { kind: 'in' | 'out'; onDone: () => void }) {
    const s = useStore();
    const [date, setDate] = React.useState(todayISO());
    const [amount, setAmount] = React.useState('');
    const [category, setCategory] = React.useState(kind === 'out' ? 'مستلزمات' : 'إيداع');
    const [method, setMethod] = React.useState('كاش');
    const [note, setNote] = React.useState('');
    const [err, setErr] = React.useState('');

    const save = () => {
        const value = Number(amount) || 0;
        if (value <= 0) {
            setErr('اكتب مبلغ أكبر من صفر.');
            return;
        }
        s.addCash({ date, kind, amount: value, method, category, note: note.trim() });
        onDone();
    };

    return (
        <div className="cl-form">
            <div className="cl-form-title">{kind === 'out' ? 'مصروف جديد' : 'إيداع في الخزينة'}</div>
            <div className="cl-form-row">
                <Field label="المبلغ">
                    <TextInput value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0" />
                </Field>
                <Field label="التاريخ">
                    <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </Field>
            </div>
            <Field label="البند" group>
                <div className="cl-chips">
                    {(kind === 'out' ? EXPENSE_CATS : ['إيداع', 'تحصيل قديم', 'أخرى']).map((c) => (
                        <button type="button" key={c} className={'cl-opt' + (category === c ? ' is-on' : '')} onClick={() => setCategory(c)}>
                            {c}
                        </button>
                    ))}
                </div>
            </Field>
            <Field label="طريقة الدفع" group>
                <div className="cl-chips">
                    {METHODS.map((m) => (
                        <button type="button" key={m} className={'cl-opt' + (method === m ? ' is-on' : '')} onClick={() => setMethod(m)}>
                            {m}
                        </button>
                    ))}
                </div>
            </Field>
            <Field label="ملاحظة">
                <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder={kind === 'out' ? 'مثال: فاتورة معمل' : 'مثال: عهدة'} />
            </Field>
            {err ? <div className="cl-err">{err}</div> : null}
            <div className="cl-form-actions">
                <Btn tone="primary" onClick={save}>
                    حفظ
                </Btn>
                <Btn tone="plain" onClick={onDone}>
                    إلغاء
                </Btn>
            </div>
        </div>
    );
}
