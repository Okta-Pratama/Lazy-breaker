# 📜 History — Riwayat Pembuatan & Commit

> Entri **terbaru di atas**. Diperbarui setiap tugas yang menghasilkan commit (lihat `CLAUDE.md` §3.1).
> Format: tanggal · fase · judul → dibuat/diubah → commit → catatan.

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
