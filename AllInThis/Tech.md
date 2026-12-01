# 🛠 Tech — Teknologi, Struktur File, Skema Database

> Diperbarui setiap ada dependensi, folder, migration, atau kontrak native baru (lihat `CLAUDE.md` §3.3).
> **Status: Fase 0B terpasang** (2026-12-01). Baris bertanda _(Fase N)_ masih rencana.

## 1. Teknologi
| Lapisan | Teknologi | Versi terpasang |
|---|---|---|
| Runtime & paket | Node.js, pnpm workspaces | Node 24.13.0 (min. 22), pnpm 12.25.1 |
| Bahasa | TypeScript (strict), Rust, Kotlin | TypeScript 6.0.3 (dikunci di bawah 6.1 karena typescript-eslint), rustc 1.98.1, Kotlin _(Fase 6)_ |
| Build web | Vite, @vitejs/plugin-react | 8.4.0, 6.3.0 |
| UI | React, React Router (SPA, mode data), Tailwind CSS (+ @tailwindcss/vite), radix-ui, class-variance-authority, tailwind-merge, tw-animate-css, lucide-react | 19.3.1, 8.5.3, 4.3.5, 1.8.1, 0.7.1, 3.7.1, 1.4.0, 1.84.0 |
| Font | @fontsource-variable/plus-jakarta-sans (di-host sendiri) | 5.3.0 |
| State & form | TanStack Query, Zustand; React Hook Form, Zod _(Fase 1)_ | 5.108.4, 5.1.0 |
| i18n | i18next, react-i18next (id utama, en) | 27.2.10, 18.0.3 |
| Offline | Dexie | _(Fase 1)_ |
| Backend | Supabase (PostgreSQL, Auth, Storage, Realtime, Edge Functions), Supabase CLI | _(Fase 1)_ |
| Waktu | date-fns, @date-fns/tz, rrule, adhan | _(Fase 3)_ |
| Board | @dnd-kit | _(Fase 4)_ |
| Grafik | Recharts | _(Fase 4)_ |
| Workspace | @excalidraw/excalidraw | _(Fase 5)_ |
| Reader | foliate-js / epub.js (sesuai audit Insbook), pdfjs-dist | _(Fase 2)_ |
| Android | @capacitor/core, @capacitor/android, @capacitor/cli (compileSdk/targetSdk 37, minSdk 26); plugin lain, Room, DataStore, CameraX, ML Kit, MediaPipe _(Fase 3/6/8)_ | 9.0.0 |
| Windows | Tauri 2 (`tauri` crate fitur `tray-icon`, tauri-plugin-log, @tauri-apps/cli, @tauri-apps/api); plugin lain, crate `windows`, `sysinfo`, `tokio` _(Fase 7)_ | tauri 2.13, tauri-build 2.8, CLI/API 2.13.0 |
| AI | Claude API (env `AI_MODEL`) | _(Fase 9)_ |
| Testing | Vitest (+ @vitest/coverage-v8), React Testing Library, user-event, jest-dom, jsdom, cargo test; fake-indexeddb, Playwright, pgTAP, JUnit, Robolectric _(bertahap)_ | 5.1.2, 16.3.3, 14.6.13, 8.0.0, 31.0.1 |
| Tooling | ESLint (flat config) + typescript-eslint + react-hooks + react-refresh, Prettier, GitHub Actions | 10.16.0, 8.74.0, 7.1.1, 0.5.8, Prettier 3.10.1 |

## 2. Struktur File

### 2.1 Yang sudah ada (Fase 0B)
```
lazy-breaker/
├── .github/workflows/ci.yml        lint → typecheck → test → build web
├── eslint.config.js                aturan lapisan (01 §2) + Prettier
├── package.json · pnpm-workspace.yaml · tsconfig.base.json · .editorconfig · .gitattributes · .nvmrc
├── apps/app/
│   ├── index.html                  skrip anti-kilatan tema gelap
│   ├── vite.config.ts · vitest.config.ts · capacitor.config.ts · vercel.json · .env.example
│   ├── android/                    proyek Android hasil Capacitor (MainActivity.java)
│   ├── src-tauri/                  Tauri 2: src/{main,lib,tray}.rs, tauri.conf.json, icons/
│   └── src/
│       ├── app/                    Providers, PlatformProvider + use-platform, router, RouteErrorFallback,
│       │   ├── layout/             AppShell, Sidebar, BottomNav, MoreSheet, nav-items
│       │   ├── stores/ui-store.ts  tema, bahasa, sidebar (Zustand + persist "lb-ui")
│       │   └── theme/use-theme.ts
│       ├── features/<modul>/       index.ts (rute) + routes/*Page.tsx: today, schedule, productivity,
│       │                           workspace, books, guard, wakeup, coach, settings, onboarding
│       ├── shared/                 Page, ComingSoon, SubPage, FullscreenPage, UnsupportedOnPlatform, useMediaQuery
│       ├── i18n/                   id.json (utama), en.json, index.ts
│       └── test/setup.ts
└── packages/
    ├── core/src/time/              toLocalDay, isValidTimeZone (+ folder kosong fitur lain)
    ├── db/src/index.ts             kosong, diisi Fase 1
    ├── platform/src/               detect, capabilities, create-platform, ports/*, adapters/{web,android,desktop}
    └── ui/src/                     components/{button,card,badge,sheet,tooltip,separator,skeleton,empty-state}, styles/theme.css
```
Paket internal diekspor sebagai **source TypeScript** (`"exports": "./src/index.ts"`), tanpa langkah build.

### 2.2 Rencana lengkap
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

## 4. Kontrak Native
**Sudah ada (Fase 0B):** antarmuka TypeScript kelima port (`NotificationsPort`, `GuardPort`, `WakeAlarmPort`, `IdlePort`, `SecureStoragePort`) di `packages/platform/src/ports`. Adapter web sudah berfungsi; Guard/WakeAlarm di web melempar `PlatformUnsupportedError`. Adapter android/desktop sementara memakai adapter web. Tray Windows: menu "Buka Lazy Breaker" dan "Keluar" (`src-tauri/src/tray.rs`).

**Rencana** (detail di 01-arsitektur.md §7):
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
