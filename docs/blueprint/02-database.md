# 02 — Database (PostgreSQL + Supabase)

> Bagian dari [blueprint.md](../../blueprint.md).
> SQL di dokumen ini **sudah diuji** di PostgreSQL 16 dengan tiruan skema `auth` dan `storage` milik Supabase (lihat folder [`sql/`](sql/)): 24 tabel, 93 policy RLS, dan 28 skenario perilaku lulus (isolasi antar pengguna, data awal otomatis, rangkaian rutinitas, versi whiteboard, satu timer aktif, kuota harian, alarm yatim, riwayat check-in).

---

## 1. Prinsip Desain

1. **Semua tabel punya `user_id`** (didenormalisasi), sehingga RLS cukup `user_id = auth.uid()` dan sync per tabel menjadi sederhana.
2. **Foreign key komposit `(id, user_id)`**. Setiap tabel induk punya `unique (id, user_id)`, dan anak mereferensikan pasangan itu. Hasilnya, database **menolak** baris yang menunjuk ke milik pengguna lain. Contoh: kolom board tidak bisa dimasukkan ke board orang lain.
3. **Sync-friendly.** Kolom `created_at`, `updated_at` (diisi trigger), dan `deleted_at` (soft delete) ada di setiap tabel. Tabel log yang hanya ditambah (`app_usage_daily`, `guard_events`, `wake_logs`) tidak punya `deleted_at`.
4. **Constraint di database, bukan hanya di UI.** Jenis jadwal, rentang nilai, dan "satu sesi berjalan" dijaga oleh `check`, trigger, dan index unik parsial.
5. **Waktu:** jadwal memakai `date` + `time` + `timezone` (jam dinding lokal). Kejadian nyata memakai `timestamptz`. "Hari lokal" (`usage_date`, `ledger_date`, `occurrence_date`) dihitung di client memakai `profiles.day_start_time`.
6. **Enum = `text` + `check`**, bukan tipe `enum` Postgres, agar mudah ditambah lewat migration.
7. **Hapus permanen jarang terjadi.** Pengguna hanya melakukan soft delete. Job pembersihan menghapus permanen baris dengan `deleted_at` lebih dari 30 hari, kecuali `activity_types` yang masih dirujuk sesi (`on delete restrict`).

---

## 2. Peta Tabel

| Kelompok | Tabel | Fungsi |
|---|---|---|
| **Inti** | `profiles` | Profil (nama, foto, `headline`, `bio`, `cover`, `show_stats`; About #179), zona waktu, awal hari lokal, lokasi (untuk sholat). Teman satu tim hanya membaca profilnya lewat `space_member_profile()` |
| | `user_settings` | Pengaturan per modul (JSON tervalidasi Zod) |
| | `devices` | Perangkat terdaftar (android/windows/web) |
| **Jadwal** | `events` | Semua jadwal: `routine`, `recurring`, `step`, `once`, `sleep` |
| | `event_exceptions` | Lewati atau pindahkan satu kejadian dari jadwal berulang |
| | `checkins` | Catatan hadir/tepat waktu: event, sholat, tidur, bangun |
| **Produktivitas** | `activity_types` | Jenis aktivitas (Membaca, Ngoding, Belajar, Bekerja, Olahraga, ...) + bobot |
| | `goals` | Target harian/mingguan |
| | `boards`, `board_columns`, `cards` | Board ala Trello |
| | `activity_sessions` | Sesi produktif (timer, pomodoro, manual, reader, workspace) |
| **Buku** | `books`, `reading_progress`, `book_annotations` | Perpustakaan, progres, highlight/bookmark/catatan |
| **Rapat tim** | `space_meetings`, `space_meeting_replies` | Rapat di ruang tim dan jawaban tiap anggota (About #180). Alarmnya pribadi, di `user_settings.wakeup.meetingAlarms` |
| **Buku sendiri** | `notebooks`, `notebook_pages` | Buku catatan dan halamannya; isi halaman digabung per kotak tulisan oleh trigger (About #182). Gambar di bucket `notebook-files` |
| **Workspace** | `whiteboards`, `whiteboard_files` | Scene Excalidraw + file gambar di Storage |
| | `design_components` | Komponen saya: potongan rancangan milik sendiri untuk dipakai di papan mana pun (`name`, `content` paling besar 500.000 byte; 06 §4.7, About #192) |
| **Lazy Guard** | `guard_apps` | Aplikasi yang dibatasi per perangkat |
| | `app_usage_daily` | Agregat pemakaian per aplikasi per hari |
| | `quota_ledger` | Buku besar Waktu Santai (setiap +/− punya alasan) |
| | `guard_events` | Log blokir, darurat, izin dicabut, layanan mati |
| **Wake Up** | `wake_alarms`, `wake_logs` | Alarm + tantangan, riwayat bangun |
| **AI Coach** | `coach_reports` | Laporan mingguan + saran kuota |
| **View** | `v_daily_productivity`, `v_daily_quota` | Ringkasan harian (memakai `security_invoker`, jadi RLS tetap berlaku) |
| **RPC** | `save_whiteboard(id, title, scene, base_version)` | Simpan dengan versi optimistik |
| **Storage** | `book-files`, `book-covers`, `whiteboard-files`, `avatars` | Privat, path `{user_id}/...`; buku & sampul di `catalog/...` (lihat §8) |

> **Blueprint 1.1 (2026-12-06):** ada 10 tabel tambahan (Ruang Tim + Keuangan) dan perubahan pada tabel board/whiteboard/sesi agar bisa dipakai bersama. Ringkasannya di §9. Tabel dan SQL di §2–§6 tetap sama dengan migration `000001`–`000014` yang sudah berjalan.

---

## 3. ERD

```mermaid
erDiagram
  USERS ||--|| PROFILES : has
  USERS ||--|| USER_SETTINGS : has
  USERS ||--o{ DEVICES : owns
  USERS ||--o{ EVENTS : plans
  EVENTS ||--o{ EVENTS : "anchor (step)"
  EVENTS ||--o{ EVENT_EXCEPTIONS : has
  EVENTS ||--o{ CHECKINS : "checked in"
  USERS ||--o{ ACTIVITY_TYPES : defines
  ACTIVITY_TYPES ||--o{ GOALS : targets
  USERS ||--o{ BOARDS : owns
  BOARDS ||--o{ BOARD_COLUMNS : has
  BOARD_COLUMNS ||--o{ CARDS : contains
  ACTIVITY_TYPES ||--o{ CARDS : tags
  ACTIVITY_TYPES ||--o{ ACTIVITY_SESSIONS : classifies
  CARDS ||--o{ ACTIVITY_SESSIONS : "timed from"
  BOOKS ||--o{ ACTIVITY_SESSIONS : "read in"
  WHITEBOARDS ||--o{ ACTIVITY_SESSIONS : "edited in"
  USERS ||--o{ BOOKS : owns
  BOOKS ||--o| READING_PROGRESS : tracks
  BOOKS ||--o{ BOOK_ANNOTATIONS : has
  USERS ||--o{ WHITEBOARDS : owns
  WHITEBOARDS ||--o{ WHITEBOARD_FILES : embeds
  DEVICES ||--o{ GUARD_APPS : limits
  DEVICES ||--o{ APP_USAGE_DAILY : reports
  DEVICES ||--o{ GUARD_EVENTS : logs
  USERS ||--o{ QUOTA_LEDGER : earns
  DEVICES ||--o{ WAKE_ALARMS : rings
  EVENTS ||--o{ WAKE_ALARMS : "linked time"
  WAKE_ALARMS ||--o{ WAKE_LOGS : records
  USERS ||--o{ COACH_REPORTS : receives
```

---

## 4. Catatan Per Tabel (yang tidak terlihat dari SQL)

### `events`: lima jenis jadwal
| `kind` | Untuk | Wajib | Contoh |
|---|---|---|---|
| `routine` | Rutinitas tetap: kuliah, kerja | `rrule`, `start_time` | Kuliah Senin & Rabu 08:00, `FREQ=WEEKLY;BYDAY=MO,WE` |
| `recurring` | Event berkala | `rrule`, `start_time` | Olahraga tiap 3 minggu, `FREQ=WEEKLY;INTERVAL=3;BYDAY=SA` |
| `step` | Jadwal sederhana dalam Rangkaian Rutinitas | `anchor_event_id`, `anchor_offset_minutes` (negatif = sebelum) | Mandi −65 menit dari Kuliah (mulai 06:55 untuk kuliah 08:00) |
| `once` | Event sekali | `start_date`, `start_time`, **tanpa** `rrule` | Seminar 10 Des 13:00 |
| `sleep` | Jadwal tidur | `rrule`, `start_time` = jam tidur, `duration_minutes` = lama tidur | Tidur 22:30 selama 420 menit, `FREQ=DAILY` |

- **Sholat tidak disimpan sebagai baris.** Waktunya berubah setiap hari, jadi dihitung di client (`adhan`) sebagai kejadian virtual. Pengaturannya ada di `user_settings.schedule.prayer`.
- `rrule` disimpan **tanpa** `DTSTART`. DTSTART dibentuk dari `start_date` + `start_time` + `timezone`.
- `step` hanya boleh ber-anchor ke event yang bukan `step` (trigger `events_validate_anchor`). Offset seluruh rangkaian dihitung oleh editor Rangkaian Rutinitas.
- Mengubah jadwal berulang "mulai kejadian ini dan seterusnya" berarti: set `until_date` pada event lama, lalu buat event baru.

### `checkins`
- Satu check-in per kejadian (index unik parsial). Sholat dan bangun memakai kunci `(user_id, source, prayer, occurrence_date)`.
- Saat event dihapus permanen, `event_id` menjadi NULL tetapi **riwayat tetap ada**, sehingga skor lama tidak berubah.

### `activity_sessions`
- **Satu sesi berjalan per pengguna** (`ended_at is null`), dijaga index unik parsial.
- `active_seconds` adalah durasi bersih (tanpa jeda dan idle), diisi saat sesi dihentikan. Jika kosong, view memakai `ended_at − started_at − paused_seconds`.
- `source = 'manual'` wajib punya `ended_at`. Untuk perhitungan kuota, menit manual dibatasi (lihat 04).

### `quota_ledger`
- `remaining = Σ delta_minutes (hari itu) − Σ pemakaian aplikasi terbatas (hari itu)`, tersedia di view `v_daily_quota`.
- Baris dari mesin memakai **UUID v5 deterministik**. Index unik parsial menjadi pengaman kedua: hanya satu `base` per hari, dan satu entri per `(reason, ref_id)` (mis. satu Akses Darurat atau satu laporan Coach hanya tercatat sekali).
- Baris harian seperti `earned_productive`, `bonus_*`, dan `penalty_*` berupa **satu baris per hari per alasan** dengan id deterministik, lalu `delta_minutes` di-upsert setiap kali dihitung ulang. Aturan lengkapnya ada di [04-fitur-lazy-guard.md](04-fitur-lazy-guard.md) §2.

### `whiteboards`
- Selalu disimpan lewat RPC `save_whiteboard`. Jika muncul `WHITEBOARD_VERSION_CONFLICT`, client menyimpan scene sebagai whiteboard baru berjudul "… (salinan konflik)".

### `wake_alarms`
- `repeat_days`: 1 = Senin … 7 = Minggu (ISO). Kosong + `once_date` berarti alarm sekali.
- Jika event yang ditautkan dihapus permanen, alarm **otomatis dinonaktifkan** (trigger `wake_alarms_disable_orphan`), tidak menimbulkan error.

### `coach_reports`
- Pengguna **tidak bisa INSERT**; hanya Edge Function (service role) yang bisa. Pengguna boleh membaca dan mengubah `status` (`accepted` / `dismissed`).
- Fase 9 (`20261221000001_coach_cron.sql`): kolom `wins` & `patterns` (jsonb array, default `[]`). Status per saran (`state: applied|dismissed`) ditulis aplikasi ke dalam `suggestions`. Cron per jam: `public.coach_weekly_tick()` (security definer, tidak bisa dipanggil pengguna) memanggil Edge Function lewat `pg_net`, URL & rahasia dari Vault.

---

## 5. Bentuk JSON `user_settings` (divalidasi Zod di `packages/core/schemas`)

```jsonc
// user_settings.schedule
{
  "prayer": {
    "enabled": true,
    "method": "kemenag",            // parameter: subuh 20°, isya 18°, mazhab Syafi'i — VERIFIKASI dgn jadwal resmi Kemenag
    "ihtiyatMinutes": 2,
    "adjustments": { "subuh": 0, "dzuhur": 0, "ashar": 0, "maghrib": 0, "isya": 0 },
    "durationMinutes": 15,
    "enabledPrayers": ["subuh", "dzuhur", "ashar", "maghrib", "isya"],
    "reminderOffsets": [10, 0],
    "guardMode": "focus",
    "adhanSound": "builtin:adzan_1"
  },
  "sleep": { "targetMinutes": 480, "minHealthyMinutes": 420, "windDownMinutes": 30 },
  "defaultReminderOffsets": [10],
  "conflictLookaheadDays": 90,
  "notificationHorizonDays": 14
}

// user_settings.guard
{
  "enabled": true,
  "baseDailyMinutes": 60,
  "minDailyMinutes": 0,
  "maxDailyMinutes": 180,
  "adaptiveWeekly": true,
  "earn": { "blockMinutes": 30, "rewardMinutes": 10, "maxPerDay": 60, "manualCountCapMinutes": 120 },
  "bonus": { "wakeOnTime": 5, "sleepOnTime": 10, "streakPercent": 10 },
  "penalty": { "sleepViolationMultiplier": 2, "missedHardEvent": 10, "emergencyMultiplier": 2, "guardOff": 30 },
  "lazyLock": { "enabled": true, "checkTime": "20:00", "minProgressPercent": 30, "unlockSessionMinutes": 25 },
  "emergency": { "enabled": true, "grantMinutes": 5, "maxPerDay": 2, "waitSeconds": 30 },
  "warnBeforeMinutes": [5, 1],
  "rollover": { "enabled": false, "maxMinutes": 30 },
  "alwaysAllowed": ["com.android.dialer", "com.google.android.apps.maps"]
}

// user_settings.productivity
{ "dailyTargetMinutes": 180, "pomodoro": { "focus": 25, "shortBreak": 5, "longBreak": 15, "every": 4 },
  "focusLockDuringSession": true, "idleAutoPauseMinutes": 5, "maxSessionHours": 4,
  "workspaceCountsAs": null, "readerIdlePauseMinutes": 3, "prayerCheckins": true }

// user_settings.wakeup
{ "defaultChallenges": ["face", "math"],   // hanya "face" | "math"; jenis lain (pose/dance/object, About #132) dibuang saat dibaca
  "headphoneVolumeCapPercent": 40, "morningScreen": true }

// user_settings.coach
{ "enabled": false, "shareAppNames": false, "includeFinance": false, "weeklyDay": 7, "weeklyTime": "19:00" }

// user_settings.ui — ditulis lewat antrean (updateUiSettings) agar klik beruntun tidak saling menimpa
{
  "highlightLabels": { "#fde047": "Penting" },  // label per warna highlight (dari Insbook)
  "reader": {                         // pengaturan baca EPUB (Fase 2); nilai rusak per field → default
    "fontSize": 100,                  // persen dari ukuran huruf buku, 80–200, langkah 10
    "fontFamily": "publisher",        // publisher (bawaan buku) | serif | sans
    "lineHeight": 1.5,                // 1.2–2.2 (pilihan UI: 1,3 · 1,5 · 1,8 · 2)
    "margin": "normal",               // narrow | normal | wide
    "theme": "light",                 // light | sepia | dark
    "flow": "paginated"               // paginated (halaman/kolom) | scrolled (gulir)
  },
  "todayCards": [],                   // urutan kartu Hari Ini; kosong = bawaan
  "onboardingDraft": { "sleepTime": "22:30", "wakeTime": "05:00" }
}

// wake_alarms.challenges (urutan dijalankan bila challenge_mode = 'sequence'); "object"/"pose"/"dance" lama dibuang saat dibaca (About #132)
[
  { "type": "face",   "holdSeconds": 3, "requireEyesOpen": true },
  { "type": "math",   "questions": 3, "difficulty": "medium" }
]
```

---

## 6. Skema SQL Lengkap

> **Untuk Claude Code:** pecah blok ini menjadi beberapa file di `supabase/migrations/` dengan urutan yang sama (inti → jadwal → produktivitas dasar → buku → workspace → board & sesi → guard → wake up → coach → RLS → view → trigger pendaftaran → storage). Setelah itu jalankan `supabase db reset` dan `supabase gen types typescript --local > packages/db/src/database.types.ts`.

```sql
-- =====================================================================
-- Lazy Breaker — Skema awal (PostgreSQL 15+ / Supabase)
-- Claude Code: pecah menjadi beberapa file di supabase/migrations/
-- (mis. 0001_core, 0002_schedule, 0003_productivity, ...), urutan sama.
-- =====================================================================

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

-- ---------- 10. RLS, trigger updated_at, index sync ----------
alter table public.profiles enable row level security;
create policy profiles_select_own on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create index profiles_sync_idx on public.profiles (id, updated_at);

do $$
declare
  t text;
begin
  foreach t in array array[
    'user_settings','devices','events','event_exceptions','checkins',
    'activity_types','goals','books','reading_progress','book_annotations',
    'whiteboards','whiteboard_files','boards','board_columns','cards','activity_sessions',
    'guard_apps','app_usage_daily','quota_ledger','guard_events',
    'wake_alarms','wake_logs','coach_reports'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()))', t || '_select_own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t || '_insert_own', t);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_update_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t || '_delete_own', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
    execute format('create index %I on public.%I (user_id, updated_at)', t || '_sync_idx', t);
  end loop;
end;
$$;

-- coach_reports hanya boleh DIBUAT oleh Edge Function (service role); pengguna cukup baca & ubah status
drop policy coach_reports_insert_own on public.coach_reports;

-- ---------- 11. View ringkasan (security_invoker → RLS tabel dasar berlaku) ----------
create view public.v_daily_productivity
with (security_invoker = true) as
select
  s.user_id,
  ((s.started_at at time zone p.timezone) - p.day_start_time::interval)::date as day,
  s.activity_type_id,
  sum(coalesce(s.active_seconds,
               greatest(0, extract(epoch from (s.ended_at - s.started_at))::int - s.paused_seconds)))::int as seconds,
  count(*)::int as sessions
from public.activity_sessions s
join public.profiles p on p.id = s.user_id
where s.deleted_at is null
  and s.ended_at is not null
group by 1, 2, 3;

create view public.v_daily_quota
with (security_invoker = true) as
with granted as (
  select user_id, ledger_date as day, sum(delta_minutes)::int as granted_minutes
  from public.quota_ledger
  where deleted_at is null
  group by 1, 2
),
used as (
  select user_id, usage_date as day, (sum(foreground_seconds) / 60)::int as used_minutes
  from public.app_usage_daily
  where is_limited
  group by 1, 2
)
select
  coalesce(g.user_id, u.user_id) as user_id,
  coalesce(g.day, u.day)         as day,
  coalesce(g.granted_minutes, 0) as granted_minutes,
  coalesce(u.used_minutes, 0)    as used_minutes,
  greatest(0, coalesce(g.granted_minutes, 0) - coalesce(u.used_minutes, 0)) as remaining_minutes
from granted g
full join used u on u.user_id = g.user_id and u.day = g.day;

-- ---------- 12. Data awal saat pengguna baru mendaftar ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_board uuid := gen_random_uuid();
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));

  insert into public.user_settings (user_id) values (new.id);

  insert into public.activity_types (user_id, slug, name, icon, color, weight, position) values
    (new.id, 'membaca',  'Membaca',  'book-open',  '#2563EB', 1.00, 1),
    (new.id, 'ngoding',  'Ngoding',  'code',       '#7C3AED', 1.00, 2),
    (new.id, 'belajar',  'Belajar',  'graduation-cap', '#0891B2', 1.00, 3),
    (new.id, 'bekerja',  'Bekerja',  'briefcase',  '#EA580C', 1.00, 4),
    (new.id, 'olahraga', 'Olahraga', 'dumbbell',   '#16A34A', 1.00, 5),
    (new.id, 'menulis',  'Menulis',  'pen-line',   '#DB2777', 1.00, 6),
    (new.id, 'lainnya',  'Lainnya',  'sparkles',   '#64748B', 0.80, 7);

  insert into public.boards (id, user_id, title) values (v_board, new.id, 'Papan Utama');
  insert into public.board_columns (user_id, board_id, title, position, is_done_column) values
    (new.id, v_board, 'Akan Dikerjakan',   1, false),
    (new.id, v_board, 'Sedang Dikerjakan', 2, false),
    (new.id, v_board, 'Selesai',           3, true);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 13. Storage (bucket privat, folder pertama = user id) ----------
insert into storage.buckets (id, name, public) values
  ('book-files',       'book-files',       false),
  ('book-covers',      'book-covers',      false),
  ('whiteboard-files', 'whiteboard-files', false),
  ('avatars',          'avatars',          false)
on conflict (id) do nothing;

create policy "lb_own_objects_select" on storage.objects for select to authenticated
  using (bucket_id in ('book-files','book-covers','whiteboard-files','avatars')
         and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "lb_own_objects_insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('book-files','book-covers','whiteboard-files','avatars')
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "lb_own_objects_update" on storage.objects for update to authenticated
  using (bucket_id in ('book-files','book-covers','whiteboard-files','avatars')
         and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "lb_own_objects_delete" on storage.objects for delete to authenticated
  using (bucket_id in ('book-files','book-covers','whiteboard-files','avatars')
         and (storage.foldername(name))[1] = (select auth.uid())::text);
```

---

## 7. Tes Database (pgTAP)

Ubah skenario di [`sql/behavior-test.sql`](sql/behavior-test.sql) menjadi tes pgTAP di `supabase/tests/` (`supabase test db`). Minimal:

| # | Skenario | Harapan |
|---|---|---|
| 1 | Pendaftaran pengguna baru | profil, settings, 7 activity type, 1 board + 3 kolom dibuat |
| 2 | Pengguna B membaca/mengubah data A (semua tabel) | 0 baris terlihat, 0 baris berubah |
| 3 | Insert dengan `user_id` orang lain | ditolak RLS |
| 4 | Kolom/kartu menunjuk board milik orang lain | ditolak FK komposit |
| 5 | `step` → `step`, `once` + `rrule`, jam alarm hari ke-8 | ditolak |
| 6 | `save_whiteboard` dengan versi basi | `WHITEBOARD_VERSION_CONFLICT` |
| 7 | Dua sesi berjalan bersamaan | ditolak index unik |
| 8 | Dua baris `base` kuota di hari yang sama | ditolak |
| 9 | `v_daily_quota` / `v_daily_productivity` | angka sesuai data mentah, hanya milik sendiri |
| 10 | Upload ke folder Storage pengguna lain | ditolak |
| 11 | Pengguna insert `coach_reports` | ditolak |
| 12 | Event tertaut alarm dihapus permanen | alarm tetap ada, `is_enabled = false` |
| 13 | Event dengan check-in dihapus permanen | riwayat check-in tetap, tidak bentrok index |

---

## 8. Migrasi Data Insbook

Struktur data Insbook belum diketahui. Saat audit Fase 0, Claude Code mencatat di `AllInThis/Condition.md`:
- Di mana Insbook menyimpan data: localStorage, file statis, atau database (Supabase/Firebase/lain).
- Pemetaan ke `books`, `reading_progress`, dan `book_annotations`.
- Jika ada katalog buku publik bersama, tambahkan tabel `book_catalog` (dibaca semua pengguna yang login, ditulis hanya admin) **lewat migration baru**. Jangan memaksakan katalog ke tabel `books` yang bersifat pribadi.
- Skrip impor sekali jalan di `supabase/scripts/import-insbook.ts` jika ada data yang perlu dipindahkan.

**Sudah dibuat (Fase 2, migration `20261206000001_book_catalog.sql`):**
- `app_admins (user_id)`: daftar admin aplikasi. Pengguna hanya bisa membaca barisnya sendiri; admin pertama diisi lewat SQL Editor, berikutnya lewat Pengaturan › Pengguna (About #283). Fungsi `is_app_admin()` dipakai policy katalog.
- `assistant_quotas (user_id, photos_per_day, messages_per_day)`: jatah Asisten khusus satu orang. `admin_actions (actor_id, target_id, action, detail)`: riwayat tindakan admin. Keduanya RLS tanpa policy: hanya terbaca lewat fungsi `admin_*` yang memeriksa `is_app_admin()`.
- `book_catalog (title, author, language, format, external_url, cover_url, created_by, deleted_at)`: katalog bersama. Dibaca semua pengguna yang login, ditulis hanya admin. **Tidak tersinkron offline** (tidak punya `user_id`); aplikasi membacanya langsung saat online lalu menyalin entri yang dipilih ke `books` milik pengguna.
- `reading_progress.device_id` (nullable, FK komposit ke `devices`, `on delete set null`): perangkat terakhir yang menulis progres, untuk tawaran "lanjutkan dari perangkat lain".

**Diperbarui (Fase 2, migration `20261206000002_catalog_admin_upload.sql`, About #62–#64), menggantikan sebagian SQL `books` di atas:**
- `is_confirmed_app_admin()`: admin **dan** klaim JWT `amr` berisi `password` yang umurnya ≤ 15 menit (seperti middleware `password.confirm` Laravel). Dipakai semua policy tulis katalog.
- `book_catalog`: `external_url` & `cover_url` dihapus; kolom baru `file_path` (wajib, `catalog/{id}.{format}`), `cover_path` (`catalog/{id}.jpg`), `file_size_bytes` (> 0), `total_pages`.
- `books`: `source` hanya `'catalog'`, `catalog_id` wajib (FK ke `book_catalog`, `on delete restrict`), `file_path` wajib dan diawali `catalog/`; `external_url` dan `books_has_content` dihapus. Data file disalin dari katalog supaya buku tetap bisa dibuka offline.
- Storage: folder `catalog/` di `book-files` & `book-covers` dibaca semua pengguna login, ditulis hanya admin terkonfirmasi. Pengguna tidak lagi bisa mengunggah ke foldernya sendiri di kedua bucket itu. Batas `book-files` 50 MB.

---

## 9. Tambahan Blueprint 1.1: Ruang Tim & Keuangan (draf)

> Status: **rancangan**, belum ada migration. SQL final ditulis di rencana fase masing-masing, lewat **migration baru** (CLAUDE.md §8), lalu diuji pgTAP.
> Spesifikasi lengkap: [11-fitur-tim.md](11-fitur-tim.md) §7 dan [12-fitur-keuangan.md](12-fitur-keuangan.md) §8.

### 9.1 Ruang (migration pertama Fase 4)
| Perubahan | Isi |
|---|---|
| Tabel baru `spaces` | `kind` `personal`/`team`, `name`, `color`, `owner_id`, `settings jsonb`; satu `personal` per pengguna |
| Tabel baru `space_members` | PK `(space_id, user_id)`, `role` `owner`/`admin`/`editor`/`viewer`, `consented_at`; ruang pribadi hanya 1 anggota, tepat satu owner |
| `boards`, `board_columns`, `cards`, `whiteboards`, `whiteboard_files` | Tambah `space_id not null`; FK komposit anak menjadi `(…, space_id)`; `user_id` = pembuat |
| `cards` | Tambah `assignee_id` |
| `whiteboards` | Tambah `lock_user_id`, `lock_expires_at`; `save_whiteboard` memeriksa peran + kunci (`WHITEBOARD_LOCKED`) |
| `activity_sessions` | Tambah `space_id not null`, `idle_seconds`, `idle_kept_seconds`; FK kartu `(card_id, space_id)`; ruang tim wajib `card_id` |
| `handle_new_user()` | Membuat Ruang Pribadi dulu, lalu "Papan Utama" di dalamnya |
| RLS | Fungsi `space_role()` / `is_space_member()`; isi ruang: baca = anggota, ubah = editor+; sesi: milik sendiri atau owner/admin ruang |

**Tambahan 2026-12-25 (About #176):** tabel `whiteboard_frames` (`space_id`, `whiteboard_id`, `element_id` dengan `*` = seluruh papan, `name`, `width`, `height`, `image_path`, `image_dark_path`, `content_hash`, `scene_version`, `removed_at`; unik per papan dan bingkai; baca = anggota, ubah = editor+) dan `cards.linked_whiteboard_frame_id`. Berkas papan di Storage bisa dibaca anggota ruangnya, dan `save_whiteboard_file` menerima Editor, bukan hanya pembuat papan.

### 9.2 Ruang Tim (Fase 5B)
`space_invites` (token **hash**, kedaluwarsa, cabut), `card_comments`, `space_activity` (hanya ditambah, ditulis trigger), RPC `accept_space_invite(token)` dan `acquire_whiteboard_lock(id)`.

### 9.3 Keuangan (Fase 5D)
`finance_pockets`, `finance_incomes`, `finance_expenses`, `finance_transfers`, `finance_goals`. Uang = `bigint` rupiah, persen = basis poin. RLS pola lama (`user_id = auth.uid()`), tidak pernah terlihat oleh ruang tim.

### 9.4 Tes pgTAP tambahan
| # | Skenario | Harapan |
|---|---|---|
| 14 | Non-anggota membaca board/kartu/whiteboard/sesi ruang tim | 0 baris |
| 15 | Viewer mengubah kartu | ditolak |
| 16 | Editor membaca sesi anggota lain | 0 baris; owner/admin melihat semua |
| 17 | Menambah anggota kedua ke Ruang Pribadi | ditolak |
| 18 | Admin menaikkan peran seseorang menjadi owner | ditolak |
| 19 | `accept_space_invite` dengan token kedaluwarsa / dicabut / email lain | ditolak |
| 20 | `save_whiteboard` tim tanpa kunci sunting | `WHITEBOARD_LOCKED` |
| 21 | Anggota ruang tim membaca `finance_*` atau `events` anggota lain | 0 baris |

