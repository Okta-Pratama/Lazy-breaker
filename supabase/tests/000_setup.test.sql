-- Helper tes pgTAP (02-database §7). File ini dijalankan pertama (urutan nama) dan COMMIT,
-- sehingga fungsi di schema `tests` dipakai file lain. Schema `tests` hanya ada di database
-- lokal/CI yang menjalankan `supabase test db`, tidak pernah di-push ke project remote.
begin;
create extension if not exists pgtap with schema extensions;

create schema if not exists tests;
grant usage on schema tests to authenticated, anon;

-- Buat pengguna Auth; trigger handle_new_user mengisi profil, settings, jenis aktivitas, board.
create or replace function tests.create_user(p_id uuid, p_email text)
returns uuid language sql security definer set search_path = '' as $$
  insert into auth.users (id, email, aud, role, raw_user_meta_data)
  values (p_id, p_email, 'authenticated', 'authenticated', '{}'::jsonb)
  returning id;
$$;

-- Jalankan sisa transaksi sebagai pengguna tertentu (role authenticated + JWT sub).
create or replace function tests.act_as(p_id uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_id::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Seperti act_as, ditambah klaim `amr` seolah pengguna memasukkan password p_age_seconds detik
-- lalu. Dipakai untuk perubahan katalog yang butuh konfirmasi password admin (About #64).
create or replace function tests.act_as_confirmed(p_id uuid, p_age_seconds integer default 0)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object(
      'sub', p_id,
      'role', 'authenticated',
      'amr', json_build_array(json_build_object(
        'method', 'password',
        'timestamp', extract(epoch from now())::bigint - p_age_seconds))
    )::text, true);
  perform set_config('request.jwt.claim.sub', p_id::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Satu baris untuk setiap tabel milik p_user (selain yang sudah dibuat trigger pendaftaran).
create or replace function tests.seed_all(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_device uuid := gen_random_uuid();
  v_event  uuid := gen_random_uuid();
  v_book   uuid := gen_random_uuid();
  v_catalog uuid := gen_random_uuid();
  v_wb     uuid := gen_random_uuid();
  v_board  uuid;
  v_column uuid;
  v_type   uuid;
begin
  select id into v_board from public.boards where user_id = p_user limit 1;
  select id into v_column from public.board_columns where user_id = p_user limit 1;
  select id into v_type from public.activity_types where user_id = p_user and slug = 'membaca';

  insert into public.devices (id, user_id, platform, name) values (v_device, p_user, 'android', 'HP');
  insert into public.events (id, user_id, kind, title, start_date, start_time, rrule)
    values (v_event, p_user, 'routine', 'Kuliah', '2026-12-07', '08:00', 'FREQ=WEEKLY;BYDAY=MO');
  insert into public.event_exceptions (user_id, event_id, occurrence_date, action)
    values (p_user, v_event, '2026-12-14', 'skip');
  insert into public.checkins (user_id, source, event_id, occurrence_date, status)
    values (p_user, 'event', v_event, '2026-12-07', 'done');
  insert into public.goals (user_id, period, target_minutes) values (p_user, 'daily', 60);
  -- Buku pengguna selalu berasal dari katalog (About #62).
  insert into public.book_catalog (id, title, format, file_path, file_size_bytes)
    values (v_catalog, 'Buku', 'pdf', 'catalog/' || v_catalog || '.pdf', 1000);
  insert into public.books (id, user_id, title, format, catalog_id, file_path)
    values (v_book, p_user, 'Buku', 'pdf', v_catalog, 'catalog/' || v_catalog || '.pdf');
  insert into public.reading_progress (user_id, book_id, location) values (p_user, v_book, 'page:1');
  insert into public.book_annotations (user_id, book_id, kind, location)
    values (p_user, v_book, 'bookmark', 'page:1');
  insert into public.whiteboards (id, user_id) values (v_wb, p_user);
  insert into public.whiteboard_files (user_id, whiteboard_id, excalidraw_file_id, storage_path, mime_type)
    values (p_user, v_wb, 'f1', p_user || '/wb/f1.png', 'image/png');
  insert into public.whiteboard_frames (user_id, space_id, whiteboard_id, element_id)
    values (p_user, (select space_id from public.whiteboards where id = v_wb), v_wb, 'el-1');
  insert into public.notebooks (user_id, space_id, title)
    values (p_user, (select space_id from public.whiteboards where id = v_wb), 'Buku');
  insert into public.notebook_pages (user_id, space_id, notebook_id)
    select p_user, space_id, id from public.notebooks where user_id = p_user;
  insert into public.space_meetings (user_id, space_id, title, start_date, start_time)
    values (p_user, (select space_id from public.whiteboards where id = v_wb), 'Rapat', current_date, '09:00');
  insert into public.space_meeting_replies (user_id, space_id, meeting_id, answer)
    select user_id, space_id, id, 'yes' from public.space_meetings where user_id = p_user;
  insert into public.cards (user_id, board_id, column_id, title) values (p_user, v_board, v_column, 'Kartu');
  insert into public.card_attachments (user_id, space_id, card_id, name, url)
    select user_id, space_id, id, 'Tautan', 'https://example.com' from public.cards where user_id = p_user;
  insert into public.space_projects (user_id, space_id, name)
    select user_id, space_id, 'Project' from public.cards where user_id = p_user;
  insert into public.space_money (user_id, space_id, project_id, kind, amount, entry_date)
    select user_id, space_id, id, 'in', 1000, current_date from public.space_projects where user_id = p_user;
  insert into public.activity_sessions (user_id, activity_type_id, started_at, ended_at)
    values (p_user, v_type, now() - interval '1 hour', now());
  insert into public.guard_apps (user_id, device_id, app_id, display_name)
    values (p_user, v_device, 'com.game', 'Game');
  insert into public.app_usage_daily (user_id, device_id, usage_date, app_id)
    values (p_user, v_device, current_date, 'com.game');
  insert into public.quota_ledger (user_id, ledger_date, delta_minutes, reason)
    values (p_user, current_date, 60, 'base');
  insert into public.guard_events (user_id, device_id, occurred_at, kind)
    values (p_user, v_device, now(), 'blocked');
  insert into public.wake_alarms (user_id, time_mode, alarm_time) values (p_user, 'fixed', '05:00');
  insert into public.wake_logs (user_id, scheduled_for) values (p_user, now());
  insert into public.coach_reports (user_id, period_start, period_end, metrics, summary)
    values (p_user, '2026-11-23', '2026-11-29', '{}', 'ringkasan');
end;
$$;

-- Jumlah baris yang TERLIHAT oleh role saat ini (RLS berlaku: security invoker).
create or replace function tests.count_visible(p_table text)
returns bigint language plpgsql security invoker as $$
declare n bigint;
begin
  execute format('select count(*) from public.%I', p_table) into n;
  return n;
end;
$$;

-- Jumlah baris MILIK p_owner yang terlihat oleh role saat ini.
create or replace function tests.count_visible_of(p_table text, p_owner uuid)
returns bigint language plpgsql security invoker as $$
declare
  v_col text := case p_table when 'profiles' then 'id' else 'user_id' end;
  n bigint;
begin
  execute format('select count(*) from public.%I where %I = $1', p_table, v_col)
    into n using p_owner;
  return n;
end;
$$;

-- Coba ubah baris milik p_owner sebagai role saat ini; kembalikan jumlah baris yang berubah.
create or replace function tests.touch_rows_of(p_table text, p_owner uuid)
returns bigint language plpgsql security invoker as $$
declare
  v_col text := case p_table when 'profiles' then 'id' else 'user_id' end;
  n bigint;
begin
  execute format('update public.%I set updated_at = now() where %I = $1', p_table, v_col)
    using p_owner;
  get diagnostics n = row_count;
  return n;
end;
$$;

grant execute on all functions in schema tests to authenticated;

-- Tambah anggota ruang tanpa undangan (data uji). Sejak 5B anggota baru hanya lewat undangan;
-- helper ini memakai penanda RPC yang sama, jadi aturan peran lain tetap diuji terpisah.
create or replace function tests.add_member(p_space uuid, p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('lb.space_rpc', 'on', true);
  insert into public.space_members (space_id, user_id, role, consented_at)
    values (p_space, p_user, p_role, now());
  perform set_config('lb.space_rpc', 'off', true);
end;
$$;

select plan(1);
select has_function('tests', 'seed_all', array['uuid'], 'helper tes tersedia');
select * from finish();
commit;
