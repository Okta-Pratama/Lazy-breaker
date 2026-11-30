# 🛠 Tech — Teknologi, Struktur File, Skema Database

> Diperbarui setiap ada dependensi, folder, migration, atau kontrak native baru (lihat `CLAUDE.md` §3.3).
> **Status: rencana.** Versi diisi saat instalasi di Fase 0B.

## 1. Teknologi
| Lapisan | Teknologi | Versi terpasang |
|---|---|---|
| Runtime & paket | Node.js LTS, pnpm workspaces | _(Fase 0B)_ |
| Bahasa | TypeScript (strict), Kotlin, Rust | _(Fase 0B)_ |
| UI | React, Vite, React Router (SPA), Tailwind CSS, shadcn/ui (Radix), lucide-react | _(Fase 0B)_ |
| State & form | TanStack Query, Zustand, React Hook Form, Zod | _(Fase 0B/1)_ |
| i18n | i18next (id utama, en) | _(Fase 0B)_ |
| Offline | Dexie | _(Fase 1)_ |
| Backend | Supabase (PostgreSQL, Auth, Storage, Realtime, Edge Functions), Supabase CLI | _(Fase 1)_ |
| Waktu | date-fns, @date-fns/tz, rrule, adhan | _(Fase 3)_ |
| Board | @dnd-kit | _(Fase 4)_ |
| Grafik | Recharts | _(Fase 4)_ |
| Workspace | @excalidraw/excalidraw | _(Fase 5)_ |
| Reader | foliate-js / epub.js (sesuai audit Insbook), pdfjs-dist | _(Fase 2)_ |
| Android | Capacitor (+ local-notifications, preferences, app, filesystem), Room, DataStore, CameraX, ML Kit Face/Pose, MediaPipe Tasks Vision | _(Fase 0B/6/8)_ |
| Windows | Tauri 2 (+ notification, autostart, single-instance, store, deep-link, updater), crate `windows`, `sysinfo`, `tokio`, `serde` | _(Fase 0B/7)_ |
| AI | Claude API (env `AI_MODEL`) | _(Fase 9)_ |
| Testing | Vitest, RTL, fake-indexeddb, Playwright, pgTAP, JUnit, Robolectric, cargo test | _(bertahap)_ |
| Tooling | ESLint, Prettier, GitHub Actions | _(Fase 0B)_ |

## 2. Struktur File (rencana)
```
lazy-breaker/
├── AllInThis/            History.md · About.md · Tech.md · Condition.md
├── apps/app/             React app
│   ├── android/          Capacitor Android (Kotlin: guard/, wakeup/)
│   ├── src-tauri/        Tauri (Rust: guard.rs, scheduler.rs, idle.rs, commands.rs)
│   ├── public/excalidraw-assets/
│   └── src/{app, features/{today,schedule,productivity,workspace,books,guard,wakeup,coach,auth,settings}, i18n}
├── packages/
│   ├── core/             time · schedule · guard · productivity · wakeup · workspace · ids · schemas · fixtures
│   ├── db/               supabase client · dexie · sync · repositories · database.types.ts
│   ├── platform/         ports · adapters/{web,android,desktop}
│   └── ui/               komponen design system
├── supabase/             config.toml · migrations/ · functions/coach-weekly/ · tests/ · seed.sql
├── legacy/insbook/       (referensi, dihapus setelah port)
├── docs/blueprint/       01–10 + sql/
└── .github/workflows/    ci.yml · db.yml · android.yml · desktop.yml
```

## 3. Skema Database (ringkas)
Sumber: [`docs/blueprint/02-database.md`](../docs/blueprint/02-database.md). Setelah Fase 1, bagian ini diringkas dari migration yang sebenarnya.

| Tabel | Kolom penting | Relasi |
|---|---|---|
| `profiles` | timezone, day_start_time, latitude, longitude | 1:1 auth.users |
| `user_settings` | schedule, guard, productivity, wakeup, coach, ui (jsonb) | 1:1 auth.users |
| `devices` | platform, name, capabilities, last_seen_at | → guard_apps, app_usage_daily, guard_events, wake_alarms |
| `events` | kind, start_date, start_time, duration_minutes, rrule, until_date, anchor_event_id, anchor_offset_minutes, priority, guard_mode, reminder_offsets | self (step → anchor), → event_exceptions, checkins, wake_alarms |
| `event_exceptions` | event_id, occurrence_date, action, new_start_time | → events |
| `checkins` | source, event_id, prayer, occurrence_date, status | → events (set null) |
| `activity_types` | slug, name, weight, is_productive | → goals, cards, activity_sessions |
| `goals` | activity_type_id, period, target_minutes | → activity_types |
| `boards` · `board_columns` · `cards` | position, is_done_column, wip_limit, due_at, checklist, labels, linked_* | board → kolom → kartu |
| `activity_sessions` | activity_type_id, card/book/whiteboard_id, source, started_at, ended_at, paused_seconds, active_seconds | 1 sesi berjalan per pengguna |
| `books` · `reading_progress` · `book_annotations` | format, file_path, location, percent, kind | buku → progres/anotasi |
| `whiteboards` · `whiteboard_files` | scene, version, storage_path | RPC `save_whiteboard` |
| `guard_apps` | device_id, app_id, category, is_limited, daily_cap_minutes | → devices |
| `app_usage_daily` | device_id, usage_date, app_id, foreground_seconds | unik per perangkat+hari+app |
| `quota_ledger` | ledger_date, delta_minutes, reason, ref_id | 1 base/hari |
| `guard_events` | device_id, occurred_at, kind, app_id | log |
| `wake_alarms` · `wake_logs` | time_mode, alarm_time, repeat_days, linked_*, challenges · scheduled_for, dismissed_by | alarm → log |
| `coach_reports` | period_start, metrics, summary, suggestions, status | insert hanya oleh service role |
| View | `v_daily_productivity`, `v_daily_quota` | security_invoker |

**Storage:** `book-files`, `book-covers`, `whiteboard-files`, `avatars` (privat, path `{user_id}/…`).
**Migration:** _(daftar file diisi di Fase 1)_

## 4. Kontrak Native (rencana, detail di 01-arsitektur.md §7)
- Android `GuardPlugin`: getPermissionStatus, openPermissionSettings, listInstalledApps, applyConfig, start, stop, pullUsage, event `guardEvent`.
- Android `WakeAlarmPlugin`: getPermissionStatus, openPermissionSettings, replaceSchedule, testRing, pullLogs.
- Tauri: `guard_apply_config`, `guard_start`, `guard_stop`, `guard_pull_usage`, `guard_list_apps`, `scheduler_replace_plan`, `idle_seconds`, `app_set_autostart`.

## 5. Variabel Lingkungan
| Nama | Lokasi | Rahasia? |
|---|---|---|
| `VITE_SUPABASE_URL` | apps/app/.env.local | Tidak |
| `VITE_SUPABASE_ANON_KEY` | apps/app/.env.local | Tidak (dilindungi RLS) |
| `ANTHROPIC_API_KEY` | Supabase secrets | **Ya** |
| `AI_MODEL` | Supabase secrets | Tidak |
| `TAURI_SIGNING_PRIVATE_KEY` | Secret CI | **Ya** |
| Keystore Android | Lokal / secret CI | **Ya** |
