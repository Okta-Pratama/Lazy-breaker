-- 02-database §7 skenario 5: step→step, once+rrule, hari alarm ke-8 ditolak
begin;
select plan(3);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.act_as('11111111-1111-1111-1111-111111111111');

insert into public.events (id, user_id, kind, title, start_date, start_time, rrule)
  values ('e0000000-0000-4000-8000-000000000001', '11111111-1111-1111-1111-111111111111',
          'routine', 'Kuliah', '2026-12-07', '08:00', 'FREQ=WEEKLY;BYDAY=MO');
insert into public.events (id, user_id, kind, title, start_date, anchor_event_id, anchor_offset_minutes)
  values ('e0000000-0000-4000-8000-000000000002', '11111111-1111-1111-1111-111111111111',
          'step', 'Mandi', '2026-12-07', 'e0000000-0000-4000-8000-000000000001', -60);

select throws_ok(
  $$ insert into public.events (user_id, kind, title, start_date, anchor_event_id, anchor_offset_minutes)
     values ('11111111-1111-1111-1111-111111111111', 'step', 'Salah', '2026-12-07',
             'e0000000-0000-4000-8000-000000000002', -10) $$,
  'P0001', 'EVENT_ANCHOR_IS_STEP', 'step tidak boleh ber-anchor ke step');

select throws_ok(
  $$ insert into public.events (user_id, kind, title, start_date, start_time, rrule)
     values ('11111111-1111-1111-1111-111111111111', 'once', 'Seminar', '2026-12-10', '13:00',
             'FREQ=DAILY') $$,
  '23514', null, 'event sekali tidak boleh punya rrule');

select throws_ok(
  $$ insert into public.wake_alarms (user_id, time_mode, alarm_time, repeat_days)
     values ('11111111-1111-1111-1111-111111111111', 'fixed', '05:00', '{8}') $$,
  '23514', null, 'hari ke-8 pada alarm ditolak');

select * from finish();
rollback;
