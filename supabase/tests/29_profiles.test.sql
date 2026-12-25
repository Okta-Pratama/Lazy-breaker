-- Profil akun (About #179): teman satu tim membaca lewat fungsi, orang luar tidak.
begin;
select plan(18);
-- A pemilik · B anggota · C bukan anggota.
select tests.create_user('7b000000-0000-4000-8000-000000000001', 'pa@test.local');
select tests.create_user('7b000000-0000-4000-8000-000000000002', 'pb@test.local');
select tests.create_user('7b000000-0000-4000-8000-000000000003', 'pc@test.local');
insert into public.spaces (id, user_id, name, kind)
  values ('7b000000-0000-4000-8000-0000000000a0', '7b000000-0000-4000-8000-000000000001', 'Tim', 'team');
insert into public.space_members (user_id, space_id, role)
  values ('7b000000-0000-4000-8000-000000000002', '7b000000-0000-4000-8000-0000000000a0', 'viewer');
update public.profiles
   set display_name = 'Ayu', headline = 'Desainer', bio = 'Halo', cover = 'sky', city = 'Bandung',
       avatar_path = '7b000000-0000-4000-8000-000000000001/baru.jpg'
 where id = '7b000000-0000-4000-8000-000000000001';
insert into storage.objects (bucket_id, name) values
  ('avatars', '7b000000-0000-4000-8000-000000000001/baru.jpg'),
  ('avatars', '7b000000-0000-4000-8000-000000000001/lama.jpg');
insert into public.activity_types (id, user_id, slug, name, icon, color, is_productive) values
  ('7b000000-0000-4000-8000-0000000000e1', '7b000000-0000-4000-8000-000000000001', 'fokus-uji', 'Fokus uji', 'code', '#000000', true),
  ('7b000000-0000-4000-8000-0000000000e2', '7b000000-0000-4000-8000-000000000001', 'santai-uji', 'Santai uji', 'code', '#000000', false);
-- Waktu acuan dibuat relatif ke awal bulan ini, jadi tes tidak bergantung pada tanggal.
insert into public.activity_sessions (user_id, space_id, activity_type_id, source, started_at, ended_at, paused_seconds)
select '7b000000-0000-4000-8000-000000000001', public.personal_space_id('7b000000-0000-4000-8000-000000000001'), t.id::uuid, 'manual', t.at, t.at + interval '10 seconds', t.paused
from (select date_trunc('month', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta' as m) b,
lateral (values
  ('7b000000-0000-4000-8000-0000000000e1', b.m, 4),
  ('7b000000-0000-4000-8000-0000000000e2', b.m, 0),
  ('7b000000-0000-4000-8000-0000000000e1', b.m - interval '1 day', 0)) as t(id, at, paused);

insert into public.notebooks (user_id, space_id, title, deleted_at)
select '7b000000-0000-4000-8000-000000000001', public.personal_space_id('7b000000-0000-4000-8000-000000000001'), t.title, t.gone
from (values ('Basis Data', null::timestamptz), ('Terhapus', now())) as t(title, gone);

-- ---------- Pemilik ----------
select tests.act_as('7b000000-0000-4000-8000-000000000001');
select lives_ok($$ update public.profiles set headline = 'Desainer senior', cover = 'slate' $$, 'pemilik mengubah profilnya');
select throws_ok($$ update public.profiles set cover = 'pelangi' $$, '23514', null, 'sampul harus dari pilihan');
select throws_ok($$ update public.profiles set bio = repeat('a', 241) $$, '23514', null, 'tentang dibatasi 240 huruf');
select is((select show_stats from public.profiles), false, 'angka tertutup sejak awal');

-- ---------- Teman satu tim ----------
select tests.act_as('7b000000-0000-4000-8000-000000000002');
select is((select count(*) from public.profiles where id = '7b000000-0000-4000-8000-000000000001'), 0::bigint,
  'baris profil (kota, koordinat) tetap tertutup');
select results_eq(
  $$ select display_name, headline, bio, cover, focus_seconds, tasks_done, books_written
     from public.space_member_profile('7b000000-0000-4000-8000-0000000000a0', '7b000000-0000-4000-8000-000000000001') $$,
  $$ values ('Ayu'::text, 'Desainer senior'::text, 'Halo'::text, 'slate'::text, null::integer, null::integer, null::integer) $$,
  'teman membaca profil tanpa angka');
select is((select array_agg(name) from storage.objects where bucket_id = 'avatars'),
  array['7b000000-0000-4000-8000-000000000001/baru.jpg'], 'teman membuka foto yang dipakai, bukan foto lama');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('avatars', '7b000000-0000-4000-8000-000000000001/x.jpg') $$,
  '42501', null, 'teman tidak bisa mengunggah ke folder orang lain');
select is((select count(*) from public.space_member_profile(public.personal_space_id('7b000000-0000-4000-8000-000000000002'), '7b000000-0000-4000-8000-000000000001')),
  0::bigint, 'ruang lain tidak bisa dipakai untuk mengintip');

select tests.act_as('7b000000-0000-4000-8000-000000000001');
select lives_ok($$ update public.profiles set show_stats = true $$, 'pemilik membuka angkanya');
select tests.act_as('7b000000-0000-4000-8000-000000000002');
select is((select focus_seconds from public.space_member_profile('7b000000-0000-4000-8000-0000000000a0', '7b000000-0000-4000-8000-000000000001')),
  6, 'fokus: hanya sesi produktif bulan ini, dikurangi jeda');
select is((select tasks_done from public.space_member_profile('7b000000-0000-4000-8000-0000000000a0', '7b000000-0000-4000-8000-000000000001')),
  0, 'tugas selesai bulan ini');
select is((select books_written from public.space_member_profile('7b000000-0000-4000-8000-0000000000a0', '7b000000-0000-4000-8000-000000000001')),
  1, 'jumlah buku yang ditulis sendiri, tanpa yang terhapus');

-- ---------- Bukan anggota ----------
select tests.act_as('7b000000-0000-4000-8000-000000000003');
select is((select count(*) from public.space_member_profile('7b000000-0000-4000-8000-0000000000a0', '7b000000-0000-4000-8000-000000000001')),
  0::bigint, 'orang luar tidak bisa membaca profil');
select is((select count(*) from storage.objects where bucket_id = 'avatars'), 0::bigint, 'orang luar tidak bisa membuka foto');

-- ---------- Sesudah keluar dari tim ----------
select tests.act_as('7b000000-0000-4000-8000-000000000002');
select lives_ok($$ select public.leave_space('7b000000-0000-4000-8000-0000000000a0') $$, 'anggota keluar');
select is((select count(*) from public.space_member_profile('7b000000-0000-4000-8000-0000000000a0', '7b000000-0000-4000-8000-000000000001')),
  0::bigint, 'mantan anggota tidak bisa membaca profil');
select is((select count(*) from storage.objects where bucket_id = 'avatars'), 0::bigint, 'mantan anggota tidak bisa membuka foto');
select * from finish();
rollback;
