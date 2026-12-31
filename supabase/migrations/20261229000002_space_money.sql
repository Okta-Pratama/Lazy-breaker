-- Keuangan tim (About #251): uang masuk dan keluar per project. Hanya catatan, bukan pemindahan uang.
-- Terpisah dari keuangan pribadi (`finance_*`), yang tetap tidak pernah terlihat anggota tim.

-- ---------- 1. Project ----------
create table public.space_projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  space_id    uuid not null references public.spaces(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  -- Anggaran dalam rupiah; kosong = tidak dibatasi.
  budget      bigint check (budget between 1 and 9007199254740991),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  unique (id, space_id)
);
create index space_projects_sync_idx on public.space_projects (user_id, updated_at);
create index space_projects_space_sync_idx on public.space_projects (space_id, updated_at);
create trigger space_projects_set_updated_at before insert or update on public.space_projects
  for each row execute function public.set_updated_at();
create trigger space_projects_guard_space before update on public.space_projects
  for each row execute function public.guard_space_row();
alter table public.space_projects enable row level security;
create policy space_projects_select_member on public.space_projects for select to authenticated
  using (public.is_space_member(space_id));
create policy space_projects_insert_admin on public.space_projects for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_space_member(space_id, 'admin'));
create policy space_projects_update_admin on public.space_projects for update to authenticated
  using (public.is_space_member(space_id, 'admin')) with check (public.is_space_member(space_id, 'admin'));
create policy space_projects_delete_admin on public.space_projects for delete to authenticated
  using (public.is_space_member(space_id, 'admin'));

-- ---------- 2. Catatan uang ----------
create table public.space_money (
  id            uuid primary key default gen_random_uuid(),
  -- Pencatatnya; ditampilkan ke semua anggota.
  user_id       uuid not null references auth.users(id) on delete cascade,
  space_id      uuid not null references public.spaces(id) on delete cascade,
  -- Kosong = Umum.
  project_id    uuid,
  card_id       uuid,
  kind          text not null check (kind in ('in', 'out')),
  amount        bigint not null check (amount between 1 and 9007199254740991),
  entry_date    date not null,
  note          text check (char_length(note) between 1 and 200),
  receipt_path  text check (char_length(receipt_path) <= 300),
  receipt_name  text check (char_length(receipt_name) between 1 and 200),
  receipt_type  text check (char_length(receipt_type) <= 150),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  constraint space_money_own_folder check (
    receipt_path is null or starts_with(receipt_path, space_id::text || '/')),
  constraint space_money_receipt_named check ((receipt_path is null) = (receipt_name is null)),
  foreign key (project_id, space_id) references public.space_projects(id, space_id)
    on delete set null (project_id),
  foreign key (card_id, space_id) references public.cards(id, space_id) on delete set null (card_id)
);
create index space_money_project_idx on public.space_money (project_id) where project_id is not null;
create index space_money_card_idx on public.space_money (card_id) where card_id is not null;
create index space_money_sync_idx on public.space_money (user_id, updated_at);
create index space_money_space_sync_idx on public.space_money (space_id, updated_at);
create trigger space_money_set_updated_at before insert or update on public.space_money
  for each row execute function public.set_updated_at();
create trigger space_money_guard_space before update on public.space_money
  for each row execute function public.guard_space_row();
alter table public.space_money enable row level security;
-- Pemilik dan Admin mencatat semuanya; Penyunting hanya setorannya sendiri; Pembaca hanya melihat.
create function public.can_write_space_money(p_space uuid, p_user uuid, p_kind text)
returns boolean language sql stable security invoker set search_path = '' as $$
  select public.is_space_member(p_space, 'admin')
    or (p_kind = 'in' and p_user = (select auth.uid()) and public.is_space_member(p_space, 'editor'));
$$;
revoke all on function public.can_write_space_money(uuid, uuid, text) from public, anon;
grant execute on function public.can_write_space_money(uuid, uuid, text) to authenticated;

create policy space_money_select_member on public.space_money for select to authenticated
  using (public.is_space_member(space_id));
create policy space_money_insert_writer on public.space_money for insert to authenticated
  with check (user_id = (select auth.uid()) and public.can_write_space_money(space_id, user_id, kind));
create policy space_money_update_writer on public.space_money for update to authenticated
  using (public.can_write_space_money(space_id, user_id, kind))
  with check (public.can_write_space_money(space_id, user_id, kind));
create policy space_money_delete_writer on public.space_money for delete to authenticated
  using (public.can_write_space_money(space_id, user_id, kind));

alter publication supabase_realtime add table public.space_projects, public.space_money;

-- ---------- 3. Nota: {space_id}/{user_id}/{nama acak} ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('space-receipts', 'space-receipts', false, 10485760,
        array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);

create function public.can_use_space_receipt(p_name text, p_min_role text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.spaces s
    where s.id::text = split_part(p_name, '/', 1) and public.is_space_member(s.id, p_min_role));
$$;
revoke all on function public.can_use_space_receipt(text, text) from public, anon;
grant execute on function public.can_use_space_receipt(text, text) to authenticated;

create policy lb_space_receipts_select on storage.objects for select to authenticated
  using (bucket_id = 'space-receipts' and public.can_use_space_receipt(name, 'viewer'));
create policy lb_space_receipts_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'space-receipts' and public.can_use_space_receipt(name, 'editor')
    and split_part(name, '/', 2) = (select auth.uid())::text);
create policy lb_space_receipts_delete on storage.objects for delete to authenticated
  using (bucket_id = 'space-receipts' and public.can_use_space_receipt(name, 'editor')
    and split_part(name, '/', 2) = (select auth.uid())::text);

-- ---------- Pembersih file yatim: ikut mengenal nota ----------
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
  where o.bucket_id in ('book-files', 'book-covers', 'whiteboard-files', 'avatars', 'notebook-files', 'card-files', 'space-receipts')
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
      when o.bucket_id = 'space-receipts' then exists (
        select 1 from public.space_money m
        where m.receipt_path = o.name
          and (m.deleted_at is null or m.deleted_at > now() - greatest(p_grace, interval '1 day')))
      else true
    end
  order by o.created_at
  limit greatest(1, least(coalesce(p_limit, 500), 1000));
$$;
