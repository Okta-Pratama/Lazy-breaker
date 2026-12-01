-- Lazy Breaker · Produktivitas dasar (activity_types, goals)
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 3. PRODUKTIVITAS (dasar) ----------
create table public.activity_types (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  slug           text not null check (slug ~ '^[a-z0-9-]{2,40}$'),
  name           text not null,
  icon           text,
  color          text,
  is_productive  boolean not null default true,
  weight         numeric(3,2) not null default 1.00 check (weight between 0 and 2),
  position       integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz,
  unique (id, user_id),
  unique (user_id, slug)
);

create table public.goals (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  activity_type_id  uuid,
  period            text not null check (period in ('daily','weekly')),
  target_minutes    integer not null check (target_minutes between 5 and 10080),
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz,
  foreign key (activity_type_id, user_id) references public.activity_types(id, user_id) on delete cascade
);

