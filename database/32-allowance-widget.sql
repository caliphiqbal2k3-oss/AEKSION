-- AEKSION v181: the allowance widget (a glass of gold on the iPhone).
-- One new box in your settings holds this month's allowance and what is left. The widget's own key can read only that:
-- never entries, accounts, balances or names. Safe to run more than once.
alter table public.settings add column if not exists widget jsonb;
alter table public.settings add column if not exists widget_seen timestamptz;
create or replace function public.allowance_widget(p_key text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare u uuid; w jsonb;
begin
  if p_key is null or length(p_key) <> 48 then return null; end if;
  select s.user_id, s.widget into u, w from public.settings s where s.widget->>'key' = p_key limit 1;
  if u is null then return null; end if;
  update public.settings s set widget_seen = now() where s.user_id = u and (s.widget_seen is null or s.widget_seen < now() - interval '5 minutes');
  if coalesce(w->>'on', 'true') = 'false' then return json_build_object('on', false); end if;
  return json_build_object('on', true, 'm', w->>'m', 'a', w->'a', 'left', w->'left', 'cur', w->>'cur');
end $$;
revoke all on function public.allowance_widget(text) from public;
grant execute on function public.allowance_widget(text) to anon, authenticated;

notify pgrst, 'reload schema';
