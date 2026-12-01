-- 02-database §7 skenario 8: dua baris `base` kuota di hari yang sama ditolak
begin;
select plan(2);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.act_as('11111111-1111-1111-1111-111111111111');

insert into public.quota_ledger (user_id, ledger_date, delta_minutes, reason)
  values ('11111111-1111-1111-1111-111111111111', '2026-12-01', 60, 'base');
insert into public.quota_ledger (user_id, ledger_date, delta_minutes, reason, ref_id)
  values ('11111111-1111-1111-1111-111111111111', '2026-12-01', 5, 'emergency_unlock',
          'aaaaaaaa-0000-4000-8000-000000000001');

select throws_ok(
  $$ insert into public.quota_ledger (user_id, ledger_date, delta_minutes, reason)
     values ('11111111-1111-1111-1111-111111111111', '2026-12-01', 60, 'base') $$,
  '23505', null, 'base kedua di hari yang sama ditolak');

select throws_ok(
  $$ insert into public.quota_ledger (user_id, ledger_date, delta_minutes, reason, ref_id)
     values ('11111111-1111-1111-1111-111111111111', '2026-12-01', 5, 'emergency_unlock',
             'aaaaaaaa-0000-4000-8000-000000000001') $$,
  '23505', null, 'entri ganda untuk ref yang sama ditolak');

select * from finish();
rollback;
