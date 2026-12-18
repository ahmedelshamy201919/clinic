import { useStore } from '../store';
import { arFull, arTime, money, monthKey, num, todayISO } from '../lib';
import { Chip, Empty, PatientLink, SectionHead, Stat } from '../ui';
import { STATUS_LABEL, STATUS_TONE } from './status';

export function Dashboard() {
    const s = useStore();
    const today = todayISO();
    const month = monthKey(today);
    const todayAppts = s.appts
        .filter((a) => a.date === today)
        .sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
    const monthIncome = s.pays
        .filter((p) => monthKey(p.date) === month)
        .reduce((a, p) => a + (Number(p.amount) || 0), 0);
    const outstanding = s.patients.reduce((a, p) => a + Math.max(0, s.balanceOf(p.id)), 0);
    const low = s.lowStock();
    const cashBalance =
        s.pays.reduce((a, p) => a + (Number(p.amount) || 0), 0) +
        s.cash.reduce((a, c) => a + (c.kind === 'in' ? Number(c.amount) || 0 : -(Number(c.amount) || 0)), 0);
    const followUps = s.patients
        .map((p) => ({ patient: p, balance: s.balanceOf(p.id) }))
        .filter((x) => x.balance > 0)
        .sort((a, b) => b.balance - a.balance)
        .slice(0, 4);

    return (
        <div className="cl-view">
            <div className="cl-hello">
                {s.role === 'doctor' ? 'أهلاً يا دكتور، النهارده ' : 'النهارده '}
                {arFull(today)}
            </div>

            {s.patients.length === 0 ? (
                <div className="cl-welcome">
                    <div className="cl-welcome-title">يلا نبدأ</div>
                    <div className="cl-welcome-text">ضيف أول مريض، وبعدها تقدر تحجز مواعيد وتسجل الزيارات والدفعات.</div>
                    <a href="#/patients" className="cl-btn cl-btn-primary">
                        إضافة مريض
                    </a>
                </div>
            ) : null}

            <div className="cl-grid2">
                <Stat
                    label="مواعيد النهارده"
                    value={num(todayAppts.length)}
                    hint={todayAppts.length ? 'أول ميعاد ' + arTime(todayAppts[0].time) : 'مفيش مواعيد'}
                />
                <Stat label="عدد المرضى" value={num(s.patients.length)} />
                <Stat label="إيراد الشهر" value={money(monthIncome)} />
                <Stat
                    label="متأخرات"
                    value={money(outstanding)}
                    hint={outstanding > 0 ? 'عند مرضى لسه مدفعوش' : 'كله متحصل'}
                />
                <Stat label="رصيد الخزينة" value={money(cashBalance)} />
                <Stat
                    label="نواقص المخزون"
                    value={num(low.length)}
                    hint={low.length ? low[0].item.name : 'المخزن تمام'}
                />
            </div>

            <div className="cl-quick">
                <a href="#/patients" className="cl-btn cl-btn-plain">
                    + مريض جديد
                </a>
                <a href="#/appointments" className="cl-btn cl-btn-plain">
                    + ميعاد
                </a>
                <a href="#/money" className="cl-btn cl-btn-plain">
                    + دفعة
                </a>
                <a href="#/treasury" className="cl-btn cl-btn-plain">
                    + مصروف
                </a>
            </div>

            <div>
                <SectionHead
                    title="مواعيد النهارده"
                    action={
                        <a href="#/appointments" className="cl-link">
                            المواعيد كلها
                        </a>
                    }
                />
                {todayAppts.length === 0 ? (
                    <Empty title="مفيش مواعيد النهارده" hint="تقدر تحجز ميعاد جديد من صفحة المواعيد." />
                ) : (
                    <ul className="cl-list">
                        {todayAppts.map((a) => {
                            const p = s.patientById(a.patientId);
                            return (
                                <li key={a.id} className="cl-row">
                                    <div className="cl-row-main">
                                        <div className="cl-row-title">
                                            {p ? <PatientLink id={p.id} name={p.name} /> : 'مريض محذوف'}
                                        </div>
                                        <div className="cl-row-meta">
                                            {arTime(a.time)}
                                            {a.note ? ' · ' + a.note : ''}
                                        </div>
                                    </div>
                                    <Chip tone={STATUS_TONE[a.status]}>{STATUS_LABEL[a.status]}</Chip>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            <div>
                <SectionHead title="محتاجين متابعة" />
                {followUps.length === 0 ? (
                    <Empty title="مفيش متأخرات" hint="كل المرضى حسابهم مقفول." />
                ) : (
                    <ul className="cl-list">
                        {followUps.map((x) => (
                            <li key={x.patient.id} className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">
                                        <PatientLink id={x.patient.id} name={x.patient.name} />
                                    </div>
                                    <div className="cl-row-meta">{x.patient.phone || 'بدون رقم'}</div>
                                </div>
                                <div className="cl-row-value">{money(x.balance)}</div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
