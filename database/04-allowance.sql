-- FINANCE APP: monthly allowance column. Run once in the Supabase SQL Editor.
alter table public.settings add column if not exists allowance jsonb not null default '{}'::jsonb;
