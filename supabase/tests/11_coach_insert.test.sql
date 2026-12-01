-- 02-database §7 skenario 11: pengguna tidak bisa insert coach_reports (hanya service role)
begin;
select plan(2);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');

-- Laporan dibuat "Edge Function" (superuser di sini).
insert into public.coach_reports (user_id, period_start, period_end, metrics, summary)
  values ('11111111-1111-1111-1111-111111111111', '2026-11-23', '2026-11-29', '{}', 'ringkasan');

select tests.act_as('11111111-1111-1111-1111-111111111111');

select throws_ok(
  $$ insert into public.coach_reports (user_id, period_start, period_end, metrics, summary)
     values ('11111111-1111-1111-1111-111111111111', '2026-11-30', '2026-12-06', '{}', 'buatan sendiri') $$,
  '42501', null, 'pengguna tidak bisa membuat laporan coach');

select is(tests.touch_rows_of('coach_reports', '11111111-1111-1111-1111-111111111111'), 1::bigint,
  'pengguna tetap bisa mengubah laporannya (status)');

select * from finish();
rollback;
