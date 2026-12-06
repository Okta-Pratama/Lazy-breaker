-- Fase 2: katalog bersama hanya ditulis admin; admin tidak bisa mengangkat dirinya sendiri;
-- device_id di reading_progress dijaga FK komposit.
begin;
select plan(12);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.create_user('99999999-9999-9999-9999-999999999999', 'admin@test.local');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'b@test.local');

-- Admin hanya bisa dibuat lewat SQL (superuser / service role).
insert into public.app_admins (user_id) values ('99999999-9999-9999-9999-999999999999');
insert into public.book_catalog (id, title, author, external_url)
  values ('c0c0c0c0-0000-4000-8000-000000000001', 'Buku Katalog', 'Penulis', 'https://contoh.test/a.pdf');
insert into public.book_catalog (id, title, external_url, deleted_at)
  values ('c0c0c0c0-0000-4000-8000-000000000002', 'Sudah Dihapus', 'https://contoh.test/b.pdf', now());

-- ---------- Pengguna biasa ----------
select tests.act_as('11111111-1111-1111-1111-111111111111');

select is(public.is_app_admin(), false, 'pengguna biasa bukan admin');
select is(tests.count_visible('book_catalog'), 1::bigint,
  'pengguna biasa melihat katalog yang belum dihapus');

select throws_ok(
  $$ insert into public.book_catalog (title, external_url) values ('Nyusup', 'https://x.test/a.pdf') $$,
  '42501', null, 'pengguna biasa tidak bisa menambah katalog');

update public.book_catalog set title = 'Diubah' where id = 'c0c0c0c0-0000-4000-8000-000000000001';
select is(
  (select title from public.book_catalog where id = 'c0c0c0c0-0000-4000-8000-000000000001'),
  'Buku Katalog', 'pengguna biasa tidak bisa mengubah katalog');

select throws_ok(
  $$ insert into public.app_admins (user_id) values ('11111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'pengguna tidak bisa menjadikan dirinya admin');

-- ---------- Admin ----------
select tests.act_as('99999999-9999-9999-9999-999999999999');

select is(public.is_app_admin(), true, 'admin dikenali');
select lives_ok(
  $$ insert into public.book_catalog (title, external_url) values ('Baru', 'https://contoh.test/c.pdf') $$,
  'admin bisa menambah katalog');
select lives_ok(
  $$ update public.book_catalog set title = 'Judul Baru' where id = 'c0c0c0c0-0000-4000-8000-000000000001' $$,
  'admin bisa mengubah katalog');
select is(tests.count_visible('book_catalog'), 3::bigint,
  'admin juga melihat katalog yang sudah dihapus (untuk dipulihkan)');
select throws_ok(
  $$ insert into public.book_catalog (title, external_url) values ('URL aneh', 'javascript:alert(1)') $$,
  '23514', null, 'URL katalog wajib http(s)');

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

select * from finish();
rollback;
