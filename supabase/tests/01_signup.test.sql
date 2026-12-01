-- 02-database §7 skenario 1: pendaftaran membuat data awal
begin;
select plan(5);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');

select is((select count(*) from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  1::bigint, 'profil dibuat');
select is((select count(*) from public.user_settings where user_id = '11111111-1111-1111-1111-111111111111'),
  1::bigint, 'user_settings dibuat');
select is((select count(*) from public.activity_types where user_id = '11111111-1111-1111-1111-111111111111'),
  7::bigint, '7 jenis aktivitas');
select is((select count(*) from public.boards where user_id = '11111111-1111-1111-1111-111111111111'),
  1::bigint, '1 board');
select is((select count(*) from public.board_columns where user_id = '11111111-1111-1111-1111-111111111111'),
  3::bigint, '3 kolom board');

select * from finish();
rollback;
