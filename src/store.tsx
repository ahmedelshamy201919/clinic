import React from 'react';
import type { Backend, Row, Snapshot, Table } from './backend';
import { DEFAULT_SETTINGS } from './backend';
import type {
    Appt,
    ApptStatus,
    Attachment,
    Backup,
    CashMove,
    ClinicSettings,
    Invoice,
    InvItem,
    InvMove,
    LabCase,
    Patient,
    Pay,
    PlanItem,
    Prescription,
    Procedure,
    ProcMaterial,
    Recall,
    Role,
    ToothFinding,
    TreatmentPlan,
    Visit,
} from './types';
import { todayISO, uid } from './lib';

type StoreValue = Snapshot & {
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
    chargesOf: (patientId: string) => number;
    paidOf: (patientId: string) => number;
    balanceOf: (patientId: string) => number;
    patientById: (id: string) => Patient | undefined;
    // clinical
    addFinding: (f: Omit<ToothFinding, 'id'>) => void;
    deleteFinding: (id: string) => void;
    addPlan: (p: Omit<TreatmentPlan, 'id'>) => string;
    setPlanStatus: (id: string, status: TreatmentPlan['status']) => void;
    addItem: (i: Omit<PlanItem, 'id'>) => void;
    setItemStatus: (id: string, status: PlanItem['status']) => void;
    deleteItem: (id: string) => void;
    addInvoice: (i: Omit<Invoice, 'id'>) => void;
    setInvoiceStatus: (id: string, status: Invoice['status']) => void;
    deleteInvoice: (id: string) => void;
    addPrescription: (p: Omit<Prescription, 'id'>) => void;
    deletePrescription: (id: string) => void;
    addLab: (l: Omit<LabCase, 'id'>) => void;
    setLabStatus: (id: string, status: LabCase['status']) => void;
    deleteLab: (id: string) => void;
    addRecall: (r: Omit<Recall, 'id'>) => void;
    setRecallStatus: (id: string, status: Recall['status']) => void;
    deleteRecall: (id: string) => void;
    addFile: (f: Omit<Attachment, 'id'>) => void;
    deleteFile: (id: string) => void;
    upload: (patientId: string, file: File, kind: Attachment['kind'], note: string) => Promise<void>;
    openFile: (path: string) => Promise<string>;
    planTotals: (patientId: string) => { planned: number; done: number };
    // stage 1: inventory, treasury, procedures, audit
    stockOf: (itemId: string) => number;
    invValue: () => number;
    lowStock: () => { item: InvItem; stock: number }[];
    materialsFor: (procedure: string) => ProcMaterial[];
    addInvItem: (i: Omit<InvItem, 'id' | 'created_at'>) => Promise<string>;
    patchInvItem: (id: string, patch: Partial<InvItem>) => void;
    deleteInvItem: (id: string) => void;
    addInvMove: (m: Omit<InvMove, 'id' | 'created_at' | 'created_by'>) => void;
    saveProcMaterial: (procedure: string, itemId: string, qty: number) => void;
    removeProcMaterial: (id: string) => void;
    saveProcedure: (p: Omit<Procedure, 'id'> & { id?: string }) => void;
    deleteProcedure: (id: string) => void;
    addCash: (c: Omit<CashMove, 'id' | 'created_at' | 'created_by'>) => void;
    deleteCash: (id: string) => void;
    refreshAudit: () => void;
};

const StoreContext = React.createContext<StoreValue | null>(null);

export function useStore(): StoreValue {
    const value = React.useContext(StoreContext);
    if (!value) throw new Error('Store missing');
    return value;
}

const EMPTY: Snapshot = {
    patients: [],
    visits: [],
    appts: [],
    pays: [],
    findings: [],
    plans: [],
    items: [],
    invoices: [],
    prescriptions: [],
    labs: [],
    recalls: [],
    files: [],
    procedures: [],
    invItems: [],
    invMoves: [],
    procMaterials: [],
    cash: [],
    audit: [],
    settings: DEFAULT_SETTINGS,
};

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
                setData({ ...EMPTY, ...snapshot, settings: snapshot.settings || DEFAULT_SETTINGS });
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

    const insert = (table: Table, row: Row, list: keyof Snapshot) => {
        setData((d) => ({ ...d, [list]: [row].concat(d[list] as unknown as Row[]) } as Snapshot));
        persist(() => backend.insert(table, row));
    };

    const patch = (table: Table, id: string, changes: Row, list: keyof Snapshot) => {
        setData(
            (d) =>
                ({
                    ...d,
                    [list]: (d[list] as unknown as Row[]).map((r) => (r.id === id ? { ...r, ...changes } : r)),
                }) as Snapshot
        );
        persist(() => backend.patch(table, id, changes));
    };

    const drop = (table: Table, id: string, list: keyof Snapshot) => {
        setData((d) => ({ ...d, [list]: (d[list] as unknown as Row[]).filter((r) => r.id !== id) }) as Snapshot);
        persist(() => backend.remove(table, id));
    };

    /** Stock is the sum of the movements, so a deduction is just a negative move. */
    const stockOf = (itemId: string) =>
        Math.round(
            data.invMoves.filter((m) => m.item_id === itemId).reduce((a, m) => a + (Number(m.qty) || 0), 0) * 1000
        ) / 1000;

    /**
     * Deducts what the procedure consumes. Called when a visit is saved and when
     * a plan step is marked done. Guarded by ref_id so one visit never deducts twice.
     */
    const deductFor = (procedure: string, refKind: string, refId: string, date: string) => {
        const name = (procedure || '').trim();
        if (!name) return;
        if (data.invMoves.some((m) => m.ref_id === refId)) return;
        const mats = data.procMaterials.filter((m) => m.procedure_name === name && Number(m.qty) > 0);
        if (!mats.length) return;
        const rows: InvMove[] = mats.map((m) => ({
            id: uid('mv-'),
            item_id: m.item_id,
            date,
            qty: -Math.abs(Number(m.qty) || 0),
            kind: 'use',
            ref_kind: refKind,
            ref_id: refId,
            note: 'خصم تلقائي · ' + name,
            created_at: new Date().toISOString(),
            created_by: '',
        }));
        setData((d) => ({ ...d, invMoves: rows.concat(d.invMoves) }));
        persist(async () => {
            for (const r of rows) await backend.insert('inv_moves', { ...r });
        });
    };

    const value: StoreValue = {
        ...data,
        ready,
        loadError,
        saveError,
        role,
        mode: backend.kind,
        reload: load,
        dismissSaveError: () => setSaveError(''),
        patientById: (id: string) => data.patients.filter((p) => p.id === id)[0],
        chargesOf: (patientId: string) => {
            const visitCharges = data.visits
                .filter((v) => v.patientId === patientId)
                .reduce((a, v) => a + (Number(v.charge) || 0), 0);
            const invoiceTotal = data.invoices
                .filter((i) => i.patient_id === patientId && i.status !== 'draft')
                .reduce((a, i) => a + (Number(i.total) || 0), 0);
            // invoices are the bill when there are any, so a visit charge is not counted twice
            return Math.round((invoiceTotal > 0 ? invoiceTotal : visitCharges) * 100) / 100;
        },
        paidOf: (patientId: string) =>
            Math.round(
                data.pays.filter((p) => p.patientId === patientId).reduce((a, p) => a + (Number(p.amount) || 0), 0) * 100
            ) / 100,
        balanceOf: (patientId: string) => {
            const charges = data.visits
                .filter((v) => v.patientId === patientId)
                .reduce((a, v) => a + (Number(v.charge) || 0), 0);
            const invoiceTotal = data.invoices
                .filter((i) => i.patient_id === patientId && i.status !== 'draft')
                .reduce((a, i) => a + (Number(i.total) || 0), 0);
            const paid = data.pays
                .filter((p) => p.patientId === patientId)
                .reduce((a, p) => a + (Number(p.amount) || 0), 0);
            return Math.round(((invoiceTotal > 0 ? invoiceTotal : charges) - paid) * 100) / 100;
        },
        planTotals: (patientId: string) => {
            const rows = data.items.filter((i) => i.patient_id === patientId);
            return {
                planned: rows.reduce((a, i) => a + (Number(i.cost) || 0), 0),
                done: rows.filter((i) => i.status === 'done').reduce((a, i) => a + (Number(i.cost) || 0), 0),
            };
        },
        savePatient: (input) => {
            const existing = input.id ? data.patients.filter((p) => p.id === input.id)[0] : undefined;
            const patient: Patient = {
                ...(existing || { createdAt: todayISO() }),
                ...input,
                id: input.id || uid('pt-'),
                createdAt: existing ? existing.createdAt : todayISO(),
            } as Patient;
            setData((d) => ({
                ...d,
                patients: existing ? d.patients.map((p) => (p.id === patient.id ? patient : p)) : [patient].concat(d.patients),
            }));
            persist(() => backend.savePatient(patient));
            return patient.id;
        },
        deletePatient: (id: string) => {
            const paths = data.files.filter((f) => f.patient_id === id).map((f) => f.storage_path);
            setData((d) => ({
                ...d,
                patients: d.patients.filter((p) => p.id !== id),
                visits: d.visits.filter((v) => v.patientId !== id),
                appts: d.appts.filter((a) => a.patientId !== id),
                pays: d.pays.filter((p) => p.patientId !== id),
                findings: d.findings.filter((f) => f.patient_id !== id),
                plans: d.plans.filter((p) => p.patient_id !== id),
                items: d.items.filter((i) => i.patient_id !== id),
                invoices: d.invoices.filter((i) => i.patient_id !== id),
                prescriptions: d.prescriptions.filter((p) => p.patient_id !== id),
                labs: d.labs.filter((l) => l.patient_id !== id),
                recalls: d.recalls.filter((r) => r.patient_id !== id),
                files: d.files.filter((f) => f.patient_id !== id),
            }));
            persist(async () => {
                try {
                    await backend.deleteFiles(paths);
                } catch (e) {
                    // the rows still go; a leftover object is reported by the file's own delete
                }
                await backend.deletePatient(id);
            });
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
                patients: d.patients.map((p) => (p.id === input.patientId ? { ...p, last_visit: input.date } : p)),
            }));
            persist(async () => {
                await backend.insert('visits', {
                    id: visit.id,
                    patient_id: visit.patientId,
                    date: visit.date,
                    complaint: visit.complaint || '',
                    teeth: visit.teeth,
                    procedure: visit.procedure || '',
                    charge: visit.charge,
                    note: visit.note || '',
                });
                if (pay)
                    await backend.insert('pays', {
                        id: pay.id,
                        patient_id: pay.patientId,
                        date: pay.date,
                        amount: pay.amount,
                        method: pay.method,
                        note: pay.note || '',
                    });
                await backend.patch('patients', input.patientId, { last_visit: input.date });
            });
            deductFor(visit.procedure || '', 'visit', visit.id, visit.date);
        },
        addAppt: (input) => {
            const appt: Appt = { ...input, id: uid('ap-'), status: 'booked' };
            setData((d) => ({ ...d, appts: d.appts.concat([appt]) }));
            persist(() =>
                backend.insert('appts', {
                    id: appt.id,
                    patient_id: appt.patientId,
                    date: appt.date,
                    time: appt.time,
                    duration: appt.duration || '',
                    status: appt.status,
                    note: appt.note || '',
                })
            );
        },
        setApptStatus: (id: string, status: ApptStatus) => patch('appts', id, { status }, 'appts'),
        deleteAppt: (id: string) => drop('appts', id, 'appts'),
        addPay: (input) => {
            const pay: Pay = { ...input, id: uid('py-'), amount: Number(input.amount) || 0 };
            setData((d) => ({ ...d, pays: [pay].concat(d.pays) }));
            persist(() =>
                backend.insert('pays', {
                    id: pay.id,
                    patient_id: pay.patientId,
                    date: pay.date,
                    amount: pay.amount,
                    method: pay.method,
                    note: pay.note || '',
                    invoice_id: pay.invoice_id || null,
                })
            );
        },
        saveSettings: (s) => {
            setData((d) => ({ ...d, settings: s }));
            persist(() => backend.saveSettings(s));
        },
        replaceAll: (b) => {
            setData({ ...EMPTY, ...b, settings: b.settings || DEFAULT_SETTINGS });
            persist(() => backend.replaceAll(b));
        },
        clearAll: () => {
            setData((d) => ({
                ...d,
                patients: [],
                visits: [],
                appts: [],
                pays: [],
                findings: [],
                plans: [],
                items: [],
                invoices: [],
                prescriptions: [],
                labs: [],
                recalls: [],
                files: [],
                invItems: [],
                invMoves: [],
                procMaterials: [],
                cash: [],
            }));
            persist(() => backend.clearAll());
        },
        addFinding: (f) => {
            const row: ToothFinding = { ...f, id: uid('tf-') };
            insert('tooth_findings', { ...row }, 'findings');
        },
        deleteFinding: (id: string) => drop('tooth_findings', id, 'findings'),
        addPlan: (p) => {
            const row: TreatmentPlan = { ...p, id: uid('pl-') };
            insert('treatment_plans', { ...row }, 'plans');
            return row.id;
        },
        setPlanStatus: (id, status) => patch('treatment_plans', id, { status }, 'plans'),
        addItem: (i) => {
            const row: PlanItem = { ...i, id: uid('it-') };
            insert('plan_items', { ...row }, 'items');
        },
        setItemStatus: (id, status) => {
            patch('plan_items', id, { status }, 'items');
            if (status === 'done') {
                const item = data.items.filter((i) => i.id === id)[0];
                if (item) deductFor(item.procedure, 'plan_item', id, todayISO());
            }
        },
        deleteItem: (id: string) => drop('plan_items', id, 'items'),
        addInvoice: (i) => {
            const row: Invoice = { ...i, id: uid('in-') };
            insert('invoices', { ...row }, 'invoices');
        },
        setInvoiceStatus: (id, status) => patch('invoices', id, { status }, 'invoices'),
        deleteInvoice: (id: string) => drop('invoices', id, 'invoices'),
        addPrescription: (p) => {
            const row: Prescription = { ...p, id: uid('rx-') };
            insert('prescriptions', { ...row }, 'prescriptions');
        },
        deletePrescription: (id: string) => drop('prescriptions', id, 'prescriptions'),
        addLab: (l) => {
            const row: LabCase = { ...l, id: uid('lb-') };
            insert('lab_cases', { ...row }, 'labs');
        },
        setLabStatus: (id, status) => patch('lab_cases', id, { status }, 'labs'),
        deleteLab: (id: string) => drop('lab_cases', id, 'labs'),
        addRecall: (r) => {
            const row: Recall = { ...r, id: uid('rc-') };
            insert('recalls', { ...row }, 'recalls');
        },
        setRecallStatus: (id, status) =>
            patch('recalls', id, { status, done_at: status === 'done' ? todayISO() : '' }, 'recalls'),
        deleteRecall: (id: string) => drop('recalls', id, 'recalls'),
        addFile: (f) => {
            const row: Attachment = { ...f, id: uid('at-') };
            insert('attachments', { ...row }, 'files');
        },
        deleteFile: (id: string) => {
            const file = data.files.filter((f) => f.id === id)[0];
            drop('attachments', id, 'files');
            if (file) persist(() => backend.deleteFiles([file.storage_path]));
        },
        upload: async (patientId, file, kind, note) => {
            const safe = file.name.replace(/[^\w.\-]+/g, '_');
            const path = patientId + '/' + Date.now().toString(36) + '-' + safe;
            const stored = await backend.uploadFile(path, file);
            const row: Attachment = {
                id: uid('at-'),
                patient_id: patientId,
                kind,
                file_name: file.name,
                storage_path: stored,
                mime: file.type || 'application/octet-stream',
                size: file.size,
                note,
                created_at: todayISO(),
            };
            await backend.insert('attachments', { ...row });
            setData((d) => ({ ...d, files: [row].concat(d.files) }));
        },
        openFile: (path: string) => backend.fileUrl(path),
        stockOf,
        invValue: () =>
            Math.round(
                data.invItems.reduce((a, i) => a + Math.max(0, stockOf(i.id)) * (Number(i.cost) || 0), 0) * 100
            ) / 100,
        lowStock: () =>
            data.invItems
                .filter((i) => i.active !== false)
                .map((item) => ({ item, stock: stockOf(item.id) }))
                .filter((x) => x.stock <= (Number(x.item.min_qty) || 0)),
        materialsFor: (procedure: string) =>
            data.procMaterials.filter((m) => m.procedure_name === (procedure || '').trim()),
        addInvItem: (input) => {
            const row: InvItem = {
                ...input,
                id: uid('iv-'),
                cost: Number(input.cost) || 0,
                min_qty: Number(input.min_qty) || 0,
                created_at: new Date().toISOString(),
            };
            setData((d) => ({ ...d, invItems: [row].concat(d.invItems) }));
            // the opening stock move points at this row, so the insert has to land first
            return backend.insert('inv_items', { ...row }).then(() => row.id);
        },
        patchInvItem: (id, changes) => patch('inv_items', id, { ...changes }, 'invItems'),
        deleteInvItem: (id) => drop('inv_items', id, 'invItems'),
        addInvMove: (input) => {
            const row: InvMove = {
                ...input,
                qty: Number(input.qty) || 0,
                id: uid('mv-'),
                created_at: new Date().toISOString(),
                created_by: '',
            };
            insert('inv_moves', { ...row }, 'invMoves');
        },
        saveProcMaterial: (procedure, itemId, qty) => {
            const name = (procedure || '').trim();
            if (!name || !itemId) return;
            const existing = data.procMaterials.filter((m) => m.procedure_name === name && m.item_id === itemId)[0];
            if (existing) {
                patch('proc_materials', existing.id, { qty: Number(qty) || 0 }, 'procMaterials');
                return;
            }
            const row: ProcMaterial = { id: uid('pm-'), procedure_name: name, item_id: itemId, qty: Number(qty) || 0, note: '' };
            insert('proc_materials', { ...row }, 'procMaterials');
        },
        removeProcMaterial: (id) => drop('proc_materials', id, 'procMaterials'),
        saveProcedure: (input) => {
            const existing = input.id ? data.procedures.filter((p) => p.id === input.id)[0] : undefined;
            const row: Procedure = {
                id: input.id || uid('pr-'),
                name: input.name,
                price: Number(input.price) || 0,
                category: input.category || 'عام',
                active: input.active !== false,
            };
            if (existing) patch('procedures', row.id, { ...row }, 'procedures');
            else insert('procedures', { ...row }, 'procedures');
        },
        deleteProcedure: (id) => drop('procedures', id, 'procedures'),
        addCash: (input) => {
            const row: CashMove = {
                ...input,
                amount: Number(input.amount) || 0,
                id: uid('cm-'),
                created_at: new Date().toISOString(),
                created_by: '',
            };
            insert('cash_moves', { ...row }, 'cash');
        },
        deleteCash: (id) => drop('cash_moves', id, 'cash'),
        refreshAudit: () => {
            backend
                .load()
                .then((snapshot) => setData((d) => ({ ...d, audit: snapshot.audit })))
                .catch(() => undefined);
        },
    };

    return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
