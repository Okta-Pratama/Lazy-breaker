-- 02-database §7 skenario 9: v_daily_productivity & v_daily_quota sesuai data mentah, hanya milik sendiri
begin;
select plan(4);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'b@test.local');
select tests.act_as('11111111-1111-1111-1111-111111111111');

-- 10:00–11:30 WIB (zona profil default Asia/Jakarta, awal hari 04:00) → hari lokal 2026-12-01.
insert into public.devices (id, user_id, platform, name)
  values ('dddddddd-0000-4000-8000-000000000001', '11111111-1111-1111-1111-111111111111', 'android', 'HP');
insert into public.activity_sessions (user_id, activity_type_id, started_at, ended_at)
  select user_id, id, '2026-12-01 03:00:00+00', '2026-12-01 04:30:00+00'
  from public.activity_types where slug = 'ngoding';
insert into public.quota_ledger (user_id, ledger_date, delta_minutes, reason) values
  ('11111111-1111-1111-1111-111111111111', '2026-12-01', 60, 'base'),
  ('11111111-1111-1111-1111-111111111111', '2026-12-01', 30, 'earned_productive');
insert into public.app_usage_daily (user_id, device_id, usage_date, app_id, foreground_seconds, is_limited)
  values ('11111111-1111-1111-1111-111111111111', 'dddddddd-0000-4000-8000-000000000001',
          '2026-12-01', 'com.game', 2700, true);

select results_eq(
  $$ select day, seconds from public.v_daily_productivity $$,
  $$ values ('2026-12-01'::date, 5400) $$,
  'produktif: 90 menit = 5400 detik di hari lokal yang benar');

select results_eq(
  $$ select granted_minutes, used_minutes, remaining_minutes from public.v_daily_quota $$,
  $$ values (90, 45, 45) $$,
  'kuota: 90 diberikan − 45 dipakai = 45 tersisa');

select tests.act_as('22222222-2222-2222-2222-222222222222');
select is(tests.count_visible('v_daily_productivity'), 0::bigint, 'B tidak melihat produktivitas A');
select is(tests.count_visible('v_daily_quota'), 0::bigint, 'B tidak melihat kuota A');

select * from finish();
rollback;
