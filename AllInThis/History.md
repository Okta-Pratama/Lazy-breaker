# 📜 History — Riwayat Pembuatan & Commit

> Entri **terbaru di atas**. Diperbarui setiap tugas yang menghasilkan commit (lihat `CLAUDE.md` §3.1).
> Format: tanggal · fase · judul → dibuat/diubah → commit → catatan.

---

## 2026-12-06 · Blueprint 1.1 · Ruang Tim, Tracking Tim, Keuangan
Branch: `main` (belum di-push).

**Dibuat/diubah:**
- `docs/blueprint/11-fitur-tim.md` (baru): ruang pribadi & tim, peran, undangan, assignee, komentar, kunci sunting whiteboard, tracking tim (Presence, idle per platform, laporan), privasi & UU PDP, draf skema & RLS
- `docs/blueprint/12-fitur-keuangan.md` (baru): pos & aturan alokasi, perhitungan bigint + sisa terbesar, akhir periode, layar, draf 5 tabel
- `blueprint.md` → versi 1.1: tujuan, non-goal, anti-goal, matriks platform, modul, sinergi, keamanan, roadmap 5B/5C/5D, risiko, glosarium
- `docs/blueprint/01, 02, 05, 06, 09, 10`: Realtime dimajukan ke 5C, ringkasan tabel tambahan + pgTAP 14–21, board/whiteboard di dalam ruang, navigasi & rute baru, checklist uji manual tim & keuangan
- `PROMPTS.md`: langkah fondasi ruang di Fase 4 + prompt Fase 5B, 5C, 5D
- `AllInThis/About.md` (fitur baru + Log Keputusan #37–#43), `AllInThis/Condition.md`

**Commit:**
- `f57741e` docs: blueprint 1.1 tambah Ruang Tim, Tracking Tim, dan Keuangan

**Catatan:** Disetujui pemilik setelah melihat demo 7 layar (<https://claude.ai/artifact/T2LzyiBk99gPMToYPdjw7g>). Baru dokumen: belum ada kode atau migration. Rencana Fase 2 di `docs/superpowers/plans/2026-12-06-fase-2-buku.md` tidak ikut di-commit.

---

## 2026-12-01 · Fase 1 · Supabase, auth, sinkronisasi
Branch: `feat/fase-1-supabase-sync` (dari `feat/fase-0b-fondasi`; belum di-merge, belum di-push).

**Dibuat/diubah:**
- `supabase/`: config.jsonc, 13 migration (identik 02 §6), 14 file tes pgTAP (80 tes), seed.sql
- `packages/core`: `ids/` (UUID v7 & v5 deterministik), `schemas/` (Zod 24 tabel + user_settings dengan default)
- `packages/db`: Dexie + outbox, sync engine, repository, gateway & client Supabase, antrean gagal, tipe hasil generate + cek drift, uji integrasi
- `packages/ui`: `TextField`
- `apps/app`: lapisan data (AuthService, DataProvider, hooks), auth (masuk/daftar/lupa/reset/keluar), onboarding (selamat datang + 4 langkah), Pengaturan › Akun & Sinkronisasi, banner offline, layar "Server belum dikonfigurasi"
- `.github/workflows/db.yml`, README (Instalasi, Testing, Struktur Tabel), AllInThis

**Commit:**
- `39ba0b3` fix(db): pull memakai jendela tumpang-tindih agar baris yang commit terlambat tidak terlewat
- `6e29568` refactor(settings): pisahkan DeadItem dan formatRelative
- `bc9f3ea` feat(settings): status sinkronisasi, antrean gagal, dan banner offline
- `dac1a92` feat(auth): daftar, masuk, lupa sandi, keluar, registrasi perangkat, dan onboarding langkah 3–6
- `7119f07` feat(db): gateway Supabase, client dengan SecureStoragePort, dan uji integrasi lokal
- `aa4833e` build: naikkan batas heap ESLint (lint bertipe kehabisan memori)
- `12ff781` build(db): kecualikan tipe hasil generate dari lint; supavisor tidak dijalankan di CI
- `f45af65` build(db): tipe database hasil generate, cek drift skema, dan workflow db.yml
- `04ca040` test(supabase): 13 skenario pgTAP untuk RLS, constraint, trigger, view, storage
- `1c544a5` feat(supabase): migration skema awal 24 tabel, 93 policy RLS, view, storage
- `6d5dbf3` style(db): hapus type assertion yang tidak perlu di repository
- `72894d2` feat(db): repository generik dan hook live query
- `97e8a03` feat(db): Dexie, outbox, dan sync engine offline-first dengan gateway palsu untuk tes
- `1747d3b` feat(core): skema Zod 24 tabel dan user_settings dengan default
- `89b19ae` feat(core): uuid v7 dan v5 deterministik dengan namespace tetap
- `34dba00` build(supabase): CLI 3.4 dan konfigurasi lokal (auth, redirect, sandi min 8)
- `0dc3842` docs: rencana implementasi Fase 1

**Catatan:** pnpm verify hijau (168 tes Vitest), pnpm db:test 80/80 pgTAP. Uji integrasi pnpm test:int belum dijalankan karena Docker Desktop mati di tengah sesi. Migration belum dikirim ke project cloud. Rencana: docs/superpowers/plans/2026-12-01-fase-1-supabase-auth-sync.md.

---

## 2026-12-01 · Fase 0B · Fondasi monorepo
Branch: `feat/fase-0b-fondasi` (belum di-merge ke `main`, belum di-push).

**Dibuat/diubah:**
- Root: `package.json` (skrip 10 §2), `pnpm-workspace.yaml`, `tsconfig.base.json`, `.editorconfig`, `.gitattributes`, `.nvmrc`, `.prettierrc.json`, `eslint.config.js` (aturan lapisan), `.gitignore` (keystore, build native)
- `packages/core`: Vitest + `time/local-day.ts` (`toLocalDay`, `isValidTimeZone`), dikerjakan dengan TDD
- `packages/platform`: `detectPlatform`, `capabilitiesFor`, kelima port 01 §3, adapter web, stub android/desktop
- `packages/ui`: token tema (Breaker Orange, slate, radius 12/8), font Plus Jakarta Sans, Button/Card/Badge/Sheet/Tooltip/Separator/Skeleton/EmptyState
- `packages/db`: paket kosong (Fase 1)
- `apps/app`: Vite + React + Tailwind 4, i18n id/en, tema terang/gelap tanpa kedipan, TanStack Query, Zustand, layout responsif (bottom nav + sheet Lainnya / sidebar), semua rute 09 §3 sebagai placeholder, 404, Error Boundary per fitur, Pengaturan > Tampilan
- `apps/app/android`: proyek Capacitor 9 (`com.oktapratama.lazybreaker`, SDK 37)
- `apps/app/src-tauri`: Tauri 2, jendela utama + ikon tray (Buka/Keluar), target NSIS + MSI
- `.github/workflows/ci.yml`, `README.md`, keempat file `AllInThis/`

**Commit:**
- `b66b1d0` fix(app): jalan kembali dari error layar penuh, pesan Wake Up khusus Android, safe-area
- `903494b` build: tutup celah aturan lapisan ESLint dan uji aturannya
- `82fef5c` fix(platform): SecureStorage web tidak mengembalikan sesi basi; tambah platformsWith
- `75131e0` fix(ui): kontras warna primary dan destructive memenuhi WCAG AA
- `65e70bc` docs: README dan AllInThis Fase 0B
- `98bb364` ci: workflow lint, typecheck, test, build
- `9ffdbb5` fix(app): badge dan pesan fitur khusus Android yang tepat di Windows
- `7980c2b` build(desktop): tambah Tauri 2 dengan jendela utama dan ikon tray
- `d754012` build(android): kecualikan Capacitor 9.0.0 dari batas umur rilis pnpm
- `2cafde4` build(android): tambah platform Android Capacitor
- `323e2c9` build: eslint aturan lapisan, prettier, skrip verify
- `b6d3f8f` feat(app): layout responsif, navigasi, dan rute placeholder
- `152184f` feat(app): kerangka Vite React, Tailwind, i18n, tema, TanStack Query, Zustand
- `fd9e509` feat(ui): token tema, font Plus Jakarta Sans, komponen dasar shadcn dan EmptyState
- `7b6b75a` feat(platform): deteksi platform, capabilities, port dan adapter web
- `985428e` feat(core): toLocalDay dan isValidTimeZone
- `e526980` test(core): util hari lokal
- `02a75db` chore: normalisasi line ending LF lewat .gitattributes
- `8484544` chore: workspace pnpm, editorconfig, tsconfig dasar
- `42e2acb` docs: rencana implementasi Fase 0B
- `9838b22` docs: audit Insbook dan ringkasan Fase 0A di AllInThis

**Catatan:** Review akhir oleh reviewer terpisah menemukan 0 Critical, 6 Important, 10 Minor. Lima Important diperbaiki dengan TDD (kontras warna, celah aturan ESLint, sesi basi di SecureStorage, jebakan error di layar penuh, pesan Wake Up di web); satu (inset layar Android) diperbaiki di CSS tetapi harus diuji di emulator. Minor dicatat di Condition.md §4. `pnpm verify` hijau (63 tes Vitest), `cargo clippy -D warnings` bersih, `cargo test` 3/3, `pnpm desktop:dev` membuka jendela. Build Gradle Android belum dijalankan karena JDK 21 belum terpasang (lihat Condition.md). Rencana lengkap: `docs/superpowers/plans/2026-12-01-fase-0b-fondasi.md`.

---

## 2026-12-01 · Fase 0A · Audit Insbook
**Dibuat/diubah:**
- `AllInThis/Condition.md`: bagian Audit Insbook (§8) + cek tool (§9)
- `AllInThis/About.md`: sejarah singkat Insbook + Log Keputusan #10–#11

**Commit:**
- `9be358e` chore: initial commit — blueprint Lazy Breaker dan source legacy Insbook
- `9838b22` docs: audit Insbook dan ringkasan Fase 0A di AllInThis

---

## 2026-12-01 · Pra-Fase · Blueprint dibuat
**Dibuat/diubah:**
- `blueprint.md`: blueprint utama (visi, keputusan teknologi, sinergi fitur, roadmap 11 fase, risiko)
- `CLAUDE.md`: aturan kerja Claude Code
- `PROMPTS.md`: prompt siap tempel per fase
- `README.md`: kerangka README profesional
- `docs/blueprint/01–10`: spesifikasi arsitektur, database, 6 fitur, UI/UX, testing & rilis
- `docs/blueprint/sql/`: draf skema SQL + tiruan Supabase + uji perilaku
- `AllInThis/`: History, About, Tech, Condition (versi awal)

**Commit:**
- `9be358e` chore: initial commit (dibuat bersama Fase 0A atas permintaan pemilik)

**Catatan:** Skema SQL diuji di PostgreSQL 16 dengan tiruan `auth`/`storage`: 24 tabel, 93 policy RLS, 28 skenario perilaku lulus. Dua bug ditemukan dan diperbaiki saat pengujian: (1) menghapus event yang tertaut alarm gagal karena constraint, sehingga alarm kini dinonaktifkan otomatis; (2) check-in milik event yang dihapus bisa bentrok di index unik, sehingga index dipecah dan riwayat tetap tersimpan.
