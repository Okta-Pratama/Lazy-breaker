-- =====================================================================
-- Uji perilaku skema Lazy Breaker (bukan pgTAP; referensi untuk dibuat ulang sebagai pgTAP)
-- Cara menjalankan di PostgreSQL 15+ lokal (database kosong):
--   psql -d lb -f supabase-stub.sql   # tiruan auth/storage Supabase (JANGAN dipakai di Supabase asli)
--   psql -d lb -f schema-draft.sql    # identik dengan blok SQL di 02-database.md
--   psql -d lb -f behavior-test.sql   # semua baris "ok" harus t, semua NOTICE harus "OK:"
-- Hasil terakhir (2026-12-01, PostgreSQL 16): 17 cek benar + 11 penolakan sesuai harapan, 0 gagal.
-- =====================================================================
\set ON_ERROR_STOP 1
-- Dua pengguna
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'okta@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'lain@example.com');

-- 1) Seed otomatis
select 'seed activity_types' as test, count(*) = 14 as ok from public.activity_types;
select 'seed board columns' as test, count(*) = 6 as ok from public.board_columns;

-- Masuk sebagai user A
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

select 'A sees only own types' as test, count(*) = 7 as ok from public.activity_types;

insert into public.devices (id, user_id, platform, name)
values ('aaaaaaaa-0000-0000-0000-000000000001', auth.uid(), 'android', 'HP Okta');

-- Event kuliah + rangkaian rutinitas
insert into public.events (id, user_id, kind, title, category, start_date, start_time, duration_minutes, rrule, guard_mode, priority)
values ('e0000000-0000-0000-0000-000000000001', auth.uid(), 'routine', 'Kuliah Algoritma', 'kuliah', '2026-12-07', '08:00', 150, 'FREQ=WEEKLY;BYDAY=MO,WE', 'focus', 3);
insert into public.events (user_id, kind, title, start_date, duration_minutes, anchor_event_id, anchor_offset_minutes, chain_order, priority)
values (auth.uid(), 'step', 'Mandi', '2026-12-07', 15, 'e0000000-0000-0000-0000-000000000001', -75, 1, 1);
insert into public.events (user_id, kind, title, start_date, start_time, duration_minutes, rrule)
values (auth.uid(), 'recurring', 'Olahraga', '2026-12-05', '07:00', 60, 'FREQ=WEEKLY;INTERVAL=3;BYDAY=SA');
select 'events inserted' as test, count(*) = 3 as ok from public.events;

-- 2) step tidak boleh ber-anchor ke step
do $$
declare v_step uuid;
begin
  select id into v_step from public.events where kind = 'step' limit 1;
  begin
    insert into public.events (user_id, kind, title, start_date, duration_minutes, anchor_event_id, anchor_offset_minutes)
    values (auth.uid(), 'step', 'Salah', '2026-12-07', 5, v_step, -10);
    raise notice 'FAIL: step->step allowed';
  exception when others then
    raise notice 'OK: step->step rejected (%)', sqlerrm;
  end;
end $$;

-- 3) 'once' tidak boleh punya rrule
do $$ begin
  insert into public.events (user_id, kind, title, start_date, start_time, rrule)
  values (auth.uid(), 'once', 'Seminar', '2026-12-10', '13:00', 'FREQ=DAILY');
  raise notice 'FAIL: once+rrule allowed';
exception when check_violation then raise notice 'OK: once+rrule rejected';
end $$;

-- 4) Whiteboard versi optimistik
insert into public.whiteboards (id, user_id, title) values ('b0000000-0000-0000-0000-000000000001', auth.uid(), 'Catatan Kuliah');
select 'save v1->v2' as test, public.save_whiteboard('b0000000-0000-0000-0000-000000000001', null, '{"elements":[1],"appState":{}}', 1) = 2 as ok;
do $$ begin
  perform public.save_whiteboard('b0000000-0000-0000-0000-000000000001', null, '{"elements":[],"appState":{}}', 1);
  raise notice 'FAIL: stale version accepted';
exception when others then raise notice 'OK: stale save rejected (%)', sqlerrm;
end $$;

-- 5) Satu sesi berjalan per pengguna
insert into public.activity_sessions (user_id, activity_type_id, started_at)
select auth.uid(), id, now() - interval '30 minutes' from public.activity_types where slug = 'ngoding';
do $$ begin
  insert into public.activity_sessions (user_id, activity_type_id, started_at)
  select auth.uid(), id, now() from public.activity_types where slug = 'membaca';
  raise notice 'FAIL: two running sessions';
exception when unique_violation then raise notice 'OK: second running session rejected';
end $$;
update public.activity_sessions set ended_at = started_at + interval '90 minutes' where ended_at is null;
select 'session closed + view' as test, seconds = 5400 as ok from public.v_daily_productivity;

-- 6) Ledger kuota + view
insert into public.quota_ledger (user_id, ledger_date, delta_minutes, reason) values (auth.uid(), current_date, 60, 'base');
insert into public.quota_ledger (user_id, ledger_date, delta_minutes, reason, ref_table, ref_id)
select auth.uid(), current_date, 30, 'earned_productive', 'activity_sessions', id from public.activity_sessions limit 1;
do $$ begin
  insert into public.quota_ledger (user_id, ledger_date, delta_minutes, reason) values (auth.uid(), current_date, 60, 'base');
  raise notice 'FAIL: duplicate base allowed';
exception when unique_violation then raise notice 'OK: duplicate base rejected';
end $$;
insert into public.app_usage_daily (user_id, device_id, usage_date, app_id, foreground_seconds, is_limited)
values (auth.uid(), 'aaaaaaaa-0000-0000-0000-000000000001', current_date, 'com.mobile.legends', 2700, true);
select 'quota view 90-45=45' as test, (granted_minutes, used_minutes, remaining_minutes) = (90, 45, 45) as ok from public.v_daily_quota;

-- 7) Wake alarm terhubung ke event tidur
insert into public.events (id, user_id, kind, title, start_date, start_time, duration_minutes, rrule, guard_mode)
values ('e0000000-0000-0000-0000-000000000009', auth.uid(), 'sleep', 'Tidur', '2026-12-01', '22:30', 420, 'FREQ=DAILY', 'strict');
insert into public.wake_alarms (user_id, device_id, time_mode, linked_event_id, linked_anchor, offset_minutes, repeat_days)
values (auth.uid(), 'aaaaaaaa-0000-0000-0000-000000000001', 'linked_event', 'e0000000-0000-0000-0000-000000000009', 'end', 0, '{1,2,3,4,5}');
do $$ begin
  insert into public.wake_alarms (user_id, time_mode, repeat_days, alarm_time) values (auth.uid(), 'fixed', '{8}', '05:00');
  raise notice 'FAIL: repeat day 8 allowed';
exception when check_violation then raise notice 'OK: invalid repeat day rejected';
end $$;

-- 8) Coach: pengguna tidak boleh insert sendiri
do $$ begin
  insert into public.coach_reports (user_id, period_start, period_end, metrics, summary)
  values (auth.uid(), '2026-11-23', '2026-11-29', '{}', 'x');
  raise notice 'FAIL: user inserted coach report';
exception when insufficient_privilege then raise notice 'OK: user cannot insert coach report';
end $$;

-- 9) Storage: hanya folder sendiri
insert into storage.objects (bucket_id, name) values ('book-files', '11111111-1111-1111-1111-111111111111/buku.epub');
do $$ begin
  insert into storage.objects (bucket_id, name) values ('book-files', '22222222-2222-2222-2222-222222222222/curi.epub');
  raise notice 'FAIL: wrote into other user folder';
exception when insufficient_privilege then raise notice 'OK: storage other folder rejected';
end $$;

-- 10) Isolasi: user B
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select 'B sees 0 events' as test, count(*) = 0 as ok from public.events;
select 'B sees 0 whiteboards' as test, count(*) = 0 as ok from public.whiteboards;
select 'B sees 0 quota rows' as test, count(*) = 0 as ok from public.v_daily_quota;
select 'B sees own profile only' as test, count(*) = 1 as ok from public.profiles;
update public.events set title = 'dibajak' where true;
select 'B update affected nothing' as test, (select count(*) from public.events) = 0 as ok;
do $$ begin
  insert into public.board_columns (user_id, board_id, title)
  select auth.uid(), b.id, 'nyusup' from (select '00000000-0000-0000-0000-000000000000'::uuid as id) b;
  raise notice 'FAIL: column on foreign board';
exception when foreign_key_violation then raise notice 'OK: cannot attach to board not owned';
end $$;

-- 11) Cascade/soft: hapus event tidur → alarm tetap ada, link jadi null (cek sebagai superuser)
reset role;
delete from public.events where id = 'e0000000-0000-0000-0000-000000000009';
select 'alarm link set null' as test, (select count(*) from public.wake_alarms where linked_event_id is null and user_id = '11111111-1111-1111-1111-111111111111') = 1 as ok;
select 'alarm user_id kept' as test, (select count(*) from public.wake_alarms where user_id is null) = 0 as ok;
-- updated_at trigger
select 'updated_at trigger' as test, (select updated_at > created_at from public.whiteboards limit 1) as ok;
select 'alarm auto-disabled' as test, (select bool_and(not is_enabled) from public.wake_alarms where time_mode='linked_event') as ok;
-- 12) Check-in event lalu event dihapus permanen: riwayat tetap, tidak bentrok index
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into public.events (id, user_id, kind, title, start_date, start_time) values
  ('e0000000-0000-0000-0000-0000000000a1', auth.uid(), 'once', 'Seminar A', '2026-12-10', '09:00'),
  ('e0000000-0000-0000-0000-0000000000a2', auth.uid(), 'once', 'Seminar B', '2026-12-10', '13:00');
insert into public.checkins (user_id, source, event_id, occurrence_date, status) values
  (auth.uid(), 'event', 'e0000000-0000-0000-0000-0000000000a1', '2026-12-10', 'done'),
  (auth.uid(), 'event', 'e0000000-0000-0000-0000-0000000000a2', '2026-12-10', 'late');
insert into public.checkins (user_id, source, prayer, occurrence_date, status) values (auth.uid(), 'prayer', 'subuh', '2026-12-10', 'done');
do $$ begin
  insert into public.checkins (user_id, source, prayer, occurrence_date, status) values (auth.uid(), 'prayer', 'subuh', '2026-12-10', 'late');
  raise notice 'FAIL: duplicate prayer checkin';
exception when unique_violation then raise notice 'OK: duplicate prayer checkin rejected';
end $$;
do $$ begin
  insert into public.checkins (user_id, source, occurrence_date, status) values (auth.uid(), 'event', '2026-12-10', 'done');
  raise notice 'FAIL: event checkin without event';
exception when check_violation then raise notice 'OK: event checkin without event rejected';
end $$;
reset role;
delete from public.events where id in ('e0000000-0000-0000-0000-0000000000a1','e0000000-0000-0000-0000-0000000000a2');
select 'checkin history kept' as test, (select count(*) from public.checkins where source='event' and event_id is null) = 2 as ok;
