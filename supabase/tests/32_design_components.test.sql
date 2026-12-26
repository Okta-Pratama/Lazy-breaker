-- Komponen saya (About #192): hanya pemilik, isinya harus berbentuk papan, dan ukurannya dibatasi.
begin;
select plan(9);
select tests.create_user('7c000000-0000-4000-8000-000000000001', 'ka@test.local');
select tests.create_user('7c000000-0000-4000-8000-000000000002', 'kb@test.local');

select tests.act_as('7c000000-0000-4000-8000-000000000001');
select lives_ok(
  $$ insert into public.design_components (id, user_id, name, content)
     values ('7c000000-0000-4000-8000-0000000000c1', '7c000000-0000-4000-8000-000000000001', 'Kepala', '{"elements": [], "files": {}}') $$,
  'pemilik menyimpan komponen');
select throws_ok(
  $$ insert into public.design_components (user_id, name, content)
     values ('7c000000-0000-4000-8000-000000000001', '', '{"elements": []}') $$,
  '23514', null, 'nama wajib diisi');
select throws_ok(
  $$ insert into public.design_components (user_id, name, content)
     values ('7c000000-0000-4000-8000-000000000001', 'Salah', '{"elements": 1}') $$,
  '23514', null, 'isi harus daftar benda');
select throws_ok(
  $$ insert into public.design_components (user_id, name, content)
     values ('7c000000-0000-4000-8000-000000000001', 'Besar', jsonb_build_object('elements', '[]'::jsonb, 'x', repeat('a', 500001))) $$,
  '23514', null, 'isi dibatasi 500.000 byte');

select tests.act_as('7c000000-0000-4000-8000-000000000002');
select is((select count(*) from public.design_components), 0::bigint, 'orang lain tidak melihatnya');
update public.design_components set name = 'Diretas';
delete from public.design_components;
select throws_ok(
  $$ insert into public.design_components (user_id, name, content)
     values ('7c000000-0000-4000-8000-000000000001', 'Titipan', '{"elements": []}') $$,
  '42501', null, 'tidak bisa menulis atas nama orang lain');

select tests.act_as('7c000000-0000-4000-8000-000000000001');
select is((select name from public.design_components), 'Kepala', 'tidak bisa diubah atau dihapus orang lain');
select lives_ok($$ update public.design_components set name = 'Kepala halaman' $$, 'pemilik mengganti nama');
select lives_ok($$ update public.design_components set deleted_at = now() $$, 'pemilik menghapus');

select * from finish();
rollback;
