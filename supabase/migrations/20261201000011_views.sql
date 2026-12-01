-- Lazy Breaker · View ringkasan
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 11. View ringkasan (security_invoker → RLS tabel dasar berlaku) ----------
create view public.v_daily_productivity
with (security_invoker = true) as
select
  s.user_id,
  ((s.started_at at time zone p.timezone) - p.day_start_time::interval)::date as day,
  s.activity_type_id,
  sum(coalesce(s.active_seconds,
               greatest(0, extract(epoch from (s.ended_at - s.started_at))::int - s.paused_seconds)))::int as seconds,
  count(*)::int as sessions
from public.activity_sessions s
join public.profiles p on p.id = s.user_id
where s.deleted_at is null
  and s.ended_at is not null
group by 1, 2, 3;

create view public.v_daily_quota
with (security_invoker = true) as
with granted as (
  select user_id, ledger_date as day, sum(delta_minutes)::int as granted_minutes
  from public.quota_ledger
  where deleted_at is null
  group by 1, 2
),
used as (
  select user_id, usage_date as day, (sum(foreground_seconds) / 60)::int as used_minutes
  from public.app_usage_daily
  where is_limited
  group by 1, 2
)
select
  coalesce(g.user_id, u.user_id) as user_id,
  coalesce(g.day, u.day)         as day,
  coalesce(g.granted_minutes, 0) as granted_minutes,
  coalesce(u.used_minutes, 0)    as used_minutes,
  greatest(0, coalesce(g.granted_minutes, 0) - coalesce(u.used_minutes, 0)) as remaining_minutes
from granted g
full join used u on u.user_id = g.user_id and u.day = g.day;

