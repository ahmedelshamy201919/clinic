export type Patient = {
    id: string;
    name: string;
    phone: string;
    age?: string;
    sex?: 'm' | 'f';
    alerts?: string;
    notes?: string;
    createdAt: string;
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
};

export type ClinicSettings = {
    clinicName: string;
    doctorName: string;
    reminder: string;
};

export type Backup = {
    patients: Patient[];
    visits: Visit[];
    appts: Appt[];
    pays: Pay[];
    settings: ClinicSettings;
    accessCode?: string;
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
