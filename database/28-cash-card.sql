-- AEKSION v168: the cash card on your iPhone asks one thing: is it turned on, and are you in Pakistan or the UAE.
-- It answers only to the card's own key and shows nothing else (no amounts, no names).
-- Each time the card asks, the time is noted, so the app can show that the card is connected. Safe to run more than once.
alter table public.capture_codes add column if not exists cash_seen timestamptz;
create or replace function public.cash_card(p_key text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare u uuid; a jsonb;
begin
  if p_key is null or length(p_key) < 32 then return null; end if;
  select s.user_id, s.allowance into u, a from public.settings s where s.allowance->'_cash'->>'key' = p_key limit 1;
  if u is null then return null; end if;
  update public.capture_codes c set cash_seen = now() where c.user_id = u;
  return json_build_object(
    'on', coalesce(a->'_cash'->>'on', 'true') <> 'false'
          and not exists (select 1 from public.capture_codes c where c.user_id = u and c.paused),
    'pk', coalesce(a->>'_loc', '') = 'pk');
end $$;
revoke all on function public.cash_card(text) from public;
grant execute on function public.cash_card(text) to anon, authenticated;

notify pgrst, 'reload schema';
