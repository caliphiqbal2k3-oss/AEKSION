-- AEKSION v99: edit history and monthly bank match (run once in Supabase SQL Editor; safe to run again)
-- 1) Edit history: the database itself records every change and delete, so nothing can be lost silently.
create table if not exists public.entry_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  tbl text not null,
  row_id text not null,
  action text not null,
  old_row jsonb,
  new_row jsonb,
  changed_at timestamptz not null default now()
);
create index if not exists entry_history_row on public.entry_history (user_id, row_id);
create index if not exists entry_history_time on public.entry_history (user_id, changed_at desc);
alter table public.entry_history enable row level security;
drop policy if exists "own history" on public.entry_history;
create policy "own history" on public.entry_history for select to authenticated using (user_id = auth.uid());
revoke all on public.entry_history from anon, authenticated;
grant select on public.entry_history to authenticated;

create or replace function public.aek_log_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare o jsonb; n jsonb; act text;
begin
  o := to_jsonb(old);
  if tg_op = 'DELETE' then
    insert into public.entry_history (user_id, tbl, row_id, action, old_row)
    values ((o->>'user_id')::uuid, tg_table_name, o->>'id', 'delete', o);
    return old;
  end if;
  n := to_jsonb(new);
  if n = o then return new; end if;
  act := case
    when (o->>'deleted_at') is null and (n->>'deleted_at') is not null then 'deleted'
    when (o->>'deleted_at') is not null and (n->>'deleted_at') is null then 'restored'
    else 'edit' end;
  insert into public.entry_history (user_id, tbl, row_id, action, old_row, new_row)
  values ((n->>'user_id')::uuid, tg_table_name, n->>'id', act, o, n);
  return new;
end $$;
revoke all on function public.aek_log_change() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['transactions','loans','loan_payments','loan_extras','fund_moves','funds','accounts','investments','investment_purchases']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists aek_history on public.%I', t);
      execute format('create trigger aek_history after update or delete on public.%I for each row execute function public.aek_log_change()', t);
    end if;
  end loop;
end $$;

-- 2) Monthly bank match: what the bank showed at the end of a month, per account.
create table if not exists public.bank_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  month date not null,
  bank_balance numeric(16,2) not null,
  app_balance numeric(16,2) not null,
  matched_at timestamptz not null default now(),
  unique (user_id, account_id, month)
);
alter table public.bank_matches enable row level security;
drop policy if exists "owner only" on public.bank_matches;
create policy "owner only" on public.bank_matches for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.bank_matches from anon;
grant select, insert, update, delete on public.bank_matches to authenticated;
notify pgrst, 'reload schema';
