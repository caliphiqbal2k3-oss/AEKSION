-- AEKSION v110: never lose a payment line. A line the database can't read
-- (empty or strange amount, odd format) is now kept in To review as
-- "Amount missing" instead of being quietly dropped.
alter table public.captured_payments alter column amount drop not null;
alter table public.captured_payments drop constraint if exists captured_payments_amount_check;
alter table public.captured_payments add constraint captured_payments_amount_check check (amount is null or (amount > 0 and amount < 10000000));

create or replace function public.capture_line(p_code text, p_line text)
returns text language plpgsql security definer set search_path = public as $$
declare u uuid; z boolean; parts text[]; amt numeric; paid timestamptz;
begin
  select user_id, paused into u, z from public.capture_codes where code = p_code;
  if u is null then raise exception 'bad code: check the code in Upload Payments'; end if;
  if p_line is null or trim(p_line) = '' then return 'empty'; end if;
  parts := string_to_array(p_line, '|');
  begin amt := nullif(regexp_replace(coalesce(parts[2], ''), '[^0-9.]', '', 'g'), '')::numeric; exception when others then amt := null; end;
  if amt is not null and (amt <= 0 or amt >= 10000000) then amt := null; end if;
  begin paid := trim(parts[1])::timestamptz; exception when others then paid := now(); end;
  insert into public.captured_payments (user_id, amount, merchant, card, paid_at, source, ref, status)
  values (u, round(amt, 2),
          left(trim(coalesce(case when array_length(parts, 1) >= 2 then parts[3] else p_line end, '')), 120),
          left(trim(coalesce(parts[4], '')), 60), coalesce(paid, now()), 'shortcut', left(p_line, 300),
          case when z then 'declined' else 'new' end)
  on conflict (user_id, ref) do nothing;
  return 'ok';
end $$;
revoke all on function public.capture_line(text, text) from public;
grant execute on function public.capture_line(text, text) to anon, authenticated;
notify pgrst, 'reload schema';
