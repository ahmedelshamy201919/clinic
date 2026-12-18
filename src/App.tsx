import React from 'react';
import { CLOUD } from './config';
import { CloudBackend, LocalBackend, fetchAccessCode } from './backend';
import { refresh, savedSession, signOut } from './auth';
import { StoreProvider, useStore } from './store';
import type { Session } from './types';
import { Gate, Login } from './Login';
import { Dashboard } from './views/Dashboard';
import { Patients } from './views/Patients';
import { Appointments } from './views/Appointments';
import { Money } from './views/Money';
import { Settings } from './views/Settings';
import { PatientFile } from './views/PatientFile';
import { Inventory } from './views/Inventory';
import { Treasury } from './views/Treasury';
import { Reports } from './views/Reports';
import { Audit } from './views/Audit';

const MODE_KEY = 'clinic.mode';
const CODE_KEY = 'clinic.code.v1';

export function navigate(path: string): void {
    window.location.hash = '#' + path;
}

export function useRoute(): string {
    const read = () => {
        const raw = (window.location.hash || '').replace(/^#/, '');
        return raw && raw.startsWith('/') ? raw : '/';
    };
    const [route, setRoute] = React.useState(read);
    React.useEffect(() => {
        const onChange = () => {
            setRoute(read());
            window.scrollTo(0, 0);
        };
        window.addEventListener('hashchange', onChange);
        return () => window.removeEventListener('hashchange', onChange);
    }, []);
    return route;
}

function TopBar({ account, onSignOut }: { account: Session | null; onSignOut: () => void }) {
    const s = useStore();
    const who = account ? account.name || account.email : s.mode === 'cloud' ? 'التطبيق المشترك' : 'وضع الجهاز';
    return (
        <div className="cl-top">
            <img className="cl-top-logo" src="./logo-320.png" alt="لوجو العيادة" />
            <div className="cl-top-text">
                <div className="cl-top-name">{s.settings.clinicName}</div>
                <div className="cl-top-sub">
                    {who}
                    {account && s.role === 'secretary' ? ' · سكرتارية' : ''}
                </div>
            </div>
            {account ? (
                <button type="button" className="cl-top-out" onClick={onSignOut}>
                    خروج
                </button>
            ) : null}
        </div>
    );
}

function Tabs({ role }: { role: 'doctor' | 'secretary' }) {
    const route = useRoute();
    const main = [
        { path: '/', label: 'الرئيسية' },
        { path: '/patients', label: 'المرضى' },
        { path: '/appointments', label: 'المواعيد' },
        { path: '/money', label: 'الحسابات' },
        { path: '/inventory', label: 'المخزون' },
    ];
    const more = [
        { path: '/treasury', label: 'الخزينة' },
        { path: '/reports', label: 'التقارير' },
        { path: '/audit', label: 'السجل' },
        { path: '/settings', label: 'إعدادات' },
    ];
    void role;
    return (
        <nav className="cl-tabs" aria-label="أقسام التطبيق">
            {main.map((i) => (
                <a key={i.path} href={'#' + i.path} aria-current={route === i.path ? 'page' : undefined}>
                    {i.label}
                </a>
            ))}
            <span className="cl-tabs-gap" aria-hidden="true" />
            {more.map((i) => (
                <a key={i.path} href={'#' + i.path} aria-current={route === i.path ? 'page' : undefined} className="cl-tab-more">
                    {i.label}
                </a>
            ))}
        </nav>
    );
}

function Banner() {
    const s = useStore();
    if (s.loadError) {
        return (
            <div className="cl-warn cl-warn-red">
                {s.loadError}
                <button type="button" className="cl-link cl-link-btn" onClick={s.reload}>
                    جرّب تاني
                </button>
            </div>
        );
    }
    if (s.saveError) {
        return (
            <div className="cl-warn cl-warn-red">
                آخر حفظ مكمّلش: {s.saveError}
                <button type="button" className="cl-link cl-link-btn" onClick={s.dismissSaveError}>
                    تمام
                </button>
            </div>
        );
    }
    if (s.mode === 'local') {
        return <div className="cl-warn">البيانات محفوظة على الجهاز ده بس. خد نسخة احتياطية من الإعدادات كل فترة.</div>;
    }
    return null;
}

function PatientRoute({ id }: { id: string }) {
    const s = useStore();
    const patient = s.patientById(decodeURIComponent(id));
    if (!patient) {
        return (
            <div className="cl-view">
                <div className="cl-empty">
                    <div className="cl-empty-title">مفيش مريض بالرقم ده</div>
                    <div className="cl-empty-hint">يمكن الملف اتمسح.</div>
                    <a className="cl-btn cl-btn-plain" href="#/patients">
                        كل المرضى
                    </a>
                </div>
            </div>
        );
    }
    return <PatientFile patient={patient} onBack={() => navigate('/patients')} />;
}

function Body({ account, onSignOut }: { account: Session | null; onSignOut: () => void }) {
    const s = useStore();
    const route = useRoute();

    if (!s.ready && !s.loadError) {
        return <div className="cl-loading">بيتم تحميل البيانات…</div>;
    }

    let view: React.ReactNode;
    if (route.indexOf('/patient/') === 0) view = <PatientRoute id={route.slice('/patient/'.length)} />;
    else if (route === '/patients') view = <Patients />;
    else if (route === '/appointments') view = <Appointments />;
    else if (route === '/money') view = <Money />;
    else if (route === '/inventory') view = <Inventory />;
    else if (route === '/treasury') view = <Treasury />;
    else if (route === '/reports') view = <Reports />;
    else if (route === '/audit') view = <Audit />;
    else if (route === '/settings') view = <Settings account={account} onSignOut={onSignOut} />;
    else view = <Dashboard />;

    return (
        <div className="cl-app">
            <TopBar account={account} onSignOut={onSignOut} />
            <Tabs role={s.role} />
            <Banner />
            {view}
            <div className="cl-foot">
                {s.mode === 'local' ? 'نسخة مستقلة · البيانات على الجهاز ده' : 'نسخة مستقلة · متصلة بالسيرفر'}
            </div>
        </div>
    );
}

export function App() {
    const openMode = CLOUD.configured && CLOUD.auth === 'open';
    const accountsMode = CLOUD.configured && CLOUD.auth === 'accounts';

    const [session, setSession] = React.useState<Session | null>(() => (accountsMode ? savedSession() : null));
    const [deviceMode, setDeviceMode] = React.useState<boolean>(() => {
        try {
            return localStorage.getItem(MODE_KEY) === 'device';
        } catch (e) {
            return false;
        }
    });
    const [checked, setChecked] = React.useState(false);
    const [gate, setGate] = React.useState<'checking' | 'pass' | 'locked'>('checking');
    const [requiredCode, setRequiredCode] = React.useState('');

    // Open mode: ask the database whether an access code is set. Empty = open
    // door. A code is remembered on this device once it is entered correctly.
    React.useEffect(() => {
        if (!openMode) return;
        let alive = true;
        fetchAccessCode()
            .then((code) => {
                if (!alive) return;
                setRequiredCode(code);
                let saved = '';
                try {
                    saved = localStorage.getItem(CODE_KEY) || '';
                } catch (e) {
                    saved = '';
                }
                setGate(!code || saved === code ? 'pass' : 'locked');
            })
            .catch(() => {
                if (alive) setGate('pass');
            });
        return () => {
            alive = false;
        };
    }, [openMode]);

    // Accounts mode: a stored session that just expired can be renewed once.
    React.useEffect(() => {
        if (!accountsMode) {
            setChecked(true);
            return;
        }
        if (session) {
            setChecked(true);
            return;
        }
        let alive = true;
        const raw = (() => {
            try {
                const value = localStorage.getItem('clinic.session.v1');
                return value ? (JSON.parse(value) as Session) : null;
            } catch (e) {
                return null;
            }
        })();
        if (!raw || !raw.refreshToken) {
            setChecked(true);
            return;
        }
        refresh(raw)
            .then((next) => {
                if (alive) setSession(next);
            })
            .catch(() => {
                /* stays signed out */
            })
            .finally(() => {
                if (alive) setChecked(true);
            });
        return () => {
            alive = false;
        };
    }, [accountsMode, session]);

    const backend = React.useMemo(() => {
        if (openMode) return new CloudBackend(CLOUD.key, 'doctor');
        if (session) return new CloudBackend(session.accessToken, session.role);
        return new LocalBackend();
    }, [openMode, session]);

    const doSignOut = () => {
        const current = session;
        setSession(null);
        void signOut(current);
    };

    const openDevice = () => {
        try {
            localStorage.setItem(MODE_KEY, 'device');
        } catch (e) {
            /* ignore */
        }
        setDeviceMode(true);
    };

    if (openMode) {
        if (gate === 'checking') return <div className="cl-loading">لحظة…</div>;
        if (gate === 'locked') {
            return (
                <Gate
                    onPass={() => {
                        try {
                            localStorage.setItem(CODE_KEY, requiredCode);
                        } catch (e) {
                            /* ignore */
                        }
                        setGate('pass');
                    }}
                    check={(value) => value.trim() === requiredCode}
                />
            );
        }
        return (
            <StoreProvider backend={backend} role="doctor">
                <Body account={null} onSignOut={doSignOut} />
            </StoreProvider>
        );
    }

    if (accountsMode) {
        if (!checked) return <div className="cl-loading">لحظة…</div>;
        if (!session) return <Login onSignedIn={setSession} onDevice={openDevice} />;
    } else if (!deviceMode) {
        return <Login onSignedIn={setSession} onDevice={openDevice} />;
    }

    return (
        <StoreProvider backend={backend} role={session ? session.role : 'doctor'}>
            <Body account={session} onSignOut={doSignOut} />
        </StoreProvider>
    );
}
