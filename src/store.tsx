import React from 'react';
import type { Backend, Snapshot } from './backend';
import { DEFAULT_SETTINGS } from './backend';
import type { Appt, ApptStatus, Backup, ClinicSettings, Patient, Pay, Role, Visit } from './types';
import { todayISO, uid } from './lib';

type StoreValue = {
    patients: Patient[];
    visits: Visit[];
    appts: Appt[];
    pays: Pay[];
    settings: ClinicSettings;
    ready: boolean;
    loadError: string;
    saveError: string;
    role: Role;
    mode: 'local' | 'cloud';
    reload: () => void;
    dismissSaveError: () => void;
    savePatient: (p: Omit<Patient, 'id' | 'createdAt'> & { id?: string }) => string;
    deletePatient: (id: string) => void;
    addVisit: (v: Omit<Visit, 'id'> & { paid?: number }) => void;
    addAppt: (a: Omit<Appt, 'id' | 'status'>) => void;
    setApptStatus: (id: string, status: ApptStatus) => void;
    deleteAppt: (id: string) => void;
    addPay: (p: Omit<Pay, 'id'>) => void;
    saveSettings: (s: ClinicSettings) => void;
    replaceAll: (b: Backup) => void;
    clearAll: () => void;
    balanceOf: (patientId: string) => number;
    patientById: (id: string) => Patient | undefined;
};

const StoreContext = React.createContext<StoreValue | null>(null);

export function useStore(): StoreValue {
    const value = React.useContext(StoreContext);
    if (!value) throw new Error('Store missing');
    return value;
}

const EMPTY: Snapshot = { patients: [], visits: [], appts: [], pays: [], settings: DEFAULT_SETTINGS };

export function StoreProvider({
    backend,
    role,
    children,
}: {
    backend: Backend;
    role: Role;
    children: React.ReactNode;
}) {
    const [data, setData] = React.useState<Snapshot>(EMPTY);
    const [ready, setReady] = React.useState(false);
    const [loadError, setLoadError] = React.useState('');
    const [saveError, setSaveError] = React.useState('');

    const load = React.useCallback(() => {
        let alive = true;
        setReady(false);
        setLoadError('');
        backend
            .load()
            .then((snapshot) => {
                if (!alive) return;
                setData({
                    patients: snapshot.patients || [],
                    visits: snapshot.visits || [],
                    appts: snapshot.appts || [],
                    pays: snapshot.pays || [],
                    settings: snapshot.settings || DEFAULT_SETTINGS,
                });
                setReady(true);
            })
            .catch((e: Error) => {
                if (!alive) return;
                setLoadError(e.message || 'مش قادر أقرا البيانات.');
                setReady(false);
            });
        return () => {
            alive = false;
        };
    }, [backend]);

    React.useEffect(() => load(), [load]);

    const persist = (work: () => Promise<void>) => {
        work().catch((e: Error) => setSaveError(e.message || 'الحفظ فشل.'));
    };

    const value: StoreValue = {
        patients: data.patients,
        visits: data.visits,
        appts: data.appts,
        pays: data.pays,
        settings: data.settings,
        ready,
        loadError,
        saveError,
        role,
        mode: backend.kind,
        reload: load,
        dismissSaveError: () => setSaveError(''),
        patientById: (id: string) => data.patients.filter((p) => p.id === id)[0],
        balanceOf: (patientId: string) => {
            const charges = data.visits
                .filter((v) => v.patientId === patientId)
                .reduce((a, v) => a + (Number(v.charge) || 0), 0);
            const paid = data.pays
                .filter((p) => p.patientId === patientId)
                .reduce((a, p) => a + (Number(p.amount) || 0), 0);
            return Math.round((charges - paid) * 100) / 100;
        },
        savePatient: (input) => {
            if (input.id) {
                const existing = data.patients.filter((p) => p.id === input.id)[0];
                const patient: Patient = {
                    ...(existing || { createdAt: todayISO() }),
                    ...input,
                    id: input.id,
                    createdAt: existing ? existing.createdAt : todayISO(),
                } as Patient;
                setData((d) => ({ ...d, patients: d.patients.map((p) => (p.id === input.id ? patient : p)) }));
                persist(() => backend.savePatient(patient));
                return patient.id;
            }
            const patient: Patient = { ...input, id: uid('pt-'), createdAt: todayISO() };
            setData((d) => ({ ...d, patients: [patient].concat(d.patients) }));
            persist(() => backend.savePatient(patient));
            return patient.id;
        },
        deletePatient: (id: string) => {
            setData((d) => ({
                ...d,
                patients: d.patients.filter((p) => p.id !== id),
                visits: d.visits.filter((v) => v.patientId !== id),
                appts: d.appts.filter((a) => a.patientId !== id),
                pays: d.pays.filter((p) => p.patientId !== id),
            }));
            persist(() => backend.deletePatient(id));
        },
        addVisit: (input) => {
            const paid = Number(input.paid) || 0;
            const visit: Visit = {
                id: uid('vs-'),
                patientId: input.patientId,
                date: input.date,
                complaint: input.complaint,
                teeth: input.teeth || [],
                procedure: input.procedure,
                charge: Number(input.charge) || 0,
                note: input.note,
            };
            const pay: Pay | null =
                paid > 0
                    ? { id: uid('py-'), patientId: input.patientId, date: input.date, amount: paid, method: 'كاش', note: 'مع زيارة' }
                    : null;
            setData((d) => ({
                ...d,
                visits: [visit].concat(d.visits),
                pays: pay ? [pay].concat(d.pays) : d.pays,
            }));
            persist(async () => {
                await backend.addVisit(visit);
                if (pay) await backend.addPay(pay);
            });
        },
        addAppt: (input) => {
            const appt: Appt = { ...input, id: uid('ap-'), status: 'booked' };
            setData((d) => ({ ...d, appts: d.appts.concat([appt]) }));
            persist(() => backend.addAppt(appt));
        },
        setApptStatus: (id: string, status: ApptStatus) => {
            setData((d) => ({ ...d, appts: d.appts.map((a) => (a.id === id ? { ...a, status } : a)) }));
            persist(() => backend.patchAppt(id, { status }));
        },
        deleteAppt: (id: string) => {
            setData((d) => ({ ...d, appts: d.appts.filter((a) => a.id !== id) }));
            persist(() => backend.deleteAppt(id));
        },
        addPay: (input) => {
            const pay: Pay = { ...input, id: uid('py-'), amount: Number(input.amount) || 0 };
            setData((d) => ({ ...d, pays: [pay].concat(d.pays) }));
            persist(() => backend.addPay(pay));
        },
        saveSettings: (s) => {
            setData((d) => ({ ...d, settings: s }));
            persist(() => backend.saveSettings(s));
        },
        replaceAll: (b) => {
            setData({
                patients: b.patients || [],
                visits: b.visits || [],
                appts: b.appts || [],
                pays: b.pays || [],
                settings: b.settings || DEFAULT_SETTINGS,
            });
            persist(() => backend.replaceAll(b));
        },
        clearAll: () => {
            setData((d) => ({ ...d, patients: [], visits: [], appts: [], pays: [] }));
            persist(() => backend.clearAll());
        },
    };

    return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
