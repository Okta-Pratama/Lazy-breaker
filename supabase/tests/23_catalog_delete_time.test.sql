-- deleted_at katalog memakai jam server (About #146).
begin;
select plan(3);
select tests.create_user('99999999-9999-9999-9999-999999999999', 'admin@test.local');
insert into public.app_admins (user_id) values ('99999999-9999-9999-9999-999999999999');
insert into public.book_catalog (id, title, author, format, file_path, file_size_bytes)
  values ('c0c0c0c0-0000-4000-8000-000000000031', 'Buku Hapus', 'Penulis', 'pdf',
          'catalog/c0c0c0c0-0000-4000-8000-000000000031.pdf', 1024);

select tests.act_as_confirmed('99999999-9999-9999-9999-999999999999');
-- Jam perangkat admin salah setahun ke belakang.
update public.book_catalog set deleted_at = '2025-01-01T00:00:00Z'
  where id = 'c0c0c0c0-0000-4000-8000-000000000031';
reset role;
select is(
  (select deleted_at from public.book_catalog where id = 'c0c0c0c0-0000-4000-8000-000000000031'),
  now(), 'deleted_at diganti jam server');

update public.book_catalog set deleted_at = '2030-01-01T00:00:00Z'
  where id = 'c0c0c0c0-0000-4000-8000-000000000031';
select is(
  (select deleted_at from public.book_catalog where id = 'c0c0c0c0-0000-4000-8000-000000000031'),
  now(), 'waktu hapus yang sudah ada tidak bisa ditimpa');

update public.book_catalog set deleted_at = null
  where id = 'c0c0c0c0-0000-4000-8000-000000000031';
select is(
  (select deleted_at from public.book_catalog where id = 'c0c0c0c0-0000-4000-8000-000000000031'),
  null, 'buku katalog bisa dipulihkan');

select * from finish();
rollback;
