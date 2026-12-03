-- AEKSION: profile photo (run once in Supabase SQL Editor)
alter table public.settings add column if not exists avatar text;
notify pgrst, 'reload schema';
