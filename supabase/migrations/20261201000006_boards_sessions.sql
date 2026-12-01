-- Lazy Breaker · Board & sesi (boards, board_columns, cards, activity_sessions)
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 6. PRODUKTIVITAS (board & sesi) ----------
create table public.boards (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 80),
  description  text,
  color        text,
  position     double precision not null default 0,
  is_archived  boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz,
  unique (id, user_id)
);

create table public.board_columns (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  board_id        uuid not null,
  title           text not null check (char_length(title) between 1 and 60),
  position        double precision not null default 0,
  wip_limit       integer check (wip_limit > 0),
  is_done_column  boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz,
  unique (id, user_id),
  foreign key (board_id, user_id) references public.boards(id, user_id) on delete cascade
);

create table public.cards (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id) on delete cascade,
  board_id              uuid not null,
  column_id             uuid not null,
  title                 text not null check (char_length(title) between 1 and 200),
  description           text,
  activity_type_id      uuid,
  priority              smallint not null default 2 check (priority between 1 and 3),
  labels                text[] not null default '{}',
  checklist             jsonb not null default '[]'::jsonb,
  due_at                timestamptz,
  estimate_minutes      integer check (estimate_minutes > 0),
  position              double precision not null default 0,
  completed_at          timestamptz,
  linked_whiteboard_id  uuid,
  linked_book_id        uuid,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  deleted_at            timestamptz,
  unique (id, user_id),
  foreign key (board_id, user_id)  references public.boards(id, user_id) on delete cascade,
  foreign key (column_id, user_id) references public.board_columns(id, user_id) on delete cascade,
  foreign key (activity_type_id, user_id)     references public.activity_types(id, user_id) on delete set null (activity_type_id),
  foreign key (linked_whiteboard_id, user_id) references public.whiteboards(id, user_id)    on delete set null (linked_whiteboard_id),
  foreign key (linked_book_id, user_id)       references public.books(id, user_id)          on delete set null (linked_book_id)
);

create table public.activity_sessions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  device_id         uuid,
  activity_type_id  uuid not null,
  card_id           uuid,
  book_id           uuid,
  whiteboard_id     uuid,
  source            text not null default 'timer'
                    check (source in ('timer','pomodoro','manual','reader','workspace','auto')),
  started_at        timestamptz not null,
  ended_at          timestamptz,
  paused_seconds    integer not null default 0 check (paused_seconds >= 0),
  active_seconds    integer check (active_seconds >= 0),
  note              text,
  focus_rating      smallint check (focus_rating between 1 and 5),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz,
  foreign key (activity_type_id, user_id) references public.activity_types(id, user_id) on delete restrict,
  foreign key (device_id, user_id)     references public.devices(id, user_id)     on delete set null (device_id),
  foreign key (card_id, user_id)       references public.cards(id, user_id)       on delete set null (card_id),
  foreign key (book_id, user_id)       references public.books(id, user_id)       on delete set null (book_id),
  foreign key (whiteboard_id, user_id) references public.whiteboards(id, user_id) on delete set null (whiteboard_id),
  constraint sessions_end_after_start check (ended_at is null or ended_at > started_at),
  constraint sessions_manual_closed   check (source <> 'manual' or ended_at is not null)
);

-- Hanya boleh ada SATU sesi berjalan per pengguna
create unique index activity_sessions_one_running
  on public.activity_sessions (user_id)
  where ended_at is null and deleted_at is null;

