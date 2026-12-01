-- 02-database §7 skenario 3: insert/update dengan user_id orang lain ditolak RLS
begin;
select plan(2);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'b@test.local');

select tests.act_as('11111111-1111-1111-1111-111111111111');

select throws_ok(
  $$ insert into public.boards (user_id, title)
     values ('22222222-2222-2222-2222-222222222222', 'Titipan') $$,
  '42501', null, 'insert dengan user_id B ditolak');

select throws_ok(
  $$ update public.boards set user_id = '22222222-2222-2222-2222-222222222222'
     where user_id = '11111111-1111-1111-1111-111111111111' $$,
  '42501', null, 'memindahkan baris ke user_id B ditolak');

select * from finish();
rollback;
