-- 02-database §7 skenario 6: save_whiteboard dengan versi basi → WHITEBOARD_VERSION_CONFLICT
begin;
select plan(2);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.act_as('11111111-1111-1111-1111-111111111111');

insert into public.whiteboards (id, user_id, title)
  values ('b0000000-0000-4000-8000-000000000001', '11111111-1111-1111-1111-111111111111', 'Catatan');

select is(
  public.save_whiteboard('b0000000-0000-4000-8000-000000000001', null,
                         '{"elements":[1],"appState":{}}', 1),
  2, 'simpan dari versi 1 menjadi versi 2');

select throws_ok(
  $$ select public.save_whiteboard('b0000000-0000-4000-8000-000000000001', null,
                                   '{"elements":[],"appState":{}}', 1) $$,
  'P0001', 'WHITEBOARD_VERSION_CONFLICT', 'versi basi ditolak');

select * from finish();
rollback;
