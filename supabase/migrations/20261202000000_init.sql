-- Superheroes Holiday Challenge: baseline schema (migration 1).
-- Applied by the Supabase CLI (npm run db:push). Do not edit once pushed: add a new migration instead.

-- ---------- tables ----------
create table public.parents (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  phone text not null unique,            -- stored as 2547XXXXXXXX
  relationship text not null,
  area text not null,
  created_at timestamptz not null default now()
);

-- Admin list. Add admins with:  npm run admin -- create <email>
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create sequence public.participant_seq start 1;

create table public.children (
  id uuid primary key default gen_random_uuid(),
  participant_no int not null unique default nextval('public.participant_seq'),
  parent_id uuid not null references public.parents (id) on delete cascade,
  full_name text not null,
  age int not null check (age between 1 and 16),
  gender text not null check (gender in ('Male', 'Female')),
  school text,
  class_grade text,
  created_at timestamptz not null default now()
);
create index children_parent_idx on public.children (parent_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  description text not null check (char_length(description) between 2 and 120),
  amount int not null check (amount between 1 and 100000),
  done_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index tasks_child_idx on public.tasks (child_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  mpesa_code text not null check (char_length(mpesa_code) between 1 and 50),
  amount int not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  note text,
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz
);
create index payments_child_idx on public.payments (child_id);
-- One M-Pesa code can be used once, and a child can have one open payment at a time.
create unique index payments_code_unique on public.payments (mpesa_code) where status <> 'rejected';
create unique index payments_one_open_per_child on public.payments (child_id) where status in ('pending', 'confirmed');

-- ---------- helper functions (private schema, not callable from the browser) ----------
create schema if not exists private;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()))
$$;

create function private.owns_child(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.children where id = cid and parent_id = (select auth.uid()))
$$;

create function private.child_total(cid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(amount), 0)::int from public.tasks where child_id = cid
$$;

-- Keep in step with TARGET in lib/config.ts.
create function private.target_amount() returns int
language sql immutable as $$ select 5000 $$;

-- ---------- row level security ----------
alter table public.parents  enable row level security;
alter table public.admins   enable row level security;
alter table public.children enable row level security;
alter table public.tasks    enable row level security;
alter table public.payments enable row level security;

-- admins: no policies on purpose. Nobody can read or write it from the app.

create policy parents_select on public.parents for select to authenticated
  using (id = (select auth.uid()) or private.is_admin());

create policy children_select on public.children for select to authenticated
  using (parent_id = (select auth.uid()) or private.is_admin());
create policy children_insert on public.children for insert to authenticated
  with check (parent_id = (select auth.uid()));

create policy tasks_select on public.tasks for select to authenticated
  using (private.owns_child(child_id) or private.is_admin());
create policy tasks_insert on public.tasks for insert to authenticated
  with check (private.owns_child(child_id));
create policy tasks_delete on public.tasks for delete to authenticated
  using (private.owns_child(child_id));

create policy payments_select on public.payments for select to authenticated
  using (private.owns_child(child_id) or private.is_admin());
create policy payments_insert on public.payments for insert to authenticated
  with check (
    private.owns_child(child_id)
    and status = 'pending'
    and private.child_total(child_id) >= private.target_amount()
  );
create policy payments_admin_update on public.payments for update to authenticated
  using (private.is_admin()) with check (private.is_admin());

-- ---------- privileges ----------
revoke all on all tables in schema public from anon, authenticated;
grant select on public.parents, public.children, public.tasks, public.payments to authenticated;
grant insert on public.children, public.tasks, public.payments to authenticated;
grant delete on public.tasks to authenticated;
grant update (status, note, reviewed_by, reviewed_at) on public.payments to authenticated;
grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;

-- ---------- one view for dashboards (respects the rules above) ----------
create view public.child_overview with (security_invoker = true) as
select
  c.id, c.participant_no, c.full_name, c.age, c.gender, c.school, c.class_grade, c.created_at,
  p.full_name as parent_name, p.phone, p.area, p.relationship,
  coalesce(t.total, 0)::int as total,
  coalesce(t.n, 0)::int as task_count,
  pay.status as payment_status,
  pay.mpesa_code,
  pay.submitted_at as payment_submitted_at
from public.children c
join public.parents p on p.id = c.parent_id
left join lateral (
  select sum(amount) as total, count(*) as n from public.tasks where child_id = c.id
) t on true
left join lateral (
  select status, mpesa_code, submitted_at from public.payments
  where child_id = c.id
  order by (status = 'confirmed') desc, submitted_at desc
  limit 1
) pay on true;
grant select on public.child_overview to authenticated;

-- ---------- making someone an admin ----------
-- Do not do this by hand. Run:  npm run admin -- create someone@example.com
