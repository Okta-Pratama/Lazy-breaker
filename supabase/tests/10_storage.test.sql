-- 02-database §7 skenario 10: upload ke folder Storage pengguna lain ditolak.
-- Sejak About #62 pengguna tidak mengunggah buku sendiri, jadi folder pribadi diuji di `avatars`;
-- aturan folder katalog ada di 16_catalog_files.
begin;
select plan(2);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.act_as('11111111-1111-1111-1111-111111111111');

select lives_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('avatars', '11111111-1111-1111-1111-111111111111/foto.png') $$,
  'upload ke folder sendiri boleh');

select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('avatars', '22222222-2222-2222-2222-222222222222/curi.png') $$,
  '42501', null, 'upload ke folder pengguna lain ditolak');

select * from finish();
rollback;
