-- FINANCE APP: money lent and owed. Run once.
create table public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  direction text not null check (direction in ('lent','borrowed')),
  person text not null,
  amount numeric(16,2) not null check (amount > 0),
  date date not null default current_date,
  due_date date,
  note text,
  created_at timestamptz not null default now()
);
create table public.loan_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  loan_id uuid not null references public.loans(id) on delete cascade,
  amount numeric(16,2) not null check (amount > 0),
  date date not null default current_date,
  transaction_id uuid references public.transactions(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.transactions add column loan_id uuid references public.loans(id) on delete set null;
create index on public.loan_payments (loan_id);
alter table public.loans enable row level security;
alter table public.loan_payments enable row level security;
create policy "owner only" on public.loans for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner only" on public.loan_payments for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.loans from anon;
revoke all on public.loan_payments from anon;
grant select, insert, update, delete on public.loans to authenticated;
grant select, insert, update, delete on public.loan_payments to authenticated;
