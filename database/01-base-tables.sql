-- FINANCE APP: all tables. Safe to run once on a new, empty project.

create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  base_currency text not null default 'AED',
  rates jsonb not null default '{}'::jsonb,
  emergency_months int not null default 6 check (emergency_months between 1 and 36),
  zakat_date date,
  pin_salt text,
  pin_hash text,
  created_at timestamptz not null default now()
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  kind text not null default 'bank' check (kind in ('bank','cash','wallet')),
  currency text not null default 'AED',
  opening_balance numeric(16,2) not null default 0,
  archived boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('income','expense')),
  parent_id uuid references public.categories(id) on delete cascade,
  essential boolean not null default false,
  archived boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.funds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  kind text not null default 'savings' check (kind in ('savings','emergency','sinking','goal')),
  target_amount numeric(16,2),
  target_date date,
  monthly_plan numeric(16,2),
  archived boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  type text not null default 'other' check (type in ('stock','etf','gold','sukuk','bond','realestate','other')),
  platform text,
  currency text not null default 'AED',
  quantity numeric(20,6) not null check (quantity > 0),
  buy_price numeric(20,6) not null check (buy_price >= 0),
  fees numeric(16,2) not null default 0,
  buy_date date not null,
  current_price numeric(20,6) not null default 0,
  price_updated_at timestamptz not null default now(),
  status text not null default 'open' check (status in ('open','sold')),
  sold_date date,
  sold_price numeric(20,6),
  sale_fees numeric(16,2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

create table public.recurring (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('income','expense','transfer')),
  account_id uuid not null references public.accounts(id) on delete cascade,
  to_account_id uuid references public.accounts(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  amount numeric(16,2) not null check (amount > 0),
  description text,
  frequency text not null default 'monthly' check (frequency in ('weekly','monthly','yearly')),
  next_date date not null,
  end_date date,
  active boolean not null default true,
  is_subscription boolean not null default false,
  auto_post boolean not null default true,
  remind_days_before int not null default 2,
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('income','expense','transfer')),
  account_id uuid not null references public.accounts(id) on delete restrict,
  to_account_id uuid references public.accounts(id) on delete restrict,
  to_amount numeric(16,2),
  category_id uuid references public.categories(id) on delete set null,
  date date not null default current_date,
  amount numeric(16,2) not null check (amount > 0),
  rate numeric(18,8) not null default 1 check (rate > 0),
  amount_base numeric(16,2) generated always as (round(amount * rate, 2)) stored,
  description text,
  notes text,
  is_refund boolean not null default false,
  is_adjustment boolean not null default false,
  recurring_id uuid references public.recurring(id) on delete set null,
  investment_id uuid references public.investments(id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  check ((kind = 'transfer') = (to_account_id is not null)),
  check (kind <> 'transfer' or (to_amount is not null and to_amount > 0 and to_account_id <> account_id))
);

create table public.fund_moves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fund_id uuid not null references public.funds(id) on delete cascade,
  kind text not null check (kind in ('in','out')),
  amount numeric(16,2) not null check (amount > 0),
  date date not null default current_date,
  note text,
  transfer_group uuid,
  created_at timestamptz not null default now()
);

create table public.salary_split (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fund_id uuid not null references public.funds(id) on delete cascade,
  mode text not null check (mode in ('percent','fixed')),
  value numeric(16,2) not null check (value > 0),
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  monthly_limit numeric(16,2) not null check (monthly_limit >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, category_id)
);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  currency text not null default 'AED',
  value numeric(16,2) not null default 0,
  updated_at timestamptz not null default now()
);

create table public.liabilities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  currency text not null default 'AED',
  balance numeric(16,2) not null default 0,
  interest_rate numeric(6,3) not null default 0,
  min_payment numeric(16,2) not null default 0,
  due_day int check (due_day between 1 and 31),
  updated_at timestamptz not null default now()
);

create table public.net_worth_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month date not null,
  assets numeric(16,2) not null,
  liabilities numeric(16,2) not null,
  net_worth numeric(16,2) not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, month)
);

create table public.month_locks (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month date not null,
  locked_at timestamptz not null default now(),
  primary key (user_id, month)
);

create index on public.transactions (user_id, date desc);
create index on public.transactions (account_id);
create index on public.fund_moves (fund_id);
create index on public.recurring (user_id, next_date);
create index on public.categories (user_id, kind);

-- PRIVACY: every table is locked so only the signed-in owner can see or change their own rows.
do $$
declare t text;
begin
  foreach t in array array['settings','accounts','categories','funds','investments','recurring','transactions','fund_moves','salary_split','budgets','assets','liabilities','net_worth_snapshots','month_locks']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner only" on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
