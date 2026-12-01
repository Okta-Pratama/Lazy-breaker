-- 02-database §7 skenario 10: upload ke folder Storage pengguna lain ditolak
begin;
select plan(2);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.act_as('11111111-1111-1111-1111-111111111111');

select lives_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('book-files', '11111111-1111-1111-1111-111111111111/buku.epub') $$,
  'upload ke folder sendiri boleh');

select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('book-files', '22222222-2222-2222-2222-222222222222/curi.epub') $$,
  '42501', null, 'upload ke folder pengguna lain ditolak');

select * from finish();
rollback;
