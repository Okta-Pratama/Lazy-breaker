-- Papan rancangan (About #176): bingkai jadi sampul kartu, berkas papan ruang tim, pembersih yatim.
begin;
select plan(23);
-- A owner · B editor · C pembaca · D bukan anggota.
select tests.create_user('7a000000-0000-4000-8000-000000000001', 'fa@test.local');
select tests.create_user('7a000000-0000-4000-8000-000000000002', 'fb@test.local');
select tests.create_user('7a000000-0000-4000-8000-000000000003', 'fc@test.local');
select tests.create_user('7a000000-0000-4000-8000-000000000004', 'fd@test.local');
insert into public.spaces (id, user_id, name, kind)
  values ('7a000000-0000-4000-8000-0000000000a0', '7a000000-0000-4000-8000-000000000001', 'Tim', 'team');
insert into public.space_members (user_id, space_id, role) values
  ('7a000000-0000-4000-8000-000000000002', '7a000000-0000-4000-8000-0000000000a0', 'editor'),
  ('7a000000-0000-4000-8000-000000000003', '7a000000-0000-4000-8000-0000000000a0', 'viewer');
insert into public.whiteboards (id, user_id, space_id)
  values ('7a000000-0000-4000-8000-0000000000b0', '7a000000-0000-4000-8000-000000000001', '7a000000-0000-4000-8000-0000000000a0');
insert into public.boards (id, user_id, space_id, title)
  values ('7a000000-0000-4000-8000-0000000000c0', '7a000000-0000-4000-8000-000000000001', '7a000000-0000-4000-8000-0000000000a0', 'Papan');
insert into public.board_columns (id, user_id, space_id, board_id, title, position)
  values ('7a000000-0000-4000-8000-0000000000c1', '7a000000-0000-4000-8000-000000000001', '7a000000-0000-4000-8000-0000000000a0', '7a000000-0000-4000-8000-0000000000c0', 'Rencana', 0);
insert into storage.objects (bucket_id, name) values
  ('whiteboard-files', '7a000000-0000-4000-8000-000000000001/7a000000-0000-4000-8000-0000000000b0/scene-v2-a.blb'),
  ('whiteboard-files', '7a000000-0000-4000-8000-000000000001/bukan-uuid/x.png');

select has_index('public', 'whiteboard_frames', 'whiteboard_frames_sync_idx', array['user_id', 'updated_at'], 'index sync');

-- ---------- Editor ----------
select tests.act_as('7a000000-0000-4000-8000-000000000002');
select is((select count(*) from storage.objects where name like '7a000000-%'), 1::bigint,
  'editor membaca berkas papan tim, bukan berkas lain di folder pembuat');
select lives_ok(
  $$ insert into public.whiteboard_frames (id, user_id, space_id, whiteboard_id, element_id, name, image_path)
     values ('7a000000-0000-4000-8000-0000000000f0', '7a000000-0000-4000-8000-000000000002',
             '7a000000-0000-4000-8000-0000000000a0', '7a000000-0000-4000-8000-0000000000b0', 'el-1', 'Halaman Masuk',
             '7a000000-0000-4000-8000-000000000002/7a000000-0000-4000-8000-0000000000b0/frame-a.png') $$,
  'editor membuat bingkai');
select lives_ok(
  $$ insert into public.cards (id, user_id, space_id, board_id, column_id, title, linked_whiteboard_id, linked_whiteboard_frame_id)
     values ('7a000000-0000-4000-8000-0000000000d0', '7a000000-0000-4000-8000-000000000002',
             '7a000000-0000-4000-8000-0000000000a0', '7a000000-0000-4000-8000-0000000000c0',
             '7a000000-0000-4000-8000-0000000000c1', 'Kartu', '7a000000-0000-4000-8000-0000000000b0',
             '7a000000-0000-4000-8000-0000000000f0') $$,
  'kartu memakai bingkai di ruang yang sama');
select throws_ok(
  $$ update public.whiteboard_frames set image_path = '7a000000-0000-4000-8000-000000000002/papan-lain/x.png' $$,
  '23514', null, 'gambar harus di folder papannya');
select throws_ok(
  $$ insert into public.whiteboard_frames (user_id, space_id, whiteboard_id, element_id)
     values ('7a000000-0000-4000-8000-000000000002', '7a000000-0000-4000-8000-0000000000a0',
             '7a000000-0000-4000-8000-0000000000b0', 'el-1') $$,
  '23505', null, 'satu baris per bingkai');
select throws_ok(
  $$ insert into public.whiteboard_frames (user_id, space_id, whiteboard_id, element_id)
     values ('7a000000-0000-4000-8000-000000000001', '7a000000-0000-4000-8000-0000000000a0',
             '7a000000-0000-4000-8000-0000000000b0', 'el-2') $$,
  '42501', null, 'tidak bisa mengatasnamakan orang lain');
select is(public.save_whiteboard_file('7a000000-0000-4000-8000-0000000000b0', null,
  '7a000000-0000-4000-8000-000000000002/7a000000-0000-4000-8000-0000000000b0/scene-v2-b.blb', 1),
  2, 'editor menyimpan isi papan tim');
select throws_ok(
  $$ select public.save_whiteboard_file('7a000000-0000-4000-8000-0000000000b0', null,
       '7a000000-0000-4000-8000-000000000002/7a000000-0000-4000-8000-0000000000b0/scene-v2-c.blb', 1) $$,
  'P0001', 'WHITEBOARD_VERSION_CONFLICT', 'versi basi tetap ditolak');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('whiteboard-files',
       '7a000000-0000-4000-8000-000000000001/7a000000-0000-4000-8000-0000000000b0/nyusup.png') $$,
  '42501', null, 'editor tidak bisa menulis di folder orang lain');

-- ---------- Pembaca ----------
select tests.act_as('7a000000-0000-4000-8000-000000000003');
select is((select count(*) from public.whiteboard_frames), 1::bigint, 'pembaca melihat bingkai');
select is((select count(*) from storage.objects where name like '7a000000-%'), 1::bigint, 'pembaca membaca berkas papan');
select throws_ok(
  $$ insert into public.whiteboard_frames (user_id, space_id, whiteboard_id, element_id)
     values ('7a000000-0000-4000-8000-000000000003', '7a000000-0000-4000-8000-0000000000a0',
             '7a000000-0000-4000-8000-0000000000b0', 'el-3') $$,
  '42501', null, 'pembaca tidak bisa membuat bingkai');
update public.whiteboard_frames set name = 'diubah';
delete from public.whiteboard_frames;
select results_eq($$ select name from public.whiteboard_frames $$, $$ values ('Halaman Masuk'::text) $$,
  'pembaca tidak bisa mengubah atau menghapus bingkai');
select throws_ok(
  $$ select public.save_whiteboard_file('7a000000-0000-4000-8000-0000000000b0', null,
       '7a000000-0000-4000-8000-000000000003/7a000000-0000-4000-8000-0000000000b0/scene-v3-c.blb', 2) $$,
  'P0002', 'WHITEBOARD_NOT_FOUND', 'pembaca tidak bisa menyimpan isi papan');

-- ---------- Bukan anggota ----------
select tests.act_as('7a000000-0000-4000-8000-000000000004');
select is((select count(*) from public.whiteboard_frames), 0::bigint, 'bukan anggota tidak melihat bingkai');
select is((select count(*) from storage.objects where name like '7a000000-%'), 0::bigint, 'bukan anggota tidak membaca berkas');
select throws_ok(
  $$ insert into public.whiteboard_frames (user_id, space_id, whiteboard_id, element_id)
     values ('7a000000-0000-4000-8000-000000000004', public.personal_space_id('7a000000-0000-4000-8000-000000000004'),
             '7a000000-0000-4000-8000-0000000000b0', 'el-4') $$,
  '23503', null, 'papan dan bingkai harus satu ruang');

-- ---------- Pembersih & hapus ----------
reset role;
update public.whiteboard_frames set image_dark_path =
  '7a000000-0000-4000-8000-000000000002/7a000000-0000-4000-8000-0000000000b0/frame-b.png';
insert into storage.objects (bucket_id, name, created_at, updated_at)
select 'whiteboard-files', '7a000000-0000-4000-8000-000000000002/7a000000-0000-4000-8000-0000000000b0/' || f,
       now() - interval '60 days', now() - interval '60 days'
  from unnest(array['frame-a.png', 'frame-b.png', 'frame-lama.png']) f;
select set_eq(
  $$ select storage.filename(name) from public.storage_orphans() where name like '7a000000-%' $$,
  array['frame-lama.png'], 'gambar bingkai yang dipakai tidak dianggap yatim');
update public.whiteboards set deleted_at = now() - interval '3 days' where id = '7a000000-0000-4000-8000-0000000000b0';
select ok(not exists (select 1 from public.storage_orphans() where name like '%frame-a.png'),
  'papan baru dihapus: gambarnya masih disimpan');
update public.whiteboards set deleted_at = now() - interval '40 days' where id = '7a000000-0000-4000-8000-0000000000b0';
select ok(exists (select 1 from public.storage_orphans() where name like '%frame-a.png'),
  'papan lama dihapus: gambarnya ikut dibersihkan');

delete from public.whiteboard_frames;
select results_eq(
  $$ select linked_whiteboard_id, linked_whiteboard_frame_id from public.cards where id = '7a000000-0000-4000-8000-0000000000d0' $$,
  $$ values ('7a000000-0000-4000-8000-0000000000b0'::uuid, null::uuid) $$,
  'bingkai hilang: kartu tetap ada, hanya sampulnya lepas');
select is((select count(*) from pg_policies where tablename = 'whiteboard_frames'), 4::bigint, 'empat policy');

select * from finish();
rollback;
