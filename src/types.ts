export type Patient = {
    id: string;
    name: string;
    phone: string;
    age?: string;
    sex?: 'm' | 'f';
    alerts?: string;
    notes?: string;
    createdAt: string;
    // clinical profile
    birth_date?: string;
    address?: string;
    occupation?: string;
    medical_history?: string;
    allergies?: string;
    medications?: string;
    smoker?: boolean;
    pregnant?: boolean;
    referring_doctor?: string;
    last_visit?: string;
};

export type Visit = {
    id: string;
    patientId: string;
    date: string;
    complaint?: string;
    teeth: number[];
    procedure?: string;
    charge: number;
    note?: string;
};

export type ApptStatus = 'booked' | 'arrived' | 'done' | 'cancelled';

export type Appt = {
    id: string;
    patientId: string;
    date: string;
    time: string;
    duration?: string;
    status: ApptStatus;
    note?: string;
};

export type Pay = {
    id: string;
    patientId: string;
    date: string;
    amount: number;
    method: string;
    note?: string;
    invoice_id?: string;
};

export type ClinicSettings = {
    clinicName: string;
    doctorName: string;
    reminder: string;
};

/* ---- clinical tables (column names follow the database) ---- */

export type ToothStatus =
    | 'sound'
    | 'caries'
    | 'filled'
    | 'rct'
    | 'crown'
    | 'implant'
    | 'missing'
    | 'bridge';

export type ToothFinding = {
    id: string;
    patient_id: string;
    tooth: number;
    status: ToothStatus;
    surfaces: string;
    note: string;
    recorded_at: string;
};

export type PlanStatus = 'planned' | 'active' | 'done' | 'cancelled';
export type ItemStatus = 'planned' | 'in_progress' | 'done' | 'skipped';

export type TreatmentPlan = {
    id: string;
    patient_id: string;
    title: string;
    status: PlanStatus;
    notes: string;
    created_at: string;
};

export type PlanItem = {
    id: string;
    plan_id: string;
    patient_id: string;
    tooth: number | null;
    procedure: string;
    status: ItemStatus;
    cost: number;
    seq: number;
    note: string;
};

export type InvoiceItem = { desc: string; qty: number; price: number };

export type Invoice = {
    id: string;
    patient_id: string;
    date: string;
    status: 'draft' | 'unpaid' | 'partial' | 'paid';
    total: number;
    items: InvoiceItem[];
    note: string;
};

export type Prescription = {
    id: string;
    patient_id: string;
    date: string;
    diagnosis: string;
    drugs: string;
    note: string;
};

export type LabCase = {
    id: string;
    patient_id: string;
    lab_name: string;
    work_type: string;
    tooth: string;
    sent_date: string;
    due_date: string;
    received_date: string;
    cost: number;
    status: 'sent' | 'in_lab' | 'received' | 'fitted' | 'cancelled';
    note: string;
};

export type Recall = {
    id: string;
    patient_id: string;
    reason: string;
    due_date: string;
    status: 'pending' | 'done' | 'missed';
    note: string;
    done_at: string;
};

export type Attachment = {
    id: string;
    patient_id: string;
    kind: 'xray' | 'photo' | 'document';
    file_name: string;
    storage_path: string;
    mime: string;
    size: number;
    note: string;
    created_at: string;
};

export type Backup = {
    patients: Patient[];
    visits: Visit[];
    appts: Appt[];
    pays: Pay[];
    settings: ClinicSettings;
    findings?: ToothFinding[];
    plans?: TreatmentPlan[];
    items?: PlanItem[];
    invoices?: Invoice[];
    prescriptions?: Prescription[];
    labs?: LabCase[];
    recalls?: Recall[];
    files?: Attachment[];
    procedures?: Procedure[];
    invItems?: InvItem[];
    invMoves?: InvMove[];
    procMaterials?: ProcMaterial[];
    cash?: CashMove[];
    accessCode?: string;
};


/* ---- stage 1: inventory, treasury, procedures, audit ---- */

export type Procedure = {
    id: string;
    name: string;
    price: number;
    category: string;
    active: boolean;
};

export type InvItem = {
    id: string;
    name: string;
    unit: string;
    category: string;
    cost: number;
    min_qty: number;
    note: string;
    active: boolean;
    created_at: string;
};

export type MoveKind = 'in' | 'out' | 'use' | 'adjust' | 'opening';

export type InvMove = {
    id: string;
    item_id: string;
    date: string;
    qty: number;
    kind: MoveKind;
    ref_kind: string;
    ref_id: string;
    note: string;
    created_at: string;
    created_by: string;
};

export type ProcMaterial = {
    id: string;
    procedure_name: string;
    item_id: string;
    qty: number;
    note: string;
};

export type CashMove = {
    id: string;
    date: string;
    kind: 'in' | 'out';
    amount: number;
    method: string;
    category: string;
    note: string;
    created_at: string;
    created_by: string;
};

export type AuditEntry = {
    id: number;
    ts: string;
    actor_id?: string | null;
    actor_email: string;
    action: 'insert' | 'update' | 'delete';
    table_name: string;
    row_id: string;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
};

export type Role = 'doctor' | 'secretary';

export type Session = {
    email: string;
    name: string;
    role: Role;
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
};
