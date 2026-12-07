-- Fase 5: isi papan sebagai file .blb di Storage (About #79). scene_path/version/thumbnail hanya
-- berubah lewat save_whiteboard_file; sync biasa (upsert) tidak bisa menimpanya.
begin;
select plan(15);

select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'b@test.local');
select tests.act_as('11111111-1111-1111-1111-111111111111');

-- Insert dari klien: scene_path, versi, dan thumbnail dipaksa ke nilai awal.
insert into public.whiteboards (id, user_id, title, scene_path, version, thumbnail_path)
  values ('b1b00000-0000-4000-8000-000000000001', '11111111-1111-1111-1111-111111111111',
          'Catatan', '22222222-2222-2222-2222-222222222222/x/scene.blb', 9, 'x/thumb.png');
select results_eq(
  $$ select scene_path, version, thumbnail_path from public.whiteboards
      where id = 'b1b00000-0000-4000-8000-000000000001' $$,
  $$ values (null::text, 1, null::text) $$,
  'insert tidak bisa mengisi scene_path/version/thumbnail sendiri');

-- Simpan pertama lewat RPC.
select is(
  public.save_whiteboard_file('b1b00000-0000-4000-8000-000000000001', 'Catatan Kuliah',
    '11111111-1111-1111-1111-111111111111/b1b00000-0000-4000-8000-000000000001/scene-v2-abc.blb',
    1, null),
  2, 'simpan dari versi 1 menjadi versi 2');
select results_eq(
  $$ select title, scene_path from public.whiteboards
      where id = 'b1b00000-0000-4000-8000-000000000001' $$,
  $$ values ('Catatan Kuliah'::text,
             '11111111-1111-1111-1111-111111111111/b1b00000-0000-4000-8000-000000000001/scene-v2-abc.blb'::text) $$,
  'judul & scene_path tersimpan');

-- Sync biasa (upsert seluruh baris) dengan versi/path basi: kolom terlindung tidak berubah,
-- kolom lain (judul, pin) tetap tersimpan.
update public.whiteboards
   set version = 1, scene_path = null, thumbnail_path = 'lain.png',
       scene = '{"elements":[{"id":"x"}],"appState":{}}', title = 'Judul Baru', is_pinned = true
 where id = 'b1b00000-0000-4000-8000-000000000001';
select results_eq(
  $$ select version, scene_path, thumbnail_path, scene, title, is_pinned
       from public.whiteboards where id = 'b1b00000-0000-4000-8000-000000000001' $$,
  $$ values (2,
             '11111111-1111-1111-1111-111111111111/b1b00000-0000-4000-8000-000000000001/scene-v2-abc.blb'::text,
             null::text, '{"elements":[],"appState":{}}'::jsonb, 'Judul Baru'::text, true) $$,
  'upsert biasa tidak menimpa scene/versi/thumbnail, tetapi judul & pin tetap tersimpan');

-- Versi basi → konflik; path baru tidak dipakai.
select throws_ok(
  $$ select public.save_whiteboard_file('b1b00000-0000-4000-8000-000000000001', null,
       '11111111-1111-1111-1111-111111111111/b1b00000-0000-4000-8000-000000000001/scene-v2-zzz.blb',
       1, null) $$,
  'P0001', 'WHITEBOARD_VERSION_CONFLICT', 'versi basi ditolak');
select is(
  (select scene_path from public.whiteboards where id = 'b1b00000-0000-4000-8000-000000000001'),
  '11111111-1111-1111-1111-111111111111/b1b00000-0000-4000-8000-000000000001/scene-v2-abc.blb',
  'scene_path tidak berubah setelah konflik');

-- Judul null = judul lama; thumbnail ikut tersimpan.
select is(
  public.save_whiteboard_file('b1b00000-0000-4000-8000-000000000001', null,
    '11111111-1111-1111-1111-111111111111/b1b00000-0000-4000-8000-000000000001/scene-v3-def.blb',
    2, '11111111-1111-1111-1111-111111111111/b1b00000-0000-4000-8000-000000000001/thumb.png'),
  3, 'simpan kedua menjadi versi 3');
select results_eq(
  $$ select title, thumbnail_path from public.whiteboards
      where id = 'b1b00000-0000-4000-8000-000000000001' $$,
  $$ values ('Judul Baru'::text,
             '11111111-1111-1111-1111-111111111111/b1b00000-0000-4000-8000-000000000001/thumb.png'::text) $$,
  'judul lama dipertahankan, thumbnail tersimpan');

-- Path harus di folder pemanggil + papan itu sendiri, berakhiran .blb (policy Storage).
select throws_ok(
  $$ select public.save_whiteboard_file('b1b00000-0000-4000-8000-000000000001', null,
       '22222222-2222-2222-2222-222222222222/b1b00000-0000-4000-8000-000000000001/scene.blb', 3, null) $$,
  '22023', 'WHITEBOARD_SCENE_PATH', 'path di folder pengguna lain ditolak');
select throws_ok(
  $$ select public.save_whiteboard_file('b1b00000-0000-4000-8000-000000000001', null,
       '11111111-1111-1111-1111-111111111111/papan-lain/scene.blb', 3, null) $$,
  '22023', 'WHITEBOARD_SCENE_PATH', 'path papan lain ditolak');
select throws_ok(
  $$ select public.save_whiteboard_file('b1b00000-0000-4000-8000-000000000001', null,
       '11111111-1111-1111-1111-111111111111/b1b00000-0000-4000-8000-000000000001/scene.json', 3, null) $$,
  '22023', 'WHITEBOARD_SCENE_PATH', 'ekstensi selain .blb ditolak');
select throws_ok(
  $$ select public.save_whiteboard_file('b1b00000-0000-4000-8000-000000000001', null,
       '11111111-1111-1111-1111-111111111111/b1b00000-0000-4000-8000-000000000001/scene-v4.blb', 3,
       '11111111-1111-1111-1111-111111111111/b1b00000-0000-4000-8000-000000000001/../x.png') $$,
  '22023', 'WHITEBOARD_THUMBNAIL_PATH', 'thumbnail di luar folder papan ditolak');

-- RPC lama tetap jalan (aplikasi versi lama), lewat penanda yang sama.
select is(
  public.save_whiteboard('b1b00000-0000-4000-8000-000000000001', null,
                         '{"elements":[],"appState":{}}', 3),
  4, 'save_whiteboard lama tetap bisa menyimpan');

-- Pengguna lain tidak melihat papan A: dianggap tidak ada.
select tests.act_as('22222222-2222-2222-2222-222222222222');
select throws_ok(
  $$ select public.save_whiteboard_file('b1b00000-0000-4000-8000-000000000001', null,
       '22222222-2222-2222-2222-222222222222/b1b00000-0000-4000-8000-000000000001/scene.blb', 4, null) $$,
  'P0002', 'WHITEBOARD_NOT_FOUND', 'papan orang lain = tidak ditemukan');

-- Papan yang sudah dihapus tidak bisa disimpan.
select tests.act_as('11111111-1111-1111-1111-111111111111');
update public.whiteboards set deleted_at = now() where id = 'b1b00000-0000-4000-8000-000000000001';
select throws_ok(
  $$ select public.save_whiteboard_file('b1b00000-0000-4000-8000-000000000001', null,
       '11111111-1111-1111-1111-111111111111/b1b00000-0000-4000-8000-000000000001/scene-v5.blb', 4, null) $$,
  'P0002', 'WHITEBOARD_NOT_FOUND', 'papan terhapus = tidak ditemukan');

select * from finish();
rollback;
