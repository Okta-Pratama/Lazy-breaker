-- 02-database §7 skenario 12: event tertaut alarm dihapus permanen → alarm tetap ada, nonaktif
begin;
select plan(2);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');

insert into public.events (id, user_id, kind, title, start_date, start_time, duration_minutes, rrule)
  values ('e0000000-0000-4000-8000-000000000009', '11111111-1111-1111-1111-111111111111',
          'sleep', 'Tidur', '2026-12-01', '22:30', 420, 'FREQ=DAILY');
insert into public.wake_alarms (id, user_id, time_mode, linked_event_id, linked_anchor)
  values ('a1a1a1a1-0000-4000-8000-000000000001', '11111111-1111-1111-1111-111111111111',
          'linked_event', 'e0000000-0000-4000-8000-000000000009', 'end');

-- Hapus permanen dilakukan job pembersihan (superuser), bukan pengguna.
select lives_ok(
  $$ delete from public.events where id = 'e0000000-0000-4000-8000-000000000009' $$,
  'menghapus event yang tertaut alarm tidak error');

select results_eq(
  $$ select linked_event_id is null, is_enabled from public.wake_alarms
     where id = 'a1a1a1a1-0000-4000-8000-000000000001' $$,
  $$ values (true, false) $$,
  'alarm tetap ada, tautan kosong, dan dinonaktifkan');

select * from finish();
rollback;
