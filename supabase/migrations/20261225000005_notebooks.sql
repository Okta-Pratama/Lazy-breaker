-- Buku sendiri (About #182): buku, halamannya, dan gambarnya.
-- Isi halaman = kumpulan kotak: {"boxes": {"<id>": {"id", "v", "text", ...}}}. `v` mencatat berapa kali
-- tiap perangkat mengubah kotak itu, sehingga server tahu mana yang lebih baru dan mana yang diubah
-- bersamaan. Penggabungannya di trigger, jadi dua orang yang mengirim bersamaan tidak saling menimpa.

-- ---------- 1. Buku ----------
create table public.notebooks (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  space_id           uuid not null references public.spaces(id) on delete cascade,
  title              text not null check (char_length(title) between 1 and 120),
  template           text not null default 'blank' check (template in ('lecture', 'prd', 'meeting', 'blank')),
  cover              text not null default 'charcoal' check (cover in ('charcoal', 'paper', 'sky', 'slate')),
  -- Jadwal milik pembuat buku; anggota lain tidak bisa membaca jadwalnya, hanya melihat id ini.
  linked_event_id    uuid,
  linked_meeting_id  uuid,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  deleted_at         timestamptz,
  unique (id, space_id),
  foreign key (linked_event_id, user_id) references public.events(id, user_id) on delete set null (linked_event_id),
  foreign key (linked_meeting_id, space_id) references public.space_meetings(id, space_id) on delete set null (linked_meeting_id)
);
create index notebooks_sync_idx on public.notebooks (user_id, updated_at);
create index notebooks_space_sync_idx on public.notebooks (space_id, updated_at);

-- ---------- 2. Halaman ----------
create table public.notebook_pages (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  space_id     uuid not null references public.spaces(id) on delete cascade,
  notebook_id  uuid not null,
  chapter      text check (char_length(chapter) between 1 and 120),
  title        text check (char_length(title) between 1 and 120),
  position     double precision not null default 0,
  content      jsonb not null default '{"boxes": {}}'
                 check (jsonb_typeof(content -> 'boxes') = 'object' and octet_length(content::text) <= 1000000),
  -- Untuk Cari; diisi trigger dari `text` setiap kotak.
  plain_text   text not null default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz,
  foreign key (notebook_id, space_id) references public.notebooks(id, space_id) on delete cascade
);
create index notebook_pages_sync_idx on public.notebook_pages (user_id, updated_at);
create index notebook_pages_space_sync_idx on public.notebook_pages (space_id, updated_at);
create index notebook_pages_notebook_idx on public.notebook_pages (notebook_id, position);

-- ---------- 3. Penggabungan per kotak ----------
-- 'same' | 'newer' (b melanjutkan a) | 'older' | 'both' (diubah bersamaan).
create function public.notebook_compare_versions(a jsonb, b jsonb)
returns text language sql immutable set search_path = '' as $$
  select case
    when bool_or(b_n > a_n) and bool_or(a_n > b_n) then 'both'
    when bool_or(b_n > a_n) then 'newer'
    when bool_or(a_n > b_n) then 'older'
    else 'same' end
  from (
    select coalesce((a ->> k)::numeric, 0) as a_n, coalesce((b ->> k)::numeric, 0) as b_n
    from (select jsonb_object_keys(coalesce(a, '{}')) as k
          union select jsonb_object_keys(coalesce(b, '{}'))) keys
  ) counts;
$$;

create function public.notebook_merge_boxes(p_old jsonb, p_new jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  v_result jsonb := p_old;
  v_id text;
  v_a jsonb;
  v_b jsonb;
  v_v jsonb;
  v_copy text;
begin
  for v_id, v_b in select key, value from jsonb_each(p_new) loop
    v_a := p_old -> v_id;
    if v_a is null then
      v_result := jsonb_set(v_result, array[v_id], v_b);
      continue;
    end if;
    case public.notebook_compare_versions(v_a -> 'v', v_b -> 'v')
      when 'newer' then
        v_result := jsonb_set(v_result, array[v_id], v_b);
      when 'both' then
        select jsonb_object_agg(k, greatest(coalesce((v_a -> 'v' ->> k)::numeric, 0),
                                            coalesce((v_b -> 'v' ->> k)::numeric, 0)))
          into v_v
          from (select jsonb_object_keys(v_a -> 'v') as k union select jsonb_object_keys(v_b -> 'v')) keys;
        if coalesce((v_a ->> 'deleted')::boolean, false) then
          -- Tulisan selalu menang atas penghapusan yang terjadi bersamaan.
          v_result := jsonb_set(v_result, array[v_id], v_b || jsonb_build_object('v', v_v));
        else
          v_result := jsonb_set(v_result, array[v_id], v_a || jsonb_build_object('v', v_v));
          if not coalesce((v_b ->> 'deleted')::boolean, false) and (v_a - 'v') <> (v_b - 'v') then
            v_copy := v_id || '~' || left(md5(v_b::text), 8);
            v_result := jsonb_set(v_result, array[v_copy],
              v_b || jsonb_build_object('id', v_copy, 'copyOf', v_id));
          end if;
        end if;
      else null; -- sama atau lebih lama: yang di server tetap
    end case;
  end loop;
  return v_result;
end;
$$;

create function public.notebook_page_before_write()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.content is distinct from old.content then
    new.content := jsonb_build_object('boxes',
      public.notebook_merge_boxes(old.content -> 'boxes', new.content -> 'boxes'));
  end if;
  new.plain_text := left(coalesce((
    select string_agg(b ->> 'text', E'\n' order by (b ->> 'y')::numeric, (b ->> 'x')::numeric, b ->> 'id')
    from jsonb_each(new.content -> 'boxes') as e(id, b)
    where not coalesce((b ->> 'deleted')::boolean, false) and coalesce(b ->> 'text', '') <> ''), ''), 20000);
  return new;
end;
$$;
create trigger notebook_pages_merge before insert or update on public.notebook_pages
  for each row execute function public.notebook_page_before_write();

-- ---------- 4. Trigger umum & RLS (sama seperti papan tulis) ----------
do $$
declare t text;
begin
  foreach t in array array['notebooks', 'notebook_pages'] loop
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.guard_space_row()', t || '_guard_space', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_space_member(space_id))', t || '_select_member', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()) and public.is_space_member(space_id, ''editor''))', t || '_insert_editor', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_space_member(space_id, ''editor'')) with check (public.is_space_member(space_id, ''editor''))', t || '_update_editor', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.is_space_member(space_id, ''editor''))', t || '_delete_editor', t);
  end loop;
end $$;

alter publication supabase_realtime add table public.notebooks, public.notebook_pages;

-- ---------- 5. Gambar: {space_id}/{notebook_id}/{nama} ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('notebook-files', 'notebook-files', false, 5242880, array['image/png', 'image/jpeg', 'image/webp']);

-- Buku harus ada di ruang itu, supaya folder ruang tidak bisa dipakai menyimpan file sembarangan.
create function public.can_use_notebook_file(p_name text, p_min_role text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.notebooks n
    where n.space_id::text = split_part(p_name, '/', 1)
      and n.id::text = split_part(p_name, '/', 2)
      and public.is_space_member(n.space_id, p_min_role));
$$;
revoke all on function public.can_use_notebook_file(text, text) from public, anon;
grant execute on function public.can_use_notebook_file(text, text) to authenticated;

create policy lb_notebook_files_select on storage.objects for select to authenticated
  using (bucket_id = 'notebook-files' and public.can_use_notebook_file(name, 'viewer'));
create policy lb_notebook_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'notebook-files' and public.can_use_notebook_file(name, 'editor'));
create policy lb_notebook_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'notebook-files' and public.can_use_notebook_file(name, 'editor'));

-- ---------- 6. Pembersih file yatim ----------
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
  where o.bucket_id in ('book-files', 'book-covers', 'whiteboard-files', 'avatars', 'notebook-files')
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
      else true
    end
  order by o.created_at
  limit greatest(1, least(coalesce(p_limit, 500), 1000));
$$;
