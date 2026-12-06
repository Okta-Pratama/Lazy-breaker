-- Fase 5: isi whiteboard disimpan sebagai file `.blb` di Storage (About #79).
--
-- Kenapa trigger pelindung: sync engine mengirim SELURUH baris lewat upsert. Tanpa pelindung,
-- upsert dari perangkat yang tertinggal akan menimpa `scene_path`/`version` tanpa cek versi,
-- sehingga coretan perangkat lain hilang diam-diam. Kolom isi hanya boleh berubah lewat RPC
-- (yang memeriksa base version); judul, pin, dan hapus tetap lewat sync biasa.

alter table public.whiteboards add column scene_path text;

comment on column public.whiteboards.scene_path is
  'Path file .blb di bucket whiteboard-files: {user}/{board}/{nama}.blb. Hanya diubah lewat save_whiteboard_file.';

-- Penanda transaksi-lokal: RPC menyalakannya sebelum UPDATE dan mematikannya sesudahnya.
create or replace function public.whiteboards_protect_scene()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(current_setting('lb.whiteboard_save', true), '') = 'on' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.scene_path     := null;
    new.version        := 1;
    new.thumbnail_path := null;
  else
    new.scene          := old.scene;
    new.scene_path     := old.scene_path;
    new.version        := old.version;
    new.thumbnail_path := old.thumbnail_path;
  end if;
  return new;
end;
$$;

create trigger whiteboards_protect_scene
  before insert or update on public.whiteboards
  for each row execute function public.whiteboards_protect_scene();

-- Simpan isi papan: file .blb sudah diunggah klien ke path baru; RPC hanya memindahkan
-- penunjuk bila base version cocok. security invoker → RLS tetap berlaku.
create or replace function public.save_whiteboard_file(
  p_id uuid,
  p_title text,
  p_scene_path text,
  p_base_version integer,
  p_thumbnail_path text default null)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_folder text := auth.uid()::text || '/' || p_id::text || '/';
  v_found  integer;
  v_new    integer;
begin
  -- Sama dengan aturan folder Storage: file harus di folder pemanggil, di papan ini, tanpa sub-folder.
  if p_scene_path is null
     or left(p_scene_path, length(v_folder)) <> v_folder
     or substr(p_scene_path, length(v_folder) + 1) !~ '^[A-Za-z0-9._-]+\.blb$' then
    raise exception 'WHITEBOARD_SCENE_PATH' using errcode = '22023';
  end if;
  if p_thumbnail_path is not null
     and (left(p_thumbnail_path, length(v_folder)) <> v_folder
          or substr(p_thumbnail_path, length(v_folder) + 1) !~ '^[A-Za-z0-9._-]+$') then
    raise exception 'WHITEBOARD_THUMBNAIL_PATH' using errcode = '22023';
  end if;

  select version into v_found
    from public.whiteboards
   where id = p_id and user_id = auth.uid() and deleted_at is null;
  if v_found is null then
    raise exception 'WHITEBOARD_NOT_FOUND' using errcode = 'P0002';
  end if;

  perform set_config('lb.whiteboard_save', 'on', true);
  update public.whiteboards
     set scene_path     = p_scene_path,
         title          = coalesce(p_title, title),
         thumbnail_path = coalesce(p_thumbnail_path, thumbnail_path),
         version        = version + 1
   where id = p_id
     and user_id = auth.uid()
     and version = p_base_version
     and deleted_at is null
  returning version into v_new;
  perform set_config('lb.whiteboard_save', 'off', true);

  if v_new is null then
    raise exception 'WHITEBOARD_VERSION_CONFLICT' using errcode = 'P0001';
  end if;
  return v_new;
end;
$$;

-- RPC lama (scene jsonb) dipertahankan untuk klien lama; kini ikut menyalakan penanda.
create or replace function public.save_whiteboard(
  p_id uuid, p_title text, p_scene jsonb, p_base_version integer)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_new integer;
begin
  perform set_config('lb.whiteboard_save', 'on', true);
  update public.whiteboards
     set scene   = p_scene,
         title   = coalesce(p_title, title),
         version = version + 1
   where id = p_id
     and user_id = auth.uid()
     and version = p_base_version
     and deleted_at is null
  returning version into v_new;
  perform set_config('lb.whiteboard_save', 'off', true);

  if v_new is null then
    raise exception 'WHITEBOARD_VERSION_CONFLICT' using errcode = 'P0001';
  end if;
  return v_new;
end;
$$;
