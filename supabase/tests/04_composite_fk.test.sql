-- 02-database §7 skenario 4: kolom/kartu ke board milik orang lain ditolak FK komposit.
-- Sejak fondasi ruang (About #72) FK-nya (board_id, space_id): board B tidak ada di ruang A.
begin;
select plan(3);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'b@test.local');

-- Id milik B diambil sebagai superuser (A memang tidak boleh melihatnya), lalu dicoba dipakai A.
create temp table b_ids as
  select c.board_id, c.id as column_id
  from public.board_columns c
  where c.user_id = '22222222-2222-2222-2222-222222222222'
  limit 1;
grant select on b_ids to authenticated;

select tests.act_as('11111111-1111-1111-1111-111111111111');

select throws_ok(
  $$ insert into public.board_columns (user_id, space_id, board_id, title)
     select '11111111-1111-1111-1111-111111111111',
            public.personal_space_id('11111111-1111-1111-1111-111111111111'), board_id, 'Nyusup'
     from b_ids $$,
  '23503', null, 'kolom ke board milik B ditolak');

select throws_ok(
  $$ insert into public.cards (user_id, space_id, board_id, column_id, title)
     select '11111111-1111-1111-1111-111111111111',
            public.personal_space_id('11111111-1111-1111-1111-111111111111'), board_id, column_id, 'Nyusup'
     from b_ids $$,
  '23503', null, 'kartu ke kolom milik B ditolak');

-- Tanpa space_id: board B tidak terlihat oleh A, jadi ruangnya tidak bisa diisi otomatis.
select throws_ok(
  $$ insert into public.board_columns (user_id, board_id, title)
     select '11111111-1111-1111-1111-111111111111', board_id, 'Nyusup' from b_ids $$,
  '42501', null, 'kolom tanpa space_id ke board B ditolak');

select * from finish();
rollback;
