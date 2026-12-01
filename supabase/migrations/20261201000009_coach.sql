-- Lazy Breaker · AI Coach (coach_reports)
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 9. AI COACH ----------
create table public.coach_reports (
  id                            uuid primary key default gen_random_uuid(),
  user_id                       uuid not null references auth.users(id) on delete cascade,
  period_start                  date not null,
  period_end                    date not null,
  metrics                       jsonb not null,
  summary                       text not null,
  suggestions                   jsonb not null default '[]'::jsonb,
  suggested_base_quota_minutes  integer check (suggested_base_quota_minutes between 0 and 1440),
  status                        text not null default 'new' check (status in ('new','accepted','dismissed')),
  model                         text,
  created_at                    timestamptz not null default now(),
  updated_at                    timestamptz not null default now(),
  deleted_at                    timestamptz,
  unique (user_id, period_start),
  constraint coach_period_valid check (period_end >= period_start)
);

