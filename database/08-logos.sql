-- Finance Control Centre: logos for investments (run once in Supabase SQL Editor)
alter table public.investments add column if not exists logo text;
notify pgrst, 'reload schema';
