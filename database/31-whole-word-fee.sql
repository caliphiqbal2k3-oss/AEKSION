-- AEKSION v178: "fee" must be a whole word.
-- "Your feedback matters" was read as a bank fee, because the word has the letters f-e-e in it. "Fee: AED 0.00" is no longer a fee either.
-- Includes everything from steps 19 to 30 (du Pay too). Safe to run more than once.

alter table public.captured_payments add column if not exists balance numeric;
alter table public.captured_payments add column if not exists body text;
alter table public.captured_payments add column if not exists currency text;
alter table public.captured_payments drop constraint if exists captured_payments_direction_check;
alter table public.captured_payments add constraint captured_payments_direction_check check (direction in ('out','in','ask'));

create or replace function public.capture_line(p_code text, p_line text)
returns text language plpgsql security definer set search_path = public as $$
declare u uuid; z boolean; parts text[]; amt numeric; paid timestamptz; msg text; shop text; card text; src text := 'shortcut';
        r text; d text; bank text; dir text := 'out'; h text; digits text; buy boolean := false;
        bal numeric; pb numeric; win boolean; wout boolean; bv text; ckey text; fulltxt text; cur text; fee numeric; tob text; dm text[]; seen timestamptz; dpout boolean := false; dpin boolean := false; tid text; isfee boolean := false;
begin
  select user_id, paused into u, z from public.capture_codes where code = p_code;
  if u is null then raise exception 'bad code: check the code in Upload Payments'; end if;
  if p_line is null or trim(p_line) = '' then return 'empty'; end if;
  parts := string_to_array(p_line, '|');
  begin paid := trim(parts[1])::timestamptz; exception when others then paid := now(); end;
  seen := paid;
  r := left(p_line, 300);
  if upper(trim(coalesce(parts[2], ''))) = 'SMS' then
    src := 'sms';
    msg := regexp_replace(array_to_string(parts[3:array_length(parts, 1)], '|'), '\s+', ' ', 'g');
    if trim(coalesce(msg, '')) = '' then return 'empty'; end if;
    -- only confirmations or notices, no money moved
    if msg ~* 'has been credited successfully' or msg ~* 'hold has been placed' or msg ~* 'hold amount has been released' then return 'ignored'; end if;
    -- du Pay: a transfer request is not money moved yet, and an offer never is
    if msg ~* 'received your request to transfer' then return 'ignored'; end if;
    if msg ~* 'chance to win' and msg !~* '(credited|debited|purchase|received|processed|successful|withdraw)' then return 'ignored'; end if;
    dpout := msg ~* 'your request to transfer .+ is successfully processed';
    dpin := msg ~* 'received (AED )?[0-9.,]+( AED)? (to|in|into) your du ?pay wallet';
    -- a shop's own receipt (e.g. etisalat: "your payment of AED 5 for account 0500000000 is successful") is not a bank text;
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
    -- UBL: "debited with PKR 6 in fee for IBFT amounting PKR 6,000.00": the transfer is 6,000, the fee 6
    if msg ~* 'in fee for IBFT amounting' then
      begin
        fee := replace(substring(msg from '(?i)with (?:PKR|Rs\.?) ?([0-9][0-9,]*(?:\.[0-9]+)?) in fee'), ',', '')::numeric;
        amt := replace(substring(msg from '(?i)amounting (?:PKR|Rs\.?) ?([0-9][0-9,]*(?:\.[0-9]+)?)'), ',', '')::numeric; cur := 'PKR';
      exception when others then fee := null; end;
    end if;
    -- a card purchase is always money out, even when it adds "You earned AED 0.15 cash rewards"
    buy := msg ~* 'purchase of .*(successfully completed|was completed)' or msg ~* 'Purchase Txn';
    -- the balance the text ends with ("New balance: 211.77", "Available balance: AED 344.93", "available account balance is AED 5534.79")
    begin
      bal := replace(substring(msg from '(?i)(?:new|available|avl\.?|account|current) bal(?:ance)?(?: is)?(?: now)?:? ?(?:AED ?|PKR ?|Rs\.? ?)?([0-9][0-9,]*(?:\.[0-9]+)?)'), ',', '')::numeric;
    exception when others then bal := null; end;
    -- what the words say. A fee is the whole word "fee", not "feedback", and not a fee of zero
    isfee := regexp_replace(msg, '(?i)\mfees?\M ?:? ?(AED|PKR|Rs\.?)? ?0+(\.0+)?(?![0-9.])', '', 'g') ~* '\mfees?\M';
    win := msg ~* '(credited|deposit of|refunded|have received|you received|received from|cash rewards|landed in your account)' and msg !~* 'debited';
    wout := msg ~* '(debited|purchase|you sent|\msent\M|spent|withdraw|deducted|paid to|transferred to|outward remit|minimum daily balance)' or isfee;
    -- which bank
    bank := case when dpout or dpin or msg ~* 'your du ?pay (wallet|card|account)' then 'du Pay'
                 when msg ~* '111825888' or msg ~* 'UBL A/ ?C' then 'UBL'
                 when msg ~* 'e& money' or msg ~* 'you sent AED .+ new balance' or msg ~* 'landed in your account' then 'e& money'
                 when msg ~* '(Purchase Txn|A/C: ?[0-9]+X|Salary credited|Outward Remit|Funds Transfer)' then 'SIB'
                 when msg ~* '(a/c \*|account \*|minimum daily balance)' then 'ADIB'
                 when msg ~* '\mUBL\M' then 'UBL'
                 when msg ~* 'nayapay' then 'NayaPay'
                 when msg ~* 'sadapay' then 'SadaPay'
                 when msg ~* '\mdu ?pay\M' then 'du Pay' else '' end;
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
    dir := case when dpout then 'out' when dpin then 'in' when buy then 'out'
                when win and not wout then 'in'
                when wout and not win then 'out'
                when bv is not null then bv
                when msg ~* '(outward remit|funds transfer)' then 'out'
                else 'ask' end;
    -- what it is
    h := case when dpout then 'sent' when dpin then 'deposit' when buy then 'card'
              when msg ~* 'in fee for IBFT amounting' then 'sent'
              when msg ~* 'from ATM' then 'atm'
              when msg ~* 'received from .+ in your .*A/ ?C' then 'received'
              when bank = 'UBL' and msg ~* 'has been debited with' and amt is not null and amt <= 100 then 'charge'
              when msg ~* 'salary' then 'salary'
              when msg ~* 'refund' then 'refund'
              when msg ~* 'cash rewards' then 'reward'
              when msg ~* 'deposit of' then 'deposit'
              when msg ~* 'you sent (AED|PKR|Rs)' then 'sent'
              when msg ~* 'minimum daily balance' or isfee then 'fee'
              when msg ~* ' from .+ landed in your account' then 'received'
              when msg ~* 'outward remit' then 'remit'
              when msg ~* 'funds transfer' then 'transfer'
              when msg ~* 'purchase' or msg ~* ' at .+ (using|Avl|Available)' then 'card'
              when dir = 'in' then 'credit' when dir = 'ask' then 'unclear' else 'debit' end;
    shop := case h when 'card' then trim(substring(msg from '(?i) at (.+?)(?: using |\. |\.$| Avl | Available )'))
                   when 'salary' then 'Salary'
                   when 'refund' then 'Refund'
                   when 'reward' then 'Cash rewards' || coalesce(' from ' || initcap(trim(substring(msg from '(?i)cash rewards from (.+?) with'))), '')
                   when 'deposit' then 'Deposit into ' || case when dpin then 'du Pay' else 'e& money' end
                   when 'fee' then case when msg ~* 'minimum daily balance' then 'Minimum balance fee' else 'Bank fee' end
                   when 'received' then 'From ' || coalesce(initcap(trim(substring(msg from '(?i) from (.+?) landed in your account'))),
                                                            initcap(trim(substring(msg from '(?i)received from ([^*]+?)\*'))),
                                                            initcap(trim(substring(msg from '(?i)received from (.+?) in your '))), 'someone')
                   when 'atm' then 'ATM withdrawal'
                   when 'charge' then 'Bank charge'
                   when 'sent' then 'Sent to ' || coalesce(
                     case when dpout then initcap(trim(substring(msg from '(?i)request to transfer (?:AED )?[0-9.,]+(?: AED)? to (.+?) is successfully'))) end,
                     (select initcap(trim(x[1])) || ' (' || case when x[2] ~* 'telenor' then 'Easypaisa' when x[2] ~* 'nayapay' then 'NayaPay' when x[2] ~* 'sadapay' then 'SadaPay'
                        else initcap(trim(regexp_replace(x[2], '(?i) (pvt|ltd|limited)\M.*$', ''))) end || ')'
                        from (select regexp_match(msg, '(?i)amounting .*? to ([^,]+), ?(.+?)\. ?Info')) t(x) where x is not null),initcap(trim(regexp_replace(substring(msg from '(?i)you sent (?:AED|PKR|Rs\.?) ?[0-9.,]+ to ([^.]+)'), '(?i) (via|current balance|new balance|avl|available).*$', ''))), 'someone')
                   when 'remit' then 'Outward remit'
                   when 'transfer' then 'Funds transfer'
                   when 'credit' then 'Money in'
                   when 'unclear' then left(msg, 120)
                   else 'Account debit' end;
    d := substring(msg from 'Date: ([0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2})');
    if d is not null then begin paid := (d::timestamp at time zone 'Asia/Dubai'); exception when others then null; end; end if;
    -- UBL dates: "on 08/12/26 at 20:52", "on 29/11/2026 at 05:54", "on 20-JUL-2026 22:17" (Pakistan time)
    dm := regexp_match(msg, 'on ([0-9]{2})/([0-9]{2})/([0-9]{2,4}) at ([0-9]{2}):([0-9]{2})');
    if dm is not null then begin paid := (make_timestamp(case when length(dm[3]) = 2 then 2000 + dm[3]::int else dm[3]::int end, dm[2]::int, dm[1]::int, dm[4]::int, dm[5]::int, 0) at time zone 'Asia/Karachi'); exception when others then null; end; end if;
    dm := regexp_match(msg, 'on ([0-9]{2})-([A-Za-z]{3})-([0-9]{4}) ([0-9]{2}):([0-9]{2})');
    if dm is not null then begin paid := (to_timestamp(dm[1] || ' ' || dm[2] || ' ' || dm[3] || ' ' || dm[4] || ':' || dm[5], 'DD Mon YYYY HH24:MI')::timestamp at time zone 'Asia/Karachi'); exception when others then null; end; end if;
    -- no AM or PM in the text: when the time is 12 hours away from when the phone got it, use the other half of the day
    if bank = 'UBL' and dm is null then dm := regexp_match(msg, 'on ([0-9]{2})/([0-9]{2})/([0-9]{2,4}) at ([0-9]{2}):([0-9]{2})'); end if;
    if bank = 'UBL' and dm is not null and dm[4]::int between 1 and 12 and paid is not null and seen is not null then
      if seen - (paid + interval '12 hours') between interval '-10 minutes' and interval '2 hours' then paid := paid + interval '12 hours';
      elsif dm[4]::int = 12 and seen - (paid - interval '12 hours') between interval '-10 minutes' and interval '2 hours' then paid := paid - interval '12 hours'; end if;
    end if;
    -- the same text twice (two automations) is kept once
    r := 'sms-' || md5(msg);
    if substring(msg from '(?i)Transaction ID(?: is|:) ?([0-9]+)') is not null then r := 'sms-txn-' || substring(msg from '(?i)Transaction ID(?: is|:) ?([0-9]+)'); end if;
    if substring(msg from '(?i)Tx ID ?([0-9]+)') is not null then r := 'sms-tx-' || substring(msg from '(?i)Tx ID ?([0-9]+)'); end if;
    if substring(msg from '(?i)Ref\. ?([A-Z0-9]+)') is not null then r := 'sms-ref-' || substring(msg from '(?i)Ref\. ?([A-Z0-9]+)'); end if;
    -- du Pay ids have letters too ("TID: ABC1D2EFGH"). A text kept by the older reader is not added a second time
    if dpout or dpin then
      if exists (select 1 from public.captured_payments p where p.user_id = u and p.ref = 'sms-' || md5(msg)) then return 'ok'; end if;
      tid := substring(msg from '(?i)(?:TID|Transaction ID)(?: is)?: ?([A-Z0-9]{6,})');
      if tid is not null then r := 'sms-dupay-' || upper(tid); end if;
    end if;
    if shop is null or shop = '' then shop := left(msg, 120); end if;
    if dir = 'ask' or bank = '' or amt is null then fulltxt := left(msg, 2000); end if;
    -- UBL sends a plain "has been credited with PKR X" after the detailed "received from" text: keep only the detailed one
    if h = 'credit' and bank <> '' and amt is not null and exists (select 1 from public.captured_payments p where p.user_id = u and p.card = ckey
         and p.direction = 'in' and p.hint = 'received' and p.amount = round(amt, 2) and abs(extract(epoch from (p.paid_at - coalesce(paid, now())))) < 7200) then return 'ignored'; end if;
    if h = 'received' and bank <> '' and amt is not null then
      update public.captured_payments p set status = 'declined' where p.user_id = u and p.card = ckey and p.status = 'new'
         and p.direction = 'in' and p.hint = 'credit' and p.amount = round(amt, 2) and abs(extract(epoch from (p.paid_at - coalesce(paid, now())))) < 7200;
    end if;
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
  -- the fee of a UBL transfer is its own item
  if fee is not null and fee > 0 then
    insert into public.captured_payments (user_id, amount, merchant, card, paid_at, source, ref, status, direction, hint, currency)
    values (u, round(fee, 2), 'Transfer fee (IBFT)', left(trim(coalesce(card, '')), 60), coalesce(paid, now()), src, r || '-fee',
            case when z then 'declined' else 'new' end, 'out', 'fee', cur)
    on conflict (user_id, ref) do nothing;
  end if;
  return 'ok';
end $$;
revoke all on function public.capture_line(text, text) from public;
grant execute on function public.capture_line(text, text) to anon, authenticated;
create or replace function public.aek_capture_version() returns int language sql stable as $$ select 25 $$;
grant execute on function public.aek_capture_version() to authenticated;

notify pgrst, 'reload schema';
