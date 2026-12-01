-- 02-database §7 skenario 13: event dengan check-in dihapus permanen → riwayat tetap, tidak bentrok index
begin;
select plan(3);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.act_as('11111111-1111-1111-1111-111111111111');

insert into public.events (id, user_id, kind, title, start_date, start_time) values
  ('e0000000-0000-4000-8000-0000000000a1', '11111111-1111-1111-1111-111111111111', 'once', 'Seminar A', '2026-12-10', '09:00'),
  ('e0000000-0000-4000-8000-0000000000a2', '11111111-1111-1111-1111-111111111111', 'once', 'Seminar B', '2026-12-10', '13:00');
insert into public.checkins (user_id, source, event_id, occurrence_date, status) values
  ('11111111-1111-1111-1111-111111111111', 'event', 'e0000000-0000-4000-8000-0000000000a1', '2026-12-10', 'done'),
  ('11111111-1111-1111-1111-111111111111', 'event', 'e0000000-0000-4000-8000-0000000000a2', '2026-12-10', 'late');
insert into public.checkins (user_id, source, prayer, occurrence_date, status)
  values ('11111111-1111-1111-1111-111111111111', 'prayer', 'subuh', '2026-12-10', 'done');

select throws_ok(
  $$ insert into public.checkins (user_id, source, prayer, occurrence_date, status)
     values ('11111111-1111-1111-1111-111111111111', 'prayer', 'subuh', '2026-12-10', 'late') $$,
  '23505', null, 'check-in sholat ganda ditolak');

select throws_ok(
  $$ insert into public.checkins (user_id, source, occurrence_date, status)
     values ('11111111-1111-1111-1111-111111111111', 'event', '2026-12-10', 'done') $$,
  '23514', 'CHECKIN_EVENT_REQUIRED', 'check-in event tanpa event ditolak');

reset role;
delete from public.events
  where id in ('e0000000-0000-4000-8000-0000000000a1', 'e0000000-0000-4000-8000-0000000000a2');

select is(
  (select count(*) from public.checkins
   where source = 'event' and event_id is null and user_id = '11111111-1111-1111-1111-111111111111'),
  2::bigint, 'dua check-in tetap tersimpan tanpa bentrok index');

select * from finish();
rollback;
