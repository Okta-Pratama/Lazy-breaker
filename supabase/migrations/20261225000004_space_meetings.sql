-- Rapat tim (About #180): rapat milik ruang, dan jawaban tiap anggota.
-- Tabel sendiri, bukan `events`: seluruh isi `events` pribadi dan aturan aksesnya dibangun di atas itu.
-- Pilihan alarm tidak ada di sini karena pribadi (user_settings.wakeup.meetingAlarms).

-- ---------- 1. Rapat ----------
create table public.space_meetings (
  id                uuid primary key default gen_random_uuid(),
  -- Pembuat rapat.
  user_id           uuid not null references auth.users(id) on delete cascade,
  space_id          uuid not null references public.spaces(id) on delete cascade,
  title             text not null check (char_length(title) between 1 and 120),
  -- Jam dinding di zona pembuatnya; anggota di zona lain melihat jam setempatnya.
  timezone          text not null default 'Asia/Jakarta' check (char_length(timezone) between 1 and 64),
  start_date        date not null,
  start_time        time not null,
  duration_minutes  integer not null default 60 check (duration_minutes between 1 and 1440),
  rrule             text check (char_length(rrule) <= 300),
  until_date        date,
  location          text check (char_length(location) between 1 and 200),
  -- Hanya http(s): tautan ini dibuka anggota lain, jadi "javascript:" dan sejenisnya ditolak.
  link              text check (char_length(link) <= 500 and link ~* '^https?://[^[:space:]]+$'),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz,
  unique (id, space_id),
  constraint space_meetings_until_after_start check (until_date is null or until_date >= start_date)
);
create index space_meetings_sync_idx on public.space_meetings (user_id, updated_at);
create index space_meetings_space_sync_idx on public.space_meetings (space_id, updated_at);
create trigger space_meetings_set_updated_at before insert or update on public.space_meetings
  for each row execute function public.set_updated_at();
create trigger space_meetings_guard_space before update on public.space_meetings
  for each row execute function public.guard_space_row();

alter table public.space_meetings enable row level security;
create policy space_meetings_select_member on public.space_meetings for select to authenticated
  using (public.is_space_member(space_id));
create policy space_meetings_insert_editor on public.space_meetings for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_space_member(space_id, 'editor'));
create policy space_meetings_update_editor on public.space_meetings for update to authenticated
  using (public.is_space_member(space_id, 'editor')) with check (public.is_space_member(space_id, 'editor'));
create policy space_meetings_delete_editor on public.space_meetings for delete to authenticated
  using (public.is_space_member(space_id, 'editor'));

-- ---------- 2. Jawaban ----------
create table public.space_meeting_replies (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  space_id    uuid not null references public.spaces(id) on delete cascade,
  meeting_id  uuid not null,
  answer      text not null check (answer in ('yes', 'maybe', 'no')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  unique (meeting_id, user_id),
  foreign key (meeting_id, space_id) references public.space_meetings(id, space_id) on delete cascade
);
create index space_meeting_replies_sync_idx on public.space_meeting_replies (user_id, updated_at);
create index space_meeting_replies_space_sync_idx on public.space_meeting_replies (space_id, updated_at);
create trigger space_meeting_replies_set_updated_at before insert or update on public.space_meeting_replies
  for each row execute function public.set_updated_at();
create trigger space_meeting_replies_guard_space before update on public.space_meeting_replies
  for each row execute function public.guard_space_row();

alter table public.space_meeting_replies enable row level security;
-- Semua anggota (termasuk Pembaca) menjawab untuk dirinya sendiri dan melihat jawaban yang lain.
create policy space_meeting_replies_select_member on public.space_meeting_replies for select to authenticated
  using (public.is_space_member(space_id));
create policy space_meeting_replies_insert_own on public.space_meeting_replies for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_space_member(space_id));
create policy space_meeting_replies_update_own on public.space_meeting_replies for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_space_member(space_id));
create policy space_meeting_replies_delete_own on public.space_meeting_replies for delete to authenticated
  using (user_id = (select auth.uid()));

alter publication supabase_realtime add table public.space_meetings, public.space_meeting_replies;
