-- BUDGET APP (Financial Independence): money between friends in every currency. Run this in the BUDGET APP Supabase project, after 01-aeksion-link.sql.
-- Run it once: a new currency never needs another step. Safe to run more than once. It changes no existing entry.
-- Other currencies live in their own table, so they are never added to AED and an older version of the app never shows them as AED.
create table if not exists public.loans_cur (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  from_user uuid not null references public.profiles(id) on delete cascade,
  to_user uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('loan', 'repay')),
  currency text not null check (currency ~ '^[A-Z]{3}$' and currency <> 'AED'),
  amount numeric not null check (amount > 0 and amount <= 1000000000),
  note text check (char_length(note) <= 80),
  created_at timestamptz default now(),
  aek_ref text,
  check (from_user <> to_user)
);
create unique index if not exists loans_cur_aek_ref on public.loans_cur (created_by, aek_ref) where aek_ref is not null;
create index if not exists loans_cur_to on public.loans_cur (to_user);
create index if not exists loans_cur_from on public.loans_cur (from_user);

-- the same rules as AED loans: only the two people see a line, you add your own, and only the one who added it can delete it
alter table public.loans_cur enable row level security;
revoke all on public.loans_cur from public, anon, authenticated;
grant select, insert, delete on public.loans_cur to authenticated;
drop policy if exists loans_cur_s on public.loans_cur;
create policy loans_cur_s on public.loans_cur for select using (auth.uid() = from_user or auth.uid() = to_user);
drop policy if exists loans_cur_i on public.loans_cur;
create policy loans_cur_i on public.loans_cur for insert with check (created_by = auth.uid() and (from_user = auth.uid() or to_user = auth.uid())
  and same_room(from_user) and same_room(to_user) and room_id in (select m.room_id from public.members m where m.user_id = auth.uid()));
drop policy if exists loans_cur_d on public.loans_cur;
create policy loans_cur_d on public.loans_cur for delete using (created_by = auth.uid());
-- lines copied from AEKSION can only be changed by AEKSION
drop trigger if exists aek_guard on public.loans_cur;
create trigger aek_guard before insert or update or delete on public.loans_cur for each row execute function public.aek_guard();

-- the balance with one friend in each currency, e.g. {"PKR": 3500, "SAR": -20}; above zero means the friend owes you
create or replace function public.aek_curs(p_me uuid, p_friend uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(currency, s), '{}'::jsonb) from (
    select currency, sum(case when from_user = p_me then amount else -amount end) s from loans_cur
    where (from_user = p_me and to_user = p_friend) or (from_user = p_friend and to_user = p_me) group by currency) t
$$;

-- the same list of people as before, now with every currency ("cur": true tells AEKSION this step is done)
create or replace function public.aek_people(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare u uuid := aek_who(p_code); r public.members.room_id%type;
begin
  select room_id into r from members where user_id = u limit 1;
  return jsonb_build_object('cur', true,
    'room', (select code from rooms where id = r),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', m.user_id, 'bal', aek_bal(u, m.user_id), 'curs', aek_curs(u, m.user_id),
        'name', coalesce((select to_jsonb(p)->>'name' from profiles p where coalesce(to_jsonb(p)->>'id', to_jsonb(p)->>'user_id') = m.user_id::text limit 1), 'Friend')))
      from members m where m.room_id = r and m.user_id <> u), '[]'::jsonb),
    'waiting', coalesce((select jsonb_agg(q.name) from join_requests q where q.room_id = r), '[]'::jsonb));
end $$;

-- makes the copied lines in every currency other than AED exactly match the list AEKSION sends; lines typed in the budget app are never touched
create or replace function public.aek_sync_cur(p_code text, p_friend uuid, p_lines jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := aek_who(p_code); r public.members.room_id%type;
begin
  if jsonb_array_length(p_lines) > 0 then
    select a.room_id into r from members a join members b on b.room_id = a.room_id where a.user_id = u and b.user_id = p_friend and p_friend <> u limit 1;
    if r is null then raise exception 'not in room'; end if;
  end if;
  perform pg_advisory_xact_lock(hashtext(u::text));
  delete from loans_cur l where l.created_by = u and l.aek_ref is not null and (l.from_user = p_friend or l.to_user = p_friend)
    and not exists (select 1 from jsonb_array_elements(p_lines) x where x->>'ref' = l.aek_ref);
  insert into loans_cur (room_id, created_by, kind, currency, from_user, to_user, amount, note, created_at, aek_ref)
  select r, u, x->>'kind', x->>'cur', case when x->>'mine' = 'true' then u else p_friend end, case when x->>'mine' = 'true' then p_friend else u end,
         (x->>'amount')::numeric, nullif(left(coalesce(x->>'note', ''), 80), ''), (x->>'at')::timestamptz, x->>'ref'
  from jsonb_array_elements(p_lines) x where x->>'kind' in ('loan', 'repay') and coalesce(x->>'ref', '') <> ''
  on conflict (created_by, aek_ref) where aek_ref is not null do update set room_id = excluded.room_id, kind = excluded.kind, currency = excluded.currency,
    from_user = excluded.from_user, to_user = excluded.to_user, amount = excluded.amount, note = excluded.note, created_at = excluded.created_at;
  return aek_curs(u, p_friend);
end $$;

-- disconnecting but keeping the lines: in every currency they become ordinary lines you can delete in the budget app
create or replace function public.aek_release(p_code text, p_friend uuid) returns numeric
language plpgsql security definer set search_path = public as $$
declare u uuid := aek_who(p_code);
begin
  update loans set aek_ref = null where created_by = u and aek_ref is not null and (from_user = p_friend or to_user = p_friend);
  update loans_cur set aek_ref = null where created_by = u and aek_ref is not null and (from_user = p_friend or to_user = p_friend);
  return aek_bal(u, p_friend);
end $$;

revoke all on function public.aek_curs(uuid, uuid), public.aek_people(text), public.aek_sync_cur(text, uuid, jsonb), public.aek_release(text, uuid) from public, anon, authenticated;
grant execute on function public.aek_people(text), public.aek_sync_cur(text, uuid, jsonb), public.aek_release(text, uuid) to anon, authenticated;
notify pgrst, 'reload schema';
