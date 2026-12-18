-- عيادة د/ أحمد الشامى — المرحلة الأولى: المخزون، الخزينة، التقارير، سجل التغييرات
-- آمن على البيانات الموجودة: كله إضافة (create table if not exists / create index if not exists / triggers).
-- مفيش أي حذف أو تعديل لأي جدول موجود، ومفيش أي لمس لصفوف المرضى.
-- شغّل الملف كامل مرة واحدة من SQL Editor.

-- 1) كتالوج الإجراءات وأسعارها ---------------------------------------------
create table if not exists public.procedures (
    id text primary key,
    name text not null unique,
    price numeric not null default 0,
    category text not null default 'عام',
    active boolean not null default true
);

insert into public.procedures (id, name, price, category) values
    ('pr-kashf',    'كشف',        0,   'تشخيص'),
    ('pr-hashw',    'حشو',        0,   'علاج'),
    ('pr-asab',     'حشو عصب',    0,   'علاج'),
    ('pr-khal3',    'خلع',        0,   'جراحة'),
    ('pr-geer',     'تنضيف جير',  0,   'وقاية'),
    ('pr-tabyeed',  'تبييض',      0,   'تجميل'),
    ('pr-tag',      'تاج',        0,   'تركيبات'),
    ('pr-bridge',   'جسر',        0,   'تركيبات'),
    ('pr-zar3',     'زرع',        0,   'تركيبات'),
    ('pr-latha',    'علاج لثة',   0,   'علاج'),
    ('pr-asha',     'أشعة',       0,   'تشخيص'),
    ('pr-motabaa',  'متابعة',     0,   'متابعة')
on conflict (name) do nothing;

-- 2) المخزون -----------------------------------------------------------------
create table if not exists public.inv_items (
    id text primary key,
    name text not null,
    unit text not null default 'علبة',
    category text not null default '',
    cost numeric not null default 0,
    min_qty numeric not null default 0,
    note text not null default '',
    active boolean not null default true,
    created_at timestamptz not null default now()
);

-- الرصيد = مجموع الحركات، فالحركة هي المصدر الوحيد للحقيقة
create table if not exists public.inv_moves (
    id text primary key,
    item_id text not null references public.inv_items(id) on delete cascade,
    date date not null default current_date,
    qty numeric not null default 0,
    kind text not null default 'in' check (kind in ('in', 'out', 'use', 'adjust', 'opening')),
    ref_kind text not null default '',
    ref_id text not null default '',
    note text not null default '',
    created_at timestamptz not null default now(),
    created_by text not null default ''
);
create index if not exists inv_moves_item on public.inv_moves (item_id, date desc);
create index if not exists inv_moves_ref on public.inv_moves (ref_id);

-- كل إجراء بيخصم إيه من المخزن
create table if not exists public.proc_materials (
    id text primary key,
    procedure_name text not null,
    item_id text not null references public.inv_items(id) on delete cascade,
    qty numeric not null default 1,
    note text not null default ''
);
create unique index if not exists proc_materials_key on public.proc_materials (procedure_name, item_id);

-- 3) الخزينة: مصاريف وحركات نقدية (الدخل بييجي من جدول pays) -----------------
create table if not exists public.cash_moves (
    id text primary key,
    date date not null default current_date,
    kind text not null check (kind in ('in', 'out')),
    amount numeric not null default 0,
    method text not null default 'كاش',
    category text not null default '',
    note text not null default '',
    created_at timestamptz not null default now(),
    created_by text not null default ''
);
create index if not exists cash_moves_date on public.cash_moves (date desc);

-- 4) سجل التغييرات: مين عمل إيه، وقبل وبعد --------------------------------
create table if not exists public.audit_log (
    id bigserial primary key,
    ts timestamptz not null default now(),
    actor_id uuid,
    actor_email text not null default '',
    action text not null check (action in ('insert', 'update', 'delete')),
    table_name text not null,
    row_id text,
    before jsonb,
    after jsonb
);
create index if not exists audit_log_ts on public.audit_log (ts desc);
create index if not exists audit_log_table on public.audit_log (table_name, ts desc);

-- 5) الصلاحيات: نفس قواعد التطبيق — مسجل الدخول بس -------------------------
grant usage on schema public to authenticated;
grant select, insert, update, delete on
    public.procedures,
    public.inv_items,
    public.inv_moves,
    public.proc_materials,
    public.cash_moves
to authenticated;
grant select on public.audit_log to authenticated;
grant usage, select on sequence public.audit_log_id_seq to authenticated;

revoke all on
    public.procedures,
    public.inv_items,
    public.inv_moves,
    public.proc_materials,
    public.cash_moves,
    public.audit_log
from anon;

alter table public.procedures enable row level security;
alter table public.inv_items enable row level security;
alter table public.inv_moves enable row level security;
alter table public.proc_materials enable row level security;
alter table public.cash_moves enable row level security;
alter table public.audit_log enable row level security;

drop policy if exists auth_procedures on public.procedures;
create policy auth_procedures on public.procedures for all to authenticated using (true) with check (true);

drop policy if exists auth_inv_items on public.inv_items;
create policy auth_inv_items on public.inv_items for all to authenticated using (true) with check (true);

drop policy if exists auth_inv_moves on public.inv_moves;
create policy auth_inv_moves on public.inv_moves for all to authenticated using (true) with check (true);

drop policy if exists auth_proc_materials on public.proc_materials;
create policy auth_proc_materials on public.proc_materials for all to authenticated using (true) with check (true);

drop policy if exists auth_cash_moves on public.cash_moves;
create policy auth_cash_moves on public.cash_moves for all to authenticated using (true) with check (true);

-- السجل: قراءة للمسجلين بس. مفيش إضافة ولا تعديل ولا حذف من التطبيق —
-- الكتابة بتحصل من التريجر بس (security definer)، فالسجل مش قابل للتلاعب من العميل.
drop policy if exists auth_audit_read on public.audit_log;
create policy auth_audit_read on public.audit_log for select to authenticated using (true);

-- 6) ختم اسم اللي عمل الحركة ------------------------------------------------
create or replace function public.actor_email()
returns text
language sql
stable
security definer set search_path = public
as $$
    select coalesce((select email from public.profiles where id = auth.uid()), '');
$$;

create or replace function public.stamp_actor()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
    if new.created_by = '' then
        new.created_by := public.actor_email();
    end if;
    return new;
end;
$$;

drop trigger if exists stamp_inv_moves on public.inv_moves;
create trigger stamp_inv_moves before insert on public.inv_moves
    for each row execute function public.stamp_actor();

drop trigger if exists stamp_cash_moves on public.cash_moves;
create trigger stamp_cash_moves before insert on public.cash_moves
    for each row execute function public.stamp_actor();

-- 7) التريجر العام للسجل: بيصور الصف قبل وبعد ------------------------------
create or replace function public.audit_row()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
    v_before jsonb;
    v_after jsonb;
    v_id text;
begin
    if tg_op = 'DELETE' then
        v_before := to_jsonb(old);
        v_after := null;
        v_id := coalesce(old.id::text, '');
    elsif tg_op = 'UPDATE' then
        v_before := to_jsonb(old);
        v_after := to_jsonb(new);
        v_id := coalesce(new.id::text, '');
    else
        v_before := null;
        v_after := to_jsonb(new);
        v_id := coalesce(new.id::text, '');
    end if;

    insert into public.audit_log (actor_id, actor_email, action, table_name, row_id, before, after)
    values (
        auth.uid(),
        public.actor_email(),
        lower(tg_op),
        tg_table_name,
        v_id,
        v_before,
        v_after
    );
    return null;
end;
$$;

do $$
declare
    t text;
begin
    foreach t in array array[
        'patients', 'visits', 'appts', 'pays', 'clinic_settings',
        'tooth_findings', 'treatment_plans', 'plan_items', 'invoices',
        'prescriptions', 'lab_cases', 'recalls', 'attachments',
        'procedures', 'inv_items', 'inv_moves', 'proc_materials', 'cash_moves'
    ]
    loop
        execute format('drop trigger if exists audit_%1$s on public.%1$s', t);
        execute format(
            'create trigger audit_%1$s after insert or update or delete on public.%1$s for each row execute function public.audit_row()',
            t
        );
    end loop;
end;
$$;

-- 8) تحديث السجل عشان ميتقلش: نحتفظ بآخر 5000 صف بس ------------------------
create or replace function public.trim_audit_log()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
    delete from public.audit_log
    where id < (select max(id) - 5000 from public.audit_log);
    return null;
end;
$$;

drop trigger if exists trim_audit on public.audit_log;
create trigger trim_audit after insert on public.audit_log
    for each statement execute function public.trim_audit_log();
