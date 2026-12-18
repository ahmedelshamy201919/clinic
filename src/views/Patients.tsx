import React from 'react';
import { useStore } from '../store';
import { arDay, money } from '../lib';
import { Btn, Chip, Empty, SectionHead, TextInput } from '../ui';
import { PatientFile, PatientForm } from './PatientFile';
import { STATUS_STYLE } from '../dental';

export const METHODS = ['كاش', 'فيزا', 'انستاباي', 'تحويل'];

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
                <PatientForm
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
                        const findings = s.findings.filter((f) => f.patient_id === p.id);
                        const latest: Record<number, string> = {};
                        findings
                            .slice()
                            .sort((a, b) => (a.recorded_at < b.recorded_at ? -1 : 1))
                            .forEach((f) => {
                                latest[f.tooth] = f.status;
                            });
                        const problems = Object.keys(latest).filter((k) => latest[Number(k)] !== 'sound').length;
                        return (
                            <li key={p.id}>
                                <button type="button" className="cl-row cl-row-btn" onClick={() => setOpenId(p.id)}>
                                    <div className="cl-row-main">
                                        <div className="cl-row-title">{p.name}</div>
                                        <div className="cl-row-meta">
                                            {p.phone || 'بدون رقم'}
                                            {lastVisit ? ' · آخر زيارة ' + arDay(lastVisit.date) : ' · مفيش زيارات'}
                                            {problems ? ' · ' + problems + ' ضرس متسجل' : ''}
                                        </div>
                                    </div>
                                    {balance > 0 ? (
                                        <Chip tone="red">{money(balance)}</Chip>
                                    ) : (
                                        <Chip tone="teal">مظبوط</Chip>
                                    )}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
            {s.patients.length > 0 ? (
                <p className="cl-help">
                    {Object.keys(STATUS_STYLE).length ? 'دوس على أي مريض تفتح ملفه الكامل: الأسنان، الخطة، الفواتير، الروشتات، المعمل والأشعة.' : ''}
                </p>
            ) : null}
        </div>
    );
}
