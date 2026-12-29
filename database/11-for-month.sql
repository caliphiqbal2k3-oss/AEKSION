-- AEKSION: which month income is for, and record-only entries (run once in Supabase SQL Editor)
alter table public.transactions add column if not exists for_month text;
alter table public.transactions add column if not exists budget_only boolean not null default false;
notify pgrst, 'reload schema';
