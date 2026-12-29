-- AEKSION v156: bank emails. The Gmail helper sends each new bank email here; AEKSION reads it and puts the payment in To review.
-- Safe to run more than once.
alter table public.captured_payments add column if not exists body text;
alter table public.captured_payments add column if not exists currency text;
alter table public.captured_payments add column if not exists balance numeric;

create or replace function public.capture_mail(p_code text, p_id text, p_at timestamptz, p_from text, p_subject text, p_body text)
returns text language plpgsql security definer set search_path = public as $$
declare u uuid; z boolean;
begin
  select user_id, paused into u, z from public.capture_codes where code = p_code;
  if u is null then raise exception 'bad code: check the code in Upload Payments'; end if;
  if p_id is null or trim(p_id) = '' then return 'empty'; end if;
  insert into public.captured_payments (user_id, amount, merchant, card, paid_at, source, ref, status, direction, hint, body)
  values (u, null, left(coalesce(p_subject, ''), 120), left(coalesce(p_from, ''), 60), coalesce(p_at, now()), 'email', 'mail-' || left(p_id, 80),
          case when z then 'declined' else 'new' end, 'ask', 'email', left(coalesce(p_body, ''), 6000))
  on conflict (user_id, ref) do nothing;
  return 'ok';
end $$;
revoke all on function public.capture_mail(text, text, timestamptz, text, text, text) from public;
grant execute on function public.capture_mail(text, text, timestamptz, text, text, text) to anon, authenticated;
create or replace function public.aek_mail_version() returns int language sql stable as $$ select 1 $$;
grant execute on function public.aek_mail_version() to authenticated;
notify pgrst, 'reload schema';
