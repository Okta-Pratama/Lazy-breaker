-- Asisten (About #279): jatah tidak bisa diakali, dan admin hanya melihat jumlah gabungan.
begin;
select plan(42);
-- 1 pengguna biasa · 2 admin aplikasi · 3 pengguna lain.
select tests.create_user(('9a000000-0000-4000-8000-00000000000' || n)::uuid, 'a' || n || '@test.local') from generate_series(1, 3) n;
insert into public.app_admins (user_id) values ('9a000000-0000-4000-8000-000000000002');
delete from public.assistant_usage;
update public.assistant_limits set enabled = true, photos_per_day = 2, messages_per_day = 1, monthly_budget_micros = 10000;

select is((select assistant from public.user_settings where user_id = '9a000000-0000-4000-8000-000000000001'), '{}'::jsonb, 'Asisten mati sejak awal');
select ok((select relrowsecurity from pg_class where oid = 'public.assistant_limits'::regclass), 'RLS di assistant_limits');
select ok((select relrowsecurity from pg_class where oid = 'public.assistant_usage'::regclass), 'RLS di assistant_usage');
select throws_ok($$ insert into public.assistant_limits default values $$, '23505', null, 'batasnya hanya satu baris');

-- Server memesan dan menyelesaikan.
select is(public.assistant_reserve('9a000000-0000-4000-8000-000000000001', true, 2000)->>'ok', 'true', 'foto pertama boleh');
select is((select cost_micros from public.assistant_usage), 2000::bigint, 'biayanya dipesan dulu');
select public.assistant_settle('9a000000-0000-4000-8000-000000000001', public.assistant_today('9a000000-0000-4000-8000-000000000001'), true, 2000, 300, false);
select is((select cost_micros from public.assistant_usage), 300::bigint, 'diganti biaya sebenarnya');
select is(public.assistant_reserve('9a000000-0000-4000-8000-000000000001', true, 2000)->>'ok', 'true', 'foto kedua boleh');
select is(public.assistant_reserve('9a000000-0000-4000-8000-000000000001', true, 2000)->>'reason', 'photos', 'foto ketiga ditolak');
select public.assistant_settle('9a000000-0000-4000-8000-000000000001', public.assistant_today('9a000000-0000-4000-8000-000000000001'), true, 2000, 0, true);
select is((select photos from public.assistant_usage), 1, 'jatah kembali bila AI gagal');
select is(public.assistant_reserve('9a000000-0000-4000-8000-000000000001', false, 2000)->>'ok', 'true', 'pesan punya jatah sendiri');
select is(public.assistant_reserve('9a000000-0000-4000-8000-000000000001', false, 2000)->>'reason', 'messages', 'pesan kedua ditolak');
select is(public.assistant_reserve('9a000000-0000-4000-8000-000000000003', true, 9000)->>'reason', 'budget', 'batas biaya berlaku untuk semua orang');
update public.assistant_limits set enabled = false;
select is(public.assistant_reserve('9a000000-0000-4000-8000-000000000003', true, 1)->>'reason', 'off', 'dimatikan admin');
update public.assistant_limits set enabled = true;

-- Pengguna biasa.
select tests.act_as('9a000000-0000-4000-8000-000000000001');
select is(public.assistant_status(), '{"enabled": true, "money": true, "plans": false, "budgetReached": false, "photosPerDay": 2, "messagesPerDay": 1, "photosUsed": 1, "messagesUsed": 1}'::jsonb, 'melihat sisa jatahnya');
select is((select count(*) from public.assistant_usage), 1::bigint, 'melihat pemakaiannya sendiri');
select throws_ok($$ update public.assistant_usage set photos = 0 $$, '42501', null, 'tidak bisa mengisi ulang jatahnya');
select throws_ok($$ delete from public.assistant_usage $$, '42501', null, 'tidak bisa menghapus pemakaiannya');
select throws_ok($$ insert into public.assistant_usage (user_id, usage_date) values ('9a000000-0000-4000-8000-000000000001', '2020-01-01') $$, '42501', null, 'tidak bisa menambah pemakaian');
select throws_ok($$ select * from public.assistant_limits $$, '42501', null, 'tabel batas tertutup');
select throws_ok($$ select public.assistant_settle('9a000000-0000-4000-8000-000000000001', '2026-01-01', true, 1, 0, true) $$, '42501', null, 'tidak bisa mengembalikan jatah sendiri');
select throws_ok($$ select public.assistant_reserve('9a000000-0000-4000-8000-000000000003', true, 1) $$, '42501', null, 'tidak bisa menghabiskan jatah orang lain');
select throws_ok($$ select public.assistant_admin_summary() $$, '42501', null, 'bukan admin tidak melihat ringkasan');
select throws_ok($$ select public.assistant_set_limits('all', 'all', 50, 200, 100000000) $$, '42501', null, 'bukan admin tidak mengubah batas');

select tests.act_as('9a000000-0000-4000-8000-000000000003');
select is((select count(*) from public.assistant_usage), 0::bigint, 'pemakaian orang lain tidak terlihat');

-- Admin.
select tests.act_as('9a000000-0000-4000-8000-000000000002');
select is(public.assistant_admin_summary()->'month', '{"costMicros": 2300, "photos": 1, "messages": 1, "users": 1}'::jsonb, 'admin melihat jumlah gabungan');
select lives_ok($$ select public.assistant_set_limits('off', 'off', 3, 10, 2000000) $$, 'admin mengubah batas');
select is(public.assistant_admin_summary()->'limits', '{"enabled": false, "moneyAccess": "off", "plansAccess": "off", "photosPerDay": 3, "messagesPerDay": 10, "monthlyBudgetMicros": 2000000}'::jsonb, 'batas barunya berlaku');
select throws_ok($$ select public.assistant_set_limits('all', 'all', 999, 10, 1) $$, '23514', null, 'batas yang keterlaluan ditolak');

-- Kemampuan dibuka sendiri-sendiri (About #286).
select throws_ok($$ select public.assistant_set_limits('all', 'siapa saja', 3, 10, 1) $$, '23514', null, 'pilihan yang tidak dikenal ditolak');
select lives_ok($$ select public.assistant_set_limits('all', 'admin', 3, 10, 2000000) $$, 'tugas, jadwal, dan alarm untuk admin saja');
select is(public.assistant_status()->>'plans', 'true', 'admin bisa mencobanya');
select throws_ok($$ select public.assistant_access('9a000000-0000-4000-8000-000000000001') $$, '42501', null, 'hanya server yang bertanya untuk orang lain');
select lives_ok($$ select public.admin_set_quota('9a000000-0000-4000-8000-000000000003', 10, 20) $$, 'jatah perorangan');
select is(jsonb_path_query_array(public.assistant_admin_summary()->'people', '$[*].id'), '["9a000000-0000-4000-8000-000000000003"]'::jsonb, 'hanya yang jatahnya diatur sendiri yang bernama');
select is(public.assistant_admin_summary()->'people'->0->>'photosPerDay', '10', 'beserta jatahnya');
select tests.act_as('9a000000-0000-4000-8000-000000000001');
select is(public.assistant_status()->>'plans', 'false', 'pengguna biasa belum');
select is(public.assistant_status()->>'money', 'true', 'uangnya tetap jalan');
select tests.act_as('9a000000-0000-4000-8000-000000000002');
select lives_ok($$ select public.assistant_set_limits('off', 'all', 3, 10, 2000000) $$, 'uang dimatikan, sisanya dibuka');
select tests.act_as('9a000000-0000-4000-8000-000000000001');
select is(public.assistant_status()->>'money', 'false', 'uang tidak bisa dipakai');
select is(public.assistant_status()->>'plans', 'true', 'tugas, jadwal, dan alarm bisa');
select is(public.assistant_status()->>'enabled', 'true', 'Asistennya tetap menyala');

select * from finish();
rollback;
