-- Pembersih file yatim (About #151): hanya file tua yang tidak ditunjuk baris hidup yang terdaftar.
begin;
select plan(13);
select tests.create_user('5c000000-0000-4000-8000-000000000001', 'clean@test.local');

-- Katalog: aktif, baru dihapus (masih tenggang), lama dihapus.
insert into public.book_catalog (id, title, format, file_path, file_size_bytes, deleted_at) values
  ('c0c0c0c0-0000-4000-8000-000000000051', 'Aktif', 'pdf', 'catalog/c0c0c0c0-0000-4000-8000-000000000051.pdf', 1, null),
  ('c0c0c0c0-0000-4000-8000-000000000052', 'Baru dihapus', 'pdf', 'catalog/c0c0c0c0-0000-4000-8000-000000000052.pdf', 1, now() - interval '3 days'),
  ('c0c0c0c0-0000-4000-8000-000000000053', 'Lama dihapus', 'pdf', 'catalog/c0c0c0c0-0000-4000-8000-000000000053.pdf', 1, now() - interval '40 days');

-- Whiteboard dengan isi .blb (lewat penanda RPC) dan satu gambar.
insert into public.whiteboards (id, user_id) values
  ('5c000000-0000-4000-8000-0000000000b1', '5c000000-0000-4000-8000-000000000001');
select set_config('lb.whiteboard_save', 'on', true);
update public.whiteboards set scene_path = '5c000000-0000-4000-8000-000000000001/wb/scene-v2-a.blb'
  where id = '5c000000-0000-4000-8000-0000000000b1';
select set_config('lb.whiteboard_save', 'off', true);
insert into public.whiteboard_files (user_id, whiteboard_id, excalidraw_file_id, storage_path, mime_type)
  values ('5c000000-0000-4000-8000-000000000001', '5c000000-0000-4000-8000-0000000000b1', 'img',
          '5c000000-0000-4000-8000-000000000001/wb/img.png', 'image/png');
update public.profiles set avatar_path = '5c000000-0000-4000-8000-000000000001/avatar.jpg'
  where id = '5c000000-0000-4000-8000-000000000001';

insert into storage.objects (bucket_id, name, created_at, updated_at)
select bucket, path, now() - age, now() - age from (values
  ('book-files',       'catalog/c0c0c0c0-0000-4000-8000-000000000051.pdf', interval '60 days'),
  ('book-covers',      'catalog/c0c0c0c0-0000-4000-8000-000000000051.jpg', interval '60 days'),
  ('book-files',       'catalog/c0c0c0c0-0000-4000-8000-000000000052.pdf', interval '60 days'),
  ('book-files',       'catalog/c0c0c0c0-0000-4000-8000-000000000053.pdf', interval '60 days'),
  ('book-covers',      'catalog/c0c0c0c0-0000-4000-8000-000000000053.jpg', interval '60 days'),
  ('book-files',       'catalog/tanpa-baris.pdf',                          interval '60 days'),
  ('book-files',       'catalog/unggahan-baru.pdf',                        interval '2 hours'),
  ('whiteboard-files', '5c000000-0000-4000-8000-000000000001/wb/scene-v2-a.blb', interval '60 days'),
  ('whiteboard-files', '5c000000-0000-4000-8000-000000000001/wb/scene-v1-z.blb', interval '60 days'),
  ('whiteboard-files', '5c000000-0000-4000-8000-000000000001/wb/img.png',        interval '60 days'),
  ('avatars',          '5c000000-0000-4000-8000-000000000001/avatar.jpg',        interval '60 days'),
  ('avatars',          '5c000000-0000-4000-8000-000000000001/avatar-lama.jpg',   interval '60 days')
) as t(bucket, path, age);

create temp table orphans as select * from public.storage_orphans();
select set_eq(
  $$ select bucket_id || ':' || name from orphans where name like 'catalog/%' or name like '5c000000-%' $$,
  array[
    'book-files:catalog/c0c0c0c0-0000-4000-8000-000000000053.pdf',
    'book-covers:catalog/c0c0c0c0-0000-4000-8000-000000000053.jpg',
    'book-files:catalog/tanpa-baris.pdf',
    'whiteboard-files:5c000000-0000-4000-8000-000000000001/wb/scene-v1-z.blb',
    'avatars:5c000000-0000-4000-8000-000000000001/avatar-lama.jpg'
  ], 'hanya file tua yang tidak dipakai yang terdaftar');

select ok(not exists (select 1 from orphans where name = 'catalog/c0c0c0c0-0000-4000-8000-000000000051.jpg'),
  'sampul buku katalog aktif tidak terdaftar');
select ok(not exists (select 1 from orphans where name = 'catalog/c0c0c0c0-0000-4000-8000-000000000052.pdf'),
  'buku yang baru dihapus (masih masa tenggang) tidak terdaftar');
select ok(not exists (select 1 from orphans where name = 'catalog/unggahan-baru.pdf'),
  'unggahan baru tanpa baris tidak terdaftar');
select ok(not exists (select 1 from orphans where name like '%scene-v2-a.blb'),
  'isi whiteboard yang sedang dipakai tidak terdaftar');
select ok(not exists (select 1 from orphans where name like '%img.png'),
  'gambar whiteboard yang dipakai tidak terdaftar');

-- Whiteboard dihapus lama → isi dan gambarnya ikut yatim.
update public.whiteboards set deleted_at = now() - interval '40 days'
  where id = '5c000000-0000-4000-8000-0000000000b1';
update public.whiteboard_files set deleted_at = now() - interval '40 days'
  where whiteboard_id = '5c000000-0000-4000-8000-0000000000b1';
select ok(exists (select 1 from public.storage_orphans() where name like '%scene-v2-a.blb'),
  'isi whiteboard yang dihapus > 30 hari ikut terdaftar');

select is((select count(*) from public.storage_orphans(interval '30 days', 2)), 2::bigint,
  'batas jumlah per putaran dihormati');
select ok(not exists (select 1 from public.storage_orphans(interval '0 seconds') where name = 'catalog/unggahan-baru.pdf'),
  'masa tenggang tidak bisa diperkecil di bawah 1 hari');

select is((select schedule from cron.job where jobname = 'storage-cleanup'), '15 3 * * 0',
  'cron storage-cleanup terjadwal tiap Minggu');
select is(public.storage_cleanup_tick(), null::bigint, 'tanpa rahasia Vault: tidak memanggil apa pun');

select tests.act_as('5c000000-0000-4000-8000-000000000001');
select throws_ok($$ select * from public.storage_orphans() $$, '42501', null,
  'pengguna tidak bisa melihat daftar file yatim');
select throws_ok($$ select public.storage_cleanup_tick() $$, '42501', null,
  'pengguna tidak bisa memicu pembersih');

select * from finish();
rollback;
