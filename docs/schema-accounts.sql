-- El-Shamy clinic app: accounts mode (doctor + two secretaries)
-- The door is closed to anonymous callers; roles are enforced by RLS, not the UI.

create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text,
    name text not null default '',
    role text not null default 'secretary' check (role in ('doctor', 'secretary')),
    created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.my_role()
returns text
language sql
stable
security definer set search_path = public
as $$
    select coalesce((select role from public.profiles where id = auth.uid()), 'secretary');
$$;

-- 1) close the open door ---------------------------------------------------
revoke all on public.patients, public.visits, public.appts, public.pays, public.clinic_settings, public.profiles from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.patients, public.visits, public.appts, public.pays, public.clinic_settings to authenticated;
grant select on public.profiles to authenticated;

drop policy if exists open_patients on public.patients;
drop policy if exists open_visits on public.visits;
drop policy if exists open_appts on public.appts;
drop policy if exists open_pays on public.pays;
drop policy if exists open_settings on public.clinic_settings;

-- 2) signed-in users only --------------------------------------------------
drop policy if exists auth_patients on public.patients;
create policy auth_patients on public.patients for all to authenticated using (true) with check (true);

drop policy if exists auth_visits on public.visits;
create policy auth_visits on public.visits for all to authenticated using (true) with check (true);

drop policy if exists auth_appts on public.appts;
create policy auth_appts on public.appts for all to authenticated using (true) with check (true);

drop policy if exists auth_pays on public.pays;
create policy auth_pays on public.pays for all to authenticated using (true) with check (true);

-- settings: everyone reads, only the doctor writes
drop policy if exists settings_read on public.clinic_settings;
create policy settings_read on public.clinic_settings for select to authenticated using (true);

drop policy if exists settings_write_doctor on public.clinic_settings;
create policy settings_write_doctor on public.clinic_settings for insert to authenticated with check (public.my_role() = 'doctor');

drop policy if exists settings_update_doctor on public.clinic_settings;
create policy settings_update_doctor on public.clinic_settings for update to authenticated using (public.my_role() = 'doctor') with check (public.my_role() = 'doctor');

drop policy if exists settings_delete_doctor on public.clinic_settings;
create policy settings_delete_doctor on public.clinic_settings for delete to authenticated using (public.my_role() = 'doctor');

-- profiles: each account reads its own row, nobody writes from the app
drop policy if exists profiles_read_self on public.profiles;
create policy profiles_read_self on public.profiles for select to authenticated using (id = auth.uid());

-- 3) the three accounts ----------------------------------------------------
insert into public.profiles (id, email, name, role)
select
    u.id,
    u.email,
    case when u.email = 'ahmedelshamy201919@gmail.com' then 'د/ أحمد الشامى' else split_part(u.email, '@', 1) end,
    case when u.email = 'ahmedelshamy201919@gmail.com' then 'doctor' else 'secretary' end
from auth.users u
on conflict (id) do update set email = excluded.email, role = excluded.role, name = excluded.name;
