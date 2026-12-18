import { CLOUD } from './config';
import type {
    Appt,
    Attachment,
    AuditEntry,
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
    ToothFinding,
    TreatmentPlan,
    Visit,
} from './types';

export const DEFAULT_SETTINGS: ClinicSettings = {
    clinicName: 'عيادة د/ أحمد الشامى',
    doctorName: 'د/ أحمد الشامى',
    reminder: 'أهلاً، فاكرينك بميعادك في {clinic} يوم {date} الساعة {time}. لو محتاج تغيّر الميعاد كلمنا.',
};

export type Table =
    | 'patients'
    | 'visits'
    | 'appts'
    | 'pays'
    | 'tooth_findings'
    | 'treatment_plans'
    | 'plan_items'
    | 'invoices'
    | 'prescriptions'
    | 'lab_cases'
    | 'recalls'
    | 'attachments'
    | 'procedures'
    | 'inv_items'
    | 'inv_moves'
    | 'proc_materials'
    | 'cash_moves';

export type Row = Record<string, unknown>;

/** Empty strings belong to text columns only; a date/id column must get null instead. */
const DATEISH = /(_date|_at|birth_date|last_visit|invoice_id)$/;

export function cleanRow(row: Row): Row {
    const out: Row = {};
    Object.keys(row).forEach((k) => {
        const v = row[k];
        out[k] = v === '' && DATEISH.test(k) ? null : v;
    });
    return out;
}

export type Snapshot = {
    patients: Patient[];
    visits: Visit[];
    appts: Appt[];
    pays: Pay[];
    findings: ToothFinding[];
    plans: TreatmentPlan[];
    items: PlanItem[];
    invoices: Invoice[];
    prescriptions: Prescription[];
    labs: LabCase[];
    recalls: Recall[];
    files: Attachment[];
    procedures: Procedure[];
    invItems: InvItem[];
    invMoves: InvMove[];
    procMaterials: ProcMaterial[];
    cash: CashMove[];
    audit: AuditEntry[];
    settings: ClinicSettings;
    accessCode?: string;
};

export interface Backend {
    kind: 'local' | 'cloud';
    load(): Promise<Snapshot>;
    loadAudit(): Promise<AuditEntry[]>;
    savePatient(p: Patient): Promise<void>;
    deletePatient(id: string): Promise<void>;
    insert(table: Table, row: Row): Promise<void>;
    patch(table: Table, id: string, patch: Row): Promise<void>;
    remove(table: Table, id: string): Promise<void>;
    saveSettings(s: ClinicSettings): Promise<void>;
    replaceAll(b: Backup): Promise<void>;
    clearAll(): Promise<void>;
    uploadFile(path: string, file: File): Promise<string>;
    fileUrl(path: string): Promise<string>;
    deleteFiles(paths: string[]): Promise<void>;
}

/* ------------------------------------------------------------------ *
 * Row mapping for the original four tables (camelCase in the app,
 * snake_case in the database).
 * ------------------------------------------------------------------ */

export function patientRow(p: Patient): Row {
    return {
        id: p.id,
        name: p.name,
        phone: p.phone || '',
        age: p.age || '',
        sex: p.sex || 'm',
        alerts: p.alerts || '',
        notes: p.notes || '',
        created_at: p.createdAt,
        birth_date: p.birth_date || null,
        address: p.address || '',
        occupation: p.occupation || '',
        medical_history: p.medical_history || '',
        allergies: p.allergies || '',
        medications: p.medications || '',
        smoker: !!p.smoker,
        pregnant: !!p.pregnant,
        referring_doctor: p.referring_doctor || '',
        last_visit: p.last_visit || null,
    };
}

export function patientFrom(r: Row): Patient {
    const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));
    return {
        id: str(r.id),
        name: str(r.name),
        phone: str(r.phone),
        age: str(r.age),
        sex: r.sex === 'f' ? 'f' : 'm',
        alerts: str(r.alerts),
        notes: str(r.notes),
        createdAt: str(r.created_at),
        birth_date: str(r.birth_date),
        address: str(r.address),
        occupation: str(r.occupation),
        medical_history: str(r.medical_history),
        allergies: str(r.allergies),
        medications: str(r.medications),
        smoker: !!r.smoker,
        pregnant: !!r.pregnant,
        referring_doctor: str(r.referring_doctor),
        last_visit: str(r.last_visit),
    };
}

export function visitRow(v: Visit): Row {
    return {
        id: v.id,
        patient_id: v.patientId,
        date: v.date,
        complaint: v.complaint || '',
        teeth: v.teeth || [],
        procedure: v.procedure || '',
        charge: v.charge,
        note: v.note || '',
    };
}

export function visitFrom(r: Row): Visit {
    return {
        id: String(r.id),
        patientId: String(r.patient_id),
        date: String(r.date),
        complaint: r.complaint ? String(r.complaint) : '',
        teeth: Array.isArray(r.teeth) ? (r.teeth as number[]) : [],
        procedure: r.procedure ? String(r.procedure) : '',
        charge: Number(r.charge) || 0,
        note: r.note ? String(r.note) : '',
    };
}

export function apptRow(a: Appt): Row {
    return {
        id: a.id,
        patient_id: a.patientId,
        date: a.date,
        time: a.time,
        duration: a.duration || '',
        status: a.status,
        note: a.note || '',
    };
}

export function apptFrom(r: Row): Appt {
    const status = String(r.status || 'booked');
    return {
        id: String(r.id),
        patientId: String(r.patient_id),
        date: String(r.date),
        time: String(r.time || '').slice(0, 5),
        duration: r.duration ? String(r.duration) : '',
        status: (['booked', 'arrived', 'done', 'cancelled'].indexOf(status) >= 0 ? status : 'booked') as Appt['status'],
        note: r.note ? String(r.note) : '',
    };
}

export function payRow(p: Pay): Row {
    return {
        id: p.id,
        patient_id: p.patientId,
        date: p.date,
        amount: p.amount,
        method: p.method,
        note: p.note || '',
        invoice_id: p.invoice_id || null,
    };
}

export function payFrom(r: Row): Pay {
    return {
        id: String(r.id),
        patientId: String(r.patient_id),
        date: String(r.date),
        amount: Number(r.amount) || 0,
        method: String(r.method || 'كاش'),
        note: r.note ? String(r.note) : '',
        invoice_id: r.invoice_id ? String(r.invoice_id) : '',
    };
}

/** Reads the optional access code that can gate the open-link door. */
export async function fetchAccessCode(): Promise<string> {
    if (!CLOUD.configured) return '';
    try {
        const res = await fetch(CLOUD.url + '/rest/v1/clinic_settings?select=access_code&limit=1', {
            headers: { apikey: CLOUD.key, Authorization: 'Bearer ' + CLOUD.key },
        });
        if (!res.ok) return '';
        const rows = (await res.json()) as { access_code?: string }[];
        const row = Array.isArray(rows) ? rows[0] : null;
        return row && row.access_code ? String(row.access_code) : '';
    } catch (e) {
        return '';
    }
}

/* ------------------------------------------------------------------ *
 * Device storage (only used when no server is configured)
 * ------------------------------------------------------------------ */

const KEY: Record<Table, string> = {
    patients: 'clinic.patients.v2',
    visits: 'clinic.visits.v2',
    appts: 'clinic.appts.v2',
    pays: 'clinic.pays.v2',
    tooth_findings: 'clinic.findings.v1',
    treatment_plans: 'clinic.plans.v1',
    plan_items: 'clinic.items.v1',
    invoices: 'clinic.invoices.v1',
    prescriptions: 'clinic.prescriptions.v1',
    lab_cases: 'clinic.labs.v1',
    recalls: 'clinic.recalls.v1',
    attachments: 'clinic.files.v1',
    procedures: 'clinic.procedures.v1',
    inv_items: 'clinic.inv.items.v1',
    inv_moves: 'clinic.inv.moves.v1',
    proc_materials: 'clinic.proc.materials.v1',
    cash_moves: 'clinic.cash.v1',
};
const SETTINGS_KEY = 'clinic.settings.v2';

function read<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return fallback;
        const value = JSON.parse(raw);
        return (value === null || value === undefined ? fallback : value) as T;
    } catch (e) {
        return fallback;
    }
}

function write(key: string, value: unknown): void {
    localStorage.setItem(key, JSON.stringify(value));
}

export class LocalBackend implements Backend {
    kind = 'local' as const;

    async load(): Promise<Snapshot> {
        return {
            patients: read<Patient[]>(KEY.patients, []).map(patientFrom),
            visits: read<Visit[]>(KEY.visits, []).map(visitFrom),
            appts: read<Appt[]>(KEY.appts, []).map(apptFrom),
            pays: read<Pay[]>(KEY.pays, []).map(payFrom),
            findings: read<ToothFinding[]>(KEY.tooth_findings, []),
            plans: read<TreatmentPlan[]>(KEY.treatment_plans, []),
            items: read<PlanItem[]>(KEY.plan_items, []),
            invoices: read<Invoice[]>(KEY.invoices, []),
            prescriptions: read<Prescription[]>(KEY.prescriptions, []),
            labs: read<LabCase[]>(KEY.lab_cases, []),
            recalls: read<Recall[]>(KEY.recalls, []),
            files: read<Attachment[]>(KEY.attachments, []),
            procedures: read<Procedure[]>(KEY.procedures, []),
            invItems: read<InvItem[]>(KEY.inv_items, []),
            invMoves: read<InvMove[]>(KEY.inv_moves, []),
            procMaterials: read<ProcMaterial[]>(KEY.proc_materials, []),
            cash: read<CashMove[]>(KEY.cash_moves, []),
            audit: [],
            settings: read<ClinicSettings>(SETTINGS_KEY, DEFAULT_SETTINGS),
            accessCode: '',
        };
    }

    async loadAudit(): Promise<AuditEntry[]> {
        return [];
    }

    async savePatient(p: Patient): Promise<void> {
        const rows = read<Row[]>(KEY.patients, []);
        const row = patientRow(p);
        const next = rows.some((x) => x.id === p.id) ? rows.map((x) => (x.id === p.id ? row : x)) : [row].concat(rows);
        write(KEY.patients, next);
    }

    async deletePatient(id: string): Promise<void> {
        write(KEY.patients, read<Row[]>(KEY.patients, []).filter((p) => p.id !== id));
        (['visits', 'appts', 'pays', 'tooth_findings', 'treatment_plans', 'plan_items', 'invoices', 'prescriptions', 'lab_cases', 'recalls', 'attachments'] as Table[]).forEach(
            (table) => {
                write(KEY[table], read<Row[]>(KEY[table], []).filter((r) => r.patient_id !== id && r.patientId !== id));
            }
        );
    }

    async insert(table: Table, row: Row): Promise<void> {
        write(KEY[table], [row].concat(read<Row[]>(KEY[table], [])));
    }

    async patch(table: Table, id: string, patch: Row): Promise<void> {
        write(KEY[table], read<Row[]>(KEY[table], []).map((r) => (r.id === id ? { ...r, ...patch, id } : r)));
    }

    async remove(table: Table, id: string): Promise<void> {
        write(KEY[table], read<Row[]>(KEY[table], []).filter((r) => r.id !== id));
    }

    async saveSettings(s: ClinicSettings): Promise<void> {
        write(SETTINGS_KEY, s);
    }

    async replaceAll(b: Backup): Promise<void> {
        write(KEY.patients, (b.patients || []).map(patientRow));
        write(KEY.visits, (b.visits || []).map(visitRow));
        write(KEY.appts, (b.appts || []).map(apptRow));
        write(KEY.pays, (b.pays || []).map(payRow));
        write(KEY.tooth_findings, b.findings || []);
        write(KEY.treatment_plans, b.plans || []);
        write(KEY.plan_items, b.items || []);
        write(KEY.invoices, b.invoices || []);
        write(KEY.prescriptions, b.prescriptions || []);
        write(KEY.lab_cases, b.labs || []);
        write(KEY.recalls, b.recalls || []);
        write(KEY.attachments, b.files || []);
        write(KEY.procedures, b.procedures || []);
        write(KEY.inv_items, b.invItems || []);
        write(KEY.inv_moves, b.invMoves || []);
        write(KEY.proc_materials, b.procMaterials || []);
        write(KEY.cash_moves, b.cash || []);
        write(SETTINGS_KEY, b.settings || DEFAULT_SETTINGS);
    }

    async clearAll(): Promise<void> {
        (Object.keys(KEY) as Table[]).forEach((t) => write(KEY[t], []));
    }

    async uploadFile(path: string, file: File): Promise<string> {
        // Device mode keeps the picture inline, so it survives a reload.
        const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('قراءة الملف فشلت'));
            reader.readAsDataURL(file);
        });
        return 'inline:' + path + '|' + dataUrl;
    }

    async fileUrl(path: string): Promise<string> {
        if (path.startsWith('inline:')) {
            const i = path.indexOf('|');
            return i > 0 ? path.slice(i + 1) : '';
        }
        return '';
    }

    async deleteFiles(): Promise<void> {
        // device mode keeps the picture inline in the row, so there is nothing to remove
    }
}

/* ------------------------------------------------------------------ *
 * Server storage: Supabase REST + Storage, with the signed-in token.
 * ------------------------------------------------------------------ */

export class CloudBackend implements Backend {
    kind = 'cloud' as const;
    private token: string;

    constructor(token: string, role: 'doctor' | 'secretary') {
        this.token = token;
        void role;
    }

    private async call(path: string, init?: RequestInit): Promise<unknown> {
        if (!CLOUD.configured) throw new Error('السيرفر مش متظبط');
        const headers: Record<string, string> = {
            apikey: CLOUD.key,
            Authorization: 'Bearer ' + this.token,
            'Content-Type': 'application/json',
        };
        const res = await fetch(CLOUD.url + '/rest/v1/' + path, {
            ...init,
            headers: { ...headers, ...((init && init.headers) || {}) },
        });
        if (!res.ok) {
            let detail = '';
            try {
                detail = await res.text();
            } catch (e) {
                detail = '';
            }
            throw new Error('السيرفر رفض الطلب (' + res.status + ') ' + detail.slice(0, 200));
        }
        const text = await res.text();
        return text ? JSON.parse(text) : null;
    }

    private async rows(path: string): Promise<Row[]> {
        const data = await this.call(path);
        return Array.isArray(data) ? (data as Row[]) : [];
    }

    /** Same as rows(), but a table that is missing or refused does not sink the whole app. */
    private async rowsSafe(path: string): Promise<Row[]> {
        try {
            return await this.rows(path);
        } catch (e) {
            return [];
        }
    }

    async load(): Promise<Snapshot> {
        const [
            patients,
            visits,
            appts,
            pays,
            findings,
            plans,
            items,
            invoices,
            prescriptions,
            labs,
            recalls,
            files,
            procedures,
            invItems,
            invMoves,
            procMaterials,
            cash,
            audit,
            settings,
        ] = await Promise.all([
                this.rows('patients?select=*&order=name.asc'),
                this.rows('visits?select=*&order=date.desc'),
                this.rows('appts?select=*&order=date.asc'),
                this.rows('pays?select=*&order=date.desc'),
                this.rowsSafe('tooth_findings?select=*&order=recorded_at.desc'),
                this.rowsSafe('treatment_plans?select=*&order=created_at.desc'),
                this.rowsSafe('plan_items?select=*&order=seq.asc'),
                this.rowsSafe('invoices?select=*&order=date.desc'),
                this.rowsSafe('prescriptions?select=*&order=date.desc'),
                this.rowsSafe('lab_cases?select=*&order=due_date.asc'),
                this.rowsSafe('recalls?select=*&order=due_date.asc'),
                this.rowsSafe('attachments?select=*&order=created_at.desc'),
                this.rowsSafe('procedures?select=*&order=name.asc'),
                this.rowsSafe('inv_items?select=*&order=name.asc'),
                this.rowsSafe('inv_moves?select=*&order=date.desc&limit=3000'),
                this.rowsSafe('proc_materials?select=*'),
                this.rowsSafe('cash_moves?select=*&order=date.desc&limit=3000'),
                this.rowsSafe('audit_log?select=*&order=ts.desc&limit=400'),
                this.rowsSafe('clinic_settings?select=*&limit=1'),
            ]);
        const s = settings[0];
        return {
            patients: patients.map(patientFrom),
            visits: visits.map(visitFrom),
            appts: appts.map(apptFrom),
            pays: pays.map(payFrom),
            findings: findings as unknown as ToothFinding[],
            plans: plans as unknown as TreatmentPlan[],
            items: (items as unknown as PlanItem[]).map((i) => ({ ...i, cost: Number(i.cost) || 0, tooth: i.tooth === null ? null : Number(i.tooth) })),
            invoices: (invoices as unknown as Invoice[]).map((i) => ({ ...i, total: Number(i.total) || 0, items: i.items || [] })),
            prescriptions: prescriptions as unknown as Prescription[],
            labs: (labs as unknown as LabCase[]).map((l) => ({ ...l, cost: Number(l.cost) || 0 })),
            recalls: recalls as unknown as Recall[],
            files: files as unknown as Attachment[],
            procedures: (procedures as unknown as Procedure[]).map((p) => ({ ...p, price: Number(p.price) || 0 })),
            invItems: (invItems as unknown as InvItem[]).map((i) => ({
                ...i,
                cost: Number(i.cost) || 0,
                min_qty: Number(i.min_qty) || 0,
            })),
            invMoves: (invMoves as unknown as InvMove[]).map((m) => ({ ...m, qty: Number(m.qty) || 0 })),
            procMaterials: (procMaterials as unknown as ProcMaterial[]).map((m) => ({ ...m, qty: Number(m.qty) || 0 })),
            cash: (cash as unknown as CashMove[]).map((c) => ({ ...c, amount: Number(c.amount) || 0 })),
            audit: (audit as unknown as AuditEntry[]).map((a) => ({ ...a, id: Number(a.id) || 0 })),
            settings: s
                ? {
                      clinicName: String(s.clinic_name || DEFAULT_SETTINGS.clinicName),
                      doctorName: String(s.doctor_name || DEFAULT_SETTINGS.doctorName),
                      reminder: String(s.reminder || DEFAULT_SETTINGS.reminder),
                  }
                : DEFAULT_SETTINGS,
            accessCode: s && s.access_code ? String(s.access_code) : '',
        };
    }

    async loadAudit(): Promise<AuditEntry[]> {
        const rows = await this.rowsSafe('audit_log?select=*&order=ts.desc&limit=400');
        return (rows as unknown as AuditEntry[]).map((a) => ({ ...a, id: Number(a.id) || 0 }));
    }

    async savePatient(p: Patient): Promise<void> {
        const existing = await this.rows('patients?select=id&id=eq.' + encodeURIComponent(p.id));
        const row = patientRow(p);
        if (existing.length) await this.patch('patients', p.id, row);
        else await this.insert('patients', row);
    }

    async deletePatient(id: string): Promise<void> {
        await this.remove('patients', id);
    }

    async insert(table: Table, row: Row): Promise<void> {
        await this.call(table, {
            method: 'POST',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify(cleanRow(row)),
        });
    }

    async patch(table: Table, id: string, patch: Row): Promise<void> {
        await this.call(table + '?id=eq.' + encodeURIComponent(id), {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify(cleanRow(patch)),
        });
    }

    async remove(table: Table, id: string): Promise<void> {
        await this.call(table + '?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
    }

    async saveSettings(s: ClinicSettings): Promise<void> {
        await this.call('clinic_settings', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: JSON.stringify([
                { id: 'main', clinic_name: s.clinicName, doctor_name: s.doctorName, reminder: s.reminder },
            ]),
        });
    }

    async clearAll(): Promise<void> {
        throw new Error('المسح الكامل مش متاح من التطبيق في وضع السيرفر.');
    }

    async uploadFile(path: string, file: File): Promise<string> {
        const res = await fetch(CLOUD.url + '/storage/v1/object/xrays/' + path, {
            method: 'POST',
            headers: {
                apikey: CLOUD.key,
                Authorization: 'Bearer ' + this.token,
                'Content-Type': file.type || 'application/octet-stream',
                'x-upsert': 'true',
            },
            body: file,
        });
        if (!res.ok) {
            const detail = await res.text().catch(() => '');
            throw new Error('رفع الملف فشل (' + res.status + ') ' + detail.slice(0, 120));
        }
        return path;
    }

    async fileUrl(path: string): Promise<string> {
        const res = await fetch(CLOUD.url + '/storage/v1/object/authenticated/xrays/' + path, {
            headers: { apikey: CLOUD.key, Authorization: 'Bearer ' + this.token },
        });
        if (!res.ok) throw new Error('مش قادر أفتح الملف (' + res.status + ')');
        const blob = await res.blob();
        return URL.createObjectURL(blob);
    }

    /** Removes the stored objects themselves, so deleting a patient does not leave orphan X-rays. */
    async deleteFiles(paths: string[]): Promise<void> {
        const list = paths.filter((p) => p && !p.startsWith('inline:'));
        if (!list.length) return;
        const res = await fetch(CLOUD.url + '/storage/v1/object/xrays', {
            method: 'DELETE',
            headers: {
                apikey: CLOUD.key,
                Authorization: 'Bearer ' + this.token,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ prefixes: list }),
        });
        if (!res.ok && res.status !== 404) {
            const detail = await res.text().catch(() => '');
            throw new Error('مسح الملفات فشل (' + res.status + ') ' + detail.slice(0, 120));
        }
    }

    private async wipe(table: Table): Promise<void> {
        await this.call(table + '?id=not.is.null', { method: 'DELETE' });
    }

    /** Full restore from a backup: replaces every table, parents before children. */
    async replaceAll(b: Backup): Promise<void> {
        const children: Table[] = [
            'proc_materials',
            'inv_moves',
            'cash_moves',
            'inv_items',
            'procedures',
            'plan_items',
            'treatment_plans',
            'tooth_findings',
            'invoices',
            'prescriptions',
            'lab_cases',
            'recalls',
            'attachments',
            'visits',
            'appts',
            'pays',
        ];
        for (const t of children) await this.wipe(t);
        await this.wipe('patients');

        const push = async (table: Table, rows: Row[]) => {
            if (!rows.length) return;
            await this.call(table, {
                method: 'POST',
                headers: { Prefer: 'return=minimal' },
                body: JSON.stringify(rows.map(cleanRow)),
            });
        };

        await push('patients', (b.patients || []).map(patientRow));
        await push('visits', (b.visits || []).map(visitRow));
        await push('appts', (b.appts || []).map(apptRow));
        await push('pays', (b.pays || []).map(payRow));
        await push('tooth_findings', (b.findings || []) as unknown as Row[]);
        await push('treatment_plans', (b.plans || []) as unknown as Row[]);
        await push('plan_items', (b.items || []) as unknown as Row[]);
        await push('invoices', (b.invoices || []) as unknown as Row[]);
        await push('prescriptions', (b.prescriptions || []) as unknown as Row[]);
        await push('lab_cases', (b.labs || []) as unknown as Row[]);
        await push('recalls', (b.recalls || []) as unknown as Row[]);
        await push('attachments', (b.files || []) as unknown as Row[]);
        await push('procedures', (b.procedures || []) as unknown as Row[]);
        await push('inv_items', (b.invItems || []) as unknown as Row[]);
        await push('inv_moves', (b.invMoves || []) as unknown as Row[]);
        await push('proc_materials', (b.procMaterials || []) as unknown as Row[]);
        await push('cash_moves', (b.cash || []) as unknown as Row[]);
        if (b.settings) await this.saveSettings(b.settings);
    }
}
