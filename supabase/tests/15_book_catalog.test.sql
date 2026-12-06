-- Fase 2: katalog bersama hanya ditulis admin yang baru memasukkan password (About #62, #64);
-- admin tidak bisa mengangkat dirinya sendiri; device_id di reading_progress dijaga FK komposit.
begin;
select plan(17);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.create_user('99999999-9999-9999-9999-999999999999', 'admin@test.local');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'b@test.local');

-- Admin hanya bisa dibuat lewat SQL (superuser / service role).
insert into public.app_admins (user_id) values ('99999999-9999-9999-9999-999999999999');
insert into public.book_catalog (id, title, author, format, file_path, file_size_bytes)
  values ('c0c0c0c0-0000-4000-8000-000000000001', 'Buku Katalog', 'Penulis', 'pdf',
          'catalog/c0c0c0c0-0000-4000-8000-000000000001.pdf', 1000);
insert into public.book_catalog (id, title, format, file_path, file_size_bytes, deleted_at)
  values ('c0c0c0c0-0000-4000-8000-000000000002', 'Sudah Dihapus', 'epub',
          'catalog/c0c0c0c0-0000-4000-8000-000000000002.epub', 1000, now());

-- ---------- Pengguna biasa ----------
select tests.act_as_confirmed('11111111-1111-1111-1111-111111111111');

select is(public.is_app_admin(), false, 'pengguna biasa bukan admin');
-- Hanya baris uji (c0c0c0c0-…) yang dihitung: DB lokal bisa berisi katalog hasil uji manual.
select is((select count(*) from public.book_catalog where id::text like 'c0c0c0c0-%'), 1::bigint,
  'pengguna biasa melihat katalog yang belum dihapus');

select throws_ok(
  $$ insert into public.book_catalog (id, title, format, file_path, file_size_bytes)
     values ('c0c0c0c0-0000-4000-8000-0000000000aa', 'Nyusup', 'pdf',
             'catalog/c0c0c0c0-0000-4000-8000-0000000000aa.pdf', 10) $$,
  '42501', null, 'pengguna biasa tidak bisa menambah katalog walau baru memasukkan password');

update public.book_catalog set title = 'Diubah' where id = 'c0c0c0c0-0000-4000-8000-000000000001';
select is(
  (select title from public.book_catalog where id = 'c0c0c0c0-0000-4000-8000-000000000001'),
  'Buku Katalog', 'pengguna biasa tidak bisa mengubah katalog');

select throws_ok(
  $$ insert into public.app_admins (user_id) values ('11111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'pengguna tidak bisa menjadikan dirinya admin');

-- ---------- Admin tanpa konfirmasi password ----------
select tests.act_as('99999999-9999-9999-9999-999999999999');

select is(public.is_app_admin(), true, 'admin dikenali');
select throws_ok(
  $$ insert into public.book_catalog (id, title, format, file_path, file_size_bytes)
     values ('c0c0c0c0-0000-4000-8000-0000000000bb', 'Tanpa password', 'pdf',
             'catalog/c0c0c0c0-0000-4000-8000-0000000000bb.pdf', 10) $$,
  '42501', null, 'admin tanpa konfirmasi password tidak bisa menambah katalog');

select tests.act_as_confirmed('99999999-9999-9999-9999-999999999999', 16 * 60);
select throws_ok(
  $$ insert into public.book_catalog (id, title, format, file_path, file_size_bytes)
     values ('c0c0c0c0-0000-4000-8000-0000000000cc', 'Kedaluwarsa', 'pdf',
             'catalog/c0c0c0c0-0000-4000-8000-0000000000cc.pdf', 10) $$,
  '42501', null, 'konfirmasi password lebih dari 15 menit lalu tidak berlaku');

-- ---------- Admin yang baru memasukkan password ----------
select tests.act_as_confirmed('99999999-9999-9999-9999-999999999999', 60);

select lives_ok(
  $$ insert into public.book_catalog (id, title, format, file_path, file_size_bytes)
     values ('c0c0c0c0-0000-4000-8000-000000000003', 'Baru', 'pdf',
             'catalog/c0c0c0c0-0000-4000-8000-000000000003.pdf', 10) $$,
  'admin yang baru memasukkan password bisa menambah katalog');
select is(
  (select created_by from public.book_catalog where id = 'c0c0c0c0-0000-4000-8000-000000000003'),
  '99999999-9999-9999-9999-999999999999'::uuid,
  'pengunggah katalog dicatat otomatis oleh server');
select lives_ok(
  $$ update public.book_catalog set title = 'Judul Baru' where id = 'c0c0c0c0-0000-4000-8000-000000000001' $$,
  'admin bisa mengubah katalog');
select is((select count(*) from public.book_catalog where id::text like 'c0c0c0c0-%'), 3::bigint,
  'admin juga melihat katalog yang sudah dihapus (untuk dipulihkan)');
select throws_ok(
  $$ insert into public.book_catalog (id, title, format, file_path, file_size_bytes)
     values ('c0c0c0c0-0000-4000-8000-000000000004', 'Path aneh', 'pdf',
             '11111111-1111-1111-1111-111111111111/curi.pdf', 10) $$,
  '23514', null, 'file katalog wajib di catalog/<id>.<format>');

-- ---------- reading_progress.device_id ----------
reset role;
select tests.seed_all('22222222-2222-2222-2222-222222222222');
select tests.seed_all('11111111-1111-1111-1111-111111111111');
create temp table b_device as
  select id from public.devices where user_id = '22222222-2222-2222-2222-222222222222' limit 1;
grant select on b_device to authenticated;

select tests.act_as('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$ update public.reading_progress set device_id = (select id from b_device)
     where user_id = '11111111-1111-1111-1111-111111111111' $$,
  '23503', null, 'progres tidak bisa menunjuk perangkat milik pengguna lain');

update public.reading_progress
  set device_id = (select id from public.devices where user_id = '11111111-1111-1111-1111-111111111111' limit 1)
  where user_id = '11111111-1111-1111-1111-111111111111';
delete from public.devices where user_id = '11111111-1111-1111-1111-111111111111';
select is(
  (select device_id from public.reading_progress where user_id = '11111111-1111-1111-1111-111111111111'),
  null, 'menghapus perangkat mengosongkan device_id, progres tetap ada');

-- ---------- Konfirmasi kedaluwarsa: UPDATE/DELETE diabaikan RLS ----------
select tests.act_as_confirmed('99999999-9999-9999-9999-999999999999', 16 * 60);
update public.book_catalog set title = 'Diubah diam-diam'
  where id = 'c0c0c0c0-0000-4000-8000-000000000001';
delete from public.book_catalog where id = 'c0c0c0c0-0000-4000-8000-000000000001';
select tests.act_as('11111111-1111-1111-1111-111111111111');
select is(
  (select title from public.book_catalog where id = 'c0c0c0c0-0000-4000-8000-000000000001'),
  'Judul Baru', 'konfirmasi kedaluwarsa: judul katalog tidak berubah');
select is(
  (select count(*) from public.book_catalog where id = 'c0c0c0c0-0000-4000-8000-000000000001'),
  1::bigint, 'konfirmasi kedaluwarsa: katalog tidak terhapus');

select * from finish();
rollback;
