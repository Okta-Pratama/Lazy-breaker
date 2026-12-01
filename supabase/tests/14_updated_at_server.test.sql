-- updated_at diisi server saat INSERT (baris offline tidak boleh membawa jam perangkat).
begin;
select plan(3);
select tests.create_user('11111111-1111-1111-1111-111111111111', 'a@test.local');
select tests.act_as('11111111-1111-1111-1111-111111111111');

insert into public.boards (id, user_id, title, created_at, updated_at)
  values ('b1b1b1b1-0000-4000-8000-000000000001', '11111111-1111-1111-1111-111111111111',
          'Dibuat offline', '2020-01-01 00:00:00+00', '2020-01-01 00:00:00+00');

select is(
  (select updated_at from public.boards where id = 'b1b1b1b1-0000-4000-8000-000000000001'),
  now(), 'insert: updated_at dari jam perangkat diganti waktu server');

-- Upsert (jalur yang dipakai sync) juga diganti waktu server.
insert into public.boards (id, user_id, title, updated_at)
  values ('b1b1b1b1-0000-4000-8000-000000000002', '11111111-1111-1111-1111-111111111111',
          'Upsert', '2020-01-01 00:00:00+00')
  on conflict (id) do update set title = excluded.title, updated_at = excluded.updated_at;
select is(
  (select updated_at from public.boards where id = 'b1b1b1b1-0000-4000-8000-000000000002'),
  now(), 'upsert baru: updated_at waktu server');

-- Semua 24 tabel memasang trigger untuk INSERT.
select is(
  (select count(*)::int from pg_trigger tg
     join pg_class c on c.oid = tg.tgrelid
     join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and tg.tgname like '%_set_updated_at'
     and (tg.tgtype & 4) = 4  -- TRIGGER_TYPE_INSERT
     and not tg.tgisinternal),
  24, 'trigger updated_at aktif saat INSERT di 24 tabel');

select * from finish();
rollback;
