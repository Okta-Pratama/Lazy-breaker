-- Fase 5B: ruang tim, undangan, peran, komentar, riwayat (11-fitur-tim §3–§4, §7.3, About #94).
begin;
select plan(52);

-- A owner · B editor (tautan) · C viewer (email) · D bukan anggota · E admin.
select tests.create_user('a1111111-1111-4111-8111-111111111111', 'a@test.local');
select tests.create_user('b2222222-2222-4222-8222-222222222222', 'b@test.local');
select tests.create_user('c3333333-3333-4333-8333-333333333333', 'c@test.local');
select tests.create_user('d4444444-4444-4444-8444-444444444444', 'd@test.local');
select tests.create_user('e5555555-5555-4555-8555-555555555555', 'e@test.local');

select tests.act_as('a1111111-1111-4111-8111-111111111111');
insert into public.spaces (id, user_id, kind, name)
  values ('5a5a0000-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111', 'team', 'Tim 5B');

-- Sync aplikasi membuat ruang lewat upsert + RETURNING: baris baru harus terlihat pembuatnya
-- sebelum trigger menambahkan baris owner.
select lives_ok(
  $$ insert into public.spaces (id, user_id, kind, name)
     values ('5a5a0000-0000-4000-8000-0000000000ff', 'a1111111-1111-4111-8111-111111111111', 'team', 'Tim Upsert')
     on conflict (id) do update set name = excluded.name returning id $$,
  'membuat ruang tim lewat upsert + returning diizinkan RLS');

-- ---------- Undangan tautan ----------
select throws_ok(
  $$ select * from public.create_space_invite(
       public.personal_space_id('a1111111-1111-4111-8111-111111111111'), 'editor') $$,
  '42501', 'SPACE_NOT_TEAM', 'Ruang Pribadi tidak bisa mengundang');
select throws_ok(
  $$ select * from public.create_space_invite('5a5a0000-0000-4000-8000-000000000001', 'owner') $$,
  '22023', 'SPACE_INVITE_ROLE_INVALID', 'undangan tidak bisa berperan owner');
select set_config('test.link', (select token from public.create_space_invite(
  '5a5a0000-0000-4000-8000-000000000001', 'editor')), true);
select is(length(current_setting('test.link')), 48, 'token acak 24 byte (hex) dikembalikan');
select is(
  (select count(*) from public.space_invites
    where token_hash = current_setting('test.link') or token_hash like '%' || current_setting('test.link') || '%'),
  0::bigint, 'token mentah tidak tersimpan');
select is(
  (select token_hash from public.space_invites limit 1),
  public.hash_invite_token(current_setting('test.link')), 'yang tersimpan hash SHA-256');
select throws_ok(
  $$ insert into public.space_members (space_id, user_id, role)
     values ('5a5a0000-0000-4000-8000-000000000001', 'd4444444-4444-4444-8444-444444444444', 'editor') $$,
  '42501', null, 'owner tidak bisa menambah anggota tanpa undangan (persetujuan)');
select throws_ok(
  $$ update public.space_invites set role = 'admin' $$,
  '42501', 'SPACE_INVITE_IMMUTABLE', 'peran undangan tidak bisa diubah setelah dibuat');

select tests.act_as('b2222222-2222-4222-8222-222222222222');
select is(
  (select status from public.preview_space_invite(current_setting('test.link'))),
  'valid', 'calon anggota melihat ringkasan undangan');
select is(
  (select space_name from public.preview_space_invite(current_setting('test.link'))),
  'Tim 5B', 'ringkasan memuat nama ruang');
select is(tests.count_visible('space_invites'), 0::bigint, 'calon anggota tidak membaca tabel undangan');
select is(public.accept_space_invite(current_setting('test.link')),
  '5a5a0000-0000-4000-8000-000000000001'::uuid, 'B menerima undangan');
select is(public.space_role('5a5a0000-0000-4000-8000-000000000001'), 'editor', 'B menjadi editor');
select isnt(
  (select consented_at from public.space_members
    where user_id = 'b2222222-2222-4222-8222-222222222222'
      and space_id = '5a5a0000-0000-4000-8000-000000000001'),
  null, 'persetujuan B tercatat');
select lives_ok($$ select public.accept_space_invite(current_setting('test.link')) $$,
  'menerima ulang saat sudah anggota tidak gagal');
select throws_ok(
  $$ select * from public.create_space_invite('5a5a0000-0000-4000-8000-000000000001', 'viewer') $$,
  '42501', 'SPACE_ADMIN_ONLY', 'editor tidak bisa mengundang');
select throws_ok(
  $$ select public.accept_space_invite('bukan-token') $$,
  '42501', 'SPACE_INVITE_NOT_FOUND', 'token asal ditolak');

-- ---------- Kedaluwarsa, dicabut, email lain ----------
select tests.act_as('a1111111-1111-4111-8111-111111111111');
select set_config('test.expired', (select token from public.create_space_invite(
  '5a5a0000-0000-4000-8000-000000000001', 'viewer')), true);
select set_config('test.revoked', (select token from public.create_space_invite(
  '5a5a0000-0000-4000-8000-000000000001', 'viewer')), true);
select set_config('test.email', (select token from public.create_space_invite(
  '5a5a0000-0000-4000-8000-000000000001', 'viewer', 'C@Test.local')), true);
select set_config('test.admin', (select token from public.create_space_invite(
  '5a5a0000-0000-4000-8000-000000000001', 'admin')), true);
select lives_ok(
  $$ update public.space_invites set revoked_at = now()
     where token_hash = public.hash_invite_token(current_setting('test.revoked')) $$,
  'admin bisa mencabut undangan');
reset role;
select set_config('lb.space_rpc', 'on', true);
update public.space_invites set expires_at = now() - interval '1 minute'
  where token_hash = public.hash_invite_token(current_setting('test.expired'));
select set_config('lb.space_rpc', 'off', true);

select tests.act_as('d4444444-4444-4444-8444-444444444444');
select throws_ok($$ select public.accept_space_invite(current_setting('test.expired')) $$,
  '42501', 'SPACE_INVITE_EXPIRED', 'undangan kedaluwarsa ditolak');
select throws_ok($$ select public.accept_space_invite(current_setting('test.revoked')) $$,
  '42501', 'SPACE_INVITE_REVOKED', 'undangan dicabut ditolak');
select throws_ok($$ select public.accept_space_invite(current_setting('test.email')) $$,
  '42501', 'SPACE_INVITE_WRONG_EMAIL', 'undangan email lain ditolak');
select is((select count(*) from public.my_space_invites()), 0::bigint,
  'D tidak melihat undangan email milik C');

select tests.act_as('c3333333-3333-4333-8333-333333333333');
select is((select count(*) from public.my_space_invites()), 1::bigint,
  'C melihat undangan email untuknya (huruf besar/kecil diabaikan)');
select is(public.accept_space_invite_by_id((select invite_id from public.my_space_invites())),
  '5a5a0000-0000-4000-8000-000000000001'::uuid, 'C menerima dari daftar "Undangan untukmu"');
select is(public.space_role('5a5a0000-0000-4000-8000-000000000001'), 'viewer', 'C menjadi viewer');
select throws_ok($$ select public.accept_space_invite(current_setting('test.email')) $$,
  '42501', null, 'undangan email hanya sekali pakai');

select tests.act_as('e5555555-5555-4555-8555-555555555555');
select lives_ok($$ select public.accept_space_invite(current_setting('test.admin')) $$, 'E bergabung sebagai admin');

-- ---------- Peran ----------
select throws_ok(
  $$ update public.space_members set role = 'editor'
     where user_id = 'a1111111-1111-4111-8111-111111111111'
       and space_id = '5a5a0000-0000-4000-8000-000000000001' $$,
  '42501', 'SPACE_OWNER_VIA_TRANSFER', 'admin tidak bisa mengubah owner');
select throws_ok(
  $$ update public.space_members set deleted_at = now()
     where user_id = 'a1111111-1111-4111-8111-111111111111'
       and space_id = '5a5a0000-0000-4000-8000-000000000001' $$,
  '42501', 'SPACE_OWNER_VIA_TRANSFER', 'admin tidak bisa mengeluarkan owner');
select throws_ok(
  $$ update public.space_members set role = 'owner'
     where user_id = 'b2222222-2222-4222-8222-222222222222'
       and space_id = '5a5a0000-0000-4000-8000-000000000001' $$,
  '42501', 'SPACE_OWNER_VIA_TRANSFER', 'owner baru hanya lewat pindah kepemilikan');
select lives_ok(
  $$ update public.space_members set role = 'viewer'
     where user_id = 'b2222222-2222-4222-8222-222222222222'
       and space_id = '5a5a0000-0000-4000-8000-000000000001' $$,
  'admin menurunkan peran editor');
select throws_ok(
  $$ update public.spaces set deleted_at = now() where id = '5a5a0000-0000-4000-8000-000000000001' $$,
  '42501', 'SPACE_DELETE_OWNER_ONLY', 'admin tidak bisa menghapus ruang');

select tests.act_as('a1111111-1111-4111-8111-111111111111');
select lives_ok(
  $$ update public.space_members set role = 'editor'
     where user_id = 'b2222222-2222-4222-8222-222222222222'
       and space_id = '5a5a0000-0000-4000-8000-000000000001' $$,
  'owner mengembalikan B menjadi editor');
select throws_ok($$ select public.leave_space('5a5a0000-0000-4000-8000-000000000001') $$,
  '42501', 'OWNER_MUST_TRANSFER', 'owner harus memindahkan kepemilikan sebelum keluar');
select lives_ok(
  $$ select public.transfer_space_ownership('5a5a0000-0000-4000-8000-000000000001',
                                            'e5555555-5555-4555-8555-555555555555') $$,
  'owner memindahkan kepemilikan ke E');
select is(
  (select array_agg(role order by role) from public.space_members
    where space_id = '5a5a0000-0000-4000-8000-000000000001'
      and user_id in ('a1111111-1111-4111-8111-111111111111', 'e5555555-5555-4555-8555-555555555555')),
  array['admin', 'owner'], 'A menjadi admin, E menjadi owner (tetap satu owner)');

-- ---------- Kartu, assignee, komentar ----------
select tests.act_as('e5555555-5555-4555-8555-555555555555');
insert into public.boards (id, user_id, space_id, title)
  values ('b5b50000-0000-4000-8000-000000000001', 'e5555555-5555-4555-8555-555555555555',
          '5a5a0000-0000-4000-8000-000000000001', 'Board 5B');
insert into public.board_columns (id, user_id, board_id, title, position, is_done_column) values
  ('c5c50000-0000-4000-8000-000000000001', 'e5555555-5555-4555-8555-555555555555',
   'b5b50000-0000-4000-8000-000000000001', 'To Do', 1, false),
  ('c5c50000-0000-4000-8000-000000000002', 'e5555555-5555-4555-8555-555555555555',
   'b5b50000-0000-4000-8000-000000000001', 'Selesai', 2, true);
insert into public.cards (id, user_id, board_id, column_id, title)
  values ('ca5d0000-0000-4000-8000-000000000001', 'e5555555-5555-4555-8555-555555555555',
          'b5b50000-0000-4000-8000-000000000001', 'c5c50000-0000-4000-8000-000000000001', 'Laporan');
select throws_ok(
  $$ update public.cards set assignee_id = 'd4444444-4444-4444-8444-444444444444'
     where id = 'ca5d0000-0000-4000-8000-000000000001' $$,
  '23503', 'CARD_ASSIGNEE_NOT_MEMBER', 'assignee harus anggota ruang');
select lives_ok(
  $$ update public.cards set assignee_id = 'b2222222-2222-4222-8222-222222222222'
     where id = 'ca5d0000-0000-4000-8000-000000000001' $$,
  'kartu ditugaskan ke B');

select tests.act_as('c3333333-3333-4333-8333-333333333333');
select lives_ok(
  $$ insert into public.card_comments (id, user_id, card_id, body, mentions)
     values ('c0de0000-0000-4000-8000-000000000001', 'c3333333-3333-4333-8333-333333333333',
             'ca5d0000-0000-4000-8000-000000000001', 'Siap @B?',
             array['b2222222-2222-4222-8222-222222222222'::uuid]) $$,
  'viewer boleh berkomentar');
select is(
  (select space_id from public.card_comments where id = 'c0de0000-0000-4000-8000-000000000001'),
  '5a5a0000-0000-4000-8000-000000000001'::uuid, 'space_id komentar mengikuti kartu');

select tests.act_as('b2222222-2222-4222-8222-222222222222');
select is(tests.touch_rows_of('card_comments', 'c3333333-3333-4333-8333-333333333333'), 0::bigint,
  'komentar hanya bisa diubah penulisnya');
-- B (editor) memindah kartu ke Selesai.
update public.cards set column_id = 'c5c50000-0000-4000-8000-000000000002'
  where id = 'ca5d0000-0000-4000-8000-000000000001';

-- ---------- Riwayat aktivitas ----------
select is(
  (select array_agg(kind order by kind) from public.space_activity
    where space_id = '5a5a0000-0000-4000-8000-000000000001' and ref_table = 'cards'),
  array['card_assigned', 'card_completed', 'card_created', 'comment_added'],
  'trigger mencatat kartu dibuat, ditugaskan, dikomentari, selesai');
select is(
  (select payload ->> 'to' from public.space_activity where kind = 'card_completed'),
  'Selesai', 'riwayat menyimpan kolom tujuan');
select is(
  (select payload -> 'mentions' ->> 0 from public.space_activity where kind = 'comment_added'),
  'b2222222-2222-4222-8222-222222222222', 'riwayat komentar menyimpan sebutan');
select is(
  (select count(*) from public.space_activity
    where space_id = '5a5a0000-0000-4000-8000-000000000001' and kind = 'member_joined'),
  3::bigint, 'B, C, E tercatat bergabung');
select throws_ok(
  $$ insert into public.space_activity (space_id, user_id, kind, ref_table)
     values ('5a5a0000-0000-4000-8000-000000000001', 'b2222222-2222-4222-8222-222222222222',
             'card_created', 'cards') $$,
  '42501', null, 'riwayat tidak bisa ditulis klien');

-- ---------- Keluar ----------
select lives_ok($$ select public.leave_space('5a5a0000-0000-4000-8000-000000000001') $$, 'B keluar dari ruang');
select is(
  (select count(*) from public.boards where space_id = '5a5a0000-0000-4000-8000-000000000001'),
  0::bigint, 'setelah keluar B tidak melihat isi ruang');
select isnt(
  (select deleted_at from public.space_members
    where user_id = 'b2222222-2222-4222-8222-222222222222'
      and space_id = '5a5a0000-0000-4000-8000-000000000001'),
  null, 'B masih melihat baris keanggotaannya yang ditandai keluar (untuk membersihkan data lokal)');

-- ---------- Nama anggota ----------
select tests.act_as('c3333333-3333-4333-8333-333333333333');
select is(
  (select count(*) from public.space_member_profiles('5a5a0000-0000-4000-8000-000000000001')),
  4::bigint, 'anggota membaca nama semua anggota, termasuk yang sudah keluar');

-- ---------- Non-anggota ----------
select tests.act_as('d4444444-4444-4444-8444-444444444444');
select is(
  (select count(*) from public.space_member_profiles('5a5a0000-0000-4000-8000-000000000001')),
  0::bigint, 'non-anggota tidak membaca nama anggota');
select is(
  (select count(*) from public.space_activity where space_id = '5a5a0000-0000-4000-8000-000000000001')
  + (select count(*) from public.card_comments where space_id = '5a5a0000-0000-4000-8000-000000000001')
  + (select count(*) from public.space_members where space_id = '5a5a0000-0000-4000-8000-000000000001'),
  0::bigint, 'non-anggota tidak melihat riwayat, komentar, atau anggota');

select * from finish();
rollback;
