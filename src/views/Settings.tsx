import React from 'react';
import { DEFAULT_SETTINGS } from '../backend';
import { useStore } from '../store';
import { bytesOf, num } from '../lib';
import { Btn, Chip, CopyButton, Field, SectionHead, TextArea, TextInput } from '../ui';
import type { Backup, Session } from '../types';

export function Settings({ account, onSignOut }: { account: Session | null; onSignOut: () => void }) {
    const s = useStore();
    const doctor = s.role === 'doctor';
    const [clinicName, setClinicName] = React.useState(s.settings.clinicName);
    const [doctorName, setDoctorName] = React.useState(s.settings.doctorName);
    const [reminder, setReminder] = React.useState(s.settings.reminder);
    const [saved, setSaved] = React.useState(false);
    const [importText, setImportText] = React.useState('');
    const [msg, setMsg] = React.useState('');
    const [confirmClear, setConfirmClear] = React.useState(false);

    const exportJson = JSON.stringify(
        {
            patients: s.patients,
            visits: s.visits,
            appts: s.appts,
            pays: s.pays,
            settings: s.settings,
            findings: s.findings,
            plans: s.plans,
            items: s.items,
            invoices: s.invoices,
            prescriptions: s.prescriptions,
            labs: s.labs,
            recalls: s.recalls,
            files: s.files,
            procedures: s.procedures,
            invItems: s.invItems,
            invMoves: s.invMoves,
            procMaterials: s.procMaterials,
            cash: s.cash,
        } as Backup,
        null,
        1
    );
    const used = bytesOf(exportJson);

    const saveSettings = () => {
        s.saveSettings({
            clinicName: clinicName.trim() || DEFAULT_SETTINGS.clinicName,
            doctorName: doctorName.trim(),
            reminder,
        });
        setSaved(true);
        setMsg('تم الحفظ.');
        window.setTimeout(() => setSaved(false), 2000);
    };

    const doImport = () => {
        try {
            const parsed = JSON.parse(importText) as Backup;
            if (!parsed || !Array.isArray(parsed.patients)) {
                setMsg('الملف مش شكله صح.');
                return;
            }
            s.replaceAll(parsed);
            setMsg('تم استيراد البيانات. لو فيه صور في النسخة، ارفعها تاني.');
            setImportText('');
        } catch (e) {
            setMsg('الكلام اللي لصقته مش JSON صحيح.');
        }
    };

    return (
        <div className="cl-view">
            <SectionHead title="الحساب" />
            <div className="cl-form">
                <div className="cl-kv">
                    <span>الوضع</span>
                    <span>{s.mode === 'cloud' ? 'متصل بالسيرفر' : 'على الجهاز ده'}</span>
                </div>
                {account ? (
                    <>
                        <div className="cl-kv">
                            <span>الإيميل</span>
                            <span dir="ltr">{account.email}</span>
                        </div>
                        <div className="cl-kv">
                            <span>الصلاحية</span>
                            <span>{account.role === 'doctor' ? 'دكتور (كل حاجة)' : 'سكرتارية (كل حاجة ما عدا الإعدادات)'}</span>
                        </div>
                        <div className="cl-form-actions">
                            <Btn tone="plain" onClick={onSignOut}>
                                خروج من الحساب
                            </Btn>
                        </div>
                    </>
                ) : s.mode === 'cloud' ? (
                    <div className="cl-help">
                        التطبيق مفتوح باللينك: أي حد معاه اللينك يقدر يفتح ويضيف. لو عايز يبقى عليه كود دخول، قوللي وأنا أفعّله
                        من غير ما أعيد بناء التطبيق.
                    </div>
                ) : (
                    <div className="cl-help">
                        انت فاتح التطبيق على الجهاز ده من غير حساب، فمفيش حد تاني بيشوف البيانات دي ومفيش نسخة على سيرفر.
                    </div>
                )}
            </div>

            <SectionHead title="بيانات العيادة" />
            <div className="cl-form">
                <Field label="اسم العيادة">
                    <TextInput value={clinicName} onChange={(e) => setClinicName(e.target.value)} disabled={!doctor} />
                </Field>
                <Field label="اسم الدكتور">
                    <TextInput value={doctorName} onChange={(e) => setDoctorName(e.target.value)} disabled={!doctor} />
                </Field>
                <Field label="رسالة التذكير على واتساب" hint="المتاح: {clinic} و{date} و{time} و{name}">
                    <TextArea value={reminder} onChange={(e) => setReminder(e.target.value)} disabled={!doctor} />
                </Field>
                {doctor ? (
                    <div className="cl-form-actions">
                        <Btn tone="primary" onClick={saveSettings}>
                            حفظ
                        </Btn>
                        {saved ? <Chip tone="teal">اتحفظ</Chip> : null}
                    </div>
                ) : (
                    <div className="cl-help">تعديل بيانات العيادة للدكتور بس.</div>
                )}
            </div>

            <SectionHead title="الإجراءات وأسعارها" />
            <div className="cl-form">
                <div className="cl-help">الأسعار بتظهر كاقتراح وقت تسجيل الزيارة، وتقدر تعدّلها في أي وقت.</div>
                {s.procedures.map((p) => (
                    <ProcRow key={p.id} id={p.id} name={p.name} category={p.category} price={p.price} disabled={!doctor} />
                ))}
                {doctor ? <NewProc /> : null}
            </div>

            <div>
                <SectionHead title="البيانات" />
                <div className="cl-grid2">
                    <div className="cl-stat">
                        <div className="cl-stat-label">مرضى</div>
                        <div className="cl-stat-value">{num(s.patients.length)}</div>
                    </div>
                    <div className="cl-stat">
                        <div className="cl-stat-label">زيارات</div>
                        <div className="cl-stat-value">{num(s.visits.length)}</div>
                    </div>
                    <div className="cl-stat">
                        <div className="cl-stat-label">مواعيد</div>
                        <div className="cl-stat-value">{num(s.appts.length)}</div>
                    </div>
                    <div className="cl-stat">
                        <div className="cl-stat-label">حجم البيانات</div>
                        <div className="cl-stat-value">{Math.round(used / 1024)} ك.ب</div>
                    </div>
                </div>
                <p className="cl-help">
                    {s.mode === 'cloud'
                        ? 'البيانات محفوظة على السيرفر، وبتتفتح من أي جهاز تدخل منه بحسابك.'
                        : 'البيانات محفوظة في المتصفح على الجهاز ده. لو مسحت بيانات المتصفح هتضيع، فخد نسخة من وقت للتاني.'}
                </p>
            </div>

            {doctor ? (
                <div>
                    <SectionHead title="نسخة احتياطية" />
                    <Field label="انسخ الكلام ده واحفظه عندك">
                        <TextArea readOnly value={exportJson} className="cl-json" />
                    </Field>
                    <CopyButton text={exportJson} label="انسخ النسخة" />
                    <Field label="استرجاع نسخة" hint="الصق النسخة هنا واضغط استيراد. الاسترجاع بيستبدل البيانات الحالية كلها.">
                        <TextArea
                            value={importText}
                            onChange={(e) => setImportText(e.target.value)}
                            placeholder='{"patients":[...]}'
                            className="cl-json"
                        />
                    </Field>
                    <div className="cl-form-actions">
                        <Btn tone="plain" onClick={doImport}>
                            استيراد
                        </Btn>
                    </div>
                    {s.mode === 'cloud' ? (
                        <p className="cl-help">
                            الاسترجاع بيستبدل كل البيانات اللي على السيرفر بالنسخة اللي لصقتها. الصور والأشعة نفسها مش جوه النسخة،
                            فبياناتها بترجع لكن الملفات نفسها لأ.
                        </p>
                    ) : null}
                    {msg ? <div className="cl-help">{msg}</div> : null}
                </div>
            ) : null}

            {doctor && s.mode === 'local' ? (
                <div className="cl-danger-zone">
                    {confirmClear ? (
                        <div className="cl-confirm">
                            <div>هتمسح كل المرضى والزيارات والمواعيد والدفعات من الجهاز. متأكد؟</div>
                            <div className="cl-confirm-actions">
                                <Btn
                                    small
                                    tone="danger"
                                    onClick={() => {
                                        s.clearAll();
                                        setConfirmClear(false);
                                        setMsg('تم مسح كل البيانات.');
                                    }}
                                >
                                    امسح الكل
                                </Btn>
                                <Btn small tone="plain" onClick={() => setConfirmClear(false)}>
                                    إلغاء
                                </Btn>
                            </div>
                        </div>
                    ) : (
                        <Btn small tone="plain" onClick={() => setConfirmClear(true)}>
                            مسح كل البيانات
                        </Btn>
                    )}
                </div>
            ) : null}
        </div>
    );
}

function ProcRow({
    id,
    name,
    category,
    price,
    disabled,
}: {
    id: string;
    name: string;
    category: string;
    price: number;
    disabled: boolean;
}) {
    const s = useStore();
    const [value, setValue] = React.useState(String(price || ''));
    return (
        <div className="cl-row">
            <div className="cl-row-main">
                <div className="cl-row-title">{name}</div>
                <div className="cl-row-meta">{category}</div>
            </div>
            <div className="inv-actions">
                <TextInput
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onBlur={() => s.saveProcedure({ id, name, category, price: Number(value) || 0, active: true })}
                    inputMode="decimal"
                    disabled={disabled}
                    className="cl-price"
                />
                {!disabled ? (
                    <button type="button" className="cl-opt cl-opt-sm cl-opt-x" onClick={() => s.deleteProcedure(id)}>
                        حذف
                    </button>
                ) : null}
            </div>
        </div>
    );
}

function NewProc() {
    const s = useStore();
    const [name, setName] = React.useState('');
    const [price, setPrice] = React.useState('');
    const [category, setCategory] = React.useState('علاج');
    return (
        <div className="cl-form-row">
            <Field label="إجراء جديد">
                <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: فينير" />
            </Field>
            <Field label="السعر">
                <TextInput value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="0" />
            </Field>
            <Field label="النوع">
                <select className="cl-input" value={category} onChange={(e) => setCategory(e.target.value)}>
                    {['تشخيص', 'علاج', 'جراحة', 'تركيبات', 'تجميل', 'وقاية', 'متابعة', 'عام'].map((c) => (
                        <option key={c}>{c}</option>
                    ))}
                </select>
            </Field>
            <div className="cl-form-actions">
                <Btn
                    tone="primary"
                    small
                    onClick={() => {
                        if (!name.trim()) return;
                        s.saveProcedure({ name: name.trim(), price: Number(price) || 0, category, active: true });
                        setName('');
                        setPrice('');
                    }}
                >
                    ضيف الإجراء
                </Btn>
            </div>
        </div>
    );
}
