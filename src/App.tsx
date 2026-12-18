import React from 'react';
import { CLOUD } from './config';
import { CloudBackend, LocalBackend } from './backend';
import { refresh, savedSession, signOut } from './auth';
import { StoreProvider, useStore } from './store';
import type { Session } from './types';
import { Login } from './Login';
import { ToothMark } from './ui';
import { Dashboard } from './views/Dashboard';
import { Patients } from './views/Patients';
import { Appointments } from './views/Appointments';
import { Money } from './views/Money';
import { Settings } from './views/Settings';

const MODE_KEY = 'clinic.mode';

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
    return (
        <div className="cl-top">
            <div className="cl-top-mark">
                <ToothMark />
            </div>
            <div className="cl-top-text">
                <div className="cl-top-name">{s.settings.clinicName}</div>
                <div className="cl-top-sub">
                    {account ? account.name || account.email : 'وضع الجهاز'}
                    {s.role === 'secretary' ? ' · سكرتارية' : ''}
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
    const items = [
        { path: '/', label: 'الرئيسية' },
        { path: '/patients', label: 'المرضى' },
        { path: '/appointments', label: 'المواعيد' },
        { path: '/money', label: 'الحسابات', doctorOnly: true },
        { path: '/settings', label: 'إعدادات' },
    ].filter((i) => !i.doctorOnly || role === 'doctor');
    return (
        <nav className="cl-tabs" aria-label="أقسام التطبيق">
            {items.map((i) => (
                <a key={i.path} href={'#' + i.path} aria-current={route === i.path ? 'page' : undefined}>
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

function Body({ account, onSignOut }: { account: Session | null; onSignOut: () => void }) {
    const s = useStore();
    const route = useRoute();

    if (!s.ready && !s.loadError) {
        return <div className="cl-loading">بيتم تحميل البيانات…</div>;
    }

    let view: React.ReactNode;
    if (route === '/patients') view = <Patients />;
    else if (route === '/appointments') view = <Appointments />;
    else if (route === '/money')
        view =
            s.role === 'doctor' ? (
                <Money />
            ) : (
                <div className="cl-view">
                    <div className="cl-empty">
                        <div className="cl-empty-title">الشاشة دي للدكتور بس</div>
                        <div className="cl-empty-hint">حساب السكرتارية بيشوف المرضى والمواعيد والزيارات.</div>
                    </div>
                </div>
            );
    else if (route === '/settings') view = <Settings account={account} onSignOut={onSignOut} />;
    else view = <Dashboard />;

    return (
        <div className="cl-app">
            <TopBar account={account} onSignOut={onSignOut} />
            <Tabs role={s.role} />
            <Banner />
            {view}
            <div className="cl-foot">
                {s.mode === 'local'
                    ? 'نسخة مستقلة · البيانات على الجهاز ده'
                    : 'نسخة مستقلة · متصلة بالسيرفر'}
            </div>
        </div>
    );
}

export function App() {
    const [session, setSession] = React.useState<Session | null>(() => (CLOUD.configured ? savedSession() : null));
    const [deviceMode, setDeviceMode] = React.useState<boolean>(() => {
        try {
            return localStorage.getItem(MODE_KEY) === 'device';
        } catch (e) {
            return false;
        }
    });
    const [checked, setChecked] = React.useState(false);

    // A stored session that just expired can be renewed once; if renewal fails
    // the app falls back to the login screen instead of guessing.
    React.useEffect(() => {
        if (!CLOUD.configured) {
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
    }, [session]);

    const backend = React.useMemo(
        () => (session ? new CloudBackend(session.accessToken, session.role) : new LocalBackend()),
        [session]
    );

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

    if (CLOUD.configured) {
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
