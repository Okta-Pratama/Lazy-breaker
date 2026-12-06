# Rencana Fase 4: Produktif (+ fondasi ruang)

> Status: **menunggu persetujuan pemilik**. Spesifikasi: `docs/blueprint/05-fitur-produktivitas.md` (DoD §9) dan `docs/blueprint/11-fitur-tim.md` (§7, DoD §9 "Fase 4").
> Branch: `feat/fase-4-produktif`, dibuat dari `feat/fase-3-jadwal` (Fase 2 dan 3 belum di-merge ke `main`).

## Titik awal
- Tabel `boards`, `board_columns`, `cards`, `activity_types`, `goals`, `activity_sessions`, `whiteboards`, `whiteboard_files` sudah ada dan **sudah di cloud** (About #67). FK anak masih `(…, user_id)`, belum ada `space_id`.
- **Sudah berisi data:** setiap akun punya "Papan Utama" + 3 kolom + 7 jenis aktivitas (trigger `handle_new_user`), dan sesi baca Buku (`source = 'reader'`) sudah tercatat di `activity_sessions`.
- Rute `features/productivity` (Board, Fokus, Statistik) masih placeholder. Belum ada `@dnd-kit`, Recharts, atau renderer Markdown.
- 11 §7.2 menulis perubahan ini dilakukan "sebelum migration di-push ke cloud". Kondisinya sudah berubah: migration sudah di cloud, jadi perubahan harus lewat **migration baru dengan pengisian data lama (backfill)**.

## Tugas (berurutan, dikerjakan dan di-commit per bagian)

### A. Fondasi ruang (database)
1. Migration baru `20261207000001_spaces.sql`:
   - Tabel `spaces` (`kind` personal/team, `name`, `color`, `owner_id`, `settings jsonb`, timestamps, `deleted_at`; satu `personal` per pengguna lewat index unik parsial).
   - Tabel `space_members` (PK `(space_id, user_id)`, `role` owner/admin/editor/viewer, `consented_at`, `joined_at`; trigger: ruang pribadi hanya 1 anggota).
   - Fungsi `space_role(space_id)` dan `is_space_member(space_id, min_role)` (`security definer stable`). Analogi Laravel: Gate/Policy yang memeriksa keanggotaan tim.
   - **Backfill:** buat Ruang Pribadi untuk setiap akun yang sudah ada, lalu isi `space_id` di `boards`, `board_columns`, `cards`, `whiteboards`, `whiteboard_files`, `activity_sessions`. Setelah terisi, kolom dijadikan `not null`.
   - FK komposit anak berganti dari `(…, user_id)` ke `(…, space_id)`; induk dapat `unique (id, space_id)`. `user_id` tetap sebagai pembuat baris.
   - Kolom yang dipakai 5B/5C ikut ditambahkan sekarang (satu migration, bukan tiga): `cards.assignee_id`, `whiteboards.lock_user_id`/`lock_expires_at`, `activity_sessions.idle_seconds`/`idle_kept_seconds`.
   - RLS tabel isi ruang diganti: SELECT = anggota; tulis = editor ke atas. `activity_sessions`: milik sendiri, atau owner/admin ruang. Tabel pribadi lain tidak berubah.
   - `handle_new_user`: buat Ruang Pribadi dulu, lalu Papan Utama di dalamnya.
2. Tes pgTAP baru: non-anggota tidak melihat apa pun, ruang pribadi menolak anggota kedua, backfill benar, FK `space_id` mencegah kartu menunjuk board ruang lain, pendaftaran baru mendapat ruang + papan.
3. `pnpm db:types`, Zod `packages/core/schemas`, skema Dexie (versi baru), sync engine untuk `spaces` & `space_members`.
4. Sesi baca Buku (`use-reading-session`) memakai `space_id` Ruang Pribadi.

### B. Logika murni `packages/core/src/productivity` (TDD)
5. `position.ts`: posisi DnD = rata-rata tetangga, normalisasi bila selisih < 1e-6.
6. `session.ts`: durasi, jeda, `active_seconds = durasi − jeda − idle`, pengaman 4 jam ("Masih jalan?" lalu berhenti di interaksi terakhir), pomodoro 25/5/15, batas menit manual per hari (120).
7. `aggregate.ts`: menit per hari lokal (memakai batas hari 04:00 dan util `core/time`), per jenis, berbobot, target harian & per jenis, streak, heatmap 12 minggu, distribusi per jam, rasio aktif, ekspor CSV.
8. `score.ts`: skor harian 0–100 dengan normalisasi komponen yang tidak punya data (05 §5). Wake Up & Guard belum ada, jadi komponennya otomatis dikeluarkan.

### C. Board (ala Trello)
9. Daftar board + board default; CRUD board, kolom (WIP limit, kolom selesai), kartu.
10. DnD kolom & kartu dengan `@dnd-kit` (sentuh, mouse, keyboard). Pindah ke kolom selesai mengisi `completed_at`.
11. Detail kartu: deskripsi Markdown, checklist, label, prioritas, tenggat, estimasi, jenis aktivitas, tautan buku. Filter label/prioritas/tenggat.
12. Kartu bertenggat: tampil di Hari Ini, dan masuk perencana pengingat (1 jam sebelum).

### D. Timer & aktivitas
13. Bar timer global (selalu terlihat saat sesi berjalan), mulai dari kartu atau bebas, jeda/lanjut, pomodoro, dialog selesai (jenis, catatan, rating fokus 1–5).
14. Satu sesi berjalan: tawarkan "Akhiri sesi sebelumnya?"; konflik dua perangkat (index unik di server) ditangani saat sync.
15. Catat manual. Pengaturan jenis aktivitas (tambah, ikon, warna, bobot 0–2) dan target (harian total, per jenis harian/mingguan).

### E. Statistik & skor
16. Layar Statistik: hari ini (cincin target, per jenis, sesi, skor + rincian), minggu (bar bertumpuk), heatmap, streak, jam produktif, rasio aktif, ekspor CSV.
17. Kartu ringkas skor & progres di Hari Ini.

### F. Penutup
18. E2E Playwright: buat kartu → mulai timer dari kartu → selesai → statistik & skor berubah → tersimpan di server.
19. Verifikasi (`pnpm verify`, `db:test`, gradle, cargo), AllInThis, README, DoD 05 §9 & 11 §9, langkah uji manual.

## Dependensi baru
- `@dnd-kit/core`, `@dnd-kit/sortable` (DnD), `recharts` (grafik), `react-markdown` (deskripsi kartu). Semuanya sudah disebut di blueprint (Tech Stack), kecuali `react-markdown`.

## File utama
- Baru: `supabase/migrations/20261207000001_spaces.sql`, `supabase/tests/17_spaces.test.sql`, `packages/core/src/productivity/*`, `apps/app/src/features/productivity/{components,lib,routes}`, `apps/app/e2e/productivity.spec.ts`.
- Diubah: `packages/core/src/schemas/tables.ts`, `packages/db` (Dexie, sync, tipe), `features/books/lib/use-reading-session.ts`, `features/schedule` (kartu bertenggat di Hari Ini & pengingat), AppShell (bar timer), i18n.

## Risiko
- **Mengubah tabel yang sudah berisi data (cloud & lokal).** Backfill diuji pgTAP; migration ke cloud dijalankan `--dry-run` dulu dan **hanya setelah pemilik setuju**.
- **Data lokal pemilik:** migration lokal diterapkan dengan `supabase migration up` (bukan `db:reset`) supaya akun uji dan buku katalog tidak hilang.
- **Perangkat lama** (Dexie versi sebelumnya) harus menarik ulang tabel yang berubah setelah update; ditangani dengan naik versi Dexie + reset cursor tabel terkait.
- **Penulisan ulang RLS** rawan celah; setiap policy punya tes pgTAP.
- **DnD di HP** (sentuh vs gulir): diuji di emulator dan dicatat untuk uji manual.
- Fase ini besar: laporan singkat di akhir tiap bagian A–F, seperti Fase 3.

## Yang perlu disetujui pemilik
1. Migration baru yang **mengubah tabel berisi data** (backfill ke Ruang Pribadi), lalu nanti **dikirim ke Supabase cloud**.
2. Kolom 5B/5C ikut ditambahkan di migration yang sama.
3. Dependensi baru di atas (termasuk `react-markdown`).
