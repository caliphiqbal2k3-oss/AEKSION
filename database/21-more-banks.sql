-- AEKSION v131: bank texts in other currencies and from more banks.
-- 1) PKR / Rs amounts are read (UBL, NayaPay, SadaPay and other banks), with the currency kept.
-- 2) More everyday words: sent, spent, paid to, withdrawn, transferred to (out); received from, you received (in).
-- 3) Texts the app can't fully read (unclear, unknown bank, or no amount) keep their full text so Gemini can read them on your phone.
-- Includes everything from steps 19 and 20. Safe to run more than once.

alter table public.captured_payments add column if not exists balance numeric;
alter table public.captured_payments add column if not exists body text;
alter table public.captured_payments add column if not exists currency text;
alter table public.captured_payments drop constraint if exists captured_payments_direction_check;
alter table public.captured_payments add constraint captured_payments_direction_check check (direction in ('out','in','ask'));

create or replace function public.capture_line(p_code text, p_line text)
returns text language plpgsql security definer set search_path = public as $$
declare u uuid; z boolean; parts text[]; amt numeric; paid timestamptz; msg text; shop text; card text; src text := 'shortcut';
        r text; d text; bank text; dir text := 'out'; h text; digits text; buy boolean := false;
        bal numeric; pb numeric; win boolean; wout boolean; bv text; ckey text; fulltxt text; cur text;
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
    -- a shop's own receipt (e.g. etisalat: "your payment of AED 5 for account 0566737210 is successful") is not a bank text;
    -- the bank's text for the same payment is already caught. Only skipped when it names no card or bank account.
    if msg ~* 'payment of (AED )?[0-9.,]+( AED)? (for|to) ' and msg ~* '(is|was) successful'
       and msg !~* '(card|a/c|account ending|ending with|\*[0-9]{3})' then return 'ignored'; end if;
    -- not a bank money text at all (e.g. a friend writing "AED")
    if msg !~* '(credited|debited|purchase|deposit|refund|transfer|remit|reward|transaction|salary|landed in your account)'
       and not (msg ~* '(AED|PKR|Rs\.?) ?[0-9]' and msg ~* '(sent|received|spent|paid|withdrawn|withdrawal|debit|credit)') then return 'ignored'; end if;
    -- amount: "3.00 AED cash rewards" has the number first; otherwise the first "AED 1,234.50"
    begin
      amt := replace(coalesce(substring(msg from '(?i)received ([0-9][0-9,]*(?:\.[0-9]+)?) AED'),
                              substring(msg from '(?i)AED\s*[-+]?\s*([0-9][0-9,]*(?:\.[0-9]+)?)')), ',', '')::numeric;
      cur := 'AED';
      if amt is null then
        amt := replace(substring(msg from '(?i)(?:PKR|\mRs\.?)\s*[-+]?\s*([0-9][0-9,]*(?:\.[0-9]+)?)'), ',', '')::numeric;
        if amt is not null then cur := 'PKR'; else cur := null; end if;
      end if;
    exception when others then amt := null; cur := null; end;
    -- a card purchase is always money out, even when it adds "You earned AED 0.15 cash rewards"
    buy := msg ~* 'purchase of .*(successfully completed|was completed)' or msg ~* 'Purchase Txn';
    -- the balance the text ends with ("New balance: 211.77", "Available balance: AED 344.93", "available account balance is AED 5534.79")
    begin
      bal := replace(substring(msg from '(?i)(?:new|available|avl\.?|account|current) bal(?:ance)?(?: is)?:? ?(?:AED ?|PKR ?|Rs\.? ?)?([0-9][0-9,]*(?:\.[0-9]+)?)'), ',', '')::numeric;
    exception when others then bal := null; end;
    -- what the words say
    win := msg ~* '(credited|deposit of|refunded|have received|you received|received from|cash rewards|landed in your account)' and msg !~* 'debited';
    wout := msg ~* '(debited|purchase|you sent|\msent\M|spent|withdraw|deducted|paid to|transferred to|outward remit|minimum daily balance| fee)';
    -- which bank
    bank := case when msg ~* 'e& money' or msg ~* 'you sent AED .+ new balance' or msg ~* 'landed in your account' then 'e& money'
                 when msg ~* '(Purchase Txn|A/C: ?[0-9]+X|Salary credited|Outward Remit|Funds Transfer)' then 'SIB'
                 when msg ~* '(a/c \*|account \*|minimum daily balance)' then 'ADIB'
                 when msg ~* '\mUBL\M' then 'UBL'
                 when msg ~* 'nayapay' then 'NayaPay'
                 when msg ~* 'sadapay' then 'SadaPay' else '' end;
    -- card or account ending
    digits := coalesce(substring(msg from '(?i)A/C: ?[0-9X]*?([0-9]{4})\M'),
                       substring(msg from '(?i)(?:ending with |a/c \*|account \*)([0-9]{3,4})'),
                       substring(msg from 'X([0-9]{3,4})'),
                       substring(msg from '(?i)(?:a/c|account|card)[^0-9]{0,15}[X*]+([0-9]{3,4})'));
    card := trim(bank || ' ' || coalesce(digits, ''));
    ckey := card;
    -- what the balance says: compared with the last text from the same account
    if bal is not null and amt is not null and bank <> '' then
      select p.balance into pb from public.captured_payments p
       where p.user_id = u and p.balance is not null and p.paid_at < coalesce(paid, now())
         and p.card like bank || '%' and (digits is null or p.card = bank or p.card = ckey)
       order by p.paid_at desc limit 1;
      if pb is not null then
        if abs(bal - (pb + amt)) < 0.015 then bv := 'in'; elsif abs(bal - (pb - amt)) < 0.015 then bv := 'out'; end if;
      end if;
    end if;
    -- money in or out: a card purchase is always out; then clear words; then the balance; otherwise ask
    dir := case when buy then 'out'
                when win and not wout then 'in'
                when wout and not win then 'out'
                when bv is not null then bv
                when msg ~* '(outward remit|funds transfer)' then 'out'
                else 'ask' end;
    -- what it is
    h := case when buy then 'card'
              when msg ~* 'salary' then 'salary'
              when msg ~* 'refund' then 'refund'
              when msg ~* 'cash rewards' then 'reward'
              when msg ~* 'deposit of' then 'deposit'
              when msg ~* 'minimum daily balance|fee' then 'fee'
              when msg ~* 'you sent (AED|PKR|Rs)' then 'sent'
              when msg ~* ' from .+ landed in your account' then 'received'
              when msg ~* 'outward remit' then 'remit'
              when msg ~* 'funds transfer' then 'transfer'
              when msg ~* 'purchase' or msg ~* ' at .+ (using|Avl|Available)' then 'card'
              when dir = 'in' then 'credit' when dir = 'ask' then 'unclear' else 'debit' end;
    shop := case h when 'card' then trim(substring(msg from '(?i) at (.+?)(?: using |\. |\.$| Avl | Available )'))
                   when 'salary' then 'Salary'
                   when 'refund' then 'Refund'
                   when 'reward' then 'Cash rewards' || coalesce(' from ' || initcap(trim(substring(msg from '(?i)cash rewards from (.+?) with'))), '')
                   when 'deposit' then 'Deposit into e& money'
                   when 'fee' then 'Minimum balance fee'
                   when 'received' then 'From ' || coalesce(initcap(trim(substring(msg from '(?i) from (.+?) landed in your account'))), 'someone')
                   when 'sent' then 'Sent to ' || coalesce(initcap(trim(regexp_replace(substring(msg from '(?i)you sent (?:AED|PKR|Rs\.?) ?[0-9.,]+ to ([^.]+)'), '(?i) (via|current balance|new balance|avl|available).*$', ''))), 'someone')
                   when 'remit' then 'Outward remit'
                   when 'transfer' then 'Funds transfer'
                   when 'credit' then 'Money in'
                   when 'unclear' then left(msg, 120)
                   else 'Account debit' end;
    d := substring(msg from 'Date: ([0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2})');
    if d is not null then begin paid := (d::timestamp at time zone 'Asia/Dubai'); exception when others then null; end; end if;
    -- the same text twice (two automations) is kept once
    r := 'sms-' || md5(msg);
    if substring(msg from '(?i)Transaction ID(?: is|:) ?([0-9]+)') is not null then r := 'sms-txn-' || substring(msg from '(?i)Transaction ID(?: is|:) ?([0-9]+)'); end if;
    if substring(msg from '(?i)Ref\. ?([A-Z0-9]+)') is not null then r := 'sms-ref-' || substring(msg from '(?i)Ref\. ?([A-Z0-9]+)'); end if;
    if shop is null or shop = '' then shop := left(msg, 120); end if;
    if dir = 'ask' or bank = '' or amt is null then fulltxt := left(msg, 2000); end if;
  else
    begin amt := nullif(regexp_replace(coalesce(parts[2], ''), '[^0-9.]', '', 'g'), '')::numeric; exception when others then amt := null; end;
    shop := case when array_length(parts, 1) >= 2 then parts[3] else p_line end;
    card := parts[4];
  end if;
  if amt is not null and (amt <= 0 or amt >= 10000000) then amt := null; end if;
  insert into public.captured_payments (user_id, amount, merchant, card, paid_at, source, ref, status, direction, hint, balance, body, currency)
  values (u, round(amt, 2), left(trim(coalesce(shop, '')), 120), left(trim(coalesce(card, '')), 60), coalesce(paid, now()), src, r,
          case when z then 'declined' else 'new' end, dir, h, bal, fulltxt, cur)
  on conflict (user_id, ref) do nothing;
  return 'ok';
end $$;
revoke all on function public.capture_line(text, text) from public;
grant execute on function public.capture_line(text, text) to anon, authenticated;
create or replace function public.aek_capture_version() returns int language sql stable as $$ select 21 $$;
grant execute on function public.aek_capture_version() to authenticated;

notify pgrst, 'reload schema';
