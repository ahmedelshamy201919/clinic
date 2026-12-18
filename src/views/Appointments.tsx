import React from 'react';
import { useStore } from '../store';
import { addDays, arDay, arTime, arWeekday, firstWords, todayISO, waLink } from '../lib';
import { Btn, Chip, Empty, Field, PatientLink, PatientPicker, SectionHead, TextInput } from '../ui';
import { STATUS_LABEL, STATUS_TONE } from './status';
import type { ApptStatus } from '../types';

export function Appointments() {
    const s = useStore();
    const [date, setDate] = React.useState(todayISO());
    const [adding, setAdding] = React.useState(false);
    const list = s.appts
        .filter((a) => a.date === date)
        .slice()
        .sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));

    const reminderFor = (patientId: string, time: string) => {
        const p = s.patientById(patientId);
        const text = s.settings.reminder
            .replace('{clinic}', s.settings.clinicName)
            .replace('{date}', arDay(date))
            .replace('{time}', arTime(time))
            .replace('{name}', p ? firstWords(p.name) : '');
        return waLink(p ? p.phone : '', text);
    };

    return (
        <div className="cl-view">
            <SectionHead
                title="المواعيد"
                action={
                    <Btn tone="primary" small onClick={() => setAdding(!adding)}>
                        {adding ? 'إغلاق' : '+ ميعاد جديد'}
                    </Btn>
                }
            />

            <div className="cl-datebar">
                <button type="button" className="cl-navbtn" aria-label="اليوم السابق" onClick={() => setDate(addDays(date, -1))}>
                    <span dir="ltr">›</span>
                </button>
                <div className="cl-datebar-mid">
                    <div className="cl-datebar-day">{arWeekday(date)}</div>
                    <div className="cl-datebar-date">{arDay(date)}</div>
                </div>
                <button type="button" className="cl-navbtn" aria-label="اليوم التالي" onClick={() => setDate(addDays(date, 1))}>
                    <span dir="ltr">‹</span>
                </button>
            </div>
            {date !== todayISO() ? (
                <button type="button" className="cl-link cl-link-btn" onClick={() => setDate(todayISO())}>
                    ارجع للنهارده
                </button>
            ) : null}

            {adding ? <NewAppt date={date} onDone={() => setAdding(false)} /> : null}

            {list.length === 0 ? (
                <Empty title="مفيش مواعيد في اليوم ده" hint="اضغط + ميعاد جديد عشان تحجز." />
            ) : (
                <ul className="cl-list">
                    {list.map((a) => {
                        const p = s.patientById(a.patientId);
                        return (
                            <li key={a.id} className="cl-appt">
                                <div className="cl-appt-top">
                                    <div className="cl-appt-time">{arTime(a.time)}</div>
                                    <div className="cl-appt-main">
                                        <div className="cl-row-title">
                                            {p ? <PatientLink id={p.id} name={p.name} /> : 'مريض محذوف'}
                                        </div>
                                        <div className="cl-row-meta">
                                            {p && p.phone ? p.phone : 'بدون رقم'}
                                            {a.note ? ' · ' + a.note : ''}
                                        </div>
                                    </div>
                                    <Chip tone={STATUS_TONE[a.status]}>{STATUS_LABEL[a.status]}</Chip>
                                </div>
                                <div className="cl-appt-actions">
                                    {(['arrived', 'done', 'cancelled'] as ApptStatus[]).map((st) => (
                                        <button
                                            type="button"
                                            key={st}
                                            className={'cl-opt cl-opt-sm' + (a.status === st ? ' is-on' : '')}
                                            onClick={() => s.setApptStatus(a.id, st)}
                                        >
                                            {STATUS_LABEL[st]}
                                        </button>
                                    ))}
                                    {p && p.phone ? (
                                        <a className="cl-opt cl-opt-sm" href={reminderFor(a.patientId, a.time)} target="_blank" rel="noreferrer">
                                            تذكير
                                        </a>
                                    ) : null}
                                    <button type="button" className="cl-opt cl-opt-sm cl-opt-x" onClick={() => s.deleteAppt(a.id)}>
                                        حذف
                                    </button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

function NewAppt({ date, onDone }: { date: string; onDone: () => void }) {
    const s = useStore();
    const [patientId, setPatientId] = React.useState('');
    const [time, setTime] = React.useState('17:00');
    const [note, setNote] = React.useState('');
    const [err, setErr] = React.useState('');
    const save = () => {
        if (!patientId) {
            setErr('اختار المريض الأول.');
            return;
        }
        s.addAppt({ patientId, date, time, note: note.trim() });
        onDone();
    };
    return (
        <div className="cl-form">
            <div className="cl-form-title">ميعاد جديد · {arDay(date)}</div>
            <PatientPicker patients={s.patients} value={patientId} onChange={setPatientId} />
            <div className="cl-form-row">
                <Field label="الساعة">
                    <TextInput type="time" value={time} onChange={(e) => setTime(e.target.value)} />
                </Field>
                <Field label="ملاحظات">
                    <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="سبب الزيارة" />
                </Field>
            </div>
            {err ? <div className="cl-err">{err}</div> : null}
            <div className="cl-form-actions">
                <Btn tone="primary" onClick={save}>
                    حجز الميعاد
                </Btn>
                <Btn tone="plain" onClick={onDone}>
                    إلغاء
                </Btn>
            </div>
        </div>
    );
}
