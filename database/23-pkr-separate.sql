-- AEKSION v137: PKR kept separate. Run once in the Supabase SQL Editor.
-- 1) Loans and amana get a currency (AED for all your old ones).
-- 2) Entries in PKR accounts are saved with rate 0, so they never count in AED totals.
alter table public.loans add column if not exists currency text not null default 'AED';
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.transactions'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%rate > %' loop
    execute 'alter table public.transactions drop constraint ' || quote_ident(c);
  end loop;
end $$;
alter table public.transactions drop constraint if exists transactions_rate_nonneg;
alter table public.transactions add constraint transactions_rate_nonneg check (rate >= 0);
notify pgrst, 'reload schema';
