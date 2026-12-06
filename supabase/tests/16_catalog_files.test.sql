-- Fase 2 (About #62, #64): file & sampul katalog ada di folder `catalog/` bucket buku, dibaca
-- semua pengguna login, ditulis hanya admin yang baru memasukkan password. Pengguna tidak lagi
-- mengunggah buku sendiri, dan baris `books` mereka wajib berasal dari katalog.
begin;
select plan(18);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.create_user('99999999-9999-9999-9999-999999999999', 'admin@test.local');
insert into public.app_admins (user_id) values ('99999999-9999-9999-9999-999999999999');
insert into public.book_catalog (id, title, format, file_path, file_size_bytes)
  values ('c0c0c0c0-0000-4000-8000-000000000001', 'Buku Katalog', 'pdf',
          'catalog/c0c0c0c0-0000-4000-8000-000000000001.pdf', 1000);

-- ---------- Storage: pengguna biasa ----------
select tests.act_as_confirmed('11111111-1111-1111-1111-111111111111');

select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('book-files', 'catalog/nyusup.pdf') $$,
  '42501', null, 'pengguna biasa tidak bisa mengunggah ke folder katalog');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('book-files', '11111111-1111-1111-1111-111111111111/buku.pdf') $$,
  '42501', null, 'pengguna tidak lagi bisa mengunggah buku ke folder sendiri');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('book-covers', '11111111-1111-1111-1111-111111111111/sampul.jpg') $$,
  '42501', null, 'pengguna tidak lagi bisa mengunggah sampul ke folder sendiri');

-- ---------- Storage: admin ----------
select tests.act_as('99999999-9999-9999-9999-999999999999');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('book-files', 'catalog/tanpa-password.pdf') $$,
  '42501', null, 'admin tanpa konfirmasi password tidak bisa mengunggah');

select tests.act_as_confirmed('99999999-9999-9999-9999-999999999999');
select lives_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('book-files', 'catalog/c0c0c0c0-0000-4000-8000-000000000001.pdf') $$,
  'admin yang baru memasukkan password bisa mengunggah file katalog');
select lives_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('book-covers', 'catalog/c0c0c0c0-0000-4000-8000-000000000001.jpg') $$,
  'admin yang baru memasukkan password bisa mengunggah sampul katalog');

select tests.act_as('11111111-1111-1111-1111-111111111111');
select is(
  -- Hanya objek uji yang dihitung: DB lokal bisa berisi file katalog hasil uji manual.
  (select count(*) from storage.objects
    where (storage.foldername(name))[1] = 'catalog' and name like 'catalog/c0c0c0c0-%'),
  2::bigint, 'pengguna biasa bisa membaca file & sampul katalog');
-- RLS tidak melempar error untuk UPDATE; barisnya saja yang tidak tersentuh.
update storage.objects set name = 'catalog/diganti.pdf'
  where name = 'catalog/c0c0c0c0-0000-4000-8000-000000000001.pdf';
select is(
  (select count(*) from storage.objects
    where name = 'catalog/c0c0c0c0-0000-4000-8000-000000000001.pdf'),
  1::bigint, 'pengguna biasa tidak bisa mengubah file katalog');

-- ---------- books: hanya dari katalog ----------
select lives_ok(
  $$ insert into public.books (user_id, title, format, catalog_id, file_path)
     values ('11111111-1111-1111-1111-111111111111', 'Buku Katalog', 'pdf',
             'c0c0c0c0-0000-4000-8000-000000000001',
             'catalog/c0c0c0c0-0000-4000-8000-000000000001.pdf') $$,
  'pengguna bisa menambah buku dari katalog ke pustakanya');
select throws_ok(
  $$ insert into public.books (user_id, title, format, file_path)
     values ('11111111-1111-1111-1111-111111111111', 'Tanpa katalog', 'pdf',
             'catalog/c0c0c0c0-0000-4000-8000-000000000001.pdf') $$,
  '23502', null, 'buku tanpa katalog ditolak');
select throws_ok(
  $$ insert into public.books (user_id, title, format, source, catalog_id, file_path)
     values ('11111111-1111-1111-1111-111111111111', 'Unggahan', 'pdf', 'upload',
             'c0c0c0c0-0000-4000-8000-000000000001',
             'catalog/c0c0c0c0-0000-4000-8000-000000000001.pdf') $$,
  '23514', null, 'sumber selain katalog ditolak');
select throws_ok(
  $$ insert into public.books (user_id, title, format, catalog_id, file_path)
     values ('11111111-1111-1111-1111-111111111111', 'File pribadi', 'pdf',
             'c0c0c0c0-0000-4000-8000-000000000001',
             '11111111-1111-1111-1111-111111111111/buku.pdf') $$,
  '23514', null, 'file buku wajib dari folder katalog');
select throws_ok(
  $$ insert into public.books (user_id, title, format, catalog_id, file_path)
     values ('11111111-1111-1111-1111-111111111111', 'Katalog palsu', 'pdf',
             'c0c0c0c0-0000-4000-8000-0000000000ff',
             'catalog/c0c0c0c0-0000-4000-8000-0000000000ff.pdf') $$,
  '23503', null, 'katalog yang dirujuk harus ada');
select throws_ok(
  $$ insert into public.books (user_id, title, format, catalog_id, file_path, cover_path)
     values ('11111111-1111-1111-1111-111111111111', 'Sampul pribadi', 'pdf', 'c0c0c0c0-0000-4000-8000-000000000001',
             'catalog/c0c0c0c0-0000-4000-8000-000000000001.pdf',
             '11111111-1111-1111-1111-111111111111/sampul.jpg') $$,
  '23514', null, 'sampul buku wajib dari folder katalog');

-- ---------- Katalog: pengunggah & hapus permanen ----------
select tests.act_as_confirmed('99999999-9999-9999-9999-999999999999');
select lives_ok(
  $$ insert into public.book_catalog (id, title, format, file_path, file_size_bytes, created_by)
     values ('c0c0c0c0-0000-4000-8000-000000000002', 'Kedua', 'pdf',
             'catalog/c0c0c0c0-0000-4000-8000-000000000002.pdf', 10, '11111111-1111-1111-1111-111111111111') $$,
  'admin menambah katalog walau mengirim created_by orang lain');
select is(
  (select created_by from public.book_catalog where id = 'c0c0c0c0-0000-4000-8000-000000000002'),
  '99999999-9999-9999-9999-999999999999'::uuid, 'created_by selalu diisi server dengan pengunggah sebenarnya');
select throws_ok(
  $$ insert into public.book_catalog (id, title, format, file_path, file_size_bytes)
     values ('c0c0c0c0-0000-4000-8000-000000000003', repeat('x', 301), 'pdf',
             'catalog/c0c0c0c0-0000-4000-8000-000000000003.pdf', 10) $$,
  '23514', null, 'judul katalog maksimal 300 karakter (sama dengan skema Zod)');

reset role;
select throws_ok(
  $$ delete from public.book_catalog where id = 'c0c0c0c0-0000-4000-8000-000000000001' $$,
  '23503', null, 'katalog yang sudah dipakai pengguna tidak bisa dihapus permanen');

select * from finish();
rollback;
