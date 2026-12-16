-- AEKSION: wallet card designs (run once in Supabase SQL Editor)
create table if not exists public.card_designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 60),
  image text not null check (image like 'data:image/%' and char_length(image) < 400000),
  created_at timestamptz not null default now()
);
alter table public.card_designs enable row level security;
drop policy if exists "owner only" on public.card_designs;
create policy "owner only" on public.card_designs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.card_designs from anon;
grant select, insert, update, delete on public.card_designs to authenticated;
alter table public.accounts add column if not exists card_design uuid;
alter table public.accounts add column if not exists card_last4 text;
alter table public.accounts drop constraint if exists accounts_card_last4_check;
alter table public.accounts add constraint accounts_card_last4_check check (card_last4 is null or card_last4 ~ '^[0-9]{3,4}$');
notify pgrst, 'reload schema';
