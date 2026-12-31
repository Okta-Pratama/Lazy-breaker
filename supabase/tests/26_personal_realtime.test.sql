-- Realtime Ruang Pribadi (About #153): tabel pribadi ada di publication, log & devices tidak.
begin;
select plan(3);

select set_eq(
  $$ select tablename::text from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' $$,
  array[
    -- Ruang tim (Fase 5C)
    'boards', 'board_columns', 'cards', 'card_comments', 'card_attachments', 'space_projects', 'space_money', 'activity_sessions', 'space_activity',
    'space_members', 'space_meetings', 'space_meeting_replies', 'notebooks', 'notebook_pages',
    -- Ruang Pribadi
    'events', 'event_exceptions', 'checkins', 'activity_types', 'goals', 'books',
    'reading_progress', 'book_annotations', 'whiteboards', 'whiteboard_frames', 'design_components', 'finance_goals', 'finance_pockets',
    'finance_incomes', 'finance_expenses', 'finance_transfers', 'user_settings', 'wake_alarms',
    'quota_ledger', 'coach_reports', 'profiles'
  ], 'publication Realtime berisi tabel tim + pribadi');

select ok(not exists (
  select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'devices'),
  'devices tidak dipantau (diperbarui tiap sync, bisa membuat loop)');

select ok(not exists (
  select 1 from pg_publication_tables where pubname = 'supabase_realtime'
    and tablename in ('app_usage_daily', 'guard_events', 'wake_logs')),
  'log yang sering ditulis tidak dipantau');

select * from finish();
rollback;
