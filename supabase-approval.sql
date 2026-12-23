-- Eenmalige uitbreiding na supabase-schema.sql.
begin;

create function public.brandweer_pending_users()
returns table (id uuid, email text, created_at timestamptz, email_confirmed boolean)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
    or not exists (
      select 1 from public.brandweer_profiles p
      where p.id = (select auth.uid()) and p.role = 'planner'
    ) then
    raise exception 'Alleen planners mogen aanvragen bekijken';
  end if;

  return query
    select u.id, u.email::text, u.created_at, u.email_confirmed_at is not null
    from auth.users u
    where u.email is not null and u.deleted_at is null
      and not coalesce(u.is_anonymous, false)
      and not exists (select 1 from public.brandweer_profiles p where p.id = u.id)
    order by u.created_at;
end;
$$;

create function public.brandweer_approve_user(request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare inserted_count integer;
begin
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
    or not exists (
      select 1 from public.brandweer_profiles p
      where p.id = (select auth.uid()) and p.role = 'planner'
    ) then
    raise exception 'Alleen planners mogen aanvragen goedkeuren';
  end if;

  insert into public.brandweer_profiles (id, role)
    select u.id, 'member'
    from auth.users u
    where u.id = request_id and u.email is not null
      and u.email_confirmed_at is not null and u.deleted_at is null
      and not coalesce(u.is_anonymous, false)
    on conflict (id) do nothing;
  get diagnostics inserted_count = row_count;
  if inserted_count <> 1 then
    raise exception 'De aanvraag bestaat niet, is al goedgekeurd of het e-mailadres is nog niet bevestigd';
  end if;
end;
$$;

revoke all on function public.brandweer_pending_users() from public, anon, authenticated;
revoke all on function public.brandweer_approve_user(uuid) from public, anon, authenticated;
grant execute on function public.brandweer_pending_users() to authenticated;
grant execute on function public.brandweer_approve_user(uuid) to authenticated;
commit;
