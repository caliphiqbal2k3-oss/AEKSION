-- AEKSION v117: money coming in, moves between your own accounts, and more bank texts.
-- Captured items can now be "in" as well as "out". Nothing becomes a record until you accept it.
alter table public.captured_payments add column if not exists direction text not null default 'out';
alter table public.captured_payments add column if not exists hint text;
alter table public.captured_payments drop constraint if exists captured_payments_direction_check;
alter table public.captured_payments add constraint captured_payments_direction_check check (direction in ('out','in'));
-- an account can have more than one ending (a card and the account number), e.g. "0381, 2001"
alter table public.accounts drop constraint if exists accounts_card_last4_check;
alter table public.accounts add constraint accounts_card_last4_check check (card_last4 is null or (char_length(card_last4) <= 40 and card_last4 ~ '^[0-9]{3,4}(, ?[0-9]{3,4})*$'));

create or replace function public.capture_line(p_code text, p_line text)
returns text language plpgsql security definer set search_path = public as $$
declare u uuid; z boolean; parts text[]; amt numeric; paid timestamptz; msg text; shop text; card text; src text := 'shortcut';
        r text; d text; bank text; dir text := 'out'; h text; digits text;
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
    -- only confirmations or notices, no money moved
    if msg ~* 'has been credited successfully' or msg ~* 'hold has been placed' or msg ~* 'hold amount has been released' then return 'ignored'; end if;
    -- not a bank money text at all (e.g. a friend writing "AED")
    if msg !~* '(credited|debited|purchase|deposit|refund|transfer|remit|reward|transaction|salary)' then return 'ignored'; end if;
    -- amount: "3.00 AED cash rewards" has the number first; otherwise the first "AED 1,234.50"
    begin
      amt := replace(coalesce(substring(msg from '(?i)received ([0-9][0-9,]*(?:\.[0-9]+)?) AED'),
                              substring(msg from '(?i)AED\s*[-+]?\s*([0-9][0-9,]*(?:\.[0-9]+)?)')), ',', '')::numeric;
    exception when others then amt := null; end;
    -- money in or out
    if msg ~* '(credited|deposit of|refunded|have received|cash rewards)' and msg !~* 'debited' then dir := 'in'; end if;
    -- which bank
    bank := case when msg ~* 'e& money' then 'e& money'
                 when msg ~* '(Purchase Txn|A/C: ?[0-9]+X|Salary credited|Outward Remit|Funds Transfer)' then 'SIB'
                 when msg ~* '(a/c \*|account \*|minimum daily balance)' then 'ADIB' else '' end;
    -- card or account ending
    digits := coalesce(substring(msg from '(?i)A/C: ?[0-9X]*?([0-9]{4})\M'),
                       substring(msg from '(?i)(?:ending with |a/c \*|account \*)([0-9]{3,4})'),
                       substring(msg from 'X([0-9]{3,4})'));
    card := trim(bank || ' ' || coalesce(digits, ''));
    -- what it is
    h := case when msg ~* 'salary' then 'salary'
              when msg ~* 'refund' then 'refund'
              when msg ~* 'cash rewards' then 'reward'
              when msg ~* 'deposit of' then 'deposit'
              when msg ~* 'minimum daily balance|fee' then 'fee'
              when msg ~* 'outward remit' then 'remit'
              when msg ~* 'funds transfer' then 'transfer'
              when msg ~* 'purchase' or msg ~* ' at .+ (using|Avl|Available)' then 'card'
              when dir = 'in' then 'credit' else 'debit' end;
    shop := case h when 'card' then trim(substring(msg from '(?i) at (.+?)(?: using |\. |\.$| Avl | Available )'))
                   when 'salary' then 'Salary'
                   when 'refund' then 'Refund'
                   when 'reward' then 'Cash rewards' || coalesce(' from ' || initcap(trim(substring(msg from '(?i)cash rewards from (.+?) with'))), '')
                   when 'deposit' then 'Deposit into e& money'
                   when 'fee' then 'Minimum balance fee'
                   when 'remit' then 'Outward remit'
                   when 'transfer' then 'Funds transfer'
                   when 'credit' then 'Money in'
                   else 'Account debit' end;
    d := substring(msg from 'Date: ([0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2})');
    if d is not null then begin paid := (d::timestamp at time zone 'Asia/Dubai'); exception when others then null; end; end if;
    -- the same text twice (two automations) is kept once
    r := 'sms-' || md5(msg);
    if substring(msg from '(?i)Transaction ID(?: is|:) ?([0-9]+)') is not null then r := 'sms-txn-' || substring(msg from '(?i)Transaction ID(?: is|:) ?([0-9]+)'); end if;
    if substring(msg from '(?i)Ref\. ?([A-Z0-9]+)') is not null then r := 'sms-ref-' || substring(msg from '(?i)Ref\. ?([A-Z0-9]+)'); end if;
    if shop is null or shop = '' then shop := left(msg, 120); end if;
  else
    begin amt := nullif(regexp_replace(coalesce(parts[2], ''), '[^0-9.]', '', 'g'), '')::numeric; exception when others then amt := null; end;
    shop := case when array_length(parts, 1) >= 2 then parts[3] else p_line end;
    card := parts[4];
  end if;
  if amt is not null and (amt <= 0 or amt >= 10000000) then amt := null; end if;
  insert into public.captured_payments (user_id, amount, merchant, card, paid_at, source, ref, status, direction, hint)
  values (u, round(amt, 2), left(trim(coalesce(shop, '')), 120), left(trim(coalesce(card, '')), 60), coalesce(paid, now()), src, r,
          case when z then 'declined' else 'new' end, dir, h)
  on conflict (user_id, ref) do nothing;
  return 'ok';
end $$;
revoke all on function public.capture_line(text, text) from public;
grant execute on function public.capture_line(text, text) to anon, authenticated;
notify pgrst, 'reload schema';
