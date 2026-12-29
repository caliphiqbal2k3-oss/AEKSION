-- AEKSION v157: copy loans to the budget app. Run this in the AEKSION Supabase project.
-- Keeps which people are connected with your settings. Safe to run more than once.
alter table public.settings add column if not exists budget_app jsonb;
notify pgrst, 'reload schema';
