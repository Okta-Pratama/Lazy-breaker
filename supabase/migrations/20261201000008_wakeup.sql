-- Lazy Breaker · Wake Up (wake_alarms, wake_logs)
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 8. WAKE UP ----------
create table public.wake_alarms (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  device_id        uuid,
  label            text not null default 'Bangun!',
  time_mode        text not null default 'fixed'
                   check (time_mode in ('fixed','linked_event','linked_prayer')),
  alarm_time       time,
  repeat_days      smallint[] not null default '{}',
  once_date        date,
  linked_event_id  uuid,
  linked_anchor    text check (linked_anchor in ('start','end')),
  linked_prayer    text check (linked_prayer in ('subuh','dzuhur','ashar','maghrib','isya')),
  offset_minutes   integer not null default 0 check (offset_minutes between -240 and 240),
  sound            text not null default 'builtin:loud_1',
  volume_percent   smallint not null default 100 check (volume_percent between 10 and 100),
  ramp_seconds     integer not null default 0 check (ramp_seconds between 0 and 120),
  vibrate          boolean not null default true,
  challenges       jsonb not null default '[{"type":"face","holdSeconds":3,"requireEyesOpen":true}]'::jsonb,
  challenge_mode   text not null default 'sequence' check (challenge_mode in ('sequence','random_one')),
  snooze_max       smallint not null default 0 check (snooze_max between 0 and 5),
  snooze_minutes   smallint not null default 5 check (snooze_minutes between 1 and 30),
  max_ring_minutes smallint not null default 15 check (max_ring_minutes between 3 and 60),
  is_enabled       boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  deleted_at       timestamptz,
  unique (id, user_id),
  foreign key (device_id, user_id)       references public.devices(id, user_id) on delete set null (device_id),
  foreign key (linked_event_id, user_id) references public.events(id, user_id)  on delete set null (linked_event_id),
  constraint wake_fixed_has_time     check (time_mode <> 'fixed' or alarm_time is not null),
  constraint wake_event_has_anchor   check (time_mode <> 'linked_event' or linked_anchor is not null),
  constraint wake_enabled_needs_link check (not (is_enabled and time_mode = 'linked_event' and linked_event_id is null)),
  constraint wake_prayer_has_link    check (time_mode <> 'linked_prayer' or linked_prayer is not null),
  constraint wake_repeat_days_valid  check (repeat_days <@ array[1,2,3,4,5,6,7]::smallint[]),
  constraint wake_once_or_repeat     check (not (once_date is not null and cardinality(repeat_days) > 0))
);

-- Jika event yang ditautkan dihapus permanen, alarm otomatis dinonaktifkan (bukan error)
create or replace function public.wake_alarms_disable_orphan()
returns trigger
language plpgsql
as $$
begin
  if new.time_mode = 'linked_event' and new.linked_event_id is null then
    new.is_enabled := false;
  end if;
  return new;
end;
$$;

create trigger wake_alarms_disable_orphan
  before insert or update on public.wake_alarms
  for each row execute function public.wake_alarms_disable_orphan();

create table public.wake_logs (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  alarm_id           uuid,
  device_id          uuid,
  scheduled_for      timestamptz not null,
  rang_at            timestamptz,
  dismissed_at       timestamptz,
  dismissed_by       text check (dismissed_by in ('challenge','fallback','timeout','cancelled')),
  snooze_count       smallint not null default 0 check (snooze_count >= 0),
  challenge_results  jsonb not null default '[]'::jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  foreign key (alarm_id, user_id)  references public.wake_alarms(id, user_id) on delete set null (alarm_id),
  foreign key (device_id, user_id) references public.devices(id, user_id)     on delete set null (device_id)
);
create index wake_logs_by_time on public.wake_logs (user_id, scheduled_for desc);

