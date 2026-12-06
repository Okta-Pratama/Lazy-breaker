# Rencana Fase 3 — Jadwal

> Status: **menunggu persetujuan pemilik**. Spesifikasi: `docs/blueprint/03-fitur-jadwal.md` (DoD §9).
> Branch: `feat/fase-3-jadwal`, dibuat dari `feat/fase-2-buku` (Fase 2 belum di-merge ke `main`).

## Titik awal
- Skema sudah ada dan sudah di cloud: `events` (5 jenis, `rrule`, `anchor_event_id`, `priority`, `guard_mode`, `reminder_offsets`), `event_exceptions`, `checkins`. **Tidak perlu migration baru** kecuali ditemukan kekurangan (jika ada: migration baru + pgTAP).
- Pengaturan sholat (Kemenag, koreksi menit, sholat aktif) dan check-in sholat sudah ada di `user_settings` (Zod).
- `NotificationsPort` sudah didefinisikan di `packages/platform`; adapter belum ada.
- Rute `features/schedule` dan `features/today` masih placeholder.

## Tugas (berurutan)

### A. Logika murni `packages/core/src/schedule` (TDD, cakupan ≥ 90%)
1. Dependensi: `rrule`, `adhan` (di `packages/core`).
2. `occurrences.ts`: `expandOccurrences` (rrule + pengecualian skip/reschedule + langkah dari anchor + `until_date`), zona waktu lewat util `core/time`.
3. `prayer.ts`: `computePrayerOccurrences` (Kemenag: Subuh 20°, Isya 18°, Syafi'i, ihtiyat +2, koreksi manual), jendela sholat; **tes 3 kota** (Jakarta, Surabaya, Probolinggo) terhadap jadwal resmi Kemenag ±2 menit, sumber angka di komentar tes.
4. `conflicts.ts`: `detectConflicts` (sweep-line, 4 tingkat keparahan, tidur "mengurangi X menit"), `findPrayerGaps`, pengelompokan per pasangan, saran slot kosong terdekat.
5. `routine-chain.ts`: hitung offset langkah Rangkaian Rutinitas dari durasi.
6. `recurrence-edit.ts`: "ini saja / ini & berikutnya / semua" → perubahan baris (`event_exceptions` / `until_date` + event baru / update).
7. `rrule-builder.ts`: pemilih ramah ("setiap 3 minggu pada Sabtu") ↔ RRULE.
8. `notifications.ts`: `planNotifications` horizon 14 hari, id deterministik (hash 31-bit).
9. `sleep.ts`: peringatan tidur < 7 jam, utang tidur mingguan.
10. Semua kasus tepi 03 §8 sebagai tes.

### B. UI `apps/app/src/features/schedule` + `today`
11. Hook data (Dexie lewat repository yang sudah ada) + ekspansi occurrence ter-memo.
12. **Hari Ini**: linimasa dengan garis "sekarang", berikutnya + hitung mundur, sholat berikutnya + celah, tombol check-in, pertanyaan "Kuliah tadi hadir?" (sekali, 2 jam setelah selesai).
13. Tampilan **Minggu** (grid desktop / geser per hari mobile), **Agenda** 30 hari, **Bulan**.
14. **Wizard** 5 jenis (Rutin · Berkala · Rangkaian · Sekali · Tidur): pengulangan ramah, prioritas, mode Guard (default dari kategori), pengingat, pemeriksaan bentrok sebelum simpan (bentrok berat butuh konfirmasi).
15. **Editor Rangkaian Rutinitas** (tambah/urutkan langkah, hitung mundur otomatis). Opsi "pasang alarm Wake Up" hanya disiapkan datanya; alarm sebenarnya di Fase 8.
16. Dialog ubah/hapus jadwal berulang (3 pilihan).
17. Daftar bentrok + saran slot.
18. Pengaturan › Sholat & Tidur (koreksi menit, sholat aktif, check-in sholat, durasi tidur sehat).
19. i18n `id.json`/`en.json`, tes komponen.

### C. Pengingat (3 platform)
20. Adapter **web**: Notification API saat tab terbuka + banner "pasang aplikasi Android/Windows".
21. Adapter **Android**: `@capacitor/local-notifications`, channel `jadwal`/`sholat`/`rangkaian`, aksi Selesai/Tunda 5 mnt/Lewati, bertahan setelah reboot (receiver boot bawaan plugin), pengingat "buka aplikasi" hari ke-12. Layar penjelasan sebelum izin notifikasi (aturan §9).
22. Adapter **Windows**: `scheduler.rs` (Rust) menyimpan rencana dan menembakkan toast walau jendela di tray; perintah Tauri `notifications_replace_plan`/`cancel_all`.
23. Penjadwalan ulang otomatis: saat app dibuka, setelah sync, setelah jadwal/pengaturan berubah.
24. Check-in dari aksi notifikasi → baris `checkins`.

### D. Penutup
25. E2E Playwright: buat jadwal rutin → muncul di Hari Ini & Agenda → bentrok terdeteksi → check-in tersimpan di server.
26. Verifikasi (`pnpm verify`, `db:test`, gradle, `cargo test`/`clippy`), AllInThis, README, DoD 03 §9, langkah uji manual pengingat Android (reboot, Doze).

## File utama
- Baru: `packages/core/src/schedule/*.ts` (+ tes), `packages/platform/src/adapters/{web,android,desktop}/notifications.ts`, `apps/app/src-tauri/src/scheduler.rs`, `apps/app/src/features/schedule/{components,hooks,lib,routes}`, `apps/app/src/features/today/...`, `apps/app/e2e/schedule.spec.ts`.
- Diubah: `packages/core/package.json`, `apps/app/package.json`, `apps/app/src-tauri/{Cargo.toml,src/lib.rs,capabilities}`, `AndroidManifest.xml` (izin notifikasi & exact alarm), i18n, Pengaturan.

## Risiko
- **Angka acuan Kemenag**: perlu jadwal resmi 3 kota untuk satu tanggal. Saya ambil dari situs Bimas Islam Kemenag; jika tidak bisa diakses, saya minta pemilik mengirimkan angkanya.
- **Exact alarm Android 14+** (`SCHEDULE_EXACT_ALARM` tidak otomatis diberikan): pengingat bisa telat beberapa menit tanpa izin itu; ditampilkan layar penjelasan + tautan pengaturan.
- **Uji reboot/Doze** hanya bisa di HP fisik (manual, langkah ditulis untuk pemilik).
- **Windows toast** saat aplikasi tertutup penuh (bukan tray) tidak akan bunyi; autostart datang di Fase 7.
- Fase ini besar; dikerjakan dan di-commit per bagian A → B → C → D, dengan laporan singkat di akhir tiap bagian.
