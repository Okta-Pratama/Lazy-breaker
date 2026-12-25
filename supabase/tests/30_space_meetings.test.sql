-- Rapat tim (About #180): siapa boleh membuat, siapa boleh menjawab, dan tautannya aman.
begin;
select plan(18);
-- A owner · B editor · C pembaca · D bukan anggota.
select tests.create_user('8a000000-0000-4000-8000-000000000001', 'ma@test.local');
select tests.create_user('8a000000-0000-4000-8000-000000000002', 'mb@test.local');
select tests.create_user('8a000000-0000-4000-8000-000000000003', 'mc@test.local');
select tests.create_user('8a000000-0000-4000-8000-000000000004', 'md@test.local');
insert into public.spaces (id, user_id, name, kind)
  values ('8a000000-0000-4000-8000-0000000000a0', '8a000000-0000-4000-8000-000000000001', 'Tim', 'team');
insert into public.space_members (user_id, space_id, role) values
  ('8a000000-0000-4000-8000-000000000002', '8a000000-0000-4000-8000-0000000000a0', 'editor'),
  ('8a000000-0000-4000-8000-000000000003', '8a000000-0000-4000-8000-0000000000a0', 'viewer');

select has_index('public', 'space_meetings', 'space_meetings_sync_idx', array['user_id', 'updated_at'], 'index sync rapat');
select has_index('public', 'space_meeting_replies', 'space_meeting_replies_sync_idx', array['user_id', 'updated_at'], 'index sync jawaban');
select is((select count(*) from pg_policies where tablename in ('space_meetings', 'space_meeting_replies')), 8::bigint, 'empat policy per tabel');

-- ---------- Editor ----------
select tests.act_as('8a000000-0000-4000-8000-000000000002');
select lives_ok(
  $$ insert into public.space_meetings (id, user_id, space_id, title, start_date, start_time, link)
     values ('8a000000-0000-4000-8000-0000000000b0', '8a000000-0000-4000-8000-000000000002',
             '8a000000-0000-4000-8000-0000000000a0', 'Rapat pekanan', '2026-12-28', '09:00', 'https://meet.example.com/abc') $$,
  'editor membuat rapat');
select throws_ok(
  $$ update public.space_meetings set link = 'javascript:alert(1)' $$, '23514', null, 'tautan selain http(s) ditolak');
select throws_ok(
  $$ update public.space_meetings set until_date = '2026-12-01' $$, '23514', null, 'batas akhir tidak boleh sebelum mulai');
select throws_ok(
  $$ insert into public.space_meetings (user_id, space_id, title, start_date, start_time)
     values ('8a000000-0000-4000-8000-000000000001', '8a000000-0000-4000-8000-0000000000a0', 'Palsu', '2026-12-28', '09:00') $$,
  '42501', null, 'tidak bisa mengatasnamakan orang lain');

-- ---------- Pembaca ----------
select tests.act_as('8a000000-0000-4000-8000-000000000003');
select is((select count(*) from public.space_meetings), 1::bigint, 'pembaca melihat rapat');
select throws_ok(
  $$ insert into public.space_meetings (user_id, space_id, title, start_date, start_time)
     values ('8a000000-0000-4000-8000-000000000003', '8a000000-0000-4000-8000-0000000000a0', 'Rapat C', '2026-12-28', '09:00') $$,
  '42501', null, 'pembaca tidak bisa membuat rapat');
update public.space_meetings set title = 'diubah';
delete from public.space_meetings;
select results_eq($$ select title from public.space_meetings $$, $$ values ('Rapat pekanan'::text) $$,
  'pembaca tidak bisa mengubah atau menghapus rapat');
select lives_ok(
  $$ insert into public.space_meeting_replies (user_id, space_id, meeting_id, answer)
     values ('8a000000-0000-4000-8000-000000000003', '8a000000-0000-4000-8000-0000000000a0',
             '8a000000-0000-4000-8000-0000000000b0', 'maybe') $$,
  'pembaca menjawab');
select throws_ok(
  $$ insert into public.space_meeting_replies (user_id, space_id, meeting_id, answer)
     values ('8a000000-0000-4000-8000-000000000002', '8a000000-0000-4000-8000-0000000000a0',
             '8a000000-0000-4000-8000-0000000000b0', 'yes') $$,
  '42501', null, 'tidak bisa menjawab untuk orang lain');
select throws_ok(
  $$ update public.space_meeting_replies set answer = 'telat' $$, '23514', null, 'jawaban hanya tiga pilihan');

-- ---------- Pemilik ----------
select tests.act_as('8a000000-0000-4000-8000-000000000001');
update public.space_meeting_replies set answer = 'yes';
select results_eq($$ select answer from public.space_meeting_replies $$, $$ values ('maybe'::text) $$,
  'pemilik melihat jawaban, tidak bisa mengubahnya');
update public.space_meetings set title = 'Rapat bulanan';
select results_eq($$ select title from public.space_meetings $$, $$ values ('Rapat bulanan'::text) $$,
  'pemilik mengubah rapat buatan editor');

-- ---------- Bukan anggota ----------
select tests.act_as('8a000000-0000-4000-8000-000000000004');
select is((select count(*) from public.space_meetings) + (select count(*) from public.space_meeting_replies),
  0::bigint, 'bukan anggota tidak melihat apa pun');
select throws_ok(
  $$ insert into public.space_meeting_replies (user_id, space_id, meeting_id, answer)
     values ('8a000000-0000-4000-8000-000000000004', public.personal_space_id('8a000000-0000-4000-8000-000000000004'),
             '8a000000-0000-4000-8000-0000000000b0', 'yes') $$,
  '23503', null, 'rapat dan jawaban harus satu ruang');

reset role;
delete from public.space_meetings;
select is((select count(*) from public.space_meeting_replies), 0::bigint, 'rapat dihapus: jawabannya ikut');

select * from finish();
rollback;
