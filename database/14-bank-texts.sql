-- AEKSION v111: bank text messages as a backup capture route.
-- The Message automation sends "date|SMS|<the bank's text>". The database reads
-- the amount, shop, card ending and time from the text. Anything it can't read
-- is still kept (Amount missing), never dropped.
create or replace function public.capture_line(p_code text, p_line text)
returns text language plpgsql security definer set search_path = public as $$
declare u uuid; z boolean; parts text[]; amt numeric; paid timestamptz; msg text; shop text; card text; src text := 'shortcut'; r text; d text; bank text;
begin
  select user_id, paused into u, z from public.capture_codes where code = p_code;
  if u is null then raise exception 'bad code: check the code in Upload Payments'; end if;
  if p_line is null or trim(p_line) = '' then return 'empty'; end if;
  parts := string_to_array(p_line, '|');
  begin paid := trim(parts[1])::timestamptz; exception when others then paid := now(); end;
  r := left(p_line, 300);
  if upper(trim(coalesce(parts[2], ''))) = 'SMS' then
    src := 'sms';
    msg := regexp_replace(array_to_string(parts[3:array_length(parts, 1)], '|'), '\s+', ' ', 'g');
    if trim(coalesce(msg, '')) = '' then return 'empty'; end if;
    begin amt := replace(substring(msg from '(?i)AED\s*[-+]?\s*([0-9][0-9,]*(?:\.[0-9]+)?)'), ',', '')::numeric; exception when others then amt := null; end;
    shop := trim(substring(msg from '(?i) at (.+?)(?: using |\. |\.$| Avl | Available )'));
    card := substring(msg from '(?i)(?:ending with |a/c \*|X)([0-9]{3,4})');
    bank := case when msg ~* 'e& money' then 'e& money' when msg ~* 'Purchase Txn' then 'SIB' when msg ~* 'a/c \*' then 'ADIB' else '' end;
    card := trim(bank || ' ' || coalesce(card, ''));
    d := substring(msg from 'Date: ([0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2})');
    if d is not null then begin paid := (d::timestamp at time zone 'Asia/Dubai'); exception when others then null; end; end if;
    if substring(msg from '(?i)Transaction ID: ?([0-9]+)') is not null then r := 'sms-txn-' || substring(msg from '(?i)Transaction ID: ?([0-9]+)'); end if;
    if shop is null or shop = '' then shop := left(msg, 120); end if;
  else
    begin amt := nullif(regexp_replace(coalesce(parts[2], ''), '[^0-9.]', '', 'g'), '')::numeric; exception when others then amt := null; end;
    shop := case when array_length(parts, 1) >= 2 then parts[3] else p_line end;
    card := parts[4];
  end if;
  if amt is not null and (amt <= 0 or amt >= 10000000) then amt := null; end if;
  insert into public.captured_payments (user_id, amount, merchant, card, paid_at, source, ref, status)
  values (u, round(amt, 2), left(trim(coalesce(shop, '')), 120), left(trim(coalesce(card, '')), 60), coalesce(paid, now()), src, r,
          case when z then 'declined' else 'new' end)
  on conflict (user_id, ref) do nothing;
  return 'ok';
end $$;
revoke all on function public.capture_line(text, text) from public;
grant execute on function public.capture_line(text, text) to anon, authenticated;
notify pgrst, 'reload schema';
