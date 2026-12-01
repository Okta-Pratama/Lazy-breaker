-- Lazy Breaker · Jadwal (events, event_exceptions, checkins)
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 2. JADWAL ----------
create table public.events (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references auth.users(id) on delete cascade,
  kind                   text not null check (kind in ('routine','recurring','step','once','sleep')),
  title                  text not null check (char_length(title) between 1 and 120),
  description            text,
  category               text not null default 'pribadi',
  color                  text,
  icon                   text,
  timezone               text not null default 'Asia/Jakarta',
  start_date             date not null,
  start_time             time,
  duration_minutes       integer not null default 30 check (duration_minutes between 1 and 1440),
  all_day                boolean not null default false,
  rrule                  text,
  until_date             date,
  anchor_event_id        uuid,
  anchor_offset_minutes  integer,
  chain_order            smallint,
  priority               smallint not null default 2 check (priority between 1 and 3),
  guard_mode             text not null default 'none' check (guard_mode in ('none','focus','strict')),
  reminder_offsets       integer[] not null default '{10}',
  location               text,
  is_active              boolean not null default true,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  deleted_at             timestamptz,
  unique (id, user_id),
  foreign key (anchor_event_id, user_id) references public.events(id, user_id) on delete cascade,
  constraint events_step_has_anchor   check ((kind = 'step') = (anchor_event_id is not null)),
  constraint events_step_has_offset   check (kind <> 'step' or anchor_offset_minutes is not null),
  constraint events_once_no_rrule     check (kind <> 'once' or rrule is null),
  constraint events_repeat_has_rrule  check (kind not in ('routine','recurring','sleep') or rrule is not null),
  constraint events_time_required     check (all_day or kind = 'step' or start_time is not null),
  constraint events_until_after_start check (until_date is null or until_date >= start_date)
);

-- Anchor sebuah 'step' tidak boleh 'step' lain (mencegah rantai/siklus)
create or replace function public.events_validate_anchor()
returns trigger
language plpgsql
as $$
begin
  if new.anchor_event_id is not null then
    if exists (select 1 from public.events e
               where e.id = new.anchor_event_id and e.kind = 'step') then
      raise exception 'EVENT_ANCHOR_IS_STEP' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create trigger events_validate_anchor
  before insert or update of anchor_event_id on public.events
  for each row execute function public.events_validate_anchor();

create table public.event_exceptions (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id) on delete cascade,
  event_id              uuid not null,
  occurrence_date       date not null,
  action                text not null check (action in ('skip','reschedule')),
  new_start_time        time,
  new_duration_minutes  integer check (new_duration_minutes between 1 and 1440),
  note                  text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  deleted_at            timestamptz,
  foreign key (event_id, user_id) references public.events(id, user_id) on delete cascade,
  unique (event_id, occurrence_date),
  constraint exceptions_reschedule_time check (action <> 'reschedule' or new_start_time is not null)
);

create table public.checkins (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  source           text not null check (source in ('event','prayer','sleep','wake')),
  event_id         uuid,
  prayer           text check (prayer in ('subuh','dzuhur','ashar','maghrib','isya')),
  occurrence_date  date not null,
  status           text not null check (status in ('done','late','missed','skipped')),
  checked_at       timestamptz not null default now(),
  note             text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  deleted_at       timestamptz,
  foreign key (event_id, user_id) references public.events(id, user_id) on delete set null (event_id),
  constraint checkins_prayer_required check (source <> 'prayer' or prayer is not null)
);

-- event_id wajib saat INSERT untuk source event/sleep. Boleh menjadi NULL nanti
-- (event dihapus permanen) agar riwayat check-in & skor lama tidak hilang.
create or replace function public.checkins_validate_insert()
returns trigger
language plpgsql
as $$
begin
  if new.source in ('event','sleep') and new.event_id is null then
    raise exception 'CHECKIN_EVENT_REQUIRED' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger checkins_validate_insert
  before insert on public.checkins
  for each row execute function public.checkins_validate_insert();

create unique index checkins_unique_event_occurrence
  on public.checkins (event_id, occurrence_date)
  where event_id is not null and deleted_at is null;
create unique index checkins_unique_prayer_wake_occurrence
  on public.checkins (user_id, source, coalesce(prayer, ''), occurrence_date)
  where source in ('prayer','wake') and deleted_at is null;

