<div align="center">

# 🧠 Lazy Breaker

**Aplikasi pemecah rasa malas: jadwal, pembatas aplikasi adaptif, pelacak produktivitas, workspace, pembaca buku, dan alarm anti-malas dalam satu ekosistem.**

Android · Windows · Web — kelanjutan dari [Insbook](https://insbook.vercel.app)

![Status](https://img.shields.io/badge/status-dalam%20pengembangan-orange)
![Versi](https://img.shields.io/badge/versi-0.0.0-lightgrey)
![Lisensi](https://img.shields.io/badge/lisensi-TBD-lightgrey)
[![CI](https://github.com/Okta-Pratama/Lazy-breaker/actions/workflows/ci.yml/badge.svg)](https://github.com/Okta-Pratama/Lazy-breaker/actions/workflows/ci.yml)

</div>

---

## 📸 Screenshot / Demo

> 🚧 Diisi di Fase 10. Simpan gambar di `docs/screenshots/`.

| Hari Ini | Jadwal & Bentrok | Board & Timer |
|---|---|---|
| `docs/screenshots/today.png` | `docs/screenshots/schedule.png` | `docs/screenshots/board.png` |

| Workspace | Reader | Lazy Guard | Wake Up |
|---|---|---|---|
| `docs/screenshots/workspace.png` | `docs/screenshots/reader.png` | `docs/screenshots/guard-block.png` | `docs/screenshots/wakeup.png` |

- 🌐 Demo web: _(tautan Vercel, Fase 10)_
- 🎬 Video/GIF demo: _(Fase 10)_

---

## ✨ Fitur Utama

| Status | Fitur | Ringkasan |
|---|---|---|
| ✅ | **Fondasi (Fase 0B)** | Monorepo, layout responsif (bottom nav di HP, sidebar di layar lebar), semua rute sebagai placeholder, tema terang/gelap, Bahasa Indonesia/English, kerangka Android & Windows |
| 🚧 | **Jadwal** | Jadwal rutin (kuliah/kerja), berkala ("tiap 3 minggu"), Rangkaian Rutinitas (mandi → sarapan → berangkat), event sekali, **waktu sholat otomatis**, jadwal tidur, **deteksi bentrok**, pengingat offline |
| 🚧 | **Lazy Guard** | Batasi game & sosmed dengan **Waktu Santai adaptif**: produktif = kuota naik, malas = kuota turun sampai terkunci. Kunci otomatis saat kuliah/kerja/sholat/tidur, **Lazy Lock**, Akses Darurat |
| 🚧 | **Produktif** | Board ala Trello, timer aktivitas (membaca, ngoding, belajar, bekerja, olahraga, …), catat manual, target, statistik, heatmap, skor harian |
| 🚧 | **Workspace** | Kanvas ala Excalidraw: teks, kotak, panah, **tabel**, gambar, template catatan; offline & tersinkron |
| 🚧 | **Buku (Insbook)** | Perpustakaan EPUB/PDF, reader, highlight & catatan, progres lintas perangkat; sesi baca tercatat otomatis |
| 🚧 | **Wake Up** | Alarm keras yang hanya mati lewat **tantangan**: wajah, cari benda (sendok/garpu/sikat gigi), pose, dance, dengan fallback aman |
| 🚧 | **AI Coach** | Laporan mingguan & saran kuota (opt-in, hanya data agregat) |

**Ketersediaan per platform:**

| | Android | Windows | Web |
|---|:-:|:-:|:-:|
| Jadwal, Produktif, Workspace, Buku, Coach | ✅ | ✅ | ✅ |
| Pengingat andal di latar belakang | ✅ | ✅ | ⚠️ tab terbuka |
| Lazy Guard | ✅ | ✅ | ❌ |
| Wake Up | ✅ | ❌ | ❌ |

---

## 🛠 Tech Stack

| Lapisan | Teknologi |
|---|---|
| Frontend (satu kode) | React, TypeScript, Vite, React Router, Tailwind CSS, shadcn/ui, TanStack Query, Zustand, Zod |
| Android | Capacitor + plugin Kotlin (UsageStats, AlarmManager, CameraX, ML Kit, MediaPipe) |
| Windows | Tauri 2 + Rust (pemantau proses, notifikasi, idle) → installer `.exe` |
| Backend | Supabase: PostgreSQL + RLS, Auth, Storage, Realtime, Edge Functions |
| Offline | Dexie (IndexedDB) + sync engine |
| Fitur khusus | Excalidraw, @dnd-kit, rrule, adhan, Recharts, reader EPUB/PDF |
| AI | Claude API lewat Supabase Edge Function |
| Testing | Vitest, React Testing Library, Playwright, pgTAP, JUnit/Robolectric, cargo test |

> Versi persis tercatat di [`AllInThis/Tech.md`](AllInThis/Tech.md).

---

## 📋 Prasyarat

| Kebutuhan | Versi | Untuk |
|---|---|---|
| Node.js | ≥ 22 (dikembangkan dengan 24, lihat `.nvmrc`) | Semua |
| **pnpm** | 12 (`packageManager` di `package.json`) | Semua |
| Git | terbaru | Semua |
| Android Studio + **JDK 21** (SDK 37, emulator) | terbaru | Build & uji Android |
| Rust (rustup, toolchain MSVC) + Visual Studio Build Tools (C++) + WebView2 | Rust ≥ 1.92 | Build Windows (Tauri) |
| Docker Desktop + Supabase CLI | — | Database lokal (mulai Fase 1) |
| Akun Supabase | — | Backend (mulai Fase 1) |

Pasang pnpm (tanpa hak admin): `npm i -g pnpm`, lalu pastikan folder `%APPDATA%\npm` ada di `PATH`.

---

## 🚀 Instalasi

```bash
git clone https://github.com/Okta-Pratama/Lazy-breaker.git
cd Lazy-breaker
pnpm install
```

Konfigurasi Supabase (`apps/app/.env.local`, contoh di `apps/app/.env.example`) dan database lokal (`pnpm db:start`, `pnpm db:reset`) baru dibutuhkan mulai Fase 1.

---

## ▶️ Cara Pakai

```bash
pnpm dev             # Web di http://localhost:5173
pnpm android:sync    # Build web lalu salin ke proyek Android
pnpm android:open    # Buka apps/app/android di Android Studio → Run ▶
pnpm desktop:dev     # Aplikasi Windows (Tauri) mode dev
pnpm desktop:build   # Installer Windows: .exe (NSIS) + .msi
```

**Mulai pertama kali:** daftar akun → atur zona waktu & lokasi (untuk sholat) → isi jam tidur, kuliah/kerja → tentukan target produktif → (Android) aktifkan Lazy Guard & Wake Up.

> 🚧 Panduan per fitur ditambahkan setiap fase selesai.

---

## 🧪 Testing

```bash
pnpm verify          # lint (ESLint + Prettier) + typecheck + unit test + build web
pnpm test            # unit test semua paket (Vitest)
cd apps/app/src-tauri && cargo test && cargo clippy --all-targets -- -D warnings   # Windows
```

Menyusul di fase berikutnya: `pnpm test:e2e` (Playwright, Fase 2), `pnpm db:test` (pgTAP, Fase 1), dan `./gradlew testPlayDebugUnitTest` (Android, Fase 6). Untuk sekarang perintah tersebut hanya mencetak pesan "ditambahkan di Fase N".

Checklist uji manual (HP fisik & Windows): [`docs/blueprint/10-testing-rilis.md`](docs/blueprint/10-testing-rilis.md#4-checklist-uji-manual-hp-fisik--windows).

---

## 🗄 Struktur Tabel

> 🚧 Rencana skema; migration dibuat di Fase 1.

Semua tabel memakai **Row Level Security** (`user_id = auth.uid()`). Skema lengkap: [`docs/blueprint/02-database.md`](docs/blueprint/02-database.md).

| Kelompok | Tabel | Kolom penting |
|---|---|---|
| Inti | `profiles` | `timezone`, `day_start_time`, `latitude`, `longitude` |
| | `user_settings` | `schedule`, `guard`, `productivity`, `wakeup`, `coach`, `ui` (JSON) |
| | `devices` | `platform`, `name`, `capabilities`, `last_seen_at` |
| Jadwal | `events` | `kind` (routine/recurring/step/once/sleep), `start_date`, `start_time`, `duration_minutes`, `rrule`, `anchor_event_id`, `priority`, `guard_mode` |
| | `event_exceptions` | `event_id`, `occurrence_date`, `action` |
| | `checkins` | `source`, `event_id`/`prayer`, `occurrence_date`, `status` |
| Produktif | `activity_types` | `slug`, `name`, `weight` |
| | `goals` | `activity_type_id`, `period`, `target_minutes` |
| | `boards` / `board_columns` / `cards` | `position`, `is_done_column`, `due_at`, `checklist`, `labels` |
| | `activity_sessions` | `activity_type_id`, `source`, `started_at`, `ended_at`, `active_seconds` |
| Buku | `books` | `title`, `format`, `file_path`, `source` |
| | `reading_progress` | `book_id`, `location`, `percent` |
| | `book_annotations` | `kind`, `location`, `excerpt`, `note` |
| Workspace | `whiteboards` | `scene` (JSON), `version` |
| | `whiteboard_files` | `excalidraw_file_id`, `storage_path` |
| Lazy Guard | `guard_apps` | `device_id`, `app_id`, `category`, `daily_cap_minutes` |
| | `app_usage_daily` | `usage_date`, `app_id`, `foreground_seconds` |
| | `quota_ledger` | `ledger_date`, `delta_minutes`, `reason` |
| | `guard_events` | `kind`, `app_id`, `occurred_at` |
| Wake Up | `wake_alarms` | `time_mode`, `alarm_time`, `repeat_days`, `challenges` |
| | `wake_logs` | `scheduled_for`, `dismissed_by`, `challenge_results` |
| Coach | `coach_reports` | `period_start`, `summary`, `suggestions`, `status` |
| View | `v_daily_productivity`, `v_daily_quota` | ringkasan harian |

---

## 📁 Struktur Folder

```
apps/app/            # Frontend React (+ android/ Capacitor, + src-tauri/ Tauri)
packages/core/       # Logika murni + tes (tanpa React/IO)
packages/db/         # Dexie, sync engine, Supabase client (Fase 1)
packages/platform/   # Port & adapter web/android/desktop
packages/ui/         # Design system (shadcn/ui + token tema)
supabase/            # Migration, Edge Functions, tes pgTAP (Fase 1)
AllInThis/           # Dokumentasi hidup proyek
docs/blueprint/      # Spesifikasi lengkap
legacy/Insbook/      # Source Insbook (referensi port Fase 2)
```

---

## 📬 Kontak

**Okta Pratama** · Web Developer, Probolinggo, Indonesia

- 🌐 Portfolio: [okta-pratama.github.io](https://okta-pratama.github.io)
- ✉️ Email: [oktxip@gmail.com](mailto:oktxip@gmail.com)
- 🐙 GitHub: _(tambahkan tautan profil)_
- 📚 Proyek sebelumnya: [Insbook](https://insbook.vercel.app)
