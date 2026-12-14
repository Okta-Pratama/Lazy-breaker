-- Fase 5D: keuangan pribadi (12-fitur-keuangan §7, §8).
begin;
select plan(20);

select tests.create_user('a1111111-1111-4111-8111-11111111f1a0', 'fa@test.local');
select tests.create_user('b2222222-2222-4222-8222-22222222f1b0', 'fb@test.local');

-- ---------- Data milik A ----------
select tests.act_as('a1111111-1111-4111-8111-11111111f1a0');
select lives_ok(
  $$ insert into public.finance_goals (id, user_id, name, target_amount)
     values ('f0a10000-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-11111111f1a0', 'Laptop', 12000000) $$,
  'A membuat target');
select lives_ok(
  $$ insert into public.finance_pockets (id, user_id, name, rule, rule_value, priority)
     values ('f0b10000-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-11111111f1a0', 'Kebutuhan', 'percent', 5000, 1),
            ('f0b10000-0000-4000-8000-000000000002', 'a1111111-1111-4111-8111-11111111f1a0', 'Cicilan', 'fixed', 1500000, 0) $$,
  'A membuat pos percent & fixed');
select lives_ok(
  $$ insert into public.finance_pockets (id, user_id, parent_id, name, rule, rule_value, is_daily)
     values ('f0b10000-0000-4000-8000-000000000003', 'a1111111-1111-4111-8111-11111111f1a0',
             'f0b10000-0000-4000-8000-000000000001', 'Makan', 'percent', 6000, true) $$,
  'sub-pos satu level boleh');
select throws_ok(
  $$ insert into public.finance_pockets (user_id, parent_id, name, rule)
     values ('a1111111-1111-4111-8111-11111111f1a0', 'f0b10000-0000-4000-8000-000000000003', 'Sarapan', 'remainder') $$,
  '23514', 'FINANCE_POCKET_ONE_LEVEL', 'sub-pos dua level ditolak');
select throws_ok(
  $$ update public.finance_pockets set parent_id = 'f0b10000-0000-4000-8000-000000000002'
     where id = 'f0b10000-0000-4000-8000-000000000001' $$,
  '23514', 'FINANCE_POCKET_ONE_LEVEL', 'pos yang punya anak tidak bisa menjadi anak');
select throws_ok(
  $$ insert into public.finance_pockets (user_id, name, rule, rule_value)
     values ('a1111111-1111-4111-8111-11111111f1a0', 'Salah', 'percent', 10001) $$,
  '23514', null, 'persen di atas 100% (10000 basis poin) ditolak');
select throws_ok(
  $$ insert into public.finance_expenses (user_id, pocket_id, amount, spent_at)
     values ('a1111111-1111-4111-8111-11111111f1a0', 'f0b10000-0000-4000-8000-000000000003', 0, now()) $$,
  '23514', null, 'pengeluaran Rp0 ditolak');
select lives_ok(
  $$ insert into public.finance_expenses (user_id, pocket_id, amount, spent_at)
     values ('a1111111-1111-4111-8111-11111111f1a0', 'f0b10000-0000-4000-8000-000000000003', 25000, now()) $$,
  'pengeluaran biasa tersimpan');
select lives_ok(
  $$ insert into public.finance_incomes (user_id, amount, received_on, period_start, kind)
     values ('a1111111-1111-4111-8111-11111111f1a0', 8000000, '2026-11-25', '2026-11-25', 'salary') $$,
  'gaji periode 25 Nov tersimpan');
select throws_ok(
  $$ insert into public.finance_incomes (user_id, amount, received_on, period_start, kind)
     values ('a1111111-1111-4111-8111-11111111f1a0', 8000000, '2026-11-26', '2026-11-25', 'salary') $$,
  '23505', null, 'gaji kedua di periode yang sama ditolak');
select lives_ok(
  $$ insert into public.finance_incomes (user_id, amount, received_on, period_start, kind)
     values ('a1111111-1111-4111-8111-11111111f1a0', 500000, '2026-12-01', '2026-11-25', 'other') $$,
  'pemasukan lain di periode yang sama boleh');
select lives_ok(
  $$ insert into public.finance_transfers (user_id, from_pocket_id, to_pocket_id, amount, kind, period_start)
     values ('a1111111-1111-4111-8111-11111111f1a0', 'f0b10000-0000-4000-8000-000000000001',
             'f0b10000-0000-4000-8000-000000000001', -120000, 'rollover', '2026-12-25') $$,
  'penutupan periode minus (carry) tersimpan');
select throws_ok(
  $$ insert into public.finance_transfers (user_id, from_pocket_id, to_pocket_id, amount, kind, period_start)
     values ('a1111111-1111-4111-8111-11111111f1a0', 'f0b10000-0000-4000-8000-000000000001',
             'f0b10000-0000-4000-8000-000000000001', 5000, 'rollover', '2026-12-25') $$,
  '23505', null, 'penutupan kedua untuk pos & periode yang sama ditolak');
select throws_ok(
  $$ insert into public.finance_transfers (user_id, from_pocket_id, to_goal_id, amount, kind, period_start)
     values ('a1111111-1111-4111-8111-11111111f1a0', 'f0b10000-0000-4000-8000-000000000002',
             'f0a10000-0000-4000-8000-000000000001', -1, 'manual', '2026-11-25') $$,
  '23514', null, 'transfer manual minus ditolak');
select lives_ok(
  $$ insert into public.finance_transfers (user_id, from_pocket_id, to_goal_id, amount, kind, period_start)
     values ('a1111111-1111-4111-8111-11111111f1a0', 'f0b10000-0000-4000-8000-000000000002',
             'f0a10000-0000-4000-8000-000000000001', 200000, 'manual', '2026-11-25') $$,
  'transfer manual ke target tersimpan');

-- ---------- B tidak bisa melihat atau menyentuh milik A ----------
select tests.act_as('b2222222-2222-4222-8222-22222222f1b0');
select is((select count(*) from public.finance_pockets)::int, 0, 'B tidak melihat pos A');
select is((select count(*) from public.finance_expenses)::int, 0, 'B tidak melihat pengeluaran A');
select throws_ok(
  $$ insert into public.finance_expenses (user_id, pocket_id, amount, spent_at)
     values ('b2222222-2222-4222-8222-22222222f1b0', 'f0b10000-0000-4000-8000-000000000001', 10000, now()) $$,
  '23503', null, 'B tidak bisa mencatat pengeluaran ke pos A (FK komposit)');
select throws_ok(
  $$ insert into public.finance_incomes (user_id, amount, received_on, period_start, kind)
     values ('a1111111-1111-4111-8111-11111111f1a0', 1, '2026-12-01', '2026-11-25', 'other') $$,
  '42501', null, 'B tidak bisa menulis atas nama A');
update public.finance_goals set name = 'Diretas' where id = 'f0a10000-0000-4000-8000-000000000001';
select tests.act_as('a1111111-1111-4111-8111-11111111f1a0');
select is((select name from public.finance_goals where id = 'f0a10000-0000-4000-8000-000000000001'),
  'Laptop', 'update B atas target A tidak berpengaruh');

select * from finish();
rollback;
