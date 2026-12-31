-- Keuangan tim (About #251): siapa boleh mencatat, siapa hanya melihat.
begin;
select plan(20);
-- 1 pemilik · 2 admin · 3 editor · 4 pembaca · 5 bukan anggota.
select tests.create_user(('8e000000-0000-4000-8000-00000000000' || n)::uuid, 'm' || n || '@test.local') from generate_series(1, 5) n;
insert into public.spaces (id, user_id, name, kind) values ('8e000000-0000-4000-8000-0000000000a0', '8e000000-0000-4000-8000-000000000001', 'Tim', 'team');
insert into public.space_members (user_id, space_id, role) values
  ('8e000000-0000-4000-8000-000000000002', '8e000000-0000-4000-8000-0000000000a0', 'admin'), ('8e000000-0000-4000-8000-000000000003', '8e000000-0000-4000-8000-0000000000a0', 'editor'), ('8e000000-0000-4000-8000-000000000004', '8e000000-0000-4000-8000-0000000000a0', 'viewer');

select is((select count(*) from pg_policies where tablename in ('space_projects', 'space_money')), 8::bigint, 'empat policy per tabel');
select has_index('public', 'space_money', 'space_money_sync_idx', array['user_id', 'updated_at'], 'index sync');

select tests.act_as('8e000000-0000-4000-8000-000000000002');
select lives_ok($$ insert into public.space_projects (id, user_id, space_id, name, budget)
  values ('8e000000-0000-4000-8000-0000000000b0', '8e000000-0000-4000-8000-000000000002', '8e000000-0000-4000-8000-0000000000a0', 'Label', 5000) $$, 'admin membuat project');
select lives_ok($$ insert into public.space_money (user_id, space_id, kind, amount, entry_date, project_id) values ('8e000000-0000-4000-8000-000000000002', '8e000000-0000-4000-8000-0000000000a0', 'out', 500, '2026-12-29', '8e000000-0000-4000-8000-0000000000b0') $$, 'admin mencatat uang keluar');
select throws_ok($$ insert into public.space_money (user_id, space_id, kind, amount, entry_date) values ('8e000000-0000-4000-8000-000000000002', '8e000000-0000-4000-8000-0000000000a0', 'out', 0, '2026-12-29') $$, '23514', null, 'nominal harus lebih dari nol');
select throws_ok($$ insert into public.space_money (user_id, space_id, kind, amount, entry_date) values ('8e000000-0000-4000-8000-000000000003', '8e000000-0000-4000-8000-0000000000a0', 'in', 1000, '2026-12-29') $$, '42501', null, 'tidak bisa mengatasnamakan orang lain');
select throws_ok($$ insert into public.space_money (user_id, space_id, kind, amount, entry_date, receipt_path, receipt_name) values ('8e000000-0000-4000-8000-000000000002', '8e000000-0000-4000-8000-0000000000a0', 'out', 1000, '2026-12-29', 'ruang-lain/a', 'a') $$, '23514', null, 'nota di folder ruang lain ditolak');

select tests.act_as('8e000000-0000-4000-8000-000000000003');
select lives_ok($$ insert into public.space_money (user_id, space_id, kind, amount, entry_date) values ('8e000000-0000-4000-8000-000000000003', '8e000000-0000-4000-8000-0000000000a0', 'in', 700, '2026-12-29') $$, 'editor mencatat setorannya sendiri');
select throws_ok($$ insert into public.space_money (user_id, space_id, kind, amount, entry_date) values ('8e000000-0000-4000-8000-000000000003', '8e000000-0000-4000-8000-0000000000a0', 'out', 1000, '2026-12-29') $$, '42501', null, 'editor tidak bisa mencatat uang keluar');
select throws_ok($$ update public.space_money set kind = 'out' where user_id = '8e000000-0000-4000-8000-000000000003' $$, '42501', null, 'setoran tidak bisa diubah jadi uang keluar');
update public.space_money set amount = 1 where user_id = '8e000000-0000-4000-8000-000000000002';
select is((select amount from public.space_money where user_id = '8e000000-0000-4000-8000-000000000002'), 500::bigint, 'editor tidak bisa mengubah catatan orang lain');
select throws_ok($$ insert into public.space_projects (user_id, space_id, name) values ('8e000000-0000-4000-8000-000000000003', '8e000000-0000-4000-8000-0000000000a0', 'X') $$, '42501', null, 'editor tidak membuat project');
select ok(public.can_use_space_receipt('8e000000-0000-4000-8000-0000000000a0/x/y', 'editor'), 'editor boleh mengirim nota');

select tests.act_as('8e000000-0000-4000-8000-000000000004');
select is((select count(*) from public.space_money), 2::bigint, 'pembaca melihat semua catatan');
select throws_ok($$ insert into public.space_money (user_id, space_id, kind, amount, entry_date) values ('8e000000-0000-4000-8000-000000000004', '8e000000-0000-4000-8000-0000000000a0', 'in', 1000, '2026-12-29') $$, '42501', null, 'pembaca tidak bisa mencatat');

select tests.act_as('8e000000-0000-4000-8000-000000000005');
select is((select count(*) from public.space_money) + (select count(*) from public.space_projects), 0::bigint, 'bukan anggota tidak melihat apa pun');
select ok(not public.can_use_space_receipt('8e000000-0000-4000-8000-0000000000a0/x/y', 'viewer'), 'bukan anggota tidak bisa membuka nota');

select tests.act_as('8e000000-0000-4000-8000-000000000001');
update public.space_money set amount = 750 where user_id = '8e000000-0000-4000-8000-000000000003';
select is((select amount from public.space_money where user_id = '8e000000-0000-4000-8000-000000000003'), 750::bigint, 'pemilik membetulkan setoran anggota');
delete from public.space_projects;
select is((select count(*) from public.space_money), 2::bigint, 'menghapus project tidak menghapus catatannya');
select is((select count(*) from public.space_money where project_id is null), 2::bigint, 'catatannya pindah ke Umum');

select * from finish();
rollback;
