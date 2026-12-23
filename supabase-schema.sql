-- Voer dit eenmaal uit in de SQL Editor van het juiste Supabase-project.
-- Bestaande tabellen met deze namen worden niet overschreven.
-- Voer daarna ook supabase-approval.sql uit voor registratieaanvragen.
begin;

create table public.brandweer_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('member', 'planner'))
);

create table public.brandweer_personnel (
  id text primary key,
  name text not null,
  role text not null
);

create table public.brandweer_templates (
  id text primary key,
  title text not null,
  description text not null default '',
  location text not null,
  start text not null,
  "end" text not null
);

create table public.brandweer_shifts (
  id text primary key,
  recurring boolean not null default false,
  weekday integer check (weekday between 0 and 6),
  date date,
  location text not null,
  title text not null,
  description text not null default '',
  start text not null,
  "end" text not null,
  check ((recurring and weekday is not null) or (not recurring and date is not null))
);

create table public.brandweer_attendance (
  shift_id text not null references public.brandweer_shifts(id) on delete cascade,
  date date not null,
  person_id text not null references public.brandweer_personnel(id) on delete cascade,
  status text not null check (status in ('present', 'absent')),
  primary key (shift_id, date, person_id)
);

alter table public.brandweer_profiles enable row level security;
alter table public.brandweer_personnel enable row level security;
alter table public.brandweer_templates enable row level security;
alter table public.brandweer_shifts enable row level security;
alter table public.brandweer_attendance enable row level security;

revoke all on public.brandweer_profiles, public.brandweer_personnel,
  public.brandweer_templates, public.brandweer_shifts, public.brandweer_attendance
  from public, anon, authenticated;

grant select on public.brandweer_profiles to authenticated;
grant select, insert, update, delete on public.brandweer_personnel,
  public.brandweer_templates, public.brandweer_shifts, public.brandweer_attendance
  to authenticated;

create policy "read own profile" on public.brandweer_profiles
  for select to authenticated
  using (id = (select auth.uid()) and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false);

do $$
declare table_name text;
begin
  foreach table_name in array array['brandweer_personnel', 'brandweer_templates', 'brandweer_shifts', 'brandweer_attendance']
  loop
    execute format(
      'create policy "members read" on public.%I for select to authenticated using
       (exists (select 1 from public.brandweer_profiles where id = (select auth.uid())))',
      table_name
    );
    execute format(
      'create policy "planners insert" on public.%I for insert to authenticated with check
       (exists (select 1 from public.brandweer_profiles where id = (select auth.uid()) and role = ''planner''))',
      table_name
    );
    execute format(
      'create policy "planners update" on public.%I for update to authenticated using
       (exists (select 1 from public.brandweer_profiles where id = (select auth.uid()) and role = ''planner''))
       with check (exists (select 1 from public.brandweer_profiles where id = (select auth.uid()) and role = ''planner''))',
      table_name
    );
    execute format(
      'create policy "planners delete" on public.%I for delete to authenticated using
       (exists (select 1 from public.brandweer_profiles where id = (select auth.uid()) and role = ''planner''))',
      table_name
    );
  end loop;
end $$;

create function public.brandweer_import(
  people jsonb, templates jsonb, shifts jsonb, attendance jsonb
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.brandweer_profiles
    where id = (select auth.uid()) and role = 'planner'
  ) then
    raise exception 'Alleen planners kunnen gegevens importeren';
  end if;

  lock table public.brandweer_personnel, public.brandweer_templates,
    public.brandweer_shifts, public.brandweer_attendance in share row exclusive mode;
  if exists (select 1 from public.brandweer_personnel)
    or exists (select 1 from public.brandweer_templates)
    or exists (select 1 from public.brandweer_shifts)
    or exists (select 1 from public.brandweer_attendance) then
    raise exception 'De database is niet leeg; importeren is afgebroken';
  end if;

  insert into public.brandweer_personnel
    select * from jsonb_populate_recordset(null::public.brandweer_personnel, people);
  insert into public.brandweer_templates
    select * from jsonb_populate_recordset(null::public.brandweer_templates, templates);
  insert into public.brandweer_shifts
    select * from jsonb_populate_recordset(null::public.brandweer_shifts, shifts);
  insert into public.brandweer_attendance
    select * from jsonb_populate_recordset(null::public.brandweer_attendance, attendance);
end;
$$;
revoke all on function public.brandweer_import(jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.brandweer_import(jsonb, jsonb, jsonb, jsonb) to authenticated;

commit;
