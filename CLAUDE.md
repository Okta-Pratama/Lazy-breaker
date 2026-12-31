# CLAUDE.md — Aturan Kerja Proyek Lazy Breaker

> File ini dibaca otomatis oleh Claude Code di setiap sesi. **Patuhi semua aturan di bawah.**
> Pemilik proyek: **Okta Pratama** (web developer: JS, PHP/Laravel, Tailwind, Supabase/PostgreSQL; sedang belajar React & TypeScript).
> Jelaskan hal yang berkaitan dengan Kotlin/Rust/Android native dengan bahasa sederhana, karena itu area baru bagi pemilik.

## 0. Sumber Kebenaran
1. `blueprint.md`: visi, keputusan teknologi, sinergi fitur, roadmap fase. **Baca di awal setiap fase.**
2. `docs/blueprint/01–13`: spesifikasi detail. Baca file yang relevan sebelum menyentuh fitur itu.
3. `AllInThis/Condition.md`: kondisi terkini. **Baca di awal setiap sesi.**
4. Jika implementasi harus menyimpang dari blueprint: **jelaskan dan tanya dulu**. Setelah disetujui, perbarui dokumen blueprint terkait dan catat alasannya di `AllInThis/About.md` (Log Keputusan).

## 1. Alur Kerja per Fase
1. Baca `CLAUDE.md`, `blueprint.md`, spesifikasi fase, dan `AllInThis/Condition.md`.
2. Tulis **rencana singkat** (daftar tugas bernomor + file yang akan dibuat/diubah + risiko), lalu **tunggu persetujuan** pemilik.
3. Kerjakan bertahap. Logika murni di `packages/core` memakai **TDD** (tes dulu).
4. Setelah setiap tugas bermakna: jalankan verifikasi (§6), commit (§5), perbarui `AllInThis/` (§3).
5. Akhir fase: centang Definition of Done di spesifikasi, perbarui README (§4), lalu beri **ringkasan untuk pemilik**: apa yang jadi, cara mencobanya (langkah klik demi klik), apa yang belum, dan apa yang perlu diuji manual.
6. **Jangan mulai fase berikutnya** sebelum pemilik bilang lanjut.

## 2. Kapan WAJIB Bertanya ke Pemilik
- Keputusan yang sulit dibatalkan: mengubah skema yang sudah berisi data, menghapus file atau fitur, mengganti library inti, rilis.
- Butuh akun, kredensial, atau rahasia: Supabase project, API key, keystore, Google OAuth.
- Spesifikasi ambigu **dan** pilihannya mengubah hasil yang dilihat pengguna.
- Sebelum menyentuh `legacy/insbook/` selain membaca. _(Folder sudah dihapus 2026-12-06 setelah port selesai, lihat About #60.)_
Selain itu: ambil keputusan yang masuk akal, lalu catat di `AllInThis/About.md` (Log Keputusan).

## 3. Folder `AllInThis/` — WAJIB Diperbarui

Perbarui **setelah setiap tugas yang menghasilkan commit**. Jangan menunda sampai akhir fase.

### 3.1 `AllInThis/History.md`: apa yang terakhir dibuat + riwayat commit
- Entri **terbaru di atas**. Format:
```markdown
## 2026-12-03 · Fase 1 · Sync engine dasar
**Dibuat/diubah:**
- `packages/db/src/sync/outbox.ts`: antrean perubahan offline
- `supabase/migrations/0003_productivity.sql`: tabel board & sesi
**Commit:**
- `a1b2c3d` feat(db): outbox dan push batch
- `d4e5f6a` test(db): konflik sesi ganda
**Catatan:** Realtime ditunda ke Fase 10 (lihat Condition.md).
```
- Hash commit diambil dari `git log --oneline` setelah commit.

### 3.2 `AllInThis/About.md`: semua tentang aplikasi dari awal sampai akhir
- Bagian tetap: Visi · Asal-usul (Insbook) · Fitur & perkembangannya · **Log Keputusan** (tanggal, keputusan, alasan, alternatif) · Pelajaran yang didapat.
- Tambahkan, **jangan menghapus** sejarah. Jika keputusan lama dibatalkan, tulis keputusan baru yang merujuk ke yang lama.

### 3.3 `AllInThis/Tech.md`: teknologi, struktur file, skema database
- Tabel teknologi **dengan versi terpasang** (dari `package.json`, `Cargo.toml`, `build.gradle`).
- Pohon struktur folder (perbarui saat ada folder baru).
- **Skema database**: daftar tabel + kolom penting + relasi (ringkasan dari migration terbaru, bukan salinan SQL penuh), daftar migration, bucket storage.
- Kontrak native (method plugin Android & perintah Tauri) dan variabel lingkungan.

### 3.4 `AllInThis/Condition.md`: kondisi saat ini & hal yang perlu diperhatikan
- Ditulis ulang agar selalu **mencerminkan kondisi terkini**:
  - Fase aktif & progres (checklist)
  - Yang sudah berjalan / belum berjalan
  - Bug & keterbatasan yang diketahui
  - ⚠️ Hal yang perlu diperhatikan (kebijakan Android, rahasia, langkah manual)
  - Langkah berikutnya
  - Info yang ditunggu dari pemilik

## 4. README.md — Standar Developer Profesional
Bagian wajib, **urutan tetap**:
1. Judul + deskripsi singkat (+ badge: lisensi, versi, status CI)
2. Screenshot / Demo (gambar di `docs/screenshots/`, GIF demo, tautan web)
3. Fitur Utama
4. Tech Stack
5. Prasyarat
6. Instalasi
7. Cara Pakai
8. Testing
9. Struktur Tabel (ringkas, sinkron dengan `AllInThis/Tech.md`)
10. Kontak

Perbarui README di akhir setiap fase: fitur yang sudah jadi diberi ✅, yang belum 🚧. Perintah di README **harus benar-benar dijalankan** dulu sebelum ditulis.

## 5. Git & Commit
- **Conventional Commits:** `feat|fix|refactor|test|docs|chore|build|ci|perf(scope): deskripsi`. Scope = nama modul (`schedule`, `guard`, `productivity`, `workspace`, `books`, `wakeup`, `coach`, `core`, `db`, `platform`, `ui`, `android`, `desktop`, `supabase`). Deskripsi boleh Bahasa Indonesia.
- Commit kecil dan bermakna. Satu commit = satu perubahan logis.
- Jangan commit: `.env*` (kecuali `.env.example`), keystore (`*.jks`, `*.keystore`), `target/`, `build/`, `node_modules/`, `dist/`.
- Jangan pernah melakukan `push --force` ke `main`. Jangan push tanpa diminta.

## 6. Verifikasi Sebelum Menyatakan "Selesai"
Jangan menyatakan berhasil tanpa bukti. Jalankan dan laporkan hasilnya:
- `pnpm verify` (lint + typecheck + test + build web)
- Jika menyentuh database: `pnpm db:reset && pnpm db:test`
- Jika menyentuh Android: `pnpm android:sync` + `./gradlew testPlayDebugUnitTest assemblePlayDebug` (di `apps/app/android`)
- Jika menyentuh Rust: `cargo test` + `cargo clippy` (di `apps/app/src-tauri`)
- Hal yang hanya bisa diuji manual (HP fisik, kamera, Doze): **tulis langkah ujinya** untuk pemilik, jangan klaim sudah teruji.

## 7. Konvensi Kode
- **TypeScript `strict`**, tanpa `any` (kecuali dengan komentar alasan). Validasi data dari luar (Supabase, native, AI) dengan **Zod** dari `packages/core/schemas`.
- **Identifier dalam bahasa Inggris**, teks UI dalam Bahasa Indonesia **lewat i18n** (`apps/app/src/i18n/id.json`). Tidak ada string UI hardcode.
- Penamaan: file `kebab-case.ts`, komponen `PascalCase.tsx`, hook `useXxx.ts`.
- Struktur fitur: `features/<modul>/{components,hooks,routes,lib,index.ts}`. Fitur lain hanya mengimpor dari `index.ts`.
- **Aturan lapisan** (dijaga ESLint):
  - `packages/core`: tanpa React, Dexie, Supabase, Capacitor, Tauri, `Date.now()` langsung (waktu disuntikkan sebagai parameter).
  - `features/*`: tidak boleh mengimpor `@capacitor/*` atau `@tauri-apps/*`; pakai `packages/platform`.
- Waktu: jadwal = jam lokal + zona waktu; kejadian = `timestamptz`/ISO UTC. Gunakan util `packages/core/time`, jangan menghitung offset manual.
- Kotlin: idiomatik, coroutine untuk kerja latar, logika keputusan dipisah dari kode Android agar bisa dites JUnit.
- Rust: `clippy` bersih, tanpa `unwrap()` di jalur produksi, error dikirim ke JS sebagai pesan jelas.
- Komentar menjelaskan **kenapa**, bukan **apa**.

## 8. Database (Supabase)
- Perubahan skema **hanya lewat migration baru** di `supabase/migrations/` (jangan mengedit migration yang sudah dijalankan di project remote).
- Setiap tabel baru: `user_id`, `created_at`, `updated_at` + trigger, `deleted_at` (jika bisa dihapus), **RLS + 4 policy**, index `(user_id, updated_at)`, FK komposit ke induk, **tes pgTAP**.
- Setelah migration: `pnpm db:types`, perbarui `AllInThis/Tech.md` (skema) dan README (Struktur Tabel).
- **Service role key tidak boleh** ada di frontend atau di repo.

## 9. Keamanan & Privasi (tidak bisa ditawar)
- Frame kamera Wake Up tidak disimpan dan tidak dikirim ke mana pun.
- AI Coach hanya menerima agregat (lihat 04 §7) dan hanya jika pengguna opt-in.
- Asisten hanya mengirim foto dan tulisan yang sengaja dimasukkan pengguna di sana, beserta nama pos keuangan tanpa jumlahnya dan nama kolom papan tugas pribadi, dan hanya jika pengguna opt-in. Penerima baru (mis. Google) perlu persetujuan baru. Fotonya tidak disimpan, dan AI tidak pernah menyimpan, mengubah, atau menghapus sendiri (lihat 13 §1).
- Guard tidak pernah memblokir: telepon, SMS, maps, aplikasi bank yang dipilih, dan Lazy Breaker sendiri.
- Alarm Wake Up harus selalu punya fallback (08 §6).
- Setiap izin Android didahului layar penjelasan.

## 10. Bahasa Komunikasi dengan Pemilik
Bahasa Indonesia yang jelas dan ringkas. Saat menjelaskan konsep baru (Rust, Kotlin, Capacitor plugin, RLS), berikan analogi singkat dengan dunia web/Laravel yang sudah dikuasai pemilik.
