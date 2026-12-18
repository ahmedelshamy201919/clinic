-- El-Shamy clinic app: clinical schema (Dentolyze-style) on top of accounts mode
-- Same rules as accounts mode: signed-in staff only, RLS on, no anon access.
-- Nothing to migrate: the tables are new and the clinical columns on patients are empty.

create extension if not exists pgcrypto;

-- 1) fuller patient profile ------------------------------------------------
alter table public.patients add column if not exists birth_date date;
alter table public.patients add column if not exists address text not null default '';
alter table public.patients add column if not exists occupation text not null default '';
alter table public.patients add column if not exists medical_history text not null default '';
alter table public.patients add column if not exists allergies text not null default '';
alter table public.patients add column if not exists medications text not null default '';
alter table public.patients add column if not exists smoker boolean not null default false;
alter table public.patients add column if not exists pregnant boolean not null default false;
alter table public.patients add column if not exists referring_doctor text not null default '';
alter table public.patients add column if not exists last_visit date;

alter table public.pays add column if not exists invoice_id text;

-- 2) tooth chart: one row per finding, never overwritten -------------------
create table if not exists public.tooth_findings (
    id text primary key,
    patient_id text not null references public.patients(id) on delete cascade,
    tooth int not null check (tooth between 11 and 85),
    status text not null default 'sound'
        check (status in ('sound', 'caries', 'filled', 'rct', 'crown', 'implant', 'missing', 'bridge')),
    surfaces text not null default '',
    note text not null default '',
    recorded_at timestamptz not null default now()
);
create index if not exists tooth_findings_patient on public.tooth_findings (patient_id, recorded_at desc);

-- 3) treatment plans and their items ---------------------------------------
create table if not exists public.treatment_plans (
    id text primary key,
    patient_id text not null references public.patients(id) on delete cascade,
    title text not null default '',
    status text not null default 'planned'
        check (status in ('planned', 'active', 'done', 'cancelled')),
    notes text not null default '',
    created_at timestamptz not null default now()
);

create table if not exists public.plan_items (
    id text primary key,
    plan_id text not null references public.treatment_plans(id) on delete cascade,
    patient_id text not null references public.patients(id) on delete cascade,
    tooth int,
    procedure text not null default '',
    status text not null default 'planned'
        check (status in ('planned', 'in_progress', 'done', 'skipped')),
    cost numeric not null default 0,
    seq int not null default 0,
    note text not null default ''
);
create index if not exists plan_items_plan on public.plan_items (plan_id, seq);
create index if not exists plan_items_patient on public.plan_items (patient_id);

-- 4) invoices, prescriptions, lab work, recalls, files ---------------------
create table if not exists public.invoices (
    id text primary key,
    patient_id text not null references public.patients(id) on delete cascade,
    date date not null default current_date,
    status text not null default 'unpaid'
        check (status in ('draft', 'unpaid', 'partial', 'paid')),
    total numeric not null default 0,
    items jsonb not null default '[]'::jsonb,
    note text not null default ''
);
create index if not exists invoices_patient on public.invoices (patient_id, date desc);

create table if not exists public.prescriptions (
    id text primary key,
    patient_id text not null references public.patients(id) on delete cascade,
    date date not null default current_date,
    diagnosis text not null default '',
    drugs text not null default '',
    note text not null default ''
);
create index if not exists prescriptions_patient on public.prescriptions (patient_id, date desc);

create table if not exists public.lab_cases (
    id text primary key,
    patient_id text not null references public.patients(id) on delete cascade,
    lab_name text not null default '',
    work_type text not null default '',
    tooth text not null default '',
    sent_date date,
    due_date date,
    received_date date,
    cost numeric not null default 0,
    status text not null default 'sent'
        check (status in ('sent', 'in_lab', 'received', 'fitted', 'cancelled')),
    note text not null default ''
);
create index if not exists lab_cases_patient on public.lab_cases (patient_id, due_date);

create table if not exists public.recalls (
    id text primary key,
    patient_id text not null references public.patients(id) on delete cascade,
    reason text not null default '',
    due_date date not null default current_date,
    status text not null default 'pending'
        check (status in ('pending', 'done', 'missed')),
    note text not null default '',
    done_at timestamptz
);
create index if not exists recalls_due on public.recalls (due_date, status);

create table if not exists public.attachments (
    id text primary key,
    patient_id text not null references public.patients(id) on delete cascade,
    kind text not null default 'xray' check (kind in ('xray', 'photo', 'document')),
    file_name text not null default '',
    storage_path text not null default '',
    mime text not null default '',
    size bigint not null default 0,
    note text not null default '',
    created_at timestamptz not null default now()
);
create index if not exists attachments_patient on public.attachments (patient_id, created_at desc);

-- 5) access rules: signed-in staff only, same as the rest of the app ------
grant usage on schema public to authenticated;
grant select, insert, update, delete on
    public.tooth_findings,
    public.treatment_plans,
    public.plan_items,
    public.invoices,
    public.prescriptions,
    public.lab_cases,
    public.recalls,
    public.attachments
to authenticated;

revoke all on
    public.tooth_findings,
    public.treatment_plans,
    public.plan_items,
    public.invoices,
    public.prescriptions,
    public.lab_cases,
    public.recalls,
    public.attachments
from anon;

alter table public.tooth_findings enable row level security;
alter table public.treatment_plans enable row level security;
alter table public.plan_items enable row level security;
alter table public.invoices enable row level security;
alter table public.prescriptions enable row level security;
alter table public.lab_cases enable row level security;
alter table public.recalls enable row level security;
alter table public.attachments enable row level security;

drop policy if exists auth_tooth_findings on public.tooth_findings;
create policy auth_tooth_findings on public.tooth_findings for all to authenticated using (true) with check (true);

drop policy if exists auth_treatment_plans on public.treatment_plans;
create policy auth_treatment_plans on public.treatment_plans for all to authenticated using (true) with check (true);

drop policy if exists auth_plan_items on public.plan_items;
create policy auth_plan_items on public.plan_items for all to authenticated using (true) with check (true);

drop policy if exists auth_invoices on public.invoices;
create policy auth_invoices on public.invoices for all to authenticated using (true) with check (true);

drop policy if exists auth_prescriptions on public.prescriptions;
create policy auth_prescriptions on public.prescriptions for all to authenticated using (true) with check (true);

drop policy if exists auth_lab_cases on public.lab_cases;
create policy auth_lab_cases on public.lab_cases for all to authenticated using (true) with check (true);

drop policy if exists auth_recalls on public.recalls;
create policy auth_recalls on public.recalls for all to authenticated using (true) with check (true);

drop policy if exists auth_attachments on public.attachments;
create policy auth_attachments on public.attachments for all to authenticated using (true) with check (true);

-- 6) X-ray / photo storage: private bucket, signed-in staff only ----------
insert into storage.buckets (id, name, public)
values ('xrays', 'xrays', false)
on conflict (id) do update set public = false;

drop policy if exists xrays_read on storage.objects;
create policy xrays_read on storage.objects for select to authenticated using (bucket_id = 'xrays');

drop policy if exists xrays_write on storage.objects;
create policy xrays_write on storage.objects for insert to authenticated with check (bucket_id = 'xrays');

drop policy if exists xrays_update on storage.objects;
create policy xrays_update on storage.objects for update to authenticated using (bucket_id = 'xrays') with check (bucket_id = 'xrays');

drop policy if exists xrays_delete on storage.objects;
create policy xrays_delete on storage.objects for delete to authenticated using (bucket_id = 'xrays');
