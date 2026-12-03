-- Finance Control Centre: captured payments (run once in Supabase SQL Editor)
-- A review list for payments caught by an iPhone Shortcut, plus a secret code the Shortcut uses.
create table if not exists public.captured_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0 and amount < 10000000),
  merchant text,
  card text,
  paid_at timestamptz not null default now(),
  source text not null default 'shortcut',
  ref text,
  status text not null default 'new' check (status in ('new','accepted','declined')),
  created_at timestamptz not null default now(),
  unique (user_id, ref)
);
create table if not exists public.capture_codes (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  code text not null unique
);
alter table public.capture_codes add column if not exists paused boolean not null default false;
alter table public.captured_payments enable row level security;
alter table public.capture_codes enable row level security;
drop policy if exists "own captured" on public.captured_payments;
create policy "own captured" on public.captured_payments for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own code" on public.capture_codes;
create policy "own code" on public.capture_codes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create or replace function public.capture_payment(p_code text, p_amount numeric, p_merchant text, p_card text, p_paid_at timestamptz, p_ref text)
returns text language plpgsql security definer set search_path = public as $$
declare u uuid; z boolean;
begin
  select user_id, paused into u, z from public.capture_codes where code = p_code;
  if u is null then return 'bad code'; end if;
  if p_amount is null or p_amount <= 0 or p_amount >= 10000000 then return 'bad amount'; end if;
  insert into public.captured_payments (user_id, amount, merchant, card, paid_at, source, ref, status)
  values (u, round(p_amount, 2), left(coalesce(p_merchant, ''), 120), left(coalesce(p_card, ''), 60), coalesce(p_paid_at, now()), 'shortcut', left(p_ref, 300), case when z then 'declined' else 'new' end)
  on conflict (user_id, ref) do nothing;
  return 'ok';
end $$;
revoke all on function public.capture_payment(text, numeric, text, text, timestamptz, text) from public;
grant execute on function public.capture_payment(text, numeric, text, text, timestamptz, text) to anon, authenticated;
create or replace function public.capture_line(p_code text, p_line text)
returns text language plpgsql security definer set search_path = public as $$
declare u uuid; z boolean; parts text[]; amt numeric; paid timestamptz;
begin
  select user_id, paused into u, z from public.capture_codes where code = p_code;
  if u is null then return 'bad code'; end if;
  parts := string_to_array(p_line, '|');
  if coalesce(array_length(parts, 1), 0) < 2 then return 'bad line'; end if;
  begin amt := nullif(regexp_replace(parts[2], '[^0-9.]', '', 'g'), '')::numeric; exception when others then amt := null; end;
  if amt is null or amt <= 0 or amt >= 10000000 then return 'bad amount'; end if;
  begin paid := trim(parts[1])::timestamptz; exception when others then paid := now(); end;
  insert into public.captured_payments (user_id, amount, merchant, card, paid_at, source, ref, status)
  values (u, round(amt, 2), left(trim(coalesce(parts[3], '')), 120), left(trim(coalesce(parts[4], '')), 60), coalesce(paid, now()), 'shortcut', left(p_line, 300), case when z then 'declined' else 'new' end)
  on conflict (user_id, ref) do nothing;
  return 'ok';
end $$;
revoke all on function public.capture_line(text, text) from public;
grant execute on function public.capture_line(text, text) to anon, authenticated;
grant select, insert, update, delete on public.captured_payments to authenticated;
grant select, insert, update, delete on public.capture_codes to authenticated;
notify pgrst, 'reload schema';
