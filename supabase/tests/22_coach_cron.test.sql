-- Fase 9: AI Coach (04 §7): kolom wins/patterns dan cron per jam ke Edge Function.
begin;
select plan(9);
select tests.create_user('c9999999-9999-4999-8999-99999999c0a1', 'coach@test.local');

-- Laporan dari Edge Function (service role/superuser di sini) tanpa wins/patterns: default [].
insert into public.coach_reports (id, user_id, period_start, period_end, metrics, summary)
  values ('c0c00000-0000-4000-8000-000000000001', 'c9999999-9999-4999-8999-99999999c0a1',
          '2026-12-07', '2026-12-13', '{}', '');
select is(
  (select wins || patterns from public.coach_reports where id = 'c0c00000-0000-4000-8000-000000000001'),
  '[]'::jsonb, 'wins & patterns default array kosong');
select throws_ok(
  $$ update public.coach_reports set wins = '{"bukan":"array"}' where id = 'c0c00000-0000-4000-8000-000000000001' $$,
  '23514', null, 'wins harus array');
select throws_ok(
  $$ insert into public.coach_reports (user_id, period_start, period_end, metrics, summary)
     values ('c9999999-9999-4999-8999-99999999c0a1', '2026-12-07', '2026-12-13', '{}', 'ganda') $$,
  '23505', null, 'maksimal satu laporan per minggu');

select is((select schedule from cron.job where jobname = 'coach-weekly'), '5 * * * *',
  'cron coach-weekly terjadwal tiap jam');
select is((select command from cron.job where jobname = 'coach-weekly'),
  'select public.coach_weekly_tick()', 'cron memanggil coach_weekly_tick');
select is(public.coach_weekly_tick(), null::bigint, 'tanpa rahasia Vault: tidak memanggil apa pun');

select vault.create_secret('http://127.0.0.1:9/functions/v1/coach-weekly', 'coach_function_url');
select vault.create_secret('rahasia-uji', 'coach_cron_secret');
select isnt(public.coach_weekly_tick(), null::bigint, 'dengan rahasia Vault: permintaan pg_net diantrekan');
select is(
  (select headers ->> 'x-cron-secret' from net.http_request_queue order by id desc limit 1),
  'rahasia-uji', 'rahasia cron dikirim sebagai header');

select tests.act_as('c9999999-9999-4999-8999-99999999c0a1');
select throws_ok($$ select public.coach_weekly_tick() $$, '42501', null,
  'pengguna tidak bisa memicu cron Coach');

select * from finish();
rollback;
