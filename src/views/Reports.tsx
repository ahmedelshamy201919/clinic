import React from 'react';
import { useStore } from '../store';
import { addMonths, money, monthKey, num, todayISO } from '../lib';
import { Btn, Empty, Field, PatientLink, SectionHead, Stat, TextInput } from '../ui';

function csvCell(v: string | number): string {
    const s = String(v).replace(/"/g, '""');
    return '"' + s + '"';
}

function download(name: string, rows: (string | number)[][]): void {
    const body = rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF' + body], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

export function Reports() {
    const s = useStore();
    const [from, setFrom] = React.useState(monthKey(todayISO()) + '-01');
    const [to, setTo] = React.useState(todayISO());

    const inRange = (d: string) => !!d && d >= from && d <= to;

    const pays = s.pays.filter((p) => inRange(p.date));
    const cashIn = s.cash.filter((c) => c.kind === 'in' && inRange(c.date));
    const cashOut = s.cash.filter((c) => c.kind === 'out' && inRange(c.date));
    const visits = s.visits.filter((v) => inRange(v.date));
    const newPatients = s.patients.filter((p) => inRange(p.createdAt));
    const labs = s.labs.filter((l) => inRange(l.sent_date || l.due_date || ''));

    const income = pays.reduce((a, p) => a + (Number(p.amount) || 0), 0) + cashIn.reduce((a, c) => a + (Number(c.amount) || 0), 0);
    const expenses = cashOut.reduce((a, c) => a + (Number(c.amount) || 0), 0);
    const net = income - expenses;
    const outstanding = s.patients.reduce((a, p) => a + Math.max(0, s.balanceOf(p.id)), 0);
    const visitsValue = visits.reduce((a, v) => a + (Number(v.charge) || 0), 0);

    const methods = ['كاش', 'فيزا', 'انستاباي', 'تحويل'];
    const byMethod = methods
        .map((m) => ({
            m,
            total:
                pays.filter((p) => p.method === m).reduce((a, p) => a + (Number(p.amount) || 0), 0) +
                cashIn.filter((c) => c.method === m).reduce((a, c) => a + (Number(c.amount) || 0), 0),
        }))
        .filter((x) => x.total > 0);

    const procNames: string[] = [];
    visits.forEach((v) => {
        const name = (v.procedure || 'غير محدد').trim();
        if (procNames.indexOf(name) < 0) procNames.push(name);
    });
    const byProcedure = procNames
        .map((name) => {
            const rows = visits.filter((v) => (v.procedure || 'غير محدد').trim() === name);
            return { name, count: rows.length, total: rows.reduce((a, v) => a + (Number(v.charge) || 0), 0) };
        })
        .sort((a, b) => b.count - a.count);

    const cats: string[] = [];
    cashOut.forEach((c) => {
        const cat = c.category || 'أخرى';
        if (cats.indexOf(cat) < 0) cats.push(cat);
    });
    const byCategory = cats
        .map((cat) => ({
            cat,
            total: cashOut.filter((c) => (c.category || 'أخرى') === cat).reduce((a, c) => a + (Number(c.amount) || 0), 0),
        }))
        .sort((a, b) => b.total - a.total);

    const byPatient = s.patients
        .map((p) => ({
            patient: p,
            paid: pays.filter((x) => x.patientId === p.id).reduce((a, x) => a + (Number(x.amount) || 0), 0),
        }))
        .filter((x) => x.paid > 0)
        .sort((a, b) => b.paid - a.paid)
        .slice(0, 8);

    const low = s.lowStock();

    const exportCsv = () => {
        const rows: (string | number)[][] = [
            ['تقرير عيادة ' + s.settings.clinicName],
            ['من', from, 'إلى', to],
            [],
            ['البند', 'القيمة'],
            ['الإيراد', income],
            ['المصاريف', expenses],
            ['الصافي', net],
            ['قيمة الزيارات', visitsValue],
            ['عدد الزيارات', visits.length],
            ['مرضى جداد', newPatients.length],
            ['متأخرات (كل الوقت)', outstanding],
            [],
            ['الإيراد حسب طريقة الدفع'],
            ['الطريقة', 'المبلغ'],
            ...byMethod.map((x) => [x.m, x.total]),
            [],
            ['الإيراد حسب الإجراء'],
            ['الإجراء', 'عدد', 'القيمة'],
            ...byProcedure.map((x) => [x.name, x.count, x.total]),
            [],
            ['المصاريف حسب البند'],
            ['البند', 'المبلغ'],
            ...byCategory.map((x) => [x.cat, x.total]),
            [],
            ['أكثر المرضى تحصيلًا'],
            ['المريض', 'المدفوع'],
            ...byPatient.map((x) => [x.patient.name, x.paid]),
        ];
        download('clinic-report-' + from + '_' + to + '.csv', rows);
    };

    return (
        <div className="cl-view">
            <SectionHead
                title="التقارير"
                action={
                    <Btn tone="plain" small onClick={exportCsv}>
                        تنزيل CSV
                    </Btn>
                }
            />

            <div className="cl-form">
                <div className="cl-form-row">
                    <Field label="من">
                        <TextInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                    </Field>
                    <Field label="إلى">
                        <TextInput type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                    </Field>
                </div>
                <div className="cl-chips">
                    <button
                        type="button"
                        className="cl-opt"
                        onClick={() => {
                            setFrom(monthKey(todayISO()) + '-01');
                            setTo(todayISO());
                        }}
                    >
                        الشهر ده
                    </button>
                    <button
                        type="button"
                        className="cl-opt"
                        onClick={() => {
                            const prev = monthKey(addMonths(todayISO(), -1));
                            setFrom(prev + '-01');
                            setTo(prev + '-31');
                        }}
                    >
                        الشهر اللي فات
                    </button>
                    <button
                        type="button"
                        className="cl-opt"
                        onClick={() => {
                            setFrom(todayISO().slice(0, 4) + '-01-01');
                            setTo(todayISO());
                        }}
                    >
                        السنة
                    </button>
                </div>
            </div>

            <div className="cl-grid2">
                <Stat label="الإيراد" value={money(income)} hint={num(pays.length + cashIn.length) + ' حركة'} />
                <Stat label="المصاريف" value={money(expenses)} hint={num(cashOut.length) + ' مصروف'} />
                <Stat label="الصافي" value={money(net)} />
                <Stat label="قيمة الزيارات" value={money(visitsValue)} hint={num(visits.length) + ' زيارة'} />
                <Stat label="مرضى جداد" value={num(newPatients.length)} />
                <Stat label="متأخرات" value={money(outstanding)} hint="كل الوقت" />
            </div>

            <div>
                <SectionHead title="الإيراد حسب طريقة الدفع" />
                {byMethod.length === 0 ? (
                    <Empty title="مفيش إيراد في الفترة دي" />
                ) : (
                    <ul className="cl-list">
                        {byMethod.map((x) => (
                            <li key={x.m} className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">{x.m}</div>
                                </div>
                                <div className="cl-row-value">{money(x.total)}</div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <div>
                <SectionHead title="الإيراد حسب الإجراء" />
                {byProcedure.length === 0 ? (
                    <Empty title="مفيش زيارات في الفترة دي" />
                ) : (
                    <ul className="cl-list">
                        {byProcedure.map((x) => (
                            <li key={x.name} className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">{x.name}</div>
                                    <div className="cl-row-meta">{num(x.count)} مرة</div>
                                </div>
                                <div className="cl-row-value">{money(x.total)}</div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <div>
                <SectionHead title="المصاريف حسب البند" />
                {byCategory.length === 0 ? (
                    <Empty title="مفيش مصاريف في الفترة دي" />
                ) : (
                    <ul className="cl-list">
                        {byCategory.map((x) => (
                            <li key={x.cat} className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">{x.cat}</div>
                                </div>
                                <div className="cl-row-value">{money(x.total)}</div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <div>
                <SectionHead title="أكثر المرضى تحصيلًا" />
                {byPatient.length === 0 ? (
                    <Empty title="مفيش دفعات في الفترة دي" />
                ) : (
                    <ul className="cl-list">
                        {byPatient.map((x) => (
                            <li key={x.patient.id} className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">
                                        <PatientLink id={x.patient.id} name={x.patient.name} />
                                    </div>
                                </div>
                                <div className="cl-row-value">{money(x.paid)}</div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <div className="cl-grid2">
                <Stat label="قيمة المخزون" value={money(s.invValue())} />
                <Stat label="أصناف تحت الحد" value={num(low.length)} hint={low.length ? low[0].item.name + '…' : 'كله تمام'} />
                <Stat label="حالات معمل" value={num(labs.length)} hint={money(labs.reduce((a, l) => a + (Number(l.cost) || 0), 0))} />
                <Stat label="متابعات مستحقة" value={num(s.recalls.filter((r) => r.status === 'pending' && r.due_date <= to).length)} />
            </div>
        </div>
    );
}
