-- Lampiran tugas (About #249): berkas atau tautan. Berkasnya di bucket `card-files`, barisnya ikut
-- sinkron seperti isi ruang yang lain. Berlaku di papan pribadi dan papan tim.

create table public.card_attachments (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  space_id    uuid not null references public.spaces(id) on delete cascade,
  card_id     uuid not null,
  name        text not null check (char_length(name) between 1 and 200),
  -- Hanya http(s): tautan ini dibuka anggota lain.
  url         text check (char_length(url) <= 2000 and url ~* '^https?://[^[:space:]]+$'),
  file_path   text check (char_length(file_path) <= 300),
  mime_type   text check (char_length(mime_type) <= 150),
  size_bytes  integer check (size_bytes >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  constraint card_attachments_one_source check (num_nonnulls(url, file_path) = 1),
  -- Berkas selalu di folder tugasnya sendiri, supaya baris tidak bisa menunjuk berkas ruang lain.
  constraint card_attachments_own_folder check (
    file_path is null or starts_with(file_path, space_id::text || '/' || card_id::text || '/')),
  foreign key (card_id, space_id) references public.cards(id, space_id) on delete cascade
);
create index card_attachments_sync_idx on public.card_attachments (user_id, updated_at);
create index card_attachments_space_sync_idx on public.card_attachments (space_id, updated_at);
create index card_attachments_card_idx on public.card_attachments (card_id);
create trigger card_attachments_set_updated_at before insert or update on public.card_attachments
  for each row execute function public.set_updated_at();
create trigger card_attachments_guard_space before update on public.card_attachments
  for each row execute function public.guard_space_row();

alter table public.card_attachments enable row level security;
create policy card_attachments_select_member on public.card_attachments for select to authenticated
  using (public.is_space_member(space_id));
create policy card_attachments_insert_editor on public.card_attachments for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_space_member(space_id, 'editor'));
create policy card_attachments_update_editor on public.card_attachments for update to authenticated
  using (public.is_space_member(space_id, 'editor')) with check (public.is_space_member(space_id, 'editor'));
create policy card_attachments_delete_editor on public.card_attachments for delete to authenticated
  using (public.is_space_member(space_id, 'editor'));

alter publication supabase_realtime add table public.card_attachments;

-- ---------- Berkas: {space_id}/{card_id}/{nama acak} ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('card-files', 'card-files', false, 10485760);

create function public.can_use_card_file(p_name text, p_min_role text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.cards c
    where c.space_id::text = split_part(p_name, '/', 1)
      and c.id::text = split_part(p_name, '/', 2)
      and public.is_space_member(c.space_id, p_min_role));
$$;
revoke all on function public.can_use_card_file(text, text) from public, anon;
grant execute on function public.can_use_card_file(text, text) to authenticated;

create policy lb_card_files_select on storage.objects for select to authenticated
  using (bucket_id = 'card-files' and public.can_use_card_file(name, 'viewer'));
create policy lb_card_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'card-files' and public.can_use_card_file(name, 'editor'));
create policy lb_card_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'card-files' and public.can_use_card_file(name, 'editor'));

-- ---------- Pembersih file yatim: ikut mengenal lampiran ----------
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
  where o.bucket_id in ('book-files', 'book-covers', 'whiteboard-files', 'avatars', 'notebook-files', 'card-files')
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
      when o.bucket_id = 'notebook-files' then exists (
        select 1 from public.notebook_pages g join public.notebooks n on n.id = g.notebook_id
        where n.id::text = split_part(o.name, '/', 2)
          and position(o.name in g.content::text) > 0
          and (n.deleted_at is null or n.deleted_at > now() - greatest(p_grace, interval '1 day'))
          and (g.deleted_at is null or g.deleted_at > now() - greatest(p_grace, interval '1 day')))
      when o.bucket_id = 'card-files' then exists (
        select 1 from public.card_attachments a join public.cards c on c.id = a.card_id
        where a.file_path = o.name
          and (a.deleted_at is null or a.deleted_at > now() - greatest(p_grace, interval '1 day'))
          and (c.deleted_at is null or c.deleted_at > now() - greatest(p_grace, interval '1 day')))
      else true
    end
  order by o.created_at
  limit greatest(1, least(coalesce(p_limit, 500), 1000));
$$;
