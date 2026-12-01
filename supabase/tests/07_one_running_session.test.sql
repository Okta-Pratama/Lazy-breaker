-- 02-database §7 skenario 7: dua sesi berjalan bersamaan ditolak index unik
begin;
select plan(2);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.act_as('11111111-1111-1111-1111-111111111111');

insert into public.activity_sessions (user_id, activity_type_id, started_at)
  select user_id, id, now() - interval '30 minutes' from public.activity_types where slug = 'ngoding';

select throws_ok(
  $$ insert into public.activity_sessions (user_id, activity_type_id, started_at)
     select user_id, id, now() from public.activity_types where slug = 'membaca' $$,
  '23505', null, 'sesi berjalan kedua ditolak');

update public.activity_sessions set ended_at = now() where ended_at is null;

select lives_ok(
  $$ insert into public.activity_sessions (user_id, activity_type_id, started_at)
     select user_id, id, now() from public.activity_types where slug = 'membaca' $$,
  'setelah sesi lama dihentikan, sesi baru boleh dimulai');

select * from finish();
rollback;
