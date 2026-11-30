-- FINANCE APP: extra charges on a loan, and receipt photos. Run once.
-- Needs 02-loans.sql to have been run first.

create table public.loan_extras (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  loan_id uuid not null references public.loans(id) on delete cascade,
  amount numeric(16,2) not null check (amount > 0),
  date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);
create table public.loan_receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  loan_id uuid not null references public.loans(id) on delete cascade,
  kind text not null check (kind in ('loan','payment','extra')),
  parent_id uuid,
  path text not null unique,
  created_at timestamptz not null default now()
);
create index on public.loan_extras (loan_id);
create index on public.loan_receipts (loan_id);

alter table public.loan_extras enable row level security;
alter table public.loan_receipts enable row level security;
create policy "owner only" on public.loan_extras for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner only" on public.loan_receipts for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.loan_extras from anon;
revoke all on public.loan_receipts from anon;
grant select, insert, update, delete on public.loan_extras to authenticated;
grant select, insert, update, delete on public.loan_receipts to authenticated;

-- Private photo storage: only you can see or change your own files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "receipts read own" on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "receipts add own" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "receipts delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
