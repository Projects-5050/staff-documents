-- ============================================================
-- تتبع وثائق الموظفين — Staff Documents Tracker
-- Supabase / PostgreSQL schema
-- ============================================================

-- ---------- Enums ----------
create type doc_type as enum ('cpr', 'passport', 'visa');
create type user_role as enum ('admin', 'hr');

-- ---------- Profiles (linked to Supabase auth.users) ----------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  role        user_role not null default 'hr',
  created_at  timestamptz not null default now()
);

-- ---------- Employees ----------
create table public.employees (
  id              uuid primary key default gen_random_uuid(),
  full_name_ar    text not null,
  full_name_en    text,
  nationality     text not null,
  job_title       text not null,
  department      text not null,
  phone           text,
  email           text,
  photo_path      text,            -- path inside storage bucket "employee-photos"
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index employees_name_ar_idx on public.employees using gin (to_tsvector('simple', full_name_ar));
create index employees_name_en_idx on public.employees (lower(full_name_en));

-- ---------- Documents (CPR / passport / visa) ----------
create table public.documents (
  id              uuid primary key default gen_random_uuid(),
  employee_id     uuid not null references public.employees(id) on delete cascade,
  doc_type        doc_type not null,
  doc_number      text not null,
  issue_date      date,
  expiry_date     date not null,
  issuing_country text,            -- used for passport ("بلد الإصدار")
  visa_type       text,            -- used for visa: work / visit / ...
  file_path       text,            -- path inside storage bucket "staff-documents"
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint expiry_after_issue check (issue_date is null or expiry_date >= issue_date),
  constraint visa_needs_type check (doc_type <> 'visa' or visa_type is not null)
);

create index documents_expiry_idx on public.documents (expiry_date);
create index documents_employee_idx on public.documents (employee_id);

-- ---------- Alerts log (to avoid duplicate notifications) ----------
create table public.document_alerts (
  id            uuid primary key default gen_random_uuid(),
  document_id   uuid not null references public.documents(id) on delete cascade,
  threshold     smallint not null check (threshold in (60, 30, 7)),
  channel       text not null check (channel in ('in_app', 'email')),
  sent_at       timestamptz not null default now(),
  unique (document_id, threshold, channel)
);

-- ---------- Status helper ----------
-- green  : more than 60 days left
-- amber  : 30 to 60 days left
-- red    : less than 30 days left, or already expired
create or replace function public.document_status(expiry date)
returns text
language sql
immutable
as $$
  select case
    when expiry < current_date then 'expired'
    when expiry - current_date < 30 then 'urgent'
    when expiry - current_date <= 60 then 'warning'
    else 'valid'
  end;
$$;

-- ---------- Dashboard view ----------
create or replace view public.documents_status_v as
select
  d.*,
  e.full_name_ar,
  e.full_name_en,
  e.department,
  (d.expiry_date - current_date) as days_left,
  public.document_status(d.expiry_date) as status
from public.documents d
join public.employees e on e.id = d.employee_id
where e.is_active;

-- ---------- updated_at trigger ----------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger employees_touch before update on public.employees
  for each row execute function public.touch_updated_at();
create trigger documents_touch before update on public.documents
  for each row execute function public.touch_updated_at();

-- ---------- Row Level Security ----------
alter table public.profiles        enable row level security;
alter table public.employees       enable row level security;
alter table public.documents       enable row level security;
alter table public.document_alerts enable row level security;

-- helper: current user's role
create or replace function public.current_role_name()
returns user_role
language sql stable security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- profiles: users read their own row; admins manage all
create policy "profiles_self_read" on public.profiles
  for select using (id = auth.uid() or public.current_role_name() = 'admin');
create policy "profiles_admin_write" on public.profiles
  for all using (public.current_role_name() = 'admin')
  with check (public.current_role_name() = 'admin');

-- employees: admin and hr can read and write
create policy "employees_read" on public.employees
  for select using (public.current_role_name() in ('admin', 'hr'));
create policy "employees_write" on public.employees
  for all using (public.current_role_name() in ('admin', 'hr'))
  with check (public.current_role_name() in ('admin', 'hr'));

-- documents: admin and hr can read and write
create policy "documents_read" on public.documents
  for select using (public.current_role_name() in ('admin', 'hr'));
create policy "documents_write" on public.documents
  for all using (public.current_role_name() in ('admin', 'hr'))
  with check (public.current_role_name() in ('admin', 'hr'));

-- only admin may delete employees and documents (HR can edit, not delete)
create policy "employees_delete_admin" on public.employees
  for delete using (public.current_role_name() = 'admin');
create policy "documents_delete_admin" on public.documents
  for delete using (public.current_role_name() = 'admin');

-- alerts: admin and hr read; service role (edge functions) writes
create policy "alerts_read" on public.document_alerts
  for select using (public.current_role_name() in ('admin', 'hr'));

-- view inherits RLS of underlying tables (security_invoker)
alter view public.documents_status_v set (security_invoker = true);

-- ---------- Storage buckets ----------
insert into storage.buckets (id, name, public)
values ('employee-photos', 'employee-photos', false),
       ('staff-documents', 'staff-documents', false)
on conflict (id) do nothing;

create policy "storage_docs_read" on storage.objects for select
  using (bucket_id in ('employee-photos', 'staff-documents')
         and public.current_role_name() in ('admin', 'hr'));
create policy "storage_docs_write" on storage.objects for insert
  with check (bucket_id in ('employee-photos', 'staff-documents')
              and public.current_role_name() in ('admin', 'hr'));
create policy "storage_docs_update" on storage.objects for update
  using (bucket_id in ('employee-photos', 'staff-documents')
         and public.current_role_name() in ('admin', 'hr'));
create policy "storage_docs_delete" on storage.objects for delete
  using (bucket_id in ('employee-photos', 'staff-documents')
         and public.current_role_name() = 'admin');
