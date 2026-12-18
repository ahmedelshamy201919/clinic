import { CLOUD } from './config';
import type { Appt, Backup, ClinicSettings, Patient, Pay, Visit } from './types';

export const DEFAULT_SETTINGS: ClinicSettings = {
    clinicName: 'عيادة د/ أحمد الشامى',
    doctorName: 'د/ أحمد الشامى',
    reminder: 'أهلاً، فاكرينك بميعادك في {clinic} يوم {date} الساعة {time}. لو محتاج تغيّر الميعاد كلمنا.',
};

export type Snapshot = Backup;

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

export interface Backend {
    kind: 'local' | 'cloud';
    load(): Promise<Snapshot>;
    savePatient(p: Patient): Promise<void>;
    deletePatient(id: string): Promise<void>;
    addVisit(v: Visit): Promise<void>;
    addPay(p: Pay): Promise<void>;
    addAppt(a: Appt): Promise<void>;
    patchAppt(id: string, patch: Partial<Appt>): Promise<void>;
    deleteAppt(id: string): Promise<void>;
    saveSettings(s: ClinicSettings): Promise<void>;
    replaceAll(b: Backup): Promise<void>;
    clearAll(): Promise<void>;
}

/* ------------------------------------------------------------------ *
 * Device storage: used only when no server is configured.
 * ------------------------------------------------------------------ */

const KEY = {
    patients: 'clinic.patients.v1',
    visits: 'clinic.visits.v1',
    appts: 'clinic.appts.v1',
    pays: 'clinic.pays.v1',
    settings: 'clinic.settings.v1',
};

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
            patients: read<Patient[]>(KEY.patients, []),
            visits: read<Visit[]>(KEY.visits, []),
            appts: read<Appt[]>(KEY.appts, []),
            pays: read<Pay[]>(KEY.pays, []),
            settings: read<ClinicSettings>(KEY.settings, DEFAULT_SETTINGS),
            accessCode: '',
        };
    }

    async savePatient(p: Patient): Promise<void> {
        const list = read<Patient[]>(KEY.patients, []);
        const next = list.some((x) => x.id === p.id) ? list.map((x) => (x.id === p.id ? p : x)) : [p].concat(list);
        write(KEY.patients, next);
    }

    async deletePatient(id: string): Promise<void> {
        write(KEY.patients, read<Patient[]>(KEY.patients, []).filter((p) => p.id !== id));
        write(KEY.visits, read<Visit[]>(KEY.visits, []).filter((v) => v.patientId !== id));
        write(KEY.appts, read<Appt[]>(KEY.appts, []).filter((a) => a.patientId !== id));
        write(KEY.pays, read<Pay[]>(KEY.pays, []).filter((p) => p.patientId !== id));
    }

    async addVisit(v: Visit): Promise<void> {
        write(KEY.visits, [v].concat(read<Visit[]>(KEY.visits, [])));
    }

    async addPay(p: Pay): Promise<void> {
        write(KEY.pays, [p].concat(read<Pay[]>(KEY.pays, [])));
    }

    async addAppt(a: Appt): Promise<void> {
        write(KEY.appts, read<Appt[]>(KEY.appts, []).concat([a]));
    }

    async patchAppt(id: string, patch: Partial<Appt>): Promise<void> {
        write(
            KEY.appts,
            read<Appt[]>(KEY.appts, []).map((a) => (a.id === id ? { ...a, ...patch, id: a.id } : a))
        );
    }

    async deleteAppt(id: string): Promise<void> {
        write(KEY.appts, read<Appt[]>(KEY.appts, []).filter((a) => a.id !== id));
    }

    async saveSettings(s: ClinicSettings): Promise<void> {
        write(KEY.settings, s);
    }

    async replaceAll(b: Backup): Promise<void> {
        write(KEY.patients, b.patients || []);
        write(KEY.visits, b.visits || []);
        write(KEY.appts, b.appts || []);
        write(KEY.pays, b.pays || []);
        write(KEY.settings, b.settings || DEFAULT_SETTINGS);
    }

    async clearAll(): Promise<void> {
        write(KEY.patients, []);
        write(KEY.visits, []);
        write(KEY.appts, []);
        write(KEY.pays, []);
    }
}

/* ------------------------------------------------------------------ *
 * Server storage: Supabase REST. Used only when configured AND signed in.
 * Every call carries the signed-in user's token, so the database's own
 * row-level rules decide what that account may read or write.
 * ------------------------------------------------------------------ */

type Row = Record<string, unknown>;

function patientRow(p: Patient): Row {
    return {
        id: p.id,
        name: p.name,
        phone: p.phone || '',
        age: p.age || '',
        sex: p.sex || 'm',
        alerts: p.alerts || '',
        notes: p.notes || '',
        created_at: p.createdAt,
    };
}

function patientFrom(r: Row): Patient {
    return {
        id: String(r.id),
        name: String(r.name || ''),
        phone: String(r.phone || ''),
        age: r.age ? String(r.age) : '',
        sex: r.sex === 'f' ? 'f' : 'm',
        alerts: r.alerts ? String(r.alerts) : '',
        notes: r.notes ? String(r.notes) : '',
        createdAt: String(r.created_at || ''),
    };
}

function visitRow(v: Visit): Row {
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

function visitFrom(r: Row): Visit {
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

function apptRow(a: Appt): Row {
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

function apptFrom(r: Row): Appt {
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

function payRow(p: Pay): Row {
    return {
        id: p.id,
        patient_id: p.patientId,
        date: p.date,
        amount: p.amount,
        method: p.method,
        note: p.note || '',
    };
}

function payFrom(r: Row): Pay {
    return {
        id: String(r.id),
        patientId: String(r.patient_id),
        date: String(r.date),
        amount: Number(r.amount) || 0,
        method: String(r.method || 'كاش'),
        note: r.note ? String(r.note) : '',
    };
}

export class CloudBackend implements Backend {
    kind = 'cloud' as const;
    private token: string;
    private role: 'doctor' | 'secretary';

    constructor(token: string, role: 'doctor' | 'secretary') {
        this.token = token;
        this.role = role;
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

    private async insert(table: string, row: Row): Promise<void> {
        await this.call(table, {
            method: 'POST',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify(row),
        });
    }

    private async patch(table: string, id: string, row: Row): Promise<void> {
        await this.call(table + '?id=eq.' + encodeURIComponent(id), {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify(row),
        });
    }

    private async remove(table: string, id: string): Promise<void> {
        await this.call(table + '?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
    }

    async load(): Promise<Snapshot> {
        // Money is doctor-only: a secretary account never asks the server for it,
        // and the database refuses the read anyway.
        const money = this.role === 'doctor';
        const [patients, visits, appts, pays, settings] = await Promise.all([
            this.rows('patients?select=*&order=name.asc'),
            this.rows('visits?select=*&order=date.desc'),
            this.rows('appts?select=*&order=date.asc'),
            money ? this.rows('pays?select=*&order=date.desc') : Promise.resolve([] as Row[]),
            this.rows('clinic_settings?select=*&limit=1'),
        ]);
        const s = settings[0];
        return {
            patients: patients.map(patientFrom),
            visits: visits.map(visitFrom),
            appts: appts.map(apptFrom),
            pays: pays.map(payFrom),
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

    async savePatient(p: Patient): Promise<void> {
        const existing = await this.rows('patients?select=id&id=eq.' + encodeURIComponent(p.id));
        if (existing.length) await this.patch('patients', p.id, patientRow(p));
        else await this.insert('patients', patientRow(p));
    }

    async deletePatient(id: string): Promise<void> {
        await this.remove('patients', id);
    }

    async addVisit(v: Visit): Promise<void> {
        await this.insert('visits', visitRow(v));
    }

    async addPay(p: Pay): Promise<void> {
        await this.insert('pays', payRow(p));
    }

    async addAppt(a: Appt): Promise<void> {
        await this.insert('appts', apptRow(a));
    }

    async patchAppt(id: string, patch: Partial<Appt>): Promise<void> {
        const row: Row = {};
        if (patch.status) row.status = patch.status;
        if (patch.date) row.date = patch.date;
        if (patch.time) row.time = patch.time;
        if (patch.note !== undefined) row.note = patch.note;
        await this.patch('appts', id, row);
    }

    async deleteAppt(id: string): Promise<void> {
        await this.remove('appts', id);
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

    async replaceAll(): Promise<void> {
        throw new Error('الاستيراد من الجهاز مش متاح في وضع السيرفر.');
    }

    async clearAll(): Promise<void> {
        throw new Error('المسح الكامل مش متاح من التطبيق في وضع السيرفر.');
    }
}
