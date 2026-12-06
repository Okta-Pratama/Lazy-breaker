-- Fase 4: fondasi ruang (11-fitur-tim §7, About #72).
begin;
select plan(25);

select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'b@test.local');
select tests.create_user('33333333-3333-3333-3333-333333333333', 'c@test.local');

-- ---------- Pendaftaran ----------
select is(
  (select count(*) from public.spaces
    where user_id = '11111111-1111-1111-1111-111111111111' and kind = 'personal'),
  1::bigint, 'pendaftaran membuat satu Ruang Pribadi');
select is(
  (select role from public.space_members
    where user_id = '11111111-1111-1111-1111-111111111111'),
  'owner', 'pemilik menjadi owner Ruang Pribadi');
select is(
  (select count(*) from public.boards b
    where b.user_id = '11111111-1111-1111-1111-111111111111'
      and b.space_id = public.personal_space_id('11111111-1111-1111-1111-111111111111')),
  1::bigint, 'Papan Utama berada di Ruang Pribadi');
select is(
  (select count(*) from public.board_columns c
    join public.boards b on b.id = c.board_id
    where b.user_id = '11111111-1111-1111-1111-111111111111' and c.space_id = b.space_id),
  3::bigint, 'kolom Papan Utama di ruang yang sama dengan board');

-- ---------- Ruang Pribadi ----------
select throws_ok(
  $$ insert into public.space_members (space_id, user_id, role)
     values (public.personal_space_id('11111111-1111-1111-1111-111111111111'),
             '22222222-2222-2222-2222-222222222222', 'editor') $$,
  '42501', 'PERSONAL_SPACE_SINGLE_MEMBER', 'Ruang Pribadi menolak anggota kedua');

select tests.act_as('11111111-1111-1111-1111-111111111111');
select is(tests.count_visible('spaces'), 1::bigint, 'A hanya melihat ruangnya sendiri');
select throws_ok(
  $$ insert into public.spaces (user_id, kind, name)
     values ('11111111-1111-1111-1111-111111111111', 'personal', 'Pribadi Kedua') $$,
  '42501', null, 'Ruang Pribadi tidak bisa dibuat lewat API');
select throws_ok(
  $$ update public.spaces set deleted_at = now() where kind = 'personal' $$,
  '42501', 'PERSONAL_SPACE_UNDELETABLE', 'Ruang Pribadi tidak bisa dihapus');

-- ---------- Ruang tim (dipakai 5B; di sini memastikan RLS keanggotaan) ----------
select lives_ok(
  $$ insert into public.spaces (id, user_id, kind, name)
     values ('5ace0000-0000-4000-8000-000000000001', '11111111-1111-1111-1111-111111111111',
             'team', 'Tim Uji') $$,
  'A bisa membuat ruang tim');
select is(public.space_role('5ace0000-0000-4000-8000-000000000001'), 'owner',
  'pembuat ruang tim otomatis owner');
select lives_ok(
  $$ insert into public.space_members (space_id, user_id, role, consented_at) values
       ('5ace0000-0000-4000-8000-000000000001', '22222222-2222-2222-2222-222222222222', 'viewer', now()),
       ('5ace0000-0000-4000-8000-000000000001', '33333333-3333-3333-3333-333333333333', 'editor', now()) $$,
  'owner menambah viewer (B) dan editor (C)');
select lives_ok(
  $$ insert into public.boards (id, user_id, space_id, title)
     values ('b0a40000-0000-4000-8000-000000000001', '11111111-1111-1111-1111-111111111111',
             '5ace0000-0000-4000-8000-000000000001', 'Board Tim') $$,
  'owner membuat board tim');
-- Kolom tanpa space_id mengikuti ruang board-nya.
insert into public.board_columns (id, user_id, board_id, title)
  values ('c0140000-0000-4000-8000-000000000001', '11111111-1111-1111-1111-111111111111',
          'b0a40000-0000-4000-8000-000000000001', 'To Do');
select is(
  (select space_id from public.board_columns where id = 'c0140000-0000-4000-8000-000000000001'),
  '5ace0000-0000-4000-8000-000000000001'::uuid, 'space_id kolom terisi dari board');

-- Viewer B: melihat, tidak bisa mengubah, tidak bisa menambah anggota.
select tests.act_as('22222222-2222-2222-2222-222222222222');
select is(tests.count_visible_of('boards', '11111111-1111-1111-1111-111111111111'), 1::bigint,
  'viewer melihat board tim (bukan Papan Utama pribadi A)');
select is(tests.touch_rows_of('boards', '11111111-1111-1111-1111-111111111111'), 0::bigint,
  'viewer tidak bisa mengubah board tim');
select throws_ok(
  $$ insert into public.cards (user_id, space_id, board_id, column_id, title)
     values ('22222222-2222-2222-2222-222222222222', '5ace0000-0000-4000-8000-000000000001',
             'b0a40000-0000-4000-8000-000000000001', 'c0140000-0000-4000-8000-000000000001', 'X') $$,
  '42501', null, 'viewer tidak bisa membuat kartu');
select throws_ok(
  $$ insert into public.space_members (space_id, user_id, role)
     values ('5ace0000-0000-4000-8000-000000000001', '22222222-2222-2222-2222-222222222222', 'owner') $$,
  '42501', null, 'viewer tidak bisa menambah/menaikkan anggota');

-- Editor C: membuat kartu, tidak bisa memindahkan kartu ke ruang lain, tidak melihat sesi A.
select tests.act_as('33333333-3333-3333-3333-333333333333');
select lives_ok(
  $$ insert into public.cards (id, user_id, board_id, column_id, title)
     values ('ca4d0000-0000-4000-8000-000000000001', '33333333-3333-3333-3333-333333333333',
             'b0a40000-0000-4000-8000-000000000001', 'c0140000-0000-4000-8000-000000000001',
             'Kartu C') $$,
  'editor membuat kartu di board tim');
select throws_ok(
  $$ update public.cards set space_id = public.personal_space_id('33333333-3333-3333-3333-333333333333')
     where id = 'ca4d0000-0000-4000-8000-000000000001' $$,
  '42501', 'ROW_SPACE_IMMUTABLE', 'kartu tidak bisa dipindah ke ruang lain');
select throws_ok(
  $$ update public.cards set user_id = '11111111-1111-1111-1111-111111111111'
     where id = 'ca4d0000-0000-4000-8000-000000000001' $$,
  '42501', 'ROW_CREATOR_IMMUTABLE', 'pembuat kartu tidak bisa diganti');

-- Sesi: milik sendiri; owner/admin ruang boleh membaca sesi anggota, editor tidak.
select tests.act_as('11111111-1111-1111-1111-111111111111');
insert into public.activity_sessions (user_id, activity_type_id, card_id, started_at, ended_at)
  select '11111111-1111-1111-1111-111111111111', t.id, null, now() - interval '1 hour', now()
  from public.activity_types t
  where t.user_id = '11111111-1111-1111-1111-111111111111' and t.slug = 'ngoding';
select is(
  (select space_id from public.activity_sessions
    where user_id = '11111111-1111-1111-1111-111111111111'),
  public.personal_space_id('11111111-1111-1111-1111-111111111111'),
  'sesi tanpa kartu masuk Ruang Pribadi');

select tests.act_as('33333333-3333-3333-3333-333333333333');
insert into public.activity_sessions (user_id, activity_type_id, card_id, started_at, ended_at)
  select '33333333-3333-3333-3333-333333333333', t.id, 'ca4d0000-0000-4000-8000-000000000001',
         now() - interval '30 minutes', now()
  from public.activity_types t
  where t.user_id = '33333333-3333-3333-3333-333333333333' and t.slug = 'ngoding';
select is(
  (select space_id from public.activity_sessions
    where user_id = '33333333-3333-3333-3333-333333333333'),
  '5ace0000-0000-4000-8000-000000000001'::uuid, 'sesi dari kartu tim masuk ruang tim');
select is(tests.count_visible_of('activity_sessions', '11111111-1111-1111-1111-111111111111'),
  0::bigint, 'editor tidak melihat sesi anggota lain');

select tests.act_as('11111111-1111-1111-1111-111111111111');
select is(tests.count_visible_of('activity_sessions', '33333333-3333-3333-3333-333333333333'),
  1::bigint, 'owner melihat sesi anggota di ruang tim');

-- Non-anggota tidak melihat apa pun dari ruang tim.
select tests.create_user('44444444-4444-4444-4444-444444444444', 'd@test.local');
select tests.act_as('44444444-4444-4444-4444-444444444444');
select is(
  (select count(*) from public.boards where space_id = '5ace0000-0000-4000-8000-000000000001'),
  0::bigint, 'non-anggota tidak melihat board ruang tim');

select * from finish();
rollback;
