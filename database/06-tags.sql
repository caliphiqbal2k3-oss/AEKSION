-- Finance Control Centre: tags (run once in Supabase SQL Editor)
-- Adds an optional "tag" to each entry (for example "Global Village"). Nothing else changes.
alter table public.transactions add column if not exists tag text;
create index if not exists transactions_tag_idx on public.transactions (user_id, tag);
