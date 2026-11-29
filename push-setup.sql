-- Finance Control Centre: reminders setup (run once in Supabase SQL Editor)
create table if not exists push_prefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users(id) on delete cascade,
  bills boolean not null default true,
  owed boolean not null default true,
  budget boolean not null default true,
  daily boolean not null default false,
  monthend boolean not null default true,
  daily_time text not null default '21:00',
  tz text not null default 'Asia/Dubai',
  last_sent jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);
alter table push_prefs add column if not exists backup boolean not null default true;
alter table push_prefs add column if not exists backup_time text not null default '21:00';
alter table push_prefs add column if not exists last_backup text;
alter table push_prefs enable row level security;
alter table push_subscriptions enable row level security;
drop policy if exists "owner only" on push_prefs;
drop policy if exists "owner only" on push_subscriptions;
create policy "owner only" on push_prefs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner only" on push_subscriptions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on push_prefs from anon;
revoke all on push_subscriptions from anon;
grant select, insert, update, delete on push_prefs to authenticated;
grant select, insert, update, delete on push_subscriptions to authenticated;
