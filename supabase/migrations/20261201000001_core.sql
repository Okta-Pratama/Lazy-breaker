-- Lazy Breaker · Utilitas + inti (profiles, user_settings, devices)
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 0. Utilitas ----------
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------- 1. INTI ----------
create table public.profiles (
  id                    uuid primary key references auth.users(id) on delete cascade,
  display_name          text check (char_length(display_name) <= 60),
  avatar_path           text,
  timezone              text not null default 'Asia/Jakarta',
  locale                text not null default 'id' check (locale in ('id','en')),
  day_start_time        time not null default '04:00',
  latitude              numeric(8,5) check (latitude between -90 and 90),
  longitude             numeric(8,5) check (longitude between -180 and 180),
  city                  text,
  onboarding_completed  boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create table public.user_settings (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  schedule      jsonb not null default '{}'::jsonb,
  guard         jsonb not null default '{}'::jsonb,
  productivity  jsonb not null default '{}'::jsonb,
  wakeup        jsonb not null default '{}'::jsonb,
  coach         jsonb not null default '{}'::jsonb,
  ui            jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.devices (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  platform      text not null check (platform in ('android','windows','web')),
  name          text not null,
  app_version   text,
  os_version    text,
  capabilities  jsonb not null default '{}'::jsonb,
  last_seen_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  unique (id, user_id)
);

