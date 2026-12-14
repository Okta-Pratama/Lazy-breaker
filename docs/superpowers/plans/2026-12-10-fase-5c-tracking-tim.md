# Rencana Fase 5C — Tracking Tim

> Spesifikasi: `docs/blueprint/11-fitur-tim.md` §5, §6, §7.3, §8, §9 (DoD 5C) · blueprint §8 (sinergi Tracking Tim → Produktif)
> Branch: `feat/fase-5c-tracking-tim` (dibuat dari `feat/fase-5b-ruang-tim`)
> Status: **menunggu persetujuan pemilik**

## Kondisi awal (sudah ada dari Fase 4–5B)
- `activity_sessions` sudah punya `space_id`, `idle_seconds`, `idle_kept_seconds`, check `idle_kept ≤ idle`.
- RLS sesi sudah sesuai: Owner/Admin bisa membaca sesi anggota, Editor hanya miliknya, Pembaca tidak bisa membuat sesi.
- `activeSeconds()` di core sudah menghitung `durasi − jeda − idle yang dibuang`.
- `IdlePort` baru punya `getIdleSeconds()`; adapter web hanya melihat tab tersembunyi.
- Statistik/skor pribadi sudah memfilter `user_id = saya`, jadi sesi anggota yang ikut tersinkron ke perangkat Owner/Admin tidak mencemari skornya (akan dikunci dengan tes).

## Tugas

### A. Database (+ pgTAP)
1. Migration `20261210000001_team_tracking.sql`:
   - Trigger: sesi di ruang **tim** wajib `card_id` (check biasa tidak bisa melihat tabel `spaces`).
   - Riwayat ruang: sesi dimulai/selesai, idle dibuang/dihitung (trigger, bukan client).
   - Validasi `spaces.settings.idleMinutes` 1–30 (default 5).
   - Realtime: tambahkan tabel ruang tim (`cards`, `board_columns`, `boards`, `activity_sessions`, `card_comments`, `space_activity`, `space_members`) ke publication `supabase_realtime`. Realtime tetap menghormati RLS.
2. pgTAP: sesi tim tanpa kartu ditolak, sesi pribadi tanpa kartu boleh; Editor tidak melihat sesi anggota lain; Admin melihat; Pembaca tidak bisa menyalakan timer; riwayat sesi tercatat; `idleMinutes` di luar 1–30 ditolak.

### B. `packages/core/teamtrack` (TDD)
3. `idle.ts`: dari waktu input terakhir + batas idle → kapan idle mulai; pilihan dialog (`discard_continue` / `keep` / `discard_stop`) → patch `idle_seconds`/`idle_kept_seconds`/`ended_at`. Tanpa jawaban saat sesi ditutup = dibuang.
4. `presence.ts`: status anggota (`working` / `idle` / `online` / `offline`) dari Presence, dengan cadangan dari sesi yang berjalan.
5. `report.ts`: agregasi per anggota, per kartu, per hari untuk rentang (hari ini, minggu ini, bulan ini, kustom; zona waktu disuntikkan): waktu aktif, idle dibuang, idle dihitung, jumlah sesi.
6. `csv.ts`: UTF-8 (dengan BOM agar Excel membaca benar), pemisah koma, escaping, jam desimal + `jj:mm`.

### C. Platform & sync
7. `IdlePort` diperluas: `lastInputAt()` + `onActivity(cb)`. Adapter web: keyboard/mouse/scroll/sentuh di tab + `visibilitychange`. Android/Windows memakai perkiraan sekarang sampai Fase 6/7.
8. `packages/db/realtime`: kanal `space:{id}` untuk Presence (`{user_id, status, card_id, started_at, platform}`) + `postgres_changes` → memicu `syncNow()` (data tetap lewat jalur sync yang sudah teruji, Realtime hanya "bel pintu"). Cadangan: sync 30 detik yang sudah ada.

### D. UI
9. Timer di ruang tim **wajib memilih kartu** (StartSheet); Pembaca tidak melihat tombol timer.
10. `IdleWatcher` di TimerHost: batas dari `spaces.settings.idleMinutes` (tim) atau `idleAutoPauseMinutes` (pribadi); status jadi idle, lalu dialog 3 pilihan saat kembali.
11. Rute `/spaces/:id/tracking`: status langsung anggota (jam dihitung dari `started_at`), laporan (rentang + kelompok), tombol ekspor CSV lewat `FileExportPort`. Owner/Admin melihat semua, Editor hanya miliknya.
12. Chip **Board · Whiteboard · Tracking** di Produktif untuk ruang tim; kartu "Tim X · N online" di Hari Ini; pengaturan batas idle di halaman ruang (Owner/Admin).

### E. Penutup
13. E2E: A dan B di satu ruang; B menyalakan timer kartu → A melihat B "sedang mengerjakan" < 3 detik → B berhenti → laporan A cocok dengan sesi mentah; Editor tidak melihat laporan anggota lain.
14. Docs: blueprint 11 (DoD), README, uji manual `docs/manual-tests/fase-5c-tracking-tim.md`, AllInThis.
15. Verifikasi: `pnpm verify`, `pnpm db:test`, E2E.

## File utama
- Baru: `supabase/migrations/20261210000001_team_tracking.sql`, `supabase/tests/20_team_tracking.test.sql`, `packages/core/src/teamtrack/*`, `packages/db/src/realtime/*`, `apps/app/src/features/teamtrack/*` (atau di dalam `features/spaces`), `apps/app/e2e/teamtrack.spec.ts`
- Diubah: `packages/platform/src/ports/idle.ts` + adapter web, `features/productivity` (StartSheet, TimerHost), `features/spaces` (rute, pengaturan), `features/today`, `i18n/id.json`

## Keputusan yang saya ambil (dicatat di About)
- **Idle Detection API Chrome tidak dipakai di 5C.** API itu memunculkan izin peramban tambahan dan hanya ada di Chrome; deteksi dari aktivitas di tab sudah memenuhi akurasi "sedang". Bisa ditambah nanti.
- Realtime hanya sebagai pemicu sync, bukan sumber data, agar tidak ada jalur tulis kedua ke Dexie.

## Risiko
- **Realtime lokal:** perlu dipastikan container Realtime Supabase lokal berjalan dan publication bisa diubah lewat migration. Jika gagal, status tetap muncul lewat cadangan 30 detik, tetapi target "< 3 detik" belum terbukti.
- **Volume sinkron untuk Owner/Admin:** sesi semua anggota ikut tersinkron ke perangkat mereka. Wajar untuk tim kecil; dicatat sebagai batasan.
- **Idle di Android/Windows** baru perkiraan (tab/aplikasi tersembunyi) sampai Fase 6/7.
- Migration baru perlu dikirim ke cloud setelah selesai (dry-run dulu, dengan persetujuan).
