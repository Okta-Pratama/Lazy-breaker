-- Lazy Breaker · Buku (books, reading_progress, book_annotations)
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 4. BUKU (Insbook) ----------
create table public.books (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  title            text not null,
  author           text,
  language         text not null default 'id',
  format           text not null check (format in ('epub','pdf','txt','md')),
  source           text not null default 'upload' check (source in ('upload','insbook','link')),
  file_path        text,
  cover_path       text,
  external_url     text,
  file_size_bytes  bigint check (file_size_bytes >= 0),
  total_pages      integer check (total_pages > 0),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  deleted_at       timestamptz,
  unique (id, user_id),
  constraint books_has_content check (file_path is not null or external_url is not null)
);

create table public.reading_progress (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  book_id       uuid not null,
  location      text,
  percent       numeric(5,2) not null default 0 check (percent between 0 and 100),
  last_read_at  timestamptz,
  finished_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  foreign key (book_id, user_id) references public.books(id, user_id) on delete cascade,
  unique (user_id, book_id)
);

create table public.book_annotations (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  book_id     uuid not null,
  kind        text not null check (kind in ('bookmark','highlight','note')),
  location    text not null,
  excerpt     text,
  note        text,
  color       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  foreign key (book_id, user_id) references public.books(id, user_id) on delete cascade
);

