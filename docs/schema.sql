-- عيادة د/ أحمد الشامى — سكيما قاعدة البيانات (Supabase / Postgres)
-- شغّل الملف ده كامل مرة واحدة من SQL Editor.
-- كل الجداول محمية بـ RLS: مفيش قراءة ولا كتابة من غير حساب مسجل دخول.

create extension if not exists pgcrypto;

-- 1) الحسابات وأدوارها -----------------------------------------------------
create table if not exists public.profiles (
    id uuid primary key references auth.users on delete cascade,
    email text,
    name text default '',
    role text not null default 'secretary' check (role in ('doctor', 'secretary')),
    created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
    insert into public.profiles (id, email, name, role)
    values (
        new.id,
        new.email,
        coalesce(new.raw_user_meta_data->>'name', ''),
        case when new.raw_user_meta_data->>'role' = 'doctor' then 'doctor' else 'secretary' end
    )
    on conflict (id) do update
        set email = excluded.email,
            name = excluded.name,
            role = excluded.role;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert or update on auth.users
    for each row execute function public.handle_new_user();

create or replace function public.my_role()
returns text
language sql
stable
security definer set search_path = public
as $$
    select coalesce((select role from public.profiles where id = auth.uid()), 'secretary');
$$;

-- 2) الجداول ---------------------------------------------------------------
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
    reminder text not null default ''
);

-- 3) قواعد الصلاحيات -------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.patients enable row level security;
alter table public.visits enable row level security;
alter table public.appts enable row level security;
alter table public.pays enable row level security;
alter table public.clinic_settings enable row level security;

-- الحساب يشوف صفه بس
drop policy if exists profiles_read_self on public.profiles;
create policy profiles_read_self on public.profiles
    for select to authenticated using (id = auth.uid());

-- المرضى: الاتنين يقرأوا ويضيفوا ويعدلوا، الحذف للدكتور بس
drop policy if exists patients_read on public.patients;
create policy patients_read on public.patients
    for select to authenticated using (true);

drop policy if exists patients_insert on public.patients;
create policy patients_insert on public.patients
    for insert to authenticated with check (true);

drop policy if exists patients_update on public.patients;
create policy patients_update on public.patients
    for update to authenticated using (true) with check (true);

drop policy if exists patients_delete on public.patients;
create policy patients_delete on public.patients
    for delete to authenticated using (public.my_role() = 'doctor');

-- الزيارات
drop policy if exists visits_read on public.visits;
create policy visits_read on public.visits
    for select to authenticated using (true);

drop policy if exists visits_insert on public.visits;
create policy visits_insert on public.visits
    for insert to authenticated with check (true);

drop policy if exists visits_update on public.visits;
create policy visits_update on public.visits
    for update to authenticated using (public.my_role() = 'doctor') with check (public.my_role() = 'doctor');

drop policy if exists visits_delete on public.visits;
create policy visits_delete on public.visits
    for delete to authenticated using (public.my_role() = 'doctor');

-- المواعيد: السكرتارية بتحجز وبتغيّر الحالة، الحذف للدكتور
drop policy if exists appts_read on public.appts;
create policy appts_read on public.appts
    for select to authenticated using (true);

drop policy if exists appts_insert on public.appts;
create policy appts_insert on public.appts
    for insert to authenticated with check (true);

drop policy if exists appts_update on public.appts;
create policy appts_update on public.appts
    for update to authenticated using (true) with check (true);

drop policy if exists appts_delete on public.appts;
create policy appts_delete on public.appts
    for delete to authenticated using (public.my_role() = 'doctor');

-- الفلوس: للدكتور بس (قراءة وكتابة)
drop policy if exists pays_doctor_only on public.pays;
create policy pays_doctor_only on public.pays
    for all to authenticated
    using (public.my_role() = 'doctor')
    with check (public.my_role() = 'doctor');

-- إعدادات العيادة: الكل يقرا، الدكتور بس يكتب
drop policy if exists settings_read on public.clinic_settings;
create policy settings_read on public.clinic_settings
    for select to authenticated using (true);

drop policy if exists settings_write on public.clinic_settings;
create policy settings_write on public.clinic_settings
    for all to authenticated
    using (public.my_role() = 'doctor')
    with check (public.my_role() = 'doctor');

-- 4) صف الإعدادات الافتراضي ------------------------------------------------
insert into public.clinic_settings (id, clinic_name, doctor_name, reminder)
values ('main', 'عيادة د/ أحمد الشامى', 'د/ أحمد الشامى',
        'أهلاً، فاكرينك بميعادك في {clinic} يوم {date} الساعة {time}. لو محتاج تغيّر الميعاد كلمنا.')
on conflict (id) do nothing;
