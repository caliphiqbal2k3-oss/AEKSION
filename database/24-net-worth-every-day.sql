-- AEKSION v154: net worth for every day (table nw_days). Safe to run more than once.
create table if not exists public.nw_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null,
  inv numeric(16,2) not null default 0,
  other numeric(16,2) not null default 0,
  debt numeric(16,2) not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, day)
);
alter table public.nw_days enable row level security;
drop policy if exists "owner only" on public.nw_days;
create policy "owner only" on public.nw_days for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.nw_days to authenticated;
