-- About #167: alarm yang dihentikan darurat bisa dicatat; nilai asing tetap ditolak
begin;
select plan(2);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');

select lives_ok(
  $$ insert into public.wake_logs (user_id, scheduled_for, dismissed_by)
     values ('11111111-1111-1111-1111-111111111111', now(), 'emergency') $$,
  'emergency diterima');
select throws_ok(
  $$ insert into public.wake_logs (user_id, scheduled_for, dismissed_by)
     values ('11111111-1111-1111-1111-111111111111', now(), 'malas') $$,
  '23514', null, 'nilai asing ditolak');

select * from finish();
rollback;
