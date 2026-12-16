-- AEKSION v118: where the balance sits on each card design (position, colour, size)
alter table public.card_designs add column if not exists bal jsonb;
notify pgrst, 'reload schema';
