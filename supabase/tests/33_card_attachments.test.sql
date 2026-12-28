-- Lampiran tugas (About #249): siapa boleh menambah, tautannya aman, berkasnya di folder sendiri.
begin;
select plan(12);
-- A pemilik · B editor · C pembaca · D bukan anggota.
select tests.create_user('8d000000-0000-4000-8000-000000000001', 'la@test.local');
select tests.create_user('8d000000-0000-4000-8000-000000000002', 'lb@test.local');
select tests.create_user('8d000000-0000-4000-8000-000000000003', 'lc@test.local');
select tests.create_user('8d000000-0000-4000-8000-000000000004', 'ld@test.local');
insert into public.spaces (id, user_id, name, kind)
  values ('8d000000-0000-4000-8000-0000000000a0', '8d000000-0000-4000-8000-000000000001', 'Tim', 'team');
insert into public.space_members (user_id, space_id, role) values
  ('8d000000-0000-4000-8000-000000000002', '8d000000-0000-4000-8000-0000000000a0', 'editor'),
  ('8d000000-0000-4000-8000-000000000003', '8d000000-0000-4000-8000-0000000000a0', 'viewer');
insert into public.boards (id, user_id, space_id, title) values
  ('8d000000-0000-4000-8000-0000000000b0', '8d000000-0000-4000-8000-000000000001', '8d000000-0000-4000-8000-0000000000a0', 'Papan');
insert into public.board_columns (id, user_id, space_id, board_id, title) values
  ('8d000000-0000-4000-8000-0000000000c0', '8d000000-0000-4000-8000-000000000001', '8d000000-0000-4000-8000-0000000000a0', '8d000000-0000-4000-8000-0000000000b0', 'Akan');
insert into public.cards (id, user_id, space_id, board_id, column_id, title) values
  ('8d000000-0000-4000-8000-0000000000d0', '8d000000-0000-4000-8000-000000000001', '8d000000-0000-4000-8000-0000000000a0', '8d000000-0000-4000-8000-0000000000b0', '8d000000-0000-4000-8000-0000000000c0', 'Logo');

select is((select count(*) from pg_policies where tablename = 'card_attachments'), 4::bigint, 'empat policy');
select has_index('public', 'card_attachments', 'card_attachments_sync_idx', array['user_id', 'updated_at'], 'index sync');

select tests.act_as('8d000000-0000-4000-8000-000000000002');
select lives_ok($$ insert into public.card_attachments (user_id, space_id, card_id, name, url)
  values ('8d000000-0000-4000-8000-000000000002', '8d000000-0000-4000-8000-0000000000a0', '8d000000-0000-4000-8000-0000000000d0', 'Contoh', 'https://example.com') $$,
  'editor menambah tautan');
select lives_ok($$ insert into public.card_attachments (user_id, space_id, card_id, name, file_path)
  values ('8d000000-0000-4000-8000-000000000002', '8d000000-0000-4000-8000-0000000000a0', '8d000000-0000-4000-8000-0000000000d0', 'a.pdf',
          '8d000000-0000-4000-8000-0000000000a0/8d000000-0000-4000-8000-0000000000d0/a.pdf') $$,
  'editor menambah berkas');
select throws_ok($$ update public.card_attachments set url = 'javascript:alert(1)' where url is not null $$, '23514', null, 'tautan selain http(s) ditolak');
select throws_ok($$ update public.card_attachments set file_path = 'ruang-lain/x/a.pdf' where file_path is not null $$, '23514', null, 'berkas di folder lain ditolak');
select throws_ok($$ update public.card_attachments set url = 'https://example.com' where file_path is not null $$, '23514', null, 'berkas atau tautan, tidak keduanya');
select ok(public.can_use_card_file('8d000000-0000-4000-8000-0000000000a0/8d000000-0000-4000-8000-0000000000d0/x', 'editor'), 'editor boleh mengunggah');

select tests.act_as('8d000000-0000-4000-8000-000000000003');
select is((select count(*) from public.card_attachments), 2::bigint, 'pembaca melihat lampiran');
select throws_ok($$ insert into public.card_attachments (user_id, space_id, card_id, name, url)
  values ('8d000000-0000-4000-8000-000000000003', '8d000000-0000-4000-8000-0000000000a0', '8d000000-0000-4000-8000-0000000000d0', 'C', 'https://example.com') $$,
  '42501', null, 'pembaca tidak bisa menambah');

select tests.act_as('8d000000-0000-4000-8000-000000000004');
select is((select count(*) from public.card_attachments), 0::bigint, 'bukan anggota tidak melihat apa pun');
select ok(not public.can_use_card_file('8d000000-0000-4000-8000-0000000000a0/8d000000-0000-4000-8000-0000000000d0/x', 'viewer'), 'bukan anggota tidak bisa membuka berkasnya');

select * from finish();
rollback;
