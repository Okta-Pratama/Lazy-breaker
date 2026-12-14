-- Fase 5C: Tracking Tim (11-fitur-tim §5, §7.3). Kolom sesi (`space_id`, `idle_seconds`,
-- `idle_kept_seconds`) dan RLS laporan sudah dipasang di 20261207000001; migration ini menambah
-- aturan yang belum ada:
--   1. Sesi di ruang tim wajib terhubung ke kartu (laporan per tugas).
--   2. Riwayat ruang mencatat sesi dimulai/selesai dan idle dibuang/dihitung (ditulis trigger,
--      bukan klien, agar tidak bisa dipalsukan).
--   3. `spaces.settings.idleMinutes` divalidasi 1–30.
--   4. Tabel ruang tim masuk publication Realtime (`postgres_changes`), RLS tetap berlaku.
-- Analogi Laravel: (1) dan (3) seperti validasi di Model `saving` event, (2) seperti Observer yang
-- menulis audit log, (4) seperti mendaftarkan model ke broadcasting.

-- ---------- 1. Sesi ruang tim wajib kartu ----------
-- Check constraint biasa tidak bisa membaca tabel `spaces`, jadi dipakai trigger. Nama berawalan
-- "activity_sessions_z" agar berjalan SETELAH activity_sessions_fill_space (urutan abjad).
create or replace function public.guard_team_session_card()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.card_id is null and public.is_team_space(new.space_id) then
    raise exception 'TEAM_SESSION_CARD_REQUIRED' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger activity_sessions_z_require_team_card before insert or update on public.activity_sessions
  for each row execute function public.guard_team_session_card();

-- ---------- 2. Riwayat sesi & idle ----------
alter table public.space_activity drop constraint space_activity_kind_check;
alter table public.space_activity add constraint space_activity_kind_check check (kind in (
  'card_created', 'card_moved', 'card_completed', 'card_assigned',
  'comment_added', 'member_joined', 'member_left', 'member_removed',
  'member_role_changed',
  'session_started', 'session_finished', 'idle_discarded', 'idle_kept'));

create or replace function public.log_session_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_card record;
  v_idle integer;
  v_kept integer;
begin
  if not public.is_team_space(new.space_id) or new.deleted_at is not null then
    return new;
  end if;
  select c.title, c.board_id into v_card from public.cards c where c.id = new.card_id;

  if tg_op = 'INSERT' or (old.ended_at is null and new.ended_at is not null) then
    if tg_op = 'INSERT' and new.ended_at is null then
      insert into public.space_activity (space_id, user_id, kind, ref_table, ref_id, payload)
      values (new.space_id, new.user_id, 'session_started', 'cards', new.card_id,
              jsonb_build_object('title', v_card.title, 'board_id', v_card.board_id,
                                 'session_id', new.id));
    end if;
    if new.ended_at is not null then
      insert into public.space_activity (space_id, user_id, kind, ref_table, ref_id, payload)
      values (new.space_id, new.user_id, 'session_finished', 'cards', new.card_id,
              jsonb_build_object('title', v_card.title, 'board_id', v_card.board_id,
                                 'session_id', new.id,
                                 'active_seconds', coalesce(new.active_seconds, 0)));
    end if;
  end if;

  if tg_op = 'UPDATE' and new.idle_seconds > old.idle_seconds then
    v_idle := new.idle_seconds - old.idle_seconds;
    v_kept := greatest(0, new.idle_kept_seconds - old.idle_kept_seconds);
    insert into public.space_activity (space_id, user_id, kind, ref_table, ref_id, payload)
    values (new.space_id, new.user_id,
            case when v_kept > 0 then 'idle_kept' else 'idle_discarded' end,
            'cards', new.card_id,
            jsonb_build_object('title', v_card.title, 'board_id', v_card.board_id,
                               'session_id', new.id, 'idle_seconds', v_idle,
                               'kept_seconds', v_kept));
  end if;
  return new;
end;
$$;
create trigger activity_sessions_log_activity after insert or update on public.activity_sessions
  for each row execute function public.log_session_activity();

-- ---------- 3. Batas idle ruang ----------
create or replace function public.guard_space_settings()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_idle jsonb := new.settings -> 'idleMinutes';
begin
  if v_idle is not null and (
       jsonb_typeof(v_idle) <> 'number'
       or (v_idle)::numeric <> trunc((v_idle)::numeric)
       or (v_idle)::numeric not between 1 and 30) then
    raise exception 'SPACE_IDLE_MINUTES_INVALID' using errcode = '22023';
  end if;
  return new;
end;
$$;
create trigger spaces_guard_settings before insert or update on public.spaces
  for each row execute function public.guard_space_settings();

-- ---------- 4. Realtime ----------
-- Klien hanya memakai event ini sebagai "bel pintu" untuk menjalankan sync (data tetap lewat
-- jalur sync). Realtime menyaring event dengan RLS tabel masing-masing.
alter publication supabase_realtime add table
  public.boards,
  public.board_columns,
  public.cards,
  public.card_comments,
  public.activity_sessions,
  public.space_activity,
  public.space_members;

-- ---------- 5. Kanal Presence privat ----------
-- Status langsung memakai kanal privat `space:{id}`: hanya anggota ruang yang boleh mendengar
-- dan mengirim status. Tanpa ini, siapa pun yang memegang anon key dan id ruang bisa mengintip
-- siapa sedang mengerjakan apa. Event `postgres_changes` tetap disaring RLS tabelnya.
create or replace function public.is_space_topic_member(p_topic text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_topic !~ '^space:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return public.is_space_member(substring(p_topic from 7)::uuid);
end;
$$;
revoke execute on function public.is_space_topic_member(text) from public, anon;
grant execute on function public.is_space_topic_member(text) to authenticated;

create policy space_channel_select_member on realtime.messages for select to authenticated
  using (public.is_space_topic_member((select realtime.topic())));
create policy space_channel_insert_member on realtime.messages for insert to authenticated
  with check (public.is_space_topic_member((select realtime.topic())));
