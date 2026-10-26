
-- Roles
create type public.app_role as enum ('super_admin', 'hr_admin', 'payroll_admin', 'manager', 'employee');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_admin_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('super_admin','hr_admin','payroll_admin','manager'))
$$;

create policy "Users read own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);
create policy "Super admins read all roles" on public.user_roles for select to authenticated using (public.has_role(auth.uid(), 'super_admin'));
create policy "Super admins manage roles" on public.user_roles for insert to authenticated with check (public.has_role(auth.uid(), 'super_admin'));
create policy "Super admins update roles" on public.user_roles for update to authenticated using (public.has_role(auth.uid(), 'super_admin'));
create policy "Super admins delete roles" on public.user_roles for delete to authenticated using (public.has_role(auth.uid(), 'super_admin'));

-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Users read own profile" on public.profiles for select to authenticated using (auth.uid() = id or public.is_admin_staff(auth.uid()));
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id);
create policy "Users insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Employee directory
create table public.employees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  employee_code text not null unique,
  full_name text not null,
  email text not null unique,
  department text not null default '',
  designation text not null default '',
  manager_id uuid references public.employees(id) on delete set null,
  joining_date date not null default current_date,
  location text not null default '',
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.employees to authenticated;
grant all on public.employees to service_role;
alter table public.employees enable row level security;
create policy "Staff read employees" on public.employees for select to authenticated using (public.is_admin_staff(auth.uid()) or user_id = auth.uid());
create policy "HR manages employees" on public.employees for insert to authenticated with check (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));
create policy "HR updates employees" on public.employees for update to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));

-- Attendance
create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  work_date date not null,
  in_time timestamptz,
  out_time timestamptz,
  status text not null default 'present' check (status in ('present','absent','leave','half_day','holiday')),
  regularized boolean not null default false,
  regularization_reason text,
  unique (employee_id, work_date)
);
grant select, insert, update, delete on public.attendance_records to authenticated;
grant all on public.attendance_records to service_role;
alter table public.attendance_records enable row level security;
create policy "Read attendance" on public.attendance_records for select to authenticated using (
  public.is_admin_staff(auth.uid())
  or exists (select 1 from public.employees e where e.id = employee_id and e.user_id = auth.uid())
);
create policy "HR writes attendance" on public.attendance_records for insert to authenticated with check (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));
create policy "HR updates attendance" on public.attendance_records for update to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));

-- Leave
create table public.leave_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  annual_quota numeric not null default 0
);
grant select on public.leave_types to authenticated;
grant all on public.leave_types to service_role;
alter table public.leave_types enable row level security;
create policy "Everyone reads leave types" on public.leave_types for select to authenticated using (true);
create policy "HR manages leave types" on public.leave_types for insert to authenticated with check (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));
create policy "HR updates leave types" on public.leave_types for update to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));

create table public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  leave_type_id uuid not null references public.leave_types(id),
  from_date date not null,
  to_date date not null,
  days numeric not null,
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  approver_comment text,
  decided_by uuid,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.leave_requests to authenticated;
grant all on public.leave_requests to service_role;
alter table public.leave_requests enable row level security;
create policy "Read leave requests" on public.leave_requests for select to authenticated using (
  public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin')
  or exists (select 1 from public.employees e where e.id = employee_id and e.user_id = auth.uid())
  or (public.has_role(auth.uid(),'manager') and exists (select 1 from public.employees e join public.employees m on e.manager_id = m.id where e.id = employee_id and m.user_id = auth.uid()))
);
create policy "Employees apply leave" on public.leave_requests for insert to authenticated with check (
  exists (select 1 from public.employees e where e.id = employee_id and e.user_id = auth.uid())
  or public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin')
);
create policy "Approvers update leave" on public.leave_requests for update to authenticated using (
  public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin')
  or (public.has_role(auth.uid(),'manager') and exists (select 1 from public.employees e join public.employees m on e.manager_id = m.id where e.id = employee_id and m.user_id = auth.uid()))
);

-- Payroll (salary data: payroll_admin + super_admin only)
create table public.salary_structures (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  basic numeric not null default 0,
  hra numeric not null default 0,
  allowances numeric not null default 0,
  deductions numeric not null default 0,
  effective_from date not null default current_date
);
grant select, insert, update, delete on public.salary_structures to authenticated;
grant all on public.salary_structures to service_role;
alter table public.salary_structures enable row level security;
create policy "Payroll staff read salaries" on public.salary_structures for select to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'payroll_admin'));
create policy "Payroll staff write salaries" on public.salary_structures for insert to authenticated with check (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'payroll_admin'));
create policy "Payroll staff update salaries" on public.salary_structures for update to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'payroll_admin'));

create table public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  run_month int not null check (run_month between 1 and 12),
  run_year int not null,
  status text not null default 'draft' check (status in ('draft','finalized','locked')),
  run_by uuid,
  created_at timestamptz not null default now(),
  unique (run_month, run_year)
);
grant select, insert, update, delete on public.payroll_runs to authenticated;
grant all on public.payroll_runs to service_role;
alter table public.payroll_runs enable row level security;
create policy "Payroll staff read runs" on public.payroll_runs for select to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'payroll_admin'));
create policy "Payroll staff create runs" on public.payroll_runs for insert to authenticated with check (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'payroll_admin'));
create policy "Payroll staff update runs" on public.payroll_runs for update to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'payroll_admin'));

create table public.payslips (
  id uuid primary key default gen_random_uuid(),
  payroll_run_id uuid not null references public.payroll_runs(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete cascade,
  gross numeric not null default 0,
  deductions numeric not null default 0,
  net numeric not null default 0,
  pdf_path text,
  unique (payroll_run_id, employee_id)
);
grant select, insert, update, delete on public.payslips to authenticated;
grant all on public.payslips to service_role;
alter table public.payslips enable row level security;
create policy "Read payslips" on public.payslips for select to authenticated using (
  public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'payroll_admin')
  or exists (select 1 from public.employees e where e.id = employee_id and e.user_id = auth.uid())
);
create policy "Payroll staff write payslips" on public.payslips for insert to authenticated with check (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'payroll_admin'));
create policy "Payroll staff update payslips" on public.payslips for update to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'payroll_admin'));

-- HR service requests
create table public.hr_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  request_type text not null,
  subject text not null,
  details text not null default '',
  status text not null default 'open' check (status in ('open','in_progress','resolved','rejected')),
  resolution_comment text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.hr_requests to authenticated;
grant all on public.hr_requests to service_role;
alter table public.hr_requests enable row level security;
create policy "Read hr requests" on public.hr_requests for select to authenticated using (
  public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin')
  or exists (select 1 from public.employees e where e.id = employee_id and e.user_id = auth.uid())
);
create policy "Employees create requests" on public.hr_requests for insert to authenticated with check (
  exists (select 1 from public.employees e where e.id = employee_id and e.user_id = auth.uid())
  or public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin')
);
create policy "HR updates requests" on public.hr_requests for update to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));

-- Announcements & policies
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  created_by uuid,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.announcements to authenticated;
grant all on public.announcements to service_role;
alter table public.announcements enable row level security;
create policy "Everyone reads announcements" on public.announcements for select to authenticated using (true);
create policy "HR posts announcements" on public.announcements for insert to authenticated with check (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));
create policy "HR updates announcements" on public.announcements for update to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));
create policy "HR deletes announcements" on public.announcements for delete to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));

create table public.policy_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  file_path text not null,
  uploaded_by uuid,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.policy_documents to authenticated;
grant all on public.policy_documents to service_role;
alter table public.policy_documents enable row level security;
create policy "Everyone reads policies" on public.policy_documents for select to authenticated using (true);
create policy "HR manages policies" on public.policy_documents for insert to authenticated with check (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));
create policy "HR deletes policies" on public.policy_documents for delete to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));

-- Holidays & settings
create table public.holidays (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  holiday_date date not null unique
);
grant select on public.holidays to authenticated;
grant all on public.holidays to service_role;
alter table public.holidays enable row level security;
create policy "Everyone reads holidays" on public.holidays for select to authenticated using (true);
create policy "HR manages holidays" on public.holidays for insert to authenticated with check (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));
create policy "HR deletes holidays" on public.holidays for delete to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin'));

create table public.company_settings (
  id int primary key default 1 check (id = 1),
  company_name text not null default 'Iota Diagnostic Pvt. Ltd.',
  work_start time not null default '08:00',
  work_end time not null default '20:00',
  timezone text not null default 'Asia/Kolkata'
);
grant select on public.company_settings to authenticated;
grant all on public.company_settings to service_role;
alter table public.company_settings enable row level security;
insert into public.company_settings (id) values (1);
create policy "Everyone reads settings" on public.company_settings for select to authenticated using (true);
create policy "Super admin updates settings" on public.company_settings for update to authenticated using (public.has_role(auth.uid(),'super_admin'));

-- Audit log (super admin read-only; writes via security definer)
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "Super admin reads audit" on public.audit_logs for select to authenticated using (public.has_role(auth.uid(),'super_admin'));

create or replace function public.log_audit(_action text, _entity text, _entity_id text default null, _metadata jsonb default '{}')
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_logs (actor_id, action, entity, entity_id, metadata)
  values (auth.uid(), _action, _entity, _entity_id, _metadata);
end;
$$;
grant execute on function public.log_audit(text, text, text, jsonb) to authenticated;

-- Login attempt lockout (server-side checked, no direct client access)
create table public.login_attempts (
  email text primary key,
  attempts int not null default 0,
  locked_until timestamptz
);
grant all on public.login_attempts to service_role;
alter table public.login_attempts enable row level security;
