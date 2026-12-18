import React from 'react';
import { CLOUD, CLINIC } from './config';
import { signIn } from './auth';
import type { Session } from './types';
import { Btn, Field, TextInput, ToothMark } from './ui';

export function Login({
    onSignedIn,
    onDevice,
}: {
    onSignedIn: (s: Session) => void;
    onDevice: () => void;
}) {
    const [email, setEmail] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState('');

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!CLOUD.configured) return;
        if (!email.trim() || !password) {
            setError('اكتب الإيميل وكلمة السر.');
            return;
        }
        setBusy(true);
        setError('');
        try {
            const raw = email.trim().toLowerCase();
            const session = await signIn(raw.indexOf('@') >= 0 ? raw : raw + '@elshamy.clinic', password);
            onSignedIn(session);
        } catch (err) {
            setError((err as Error).message || 'الدخول فشل.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="cl-gate">
            <div className="cl-gate-card">
                <div className="cl-gate-mark">
                    <ToothMark />
                </div>
                <div className="cl-gate-title">{CLINIC.name}</div>
                <div className="cl-gate-sub">تطبيق المرضى والمواعيد والحسابات</div>

                {CLOUD.configured ? (
                    <form className="cl-gate-form" onSubmit={submit}>
                        <Field label="الإيميل أو اسم المستخدم">
                            <TextInput
                                type="text"
                                value={email}
                                placeholder="reception1"
                                autoComplete="username"
                                inputMode="email"
                                dir="ltr"
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </Field>
                        <Field label="كلمة السر">
                            <TextInput
                                type="password"
                                value={password}
                                placeholder="********"
                                autoComplete="current-password"
                                dir="ltr"
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </Field>
                        {error ? <div className="cl-err">{error}</div> : null}
                        <Btn tone="primary" type="submit" disabled={busy}>
                            {busy ? 'بيدخل…' : 'دخول'}
                        </Btn>
                        <div className="cl-gate-note">
                            لو مش معاك حساب أو نسيت كلمة السر، كلم د/ أحمد.
                        </div>
                    </form>
                ) : (
                    <div className="cl-gate-form">
                        <div className="cl-gate-alert">
                            السيرفر مش متوصل لسه، فمفيش حساب بيدخل. التطبيق مقفول على الدخول لحد ما قاعدة البيانات
                            تتعمل.
                        </div>
                        <Btn tone="primary" onClick={onDevice}>
                            افتح على الجهاز ده
                        </Btn>
                        <div className="cl-gate-note">
                            في الوضع ده البيانات بتتحفظ في المتصفح على الجهاز ده بس، ومحدش تاني بيشوفها.
                        </div>
                    </div>
                )}
            </div>
            <div className="cl-gate-foot">نسخة مستقلة · {CLINIC.name}</div>
        </div>
    );
}

/** Optional soft gate: shown only when an access code is set in the database. */
export function Gate({ onPass, check }: { onPass: () => void; check: (value: string) => boolean }) {
    const [value, setValue] = React.useState('');
    const [error, setError] = React.useState('');

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (check(value)) {
            onPass();
        } else {
            setError('الكود غلط. جرّب تاني.');
        }
    };

    return (
        <div className="cl-gate">
            <div className="cl-gate-card">
                <div className="cl-gate-mark">
                    <ToothMark />
                </div>
                <div className="cl-gate-title">{CLINIC.name}</div>
                <div className="cl-gate-sub">التطبيق محمي بكود دخول</div>
                <form className="cl-gate-form" onSubmit={submit}>
                    <Field label="كود الدخول">
                        <TextInput value={value} inputMode="numeric" autoComplete="one-time-code" onChange={(e) => setValue(e.target.value)} />
                    </Field>
                    {error ? <div className="cl-err">{error}</div> : null}
                    <Btn tone="primary" type="submit">
                        دخول
                    </Btn>
                    <div className="cl-gate-note">لو مش معاك الكود، كلم د/ أحمد.</div>
                </form>
            </div>
            <div className="cl-gate-foot">نسخة مستقلة · {CLINIC.name}</div>
        </div>
    );
}
