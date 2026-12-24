-- Papan rancangan (About #175, #176): satu bingkai di papan tulis tampil sebagai sampul kartu.
--   1. whiteboard_frames: bingkai yang dipakai kartu + path gambarnya (terang & gelap).
--   2. cards.linked_whiteboard_frame_id.
--   3. Berkas papan ruang tim bisa dibaca anggota dan disimpan Editor. Sebelumnya policy Storage dan
--      RPC hanya mengenal pembuat papan, padahal barisnya sudah terlihat oleh semua anggota.
--   4. storage_orphans mengenali gambar bingkai.

-- ---------- 1. Bingkai ----------
create table public.whiteboard_frames (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  space_id        uuid not null references public.spaces(id) on delete cascade,
  whiteboard_id   uuid not null,
  -- Id elemen bingkai di Excalidraw; '*' = seluruh papan.
  element_id      text not null check (length(element_id) between 1 and 100),
  name            text not null default '' check (length(name) <= 200),
  width           integer not null default 0 check (width >= 0),
  height          integer not null default 0 check (height >= 0),
  image_path      text,
  image_dark_path text,
  -- Tanda isi yang sudah digambar, supaya bingkai yang tidak berubah tidak digambar ulang.
  content_hash    text not null default '',
  -- Versi papan asal gambarnya; perangkat yang isinya lebih lama tidak menimpanya.
  scene_version   integer not null default 0 check (scene_version >= 0),
  -- Bingkainya sudah dihapus dari papan (bisa kembali lewat urungkan).
  removed_at      timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz,
  unique (id, space_id),
  unique (whiteboard_id, element_id),
  foreign key (whiteboard_id, space_id) references public.whiteboards(id, space_id) on delete cascade,
  -- Gambar selalu di folder papannya sendiri: {pengunggah}/{papan}/{nama}.
  check (image_path is null or split_part(image_path, '/', 2) = whiteboard_id::text),
  check (image_dark_path is null or split_part(image_dark_path, '/', 2) = whiteboard_id::text)
);
create index whiteboard_frames_sync_idx on public.whiteboard_frames (user_id, updated_at);
create index whiteboard_frames_space_sync_idx on public.whiteboard_frames (space_id, updated_at);

create trigger whiteboard_frames_set_updated_at before insert or update on public.whiteboard_frames
  for each row execute function public.set_updated_at();
create trigger whiteboard_frames_guard_space before update on public.whiteboard_frames
  for each row execute function public.guard_space_row();

alter table public.whiteboard_frames enable row level security;
create policy whiteboard_frames_select_member on public.whiteboard_frames for select to authenticated
  using (public.is_space_member(space_id));
create policy whiteboard_frames_insert_editor on public.whiteboard_frames for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_space_member(space_id, 'editor'));
create policy whiteboard_frames_update_editor on public.whiteboard_frames for update to authenticated
  using (public.is_space_member(space_id, 'editor')) with check (public.is_space_member(space_id, 'editor'));
create policy whiteboard_frames_delete_editor on public.whiteboard_frames for delete to authenticated
  using (public.is_space_member(space_id, 'editor'));

alter publication supabase_realtime add table public.whiteboard_frames;

-- ---------- 2. Kartu ----------
alter table public.cards
  add column linked_whiteboard_frame_id uuid,
  add constraint cards_linked_whiteboard_frame_space_fkey
    foreign key (linked_whiteboard_frame_id, space_id) references public.whiteboard_frames(id, space_id)
    on delete set null (linked_whiteboard_frame_id);
create index cards_linked_whiteboard_frame_idx on public.cards (linked_whiteboard_frame_id)
  where linked_whiteboard_frame_id is not null;

-- ---------- 3. Berkas papan ruang tim ----------
-- Berkas ada di folder pengunggahnya; folder kedua = id papan. Subkueri memakai RLS whiteboards milik
-- pemanggil, jadi yang boleh membaca berkas sama persis dengan yang boleh melihat papannya.
create policy "lb_whiteboard_objects_select_member" on storage.objects for select to authenticated
  using (
    bucket_id = 'whiteboard-files'
    and exists (
      select 1 from public.whiteboards w
      where w.id = case
        when (storage.foldername(name))[2] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        then ((storage.foldername(name))[2])::uuid
      end));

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

  -- Pembuat papan atau Editor ruangnya (11 §3); Pembaca dianggap tidak menemukan papannya.
  select version into v_found
    from public.whiteboards
   where id = p_id and public.is_space_member(space_id, 'editor') and deleted_at is null;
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

-- ---------- 4. Pembersih file yatim ----------
create or replace function public.storage_orphans(
  p_grace interval default interval '30 days',
  p_limit integer default 500)
returns table (bucket_id text, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.bucket_id, o.name
  from storage.objects o
  where o.bucket_id in ('book-files', 'book-covers', 'whiteboard-files', 'avatars')
    -- Masa tenggang minimal 1 hari, apa pun yang dikirim pemanggil.
    and coalesce(o.updated_at, o.created_at) < now() - greatest(p_grace, interval '1 day')
    and not case
      when o.bucket_id in ('book-files', 'book-covers')
           and (storage.foldername(o.name))[1] = 'catalog' then exists (
        select 1 from public.book_catalog c
        where c.id::text = split_part(storage.filename(o.name), '.', 1)
          and (c.deleted_at is null or c.deleted_at > now() - greatest(p_grace, interval '1 day')))
      when o.bucket_id = 'book-files' then exists (
        select 1 from public.books b
        where b.file_path = o.name
          and (b.deleted_at is null or b.deleted_at > now() - greatest(p_grace, interval '1 day')))
      when o.bucket_id = 'book-covers' then exists (
        select 1 from public.books b
        where b.cover_path = o.name
          and (b.deleted_at is null or b.deleted_at > now() - greatest(p_grace, interval '1 day')))
      when o.bucket_id = 'whiteboard-files' then exists (
        select 1 from public.whiteboards w
        where (w.scene_path = o.name or w.thumbnail_path = o.name)
          and (w.deleted_at is null or w.deleted_at > now() - greatest(p_grace, interval '1 day')))
        or exists (
        select 1 from public.whiteboard_files f
        where f.storage_path = o.name
          and (f.deleted_at is null or f.deleted_at > now() - greatest(p_grace, interval '1 day')))
        or exists (
        -- Papan yang dihapus tidak menghapus baris bingkainya, jadi umur papannya ikut dilihat.
        select 1 from public.whiteboard_frames wf
        join public.whiteboards w on w.id = wf.whiteboard_id
        where (wf.image_path = o.name or wf.image_dark_path = o.name)
          and (wf.deleted_at is null or wf.deleted_at > now() - greatest(p_grace, interval '1 day'))
          and (w.deleted_at is null or w.deleted_at > now() - greatest(p_grace, interval '1 day')))
      when o.bucket_id = 'avatars' then exists (
        select 1 from public.profiles p where p.avatar_path = o.name)
      else true
    end
  order by o.created_at
  limit greatest(1, least(coalesce(p_limit, 500), 1000));
$$;
