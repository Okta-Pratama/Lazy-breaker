-- File katalog yang bukunya dihapus admin tidak bisa dibaca pengguna biasa (About #148).
begin;
select plan(4);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.create_user('99999999-9999-9999-9999-999999999999', 'admin@test.local');
insert into public.app_admins (user_id) values ('99999999-9999-9999-9999-999999999999');
insert into public.book_catalog (id, title, format, file_path, file_size_bytes, deleted_at) values
  ('c0c0c0c0-0000-4000-8000-000000000041', 'Aktif', 'pdf',
   'catalog/c0c0c0c0-0000-4000-8000-000000000041.pdf', 1000, null),
  ('c0c0c0c0-0000-4000-8000-000000000042', 'Dihapus', 'epub',
   'catalog/c0c0c0c0-0000-4000-8000-000000000042.epub', 1000, now());
insert into storage.objects (bucket_id, name) values
  ('book-files', 'catalog/c0c0c0c0-0000-4000-8000-000000000041.pdf'),
  ('book-covers', 'catalog/c0c0c0c0-0000-4000-8000-000000000041.jpg'),
  ('book-files', 'catalog/c0c0c0c0-0000-4000-8000-000000000042.epub'),
  ('book-covers', 'catalog/c0c0c0c0-0000-4000-8000-000000000042.jpg'),
  ('book-files', 'catalog/yatim.pdf');

select tests.act_as('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*) from storage.objects where name like 'catalog/c0c0c0c0-0000-4000-8000-00000000004%'),
  2::bigint, 'pengguna melihat file & sampul buku aktif saja');
select is(
  (select count(*) from storage.objects where name = 'catalog/yatim.pdf'),
  0::bigint, 'file yatim (tanpa baris katalog) tidak terbaca pengguna');

select tests.act_as('99999999-9999-9999-9999-999999999999');
select is(
  (select count(*) from storage.objects
    where name like 'catalog/c0c0c0c0-0000-4000-8000-00000000004%' or name = 'catalog/yatim.pdf'),
  5::bigint, 'admin tetap melihat semua file katalog');

reset role;
select throws_ok(
  $$ set local role anon; select public.catalog_object_active('catalog/x.pdf') $$,
  '42501', null, 'anon tidak bisa memanggil fungsi pemeriksa');

select * from finish();
rollback;
