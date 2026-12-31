-- Asisten tahap A (About #286): tiap kemampuan dibuka sendiri-sendiri (mati, admin saja, semua orang),
-- supaya tugas, jadwal, dan alarm bisa dicoba admin dulu. Uang dan struk tetap seperti sebelumnya.

alter table public.assistant_limits
  add column money_access text not null default 'all' check (money_access in ('off', 'admin', 'all')),
  add column plans_access text not null default 'admin' check (plans_access in ('off', 'admin', 'all'));
update public.assistant_limits set money_access = 'off' where not enabled;

-- `enabled` lama kini berarti "masih ada yang dibuka"; diisi `assistant_set_limits`.
create function public.assistant_access(p_user uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'money', l.enabled and (l.money_access = 'all' or (l.money_access = 'admin' and a.is_admin)),
    'plans', l.enabled and (l.plans_access = 'all' or (l.plans_access = 'admin' and a.is_admin)))
  from public.assistant_limits l
  cross join lateral (
    select exists (select 1 from public.app_admins x where x.user_id = p_user) as is_admin) a;
$$;
revoke all on function public.assistant_access(uuid) from public, anon, authenticated;
grant execute on function public.assistant_access(uuid) to service_role;

create or replace function public.assistant_status()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'enabled', (x.access->>'money')::boolean or (x.access->>'plans')::boolean,
    'money', x.access->'money',
    'plans', x.access->'plans',
    'budgetReached', public.assistant_month_cost() >= l.monthly_budget_micros,
    'photosPerDay', coalesce(q.photos_per_day, l.photos_per_day),
    'messagesPerDay', coalesce(q.messages_per_day, l.messages_per_day),
    'photosUsed', coalesce(u.photos, 0),
    'messagesUsed', coalesce(u.messages, 0))
  from public.assistant_limits l
  cross join lateral (select public.assistant_access((select auth.uid())) as access) x
  left join public.assistant_quotas q on q.user_id = (select auth.uid())
  left join public.assistant_usage u
    on u.user_id = (select auth.uid())
    and u.usage_date = public.assistant_today((select auth.uid()));
$$;

-- Pemakaiannya tetap gabungan; yang bernama hanya orang yang jatahnya diatur admin sendiri.
create or replace function public.assistant_admin_summary()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_app_admin();
  return (
    select jsonb_build_object(
      'limits', jsonb_build_object(
        'enabled', l.enabled,
        'moneyAccess', l.money_access,
        'plansAccess', l.plans_access,
        'photosPerDay', l.photos_per_day,
        'messagesPerDay', l.messages_per_day,
        'monthlyBudgetMicros', l.monthly_budget_micros),
      'people', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', q.user_id, 'name', n.name,
          'photosPerDay', q.photos_per_day, 'messagesPerDay', q.messages_per_day)
          order by lower(n.name), q.user_id)
        from public.assistant_quotas q
        join auth.users au on au.id = q.user_id and au.deleted_at is null
        left join public.profiles p on p.id = q.user_id
        cross join lateral (
          select coalesce(nullif(btrim(p.display_name), ''), au.email, '') as name) n), '[]'::jsonb),
      'month', (
        select jsonb_build_object(
          'costMicros', coalesce(sum(u.cost_micros), 0),
          'photos', coalesce(sum(u.photos), 0),
          'messages', coalesce(sum(u.messages), 0),
          'users', count(distinct u.user_id) filter (where u.photos + u.messages > 0))
        from public.assistant_usage u
        where u.usage_date >= date_trunc('month', now() at time zone 'Asia/Jakarta')::date))
    from public.assistant_limits l);
end;
$$;

drop function public.assistant_set_limits(boolean, integer, integer, bigint);
create function public.assistant_set_limits(
  p_money text, p_plans text, p_photos integer, p_messages integer, p_budget_micros bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_app_admin();
  update public.assistant_limits set
    enabled = p_money <> 'off' or p_plans <> 'off',
    money_access = p_money,
    plans_access = p_plans,
    photos_per_day = p_photos,
    messages_per_day = p_messages,
    monthly_budget_micros = p_budget_micros,
    updated_by = (select auth.uid())
  where id;
end;
$$;
revoke all on function public.assistant_set_limits(text, text, integer, integer, bigint) from public, anon;
grant execute on function public.assistant_set_limits(text, text, integer, integer, bigint) to authenticated;
