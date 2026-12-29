-- 02-database §7 skenario 2: pengguna B tidak bisa membaca atau mengubah data A di SEMUA tabel
begin;
select plan(64);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'b@test.local');
select tests.seed_all('11111111-1111-1111-1111-111111111111');

select tests.act_as('22222222-2222-2222-2222-222222222222');

-- B punya data awalnya sendiri (profil, board, ...); yang diuji: baris MILIK A tidak terlihat.
select is(tests.count_visible_of(t, '11111111-1111-1111-1111-111111111111'), 0::bigint,
  t || ': data A tidak terlihat oleh B')
  from unnest(array[
    'profiles', 'user_settings', 'devices', 'events', 'event_exceptions', 'checkins',
    'activity_types', 'goals', 'books', 'reading_progress', 'book_annotations', 'whiteboards',
    'whiteboard_files', 'whiteboard_frames', 'space_meetings', 'space_meeting_replies', 'notebooks', 'notebook_pages', 'boards', 'board_columns', 'cards', 'card_attachments', 'space_projects', 'space_money', 'activity_sessions', 'guard_apps',
    'app_usage_daily', 'quota_ledger', 'guard_events', 'wake_alarms', 'wake_logs',
    'coach_reports']) t;

select is(tests.touch_rows_of(t, '11111111-1111-1111-1111-111111111111'), 0::bigint,
  t || ': B tidak bisa mengubah data A')
  from unnest(array[
    'profiles', 'user_settings', 'devices', 'events', 'event_exceptions', 'checkins',
    'activity_types', 'goals', 'books', 'reading_progress', 'book_annotations', 'whiteboards',
    'whiteboard_files', 'whiteboard_frames', 'space_meetings', 'space_meeting_replies', 'notebooks', 'notebook_pages', 'boards', 'board_columns', 'cards', 'card_attachments', 'space_projects', 'space_money', 'activity_sessions', 'guard_apps',
    'app_usage_daily', 'quota_ledger', 'guard_events', 'wake_alarms', 'wake_logs',
    'coach_reports']) t;

select * from finish();
rollback;
