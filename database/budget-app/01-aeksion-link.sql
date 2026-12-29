-- BUDGET APP (Financial Independence): lets AEKSION copy loans here. Run this in the BUDGET APP Supabase project, not in AEKSION's.
-- Safe to run more than once. It changes no existing entry.
alter table public.loans add column if not exists aek_ref text;
create unique index if not exists loans_aek_ref on public.loans (created_by, aek_ref) where aek_ref is not null;

-- one secret code per person who connects AEKSION; nobody can read this table directly
create table if not exists public.aek_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);
alter table public.aek_links enable row level security;
revoke all on public.aek_links from public, anon, authenticated;

-- copied lines can only be changed by AEKSION, not from the budget app
create or replace function public.aek_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('anon', 'authenticated') then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  if tg_op = 'INSERT' then new.aek_ref := null; return new; end if;
  if old.aek_ref is not null then raise exception 'This line comes from AEKSION. Change it there.'; end if;
  if tg_op = 'DELETE' then return old; end if;
  new.aek_ref := null;
  return new;
end $$;
drop trigger if exists aek_guard on public.loans;
create trigger aek_guard before insert or update or delete on public.loans for each row execute function public.aek_guard();

-- your own code (signed in to the budget app); p_new makes a fresh one and the old one stops working
create or replace function public.aek_code(p_new boolean default false) returns text
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); c text;
begin
  if u is null then raise exception 'not signed in'; end if;
  select code into c from aek_links where user_id = u;
  if c is null or p_new then
    c := replace(gen_random_uuid()::text, '-', '');
    insert into aek_links (user_id, code) values (u, c) on conflict (user_id) do update set code = excluded.code, created_at = now();
  end if;
  return c;
end $$;

create or replace function public.aek_who(p_code text) returns uuid
language plpgsql stable security definer set search_path = public as $$
declare u uuid;
begin
  select user_id into u from aek_links where code = p_code;
  if u is null then raise exception 'bad code'; end if;
  return u;
end $$;

-- money between two people: above zero means the friend owes you
create or replace function public.aek_bal(p_me uuid, p_friend uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(sum(case when from_user = p_me then amount else -amount end), 0)::numeric from loans
  where (from_user = p_me and to_user = p_friend) or (from_user = p_friend and to_user = p_me)
$$;

-- the people in your room, for the Budget app screen in AEKSION
create or replace function public.aek_people(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare u uuid := aek_who(p_code); r public.members.room_id%type;
begin
  select room_id into r from members where user_id = u limit 1;
  return jsonb_build_object(
    'room', (select code from rooms where id = r),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', m.user_id, 'bal', aek_bal(u, m.user_id),
        'name', coalesce((select to_jsonb(p)->>'name' from profiles p where coalesce(to_jsonb(p)->>'id', to_jsonb(p)->>'user_id') = m.user_id::text limit 1), 'Friend')))
      from members m where m.room_id = r and m.user_id <> u), '[]'::jsonb),
    'waiting', coalesce((select jsonb_agg(q.name) from join_requests q where q.room_id = r), '[]'::jsonb));
end $$;

-- makes the copied lines for one friend exactly match the list AEKSION sends; lines typed in the budget app are never touched
create or replace function public.aek_sync(p_code text, p_friend uuid, p_lines jsonb) returns numeric
language plpgsql security definer set search_path = public as $$
declare u uuid := aek_who(p_code); r public.members.room_id%type; n int := jsonb_array_length(p_lines);
begin
  if n > 0 then
    select a.room_id into r from members a join members b on b.room_id = a.room_id where a.user_id = u and b.user_id = p_friend and p_friend <> u limit 1;
    if r is null then raise exception 'not in room'; end if;
  end if;
  perform pg_advisory_xact_lock(hashtext(u::text));
  delete from loans l where l.created_by = u and l.aek_ref is not null and (l.from_user = p_friend or l.to_user = p_friend)
    and not exists (select 1 from jsonb_array_elements(p_lines) x where x->>'ref' = l.aek_ref);
  insert into loans (room_id, created_by, kind, from_user, to_user, amount, note, created_at, aek_ref)
  select r, u, x->>'kind', case when x->>'mine' = 'true' then u else p_friend end, case when x->>'mine' = 'true' then p_friend else u end,
         (x->>'amount')::numeric, nullif(left(coalesce(x->>'note', ''), 80), ''), (x->>'at')::timestamptz, x->>'ref'
  from jsonb_array_elements(p_lines) x where x->>'kind' in ('loan', 'repay') and coalesce(x->>'ref', '') <> ''
  on conflict (created_by, aek_ref) where aek_ref is not null do update set room_id = excluded.room_id, kind = excluded.kind,
    from_user = excluded.from_user, to_user = excluded.to_user, amount = excluded.amount, note = excluded.note, created_at = excluded.created_at;
  return aek_bal(u, p_friend);
end $$;

-- disconnecting but keeping the lines: they become ordinary lines you can delete in the budget app
create or replace function public.aek_release(p_code text, p_friend uuid) returns numeric
language plpgsql security definer set search_path = public as $$
declare u uuid := aek_who(p_code);
begin
  update loans set aek_ref = null where created_by = u and aek_ref is not null and (from_user = p_friend or to_user = p_friend);
  return aek_bal(u, p_friend);
end $$;

revoke all on function public.aek_code(boolean), public.aek_who(text), public.aek_bal(uuid, uuid), public.aek_people(text), public.aek_sync(text, uuid, jsonb), public.aek_release(text, uuid) from public, anon, authenticated;
grant execute on function public.aek_code(boolean) to authenticated;
grant execute on function public.aek_people(text), public.aek_sync(text, uuid, jsonb), public.aek_release(text, uuid) to anon, authenticated;
notify pgrst, 'reload schema';
