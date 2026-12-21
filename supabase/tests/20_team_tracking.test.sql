-- Fase 5C: tracking tim (11-fitur-tim §5, §7.3).
begin;
select plan(21);

-- A owner · B editor · C viewer · D admin · E bukan anggota.
select tests.create_user('a1111111-1111-4111-8111-111111111111', 'a@test.local');
select tests.create_user('b2222222-2222-4222-8222-222222222222', 'b@test.local');
select tests.create_user('c3333333-3333-4333-8333-333333333333', 'c@test.local');
select tests.create_user('d4444444-4444-4444-8444-444444444444', 'd@test.local');
select tests.create_user('e5555555-5555-4555-8555-555555555555', 'e@test.local');

select tests.act_as('a1111111-1111-4111-8111-111111111111');
insert into public.spaces (id, user_id, kind, name)
  values ('5c5c0000-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111', 'team', 'Tim 5C');
select tests.add_member('5c5c0000-0000-4000-8000-000000000001', 'b2222222-2222-4222-8222-222222222222', 'editor');
select tests.add_member('5c5c0000-0000-4000-8000-000000000001', 'c3333333-3333-4333-8333-333333333333', 'viewer');
select tests.add_member('5c5c0000-0000-4000-8000-000000000001', 'd4444444-4444-4444-8444-444444444444', 'admin');
insert into public.boards (id, user_id, space_id, title)
  values ('b5c50000-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111',
          '5c5c0000-0000-4000-8000-000000000001', 'Board 5C');
insert into public.board_columns (id, user_id, board_id, title, position)
  values ('c5c50000-0000-4000-8000-0000000000c1', 'a1111111-1111-4111-8111-111111111111',
          'b5c50000-0000-4000-8000-000000000001', 'To Do', 1);
insert into public.cards (id, user_id, board_id, column_id, title)
  values ('ca5c0000-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111',
          'b5c50000-0000-4000-8000-000000000001', 'c5c50000-0000-4000-8000-0000000000c1', 'Desain');

-- ---------- Sesi ruang tim wajib kartu ----------
select tests.act_as('b2222222-2222-4222-8222-222222222222');
select throws_ok(
  $$ insert into public.activity_sessions (user_id, space_id, activity_type_id, started_at)
     select 'b2222222-2222-4222-8222-222222222222', '5c5c0000-0000-4000-8000-000000000001', id, now()
     from public.activity_types where user_id = 'b2222222-2222-4222-8222-222222222222' limit 1 $$,
  '23514', 'TEAM_SESSION_CARD_REQUIRED', 'sesi ruang tim tanpa kartu ditolak');
select lives_ok(
  $$ insert into public.activity_sessions (user_id, activity_type_id, started_at, ended_at)
     select 'b2222222-2222-4222-8222-222222222222', id, now() - interval '2 hours', now() - interval '1 hour'
     from public.activity_types where user_id = 'b2222222-2222-4222-8222-222222222222' limit 1 $$,
  'sesi Ruang Pribadi tanpa kartu tetap boleh');
select lives_ok(
  $$ insert into public.activity_sessions (id, user_id, card_id, activity_type_id, started_at)
     select '5e550000-0000-4000-8000-000000000001', 'b2222222-2222-4222-8222-222222222222',
            'ca5c0000-0000-4000-8000-000000000001', id, now() - interval '30 minutes'
     from public.activity_types where user_id = 'b2222222-2222-4222-8222-222222222222' limit 1 $$,
  'B (editor) menyalakan timer pada kartu ruang tim');
select is(
  (select space_id from public.activity_sessions where id = '5e550000-0000-4000-8000-000000000001'),
  '5c5c0000-0000-4000-8000-000000000001'::uuid, 'space_id sesi mengikuti kartu');
select throws_ok(
  $$ update public.activity_sessions set card_id = null where id = '5e550000-0000-4000-8000-000000000001' $$,
  '23514', 'TEAM_SESSION_CARD_REQUIRED', 'kartu sesi tim tidak bisa dikosongkan');

-- ---------- Riwayat sesi & idle ----------
update public.activity_sessions set idle_seconds = 300, idle_kept_seconds = 0
  where id = '5e550000-0000-4000-8000-000000000001';
update public.activity_sessions set idle_seconds = 420, idle_kept_seconds = 120
  where id = '5e550000-0000-4000-8000-000000000001';
update public.activity_sessions set ended_at = now(), active_seconds = 1500
  where id = '5e550000-0000-4000-8000-000000000001';
select is(
  (select array_agg(kind order by created_at, kind) from public.space_activity
    where space_id = '5c5c0000-0000-4000-8000-000000000001' and ref_table = 'cards'
      and (kind like 'session%' or kind like 'idle%')),
  array['idle_discarded', 'idle_kept', 'session_finished', 'session_started'],
  'riwayat: sesi dimulai, idle dibuang, idle dihitung, sesi selesai');
select is(
  (select (payload ->> 'kept_seconds')::int from public.space_activity where kind = 'idle_kept'),
  120, 'idle dihitung mencatat selisihnya');
select is(
  (select (payload ->> 'active_seconds')::int from public.space_activity where kind = 'session_finished'),
  1500, 'sesi selesai mencatat waktu aktif');
select is(
  (select count(*) from public.space_activity
    where space_id = public.personal_space_id('b2222222-2222-4222-8222-222222222222')),
  0::bigint, 'sesi Ruang Pribadi tidak pernah masuk riwayat');

-- ---------- Siapa melihat sesi siapa ----------
select tests.act_as('a1111111-1111-4111-8111-111111111111');
select lives_ok(
  $$ insert into public.activity_sessions (user_id, card_id, activity_type_id, started_at, ended_at)
     select 'a1111111-1111-4111-8111-111111111111', 'ca5c0000-0000-4000-8000-000000000001', id,
            now() - interval '3 hours', now() - interval '2 hours'
     from public.activity_types where user_id = 'a1111111-1111-4111-8111-111111111111' limit 1 $$,
  'A (owner) mencatat sesi di kartu tim');
select is(
  tests.count_visible_of('activity_sessions', 'b2222222-2222-4222-8222-222222222222'),
  1::bigint, 'owner melihat sesi tim B, bukan sesi Ruang Pribadi B');

select tests.act_as('d4444444-4444-4444-8444-444444444444');
select is(
  tests.count_visible_of('activity_sessions', 'b2222222-2222-4222-8222-222222222222'),
  1::bigint, 'admin melihat sesi tim B');

select tests.act_as('b2222222-2222-4222-8222-222222222222');
select is(
  tests.count_visible_of('activity_sessions', 'a1111111-1111-4111-8111-111111111111'),
  0::bigint, 'editor tidak melihat sesi anggota lain');

select tests.act_as('c3333333-3333-4333-8333-333333333333');
select throws_ok(
  $$ insert into public.activity_sessions (user_id, card_id, activity_type_id, started_at)
     select 'c3333333-3333-4333-8333-333333333333', 'ca5c0000-0000-4000-8000-000000000001', id, now()
     from public.activity_types where user_id = 'c3333333-3333-4333-8333-333333333333' limit 1 $$,
  '42501', null, 'viewer tidak bisa menyalakan timer ruang tim');

select tests.act_as('e5555555-5555-4555-8555-555555555555');
select is(tests.count_visible_of('activity_sessions', 'b2222222-2222-4222-8222-222222222222'),
  0::bigint, 'bukan anggota tidak melihat sesi apa pun');

-- ---------- Batas idle ----------
select tests.act_as('a1111111-1111-4111-8111-111111111111');
select throws_ok(
  $$ update public.spaces set settings = '{"idleMinutes": 45}'
     where id = '5c5c0000-0000-4000-8000-000000000001' $$,
  '22023', 'SPACE_IDLE_MINUTES_INVALID', 'batas idle di luar 1–30 ditolak');
select lives_ok(
  $$ update public.spaces set settings = '{"idleMinutes": 10}'
     where id = '5c5c0000-0000-4000-8000-000000000001' $$,
  'batas idle 10 menit diterima');

-- ---------- Realtime ----------
-- Sejak About #153 publication juga berisi tabel pribadi (daftar lengkap dicek 26_personal_realtime).
select ok(
  (select array_agg(tablename::text) from pg_publication_tables
    where pubname = 'supabase_realtime')
  @> array['activity_sessions', 'board_columns', 'boards', 'card_comments', 'cards',
           'space_activity', 'space_members'],
  'tabel ruang tim terdaftar di publication Realtime');

-- ---------- Kanal Presence privat ----------
select tests.act_as('c3333333-3333-4333-8333-333333333333');
select ok(public.is_space_topic_member('space:5c5c0000-0000-4000-8000-000000000001'),
  'anggota (viewer) boleh bergabung ke kanal status ruang');
select tests.act_as('e5555555-5555-4555-8555-555555555555');
select ok(not public.is_space_topic_member('space:5c5c0000-0000-4000-8000-000000000001'),
  'bukan anggota ditolak dari kanal status ruang');
select ok(not public.is_space_topic_member('space:bukan-uuid'), 'topik rusak ditolak tanpa error');

select * from finish();
rollback;
