-- Kelola Pengguna (About #283): semua diperiksa server, dan setiap tindakan admin tercatat.
begin;
select plan(43);
-- 1 pengguna biasa · 2 admin · 3 pengguna lain.
select tests.create_user(('9b000000-0000-4000-8000-00000000000' || n)::uuid, 'kelola' || n || '@test.local') from generate_series(1, 3) n;
update public.profiles set display_name = 'Rani Putri' where id = '9b000000-0000-4000-8000-000000000001';
delete from public.app_admins;
insert into public.app_admins (user_id) values ('9b000000-0000-4000-8000-000000000002');
delete from public.assistant_usage;
update public.assistant_limits set enabled = true, photos_per_day = 1, messages_per_day = 1, monthly_budget_micros = 1000000;
insert into auth.sessions (id, user_id, created_at, updated_at)
  values (gen_random_uuid(), '9b000000-0000-4000-8000-000000000001', now(), now());

-- Masuk sebagai admin; `p_fresh` = kata sandinya baru saja dimasukkan.
create function pg_temp.act_as_admin(p_fresh boolean) returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform tests.act_as('9b000000-0000-4000-8000-000000000002');
  perform set_config('request.jwt.claims', json_build_object(
    'sub', '9b000000-0000-4000-8000-000000000002', 'role', 'authenticated',
    'amr', json_build_array(json_build_object('method', 'password', 'timestamp',
      extract(epoch from now())::bigint - case when p_fresh then 60 else 3600 end)))::text, true);
end;
$$;

select ok((select relrowsecurity from pg_class where oid = 'public.assistant_quotas'::regclass), 'RLS di assistant_quotas');
select ok((select relrowsecurity from pg_class where oid = 'public.admin_actions'::regclass), 'RLS di admin_actions');

-- Pengguna biasa.
select tests.act_as('9b000000-0000-4000-8000-000000000001');
select throws_ok($$ select public.admin_users('', 'all', 50) $$, '42501', null, 'bukan admin tidak melihat daftar');
select throws_ok($$ select public.admin_user('9b000000-0000-4000-8000-000000000003') $$, '42501', null, 'bukan admin tidak melihat rincian');
select throws_ok($$ select public.admin_set_quota('9b000000-0000-4000-8000-000000000001', 50, 200) $$, '42501', null, 'tidak bisa menaikkan jatah sendiri');
select throws_ok($$ select public.admin_set_admin('9b000000-0000-4000-8000-000000000001', true) $$, '42501', null, 'tidak bisa mengangkat diri sendiri');
select throws_ok($$ select public.admin_set_disabled('9b000000-0000-4000-8000-000000000003', true) $$, '42501', null, 'tidak bisa menonaktifkan orang lain');
select throws_ok($$ select * from public.assistant_quotas $$, '42501', null, 'tabel jatah khusus tertutup');
select throws_ok($$ select * from public.admin_actions $$, '42501', null, 'riwayat tertutup');
select throws_ok($$ insert into public.assistant_quotas values ('9b000000-0000-4000-8000-000000000001', 50, 200) $$, '42501', null, 'jatah khusus tidak bisa ditulis langsung');

-- Admin membaca.
select pg_temp.act_as_admin(false);
select is(public.admin_users('RANI', 'all', 50)->'users'->0->>'email', 'kelola1@test.local', 'cari nama tanpa peduli huruf besar');
select is(public.admin_users('kelola', 'all', 50)->>'matching', '3', 'cari lewat email');
select is(jsonb_array_length(public.admin_users('kelola', 'all', 2)->'users'), 2, 'jumlah yang dikirim dibatasi');
select is(public.admin_users('%', 'all', 50)->>'matching', '0', 'tanda persen dicari apa adanya');
select is(public.admin_users('', 'admin', 50)->>'matching', '1', 'saring admin');
select is(public.admin_users('', 'disabled', 50)->'users' @> '[{"email": "kelola1@test.local"}]', false, 'belum ada yang nonaktif');
select is((select array_agg(k order by k) from jsonb_object_keys(public.admin_users('RANI', 'all', 1)->'users'->0) k),
  array['admin','createdAt','disabled','email','id','lastSignInAt','messagesToday','name','photosToday'], 'hanya data akun, tanpa isi milik pengguna');
select is(public.admin_user('9b000000-0000-4000-8000-000000000009'), null, 'akun yang tidak ada');
select is(public.admin_user('9b000000-0000-4000-8000-000000000001')->'quota', 'null'::jsonb, 'awalnya ikut jatah umum');
select is(public.admin_user('9b000000-0000-4000-8000-000000000002')->>'onlyAdmin', 'true', 'satu-satunya admin ditandai');

-- Jatah khusus.
select lives_ok($$ select public.admin_set_quota('9b000000-0000-4000-8000-000000000001', 2, 0) $$, 'admin mengatur jatah khusus');
select lives_ok($$ select public.admin_set_quota('9b000000-0000-4000-8000-000000000001', 2, 0) $$, 'angka yang sama tidak masalah');
select throws_ok($$ select public.admin_set_quota('9b000000-0000-4000-8000-000000000001', 51, 0) $$, '23514', null, 'jatah yang keterlaluan ditolak');
select throws_ok($$ select public.admin_set_quota('9b000000-0000-4000-8000-000000000001', 5, null) $$, '23502', null, 'setengah kosong ditolak');
select is(public.admin_user('9b000000-0000-4000-8000-000000000001')->'history'->0->'detail',
  '{"photosFrom": 1, "photosTo": 2, "messagesFrom": 1, "messagesTo": 0}'::jsonb, 'riwayat mencatat dari dan menjadi');
select is(jsonb_array_length(public.admin_user('9b000000-0000-4000-8000-000000000001')->'history'), 1, 'yang tidak berubah tidak dicatat');

-- Kata sandi lama: tindakan berisiko ditolak.
select throws_ok($$ select public.admin_set_admin('9b000000-0000-4000-8000-000000000003', true) $$, 'P0001', 'confirm_password', 'mengangkat admin meminta kata sandi');
select throws_ok($$ select public.admin_set_disabled('9b000000-0000-4000-8000-000000000001', true) $$, 'P0001', 'confirm_password', 'menonaktifkan meminta kata sandi');

select pg_temp.act_as_admin(true);
select throws_ok($$ select public.admin_set_admin('9b000000-0000-4000-8000-000000000002', false) $$, 'P0001', 'last_admin', 'admin terakhir tidak bisa dicabut');
select throws_ok($$ select public.admin_set_disabled('9b000000-0000-4000-8000-000000000002', true) $$, 'P0001', 'is_admin', 'admin tidak bisa dinonaktifkan');
select lives_ok($$ select public.admin_set_disabled('9b000000-0000-4000-8000-000000000001', true) $$, 'akun dinonaktifkan');
select throws_ok($$ select public.admin_set_admin('9b000000-0000-4000-8000-000000000001', true) $$, 'P0001', 'account_disabled', 'akun nonaktif tidak bisa jadi admin');
select is(public.admin_users('', 'disabled', 50)->'users' @> '[{"email": "kelola1@test.local"}]', true, 'masuk saringan nonaktif');

select set_config('role', 'postgres', true);
select is((select count(*) from auth.sessions where user_id = '9b000000-0000-4000-8000-000000000001'), 0::bigint, 'sesinya dihapus');
select is((select count(*) from public.profiles where id = '9b000000-0000-4000-8000-000000000001'), 1::bigint, 'datanya utuh');
select is(public.assistant_reserve('9b000000-0000-4000-8000-000000000001', false, 1)->>'reason', 'messages', 'jatah khusus nol menghentikan');
select is(public.assistant_reserve('9b000000-0000-4000-8000-000000000001', true, 1)->>'ok', 'true', 'foto pertama');
select is(public.assistant_reserve('9b000000-0000-4000-8000-000000000001', true, 1)->>'ok', 'true', 'foto kedua, di atas jatah umum');

select pg_temp.act_as_admin(true);
select public.admin_set_disabled('9b000000-0000-4000-8000-000000000001', false);
select public.admin_set_quota('9b000000-0000-4000-8000-000000000001', null, null);
select is(public.admin_user('9b000000-0000-4000-8000-000000000001')->>'disabled', 'false', 'diaktifkan lagi');
select is(public.admin_user('9b000000-0000-4000-8000-000000000001')->'quota', 'null'::jsonb, 'kembali ikut jatah umum');
select lives_ok($$ select public.admin_set_admin('9b000000-0000-4000-8000-000000000003', true) $$, 'mengangkat admin');
select lives_ok($$ select public.admin_set_admin('9b000000-0000-4000-8000-000000000002', false) $$, 'mencabut diri sendiri setelah ada admin lain');

select set_config('role', 'postgres', true);
select is((select count(*) from public.admin_actions where actor_id = '9b000000-0000-4000-8000-000000000002'), 6::bigint, 'semua tindakan tercatat');
select * from finish();
rollback;
