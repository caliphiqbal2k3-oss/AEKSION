-- Finance Control Centre: purchase list + Mutual fund type (run once in Supabase SQL Editor)
-- 1) A list of each purchase you make with "Buy more" / "Invest more".
-- 2) Adds "Mutual fund" as an investment type. Nothing else changes.
create table if not exists public.investment_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  investment_id uuid not null references public.investments(id) on delete cascade,
  date date not null,
  quantity numeric(20,6) not null check (quantity > 0),
  price numeric(20,6) not null check (price >= 0),
  fees numeric(16,2) not null default 0,
  tx_id uuid,
  created_at timestamptz not null default now()
);
alter table public.investment_purchases enable row level security;
drop policy if exists "owner only" on public.investment_purchases;
create policy "owner only" on public.investment_purchases for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.investment_purchases to authenticated;
notify pgrst, 'reload schema';
create index if not exists investment_purchases_inv_idx on public.investment_purchases (user_id, investment_id);
alter table public.investments drop constraint if exists investments_type_check;
alter table public.investments add constraint investments_type_check check (type in ('stock','etf','fund','gold','sukuk','bond','realestate','other'));
