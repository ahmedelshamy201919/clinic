-- El-Shamy clinic app: open-link access
-- Anyone holding the app link may read and write these tables (the user's explicit choice).
-- RLS stays ON with permissive policies so the door can be narrowed later by replacing policies.

create extension if not exists pgcrypto;

create table if not exists public.patients (
    id text primary key,
    name text not null,
    phone text not null default '',
    age text not null default '',
    sex text not null default 'm' check (sex in ('m', 'f')),
    alerts text not null default '',
    notes text not null default '',
    created_at date not null default current_date
);

create table if not exists public.visits (
    id text primary key,
    patient_id text not null references public.patients(id) on delete cascade,
    date date not null,
    complaint text not null default '',
    teeth int[] not null default '{}',
    procedure text not null default '',
    charge numeric not null default 0,
    note text not null default ''
);

create table if not exists public.appts (
    id text primary key,
    patient_id text not null references public.patients(id) on delete cascade,
    date date not null,
    time text not null,
    duration text not null default '',
    status text not null default 'booked' check (status in ('booked', 'arrived', 'done', 'cancelled')),
    note text not null default ''
);

create table if not exists public.pays (
    id text primary key,
    patient_id text not null references public.patients(id) on delete cascade,
    date date not null,
    amount numeric not null default 0,
    method text not null default 'كاش',
    note text not null default ''
);

create table if not exists public.clinic_settings (
    id text primary key default 'main',
    clinic_name text not null default 'عيادة د/ أحمد الشامى',
    doctor_name text not null default 'د/ أحمد الشامى',
    reminder text not null default '',
    access_code text not null default ''
);

-- accounts table for later (unused while the door is open)
create table if not exists public.profiles (
    id uuid primary key,
    email text,
    name text not null default '',
    role text not null default 'secretary' check (role in ('doctor', 'secretary')),
    created_at timestamptz not null default now()
);

alter table public.patients enable row level security;
alter table public.visits enable row level security;
alter table public.appts enable row level security;
alter table public.pays enable row level security;
alter table public.clinic_settings enable row level security;
alter table public.profiles enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.patients, public.visits, public.appts, public.pays, public.clinic_settings to anon, authenticated;

drop policy if exists open_patients on public.patients;
create policy open_patients on public.patients for all to anon, authenticated using (true) with check (true);

drop policy if exists open_visits on public.visits;
create policy open_visits on public.visits for all to anon, authenticated using (true) with check (true);

drop policy if exists open_appts on public.appts;
create policy open_appts on public.appts for all to anon, authenticated using (true) with check (true);

drop policy if exists open_pays on public.pays;
create policy open_pays on public.pays for all to anon, authenticated using (true) with check (true);

drop policy if exists open_settings on public.clinic_settings;
create policy open_settings on public.clinic_settings for all to anon, authenticated using (true) with check (true);

-- profiles has no policy: nobody reaches it with the public key.

insert into public.clinic_settings (id, clinic_name, doctor_name, reminder, access_code)
values ('main', 'عيادة د/ أحمد الشامى', 'د/ أحمد الشامى',
        'أهلاً، فاكرينك بميعادك في {clinic} يوم {date} الساعة {time}. لو محتاج تغيّر الميعاد كلمنا.', '')
on conflict (id) do nothing;
