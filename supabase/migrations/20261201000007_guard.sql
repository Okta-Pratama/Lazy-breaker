-- Lazy Breaker · Lazy Guard (guard_apps, app_usage_daily, quota_ledger, guard_events)
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 7. LAZY GUARD ----------
create table public.guard_apps (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  device_id          uuid not null,
  app_id             text not null,
  display_name       text not null,
  category           text not null default 'other'
                     check (category in ('game','social','video','chat','browser','other')),
  is_limited         boolean not null default true,
  daily_cap_minutes  integer check (daily_cap_minutes between 0 and 1440),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  deleted_at         timestamptz,
  foreign key (device_id, user_id) references public.devices(id, user_id) on delete cascade,
  unique (device_id, app_id)
);

create table public.app_usage_daily (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  device_id           uuid not null,
  usage_date          date not null,
  app_id              text not null,
  foreground_seconds  integer not null default 0 check (foreground_seconds between 0 and 86400),
  launches            integer not null default 0 check (launches >= 0),
  blocked_count       integer not null default 0 check (blocked_count >= 0),
  is_limited          boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  foreign key (device_id, user_id) references public.devices(id, user_id) on delete cascade,
  unique (device_id, usage_date, app_id)
);

create table public.quota_ledger (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  ledger_date    date not null,
  delta_minutes  integer not null check (delta_minutes between -1440 and 1440),
  reason         text not null check (reason in (
                   'base','earned_productive','bonus_wake','bonus_sleep','bonus_streak',
                   'penalty_overuse','penalty_sleep_violation','penalty_missed_event','penalty_guard_off',
                   'emergency_unlock','coach_adjust','manual_adjust','rollover')),
  ref_table      text,
  ref_id         uuid,
  note           text,
  created_by     text not null default 'engine' check (created_by in ('engine','user','coach')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz
);

-- Pengaman idempotensi (selain UUID v5 deterministik di client)
create unique index quota_ledger_one_base_per_day
  on public.quota_ledger (user_id, ledger_date)
  where reason = 'base' and deleted_at is null;
create unique index quota_ledger_one_entry_per_ref
  on public.quota_ledger (user_id, reason, ref_id)
  where ref_id is not null and deleted_at is null;
create index quota_ledger_by_day on public.quota_ledger (user_id, ledger_date);

create table public.guard_events (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  device_id    uuid not null,
  occurred_at  timestamptz not null,
  kind         text not null check (kind in (
                 'blocked','warning','emergency_unlock','quota_exhausted','lazy_lock',
                 'permission_revoked','service_stopped','service_started')),
  app_id       text,
  details      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  foreign key (device_id, user_id) references public.devices(id, user_id) on delete cascade
);
create index guard_events_by_time on public.guard_events (user_id, occurred_at desc);

