-- AEKSION v190: the cash card shows a button for the trip you are on (for example Turkey, TRY).
-- The card's key gets: on or off, Pakistan or the UAE, up to 8 of your own words per currency, and the name, currency and dates
-- of your trips now or next in another currency. Never amounts, accounts or balances.
-- It includes everything from steps 28 and 29. Safe to run more than once.
alter table public.capture_codes add column if not exists cash_seen timestamptz;
create or replace function public.cash_card(p_key text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare u uuid; a jsonb; w json; tr json;
begin
  if p_key is null or length(p_key) < 32 then return null; end if;
  select s.user_id, s.allowance into u, a from public.settings s where s.allowance->'_cash'->>'key' = p_key limit 1;
  if u is null then return null; end if;
  update public.capture_codes c set cash_seen = now() where c.user_id = u;
  select json_object_agg(z.cur, z.l) into w from (
    select r.cur, json_agg(json_build_array(r.word, r.score) order by r.score desc, r.word) as l from (
      select x.cur, x.word, x.score, row_number() over (partition by x.cur order by x.score desc, x.word) as n from (
        select ac.currency as cur, (array_agg(btrim(t.description) order by t.date desc, t.created_at desc))[1] as word,
               round(sum(power(0.5, greatest(current_date - t.date, 0) / 30.0))::numeric, 3) as score
        from public.transactions t join public.accounts ac on ac.id = t.account_id
        where t.user_id = u and t.kind = 'expense' and t.deleted_at is null and not coalesce(t.is_adjustment, false)
          and t.recurring_id is null and t.loan_id is null and t.investment_id is null
          and t.date between current_date - 90 and current_date + 1
          and char_length(btrim(t.description)) between 2 and 24 and btrim(t.description) !~* '^(cash$|bank fee|paid on my behalf|lent to)'
          and not exists (select 1 from public.captured_payments c where c.user_id = u and lower(btrim(c.merchant)) = lower(btrim(t.description))
                and coalesce(c.card, '') !~ '^Cash [A-Z]{3}$')
        group by ac.currency, lower(btrim(t.description))
        having count(*) >= 2 and max(t.date) >= current_date - 30
      ) x
    ) r where r.n <= 8 and r.cur in ('PKR', 'AED') group by r.cur
  ) z;
  select json_agg(json_build_object('n', y.n, 'c', y.c, 's', y.s, 'e', y.e) order by y.s) into tr from (
    select left(x->>'n', 24) as n, x->>'c' as c, x->>'s' as s, x->>'e' as e
    from jsonb_array_elements(case when jsonb_typeof(a->'_trips') = 'array' then a->'_trips' else '[]'::jsonb end) x
    where x->>'c' ~ '^[A-Z]{3}$' and x->>'c' not in ('PKR', 'AED') and coalesce(x->>'f', '') <> '1'
      and (x->>'e' is null or x->>'e' >= to_char(current_date - 1, 'YYYY-MM-DD'))
    order by x->>'s' limit 5
  ) y;
  return json_build_object(
    'on', coalesce(a->'_cash'->>'on', 'true') <> 'false'
          and not exists (select 1 from public.capture_codes c where c.user_id = u and c.paused),
    'pk', coalesce(a->>'_loc', '') = 'pk',
    'trips', coalesce(tr, '[]'::json),
    'words', coalesce(w, '{}'::json));
end $$;
revoke all on function public.cash_card(text) from public;
grant execute on function public.cash_card(text) to anon, authenticated;
create or replace function public.cash_card_version() returns int language sql stable as $$ select 30 $$;
grant execute on function public.cash_card_version() to authenticated;

notify pgrst, 'reload schema';
