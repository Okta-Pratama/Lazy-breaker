-- Lazy Breaker · Workspace (whiteboards, whiteboard_files, save_whiteboard)
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 5. WORKSPACE ----------
create table public.whiteboards (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  title           text not null default 'Tanpa judul',
  scene           jsonb not null default '{"elements":[],"appState":{}}'::jsonb,
  thumbnail_path  text,
  template        text,
  version         integer not null default 1 check (version >= 1),
  is_pinned       boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz,
  unique (id, user_id)
);

create table public.whiteboard_files (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  whiteboard_id       uuid not null,
  excalidraw_file_id  text not null,
  storage_path        text not null,
  mime_type           text not null,
  size_bytes          bigint check (size_bytes >= 0),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  deleted_at          timestamptz,
  foreign key (whiteboard_id, user_id) references public.whiteboards(id, user_id) on delete cascade,
  unique (whiteboard_id, excalidraw_file_id)
);

-- Simpan whiteboard dengan versi optimistik (RLS tetap berlaku: security invoker)
create or replace function public.save_whiteboard(
  p_id uuid, p_title text, p_scene jsonb, p_base_version integer)
returns integer
language plpgsql
security invoker
as $$
declare
  v_new integer;
begin
  update public.whiteboards
     set scene   = p_scene,
         title   = coalesce(p_title, title),
         version = version + 1
   where id = p_id
     and user_id = auth.uid()
     and version = p_base_version
     and deleted_at is null
  returning version into v_new;

  if v_new is null then
    raise exception 'WHITEBOARD_VERSION_CONFLICT' using errcode = 'P0001';
  end if;
  return v_new;
end;
$$;

