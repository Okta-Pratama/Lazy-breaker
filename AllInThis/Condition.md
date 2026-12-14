# 🚦 Condition — Kondisi Saat Ini

> Selalu ditulis ulang agar mencerminkan **kondisi terkini** (lihat `CLAUDE.md` §3.4).
> **Terakhir diperbarui:** 2026-12-14 (**Fase 5D Keuangan selesai di lokal**, About #112–#113; branch `feat/fase-5d-keuangan` belum di-push, migration belum di cloud)

## 1. Fase Aktif
**Fase 5D (Keuangan): selesai di lokal, branch `feat/fase-5d-keuangan`** (dari `main`; belum di-push). Rencana: `docs/superpowers/plans/2026-12-14-fase-5d-keuangan.md` (disetujui pemilik 2026-12-14).
- [x] **A. Database** (About #112): migration `20261214000001_finance.sql` (5 tabel + `user_settings.finance`, RLS, pos maks. 2 tingkat, satu gaji & satu penutupan per periode), pgTAP 20 tes baru; `pnpm db:types`
- [x] **B. Logika `core/finance`** (TDD): periode gajian, pembagian (`allocate`), saldo pos, jatah harian, penutupan periode, pengingat, laporan + CSV
- [x] **C. Data lokal**: skema Zod, Dexie v5, id deterministik gaji & penutupan
- [x] **D. Tampilan**: Keuangan, Catat pengeluaran (keypad), Pemasukan, Atur aturan, Target, Laporan, Pengaturan → Keuangan, kartu Hari Ini, navigasi bawah baru, pengingat gajian/tagihan/malam
- [x] **E. Penutup**: `pnpm verify`, pgTAP, README, `docs/manual-tests/fase-5d-keuangan.md`
- [ ] Pemilik: kirim migration ke cloud (dry-run dulu), uji manual offline → online, konfirmasi client soal Keuangan di v1

**Fase 6 (Lazy Guard Android): selesai, sudah di `main`**. Rencana: `docs/superpowers/plans/2026-12-14-fase-6-guard-android.md` (disetujui pemilik 2026-12-14).
- [x] **A. Logika core** (About #104, #107): mesin kuota, `decideBlock` + Lazy Lock, fixture bersama 48 kasus, `buildGuardNativeConfig`, susun input kuota dari riwayat
- [x] **B–C. Android** (About #105, #106): flavor `play`/`sideload`, `DecisionEngine` + JUnit atas fixture yang sama, `GuardService` (FGS specialUse), `BlockActivity` + cadangan overlay, Room/DataStore, `BootReceiver`, `GuardHealth`, `GuardPlugin`
- [x] **D. Aplikasi** (About #108, #109): adapter `GuardPort`, `GuardSync`, sesi terputus + Lanjutkan sesi, onboarding izin, ringkasan, aplikasi dibatasi, statistik, pengaturan, Selalu diizinkan, langkah onboarding utama (About #110)
- [x] **E. Penutup**: `pnpm verify`, Gradle test/assemble/lint, `docs/manual-tests/fase-6-guard-android.md`, README (cara pakai + penjelasan Kotlin)
- [ ] Uji manual pemilik di HP fisik (`docs/manual-tests/fase-6-guard-android.md`), termasuk baterai < 3%/hari
- [x] Merge ke `main` + push (2026-12-14, `975298a`, atas permintaan pemilik; ikut membawa Fase 5B & 5C)

**Fase 5C (Tracking Tim): selesai, branch `feat/fase-5c-tracking-tim`** (dari `feat/fase-5b-ruang-tim`; sudah di-push 2026-12-14, belum di-merge). Rencana: `docs/superpowers/plans/2026-12-10-fase-5c-tracking-tim.md` (disetujui pemilik 2026-12-10).
- [x] **A. Database** (About #100): migration `20261210000001_team_tracking.sql` (sesi ruang tim wajib kartu, riwayat sesi & idle, batas idle 1–30, publication Realtime, kanal status privat), pgTAP 232/232
- [x] **B. Logika `core/teamtrack`** (TDD): idle, status anggota, laporan per anggota/kartu/hari, CSV
- [x] **C. IdlePort web + Realtime** (About #101): input terakhir + `onActivity`; Presence + `postgres_changes` sebagai pemicu sync
- [x] **D. Tampilan** (About #102): dialog idle, halaman Tracking (status langsung, laporan, ekspor CSV), batas idle ruang & pribadi, "Tim X · N online" di Hari Ini, Pembaca tanpa tombol timer
- [x] **E. Penutup**: E2E B menyalakan timer → A melihat status < 3 detik → laporan = sesi mentah; DoD 11 §9; README; `docs/manual-tests/fase-5c-tracking-tim.md`
- [ ] Uji manual pemilik (dua akun/perangkat)
- [x] Migration `20261210000001_team_tracking.sql` ke cloud (2026-12-10, 20/20, About #103)
- [x] Push branch (2026-12-14, pemilik setuju; buat pull request ke `main` dari GitHub)

**Fase 5B (Ruang Tim): sedang dikerjakan, branch `feat/fase-5b-ruang-tim`** (dari `feat/fase-5-workspace`). Rencana: `docs/superpowers/plans/2026-12-07-fase-5b-ruang-tim.md` (disetujui pemilik 2026-12-07).
- [x] **A. Database** (About #94): migration `20261207000003_team_spaces.sql` (undangan ber-hash, anggota hanya lewat undangan, tepat satu owner, komentar, riwayat via trigger, assignee wajib anggota), pgTAP 208/208, Zod + Dexie v4. **Sudah di cloud (2026-12-07, About #99)**
- [x] **B. Logika `core/spaces`** (About #95): izin per peran, sebutan `@nama`, riwayat → teks i18n, notifikasi lokal, inisial/warna/tautan undangan (50 tes)
- [x] **C. Sync ruang** (About #95): tarik penuh saat bergabung, bersihkan data & antrean saat keluar/dikeluarkan/ruang dihapus (7 tes)
- [x] **D. Tampilan ruang** (About #96): `/spaces` (daftar, undangan untukmu, buat ruang, buka tautan), `/spaces/:id` (anggota & peran, undang lewat tautan/email, cabut undangan, pengaturan, keluar, pindah kepemilikan, hapus), `/invite/:token` + layar persetujuan, pemilih ruang di Produktif & Workspace, mode Pembaca. 7 tes komponen; **belum dicek di browser**
- [x] **E. Penugasan, komentar, riwayat, notifikasi** (About #97): "Ditugaskan ke" + avatar di kartu, "Ditugaskan ke saya" di Hari Ini, komentar dengan saran `@nama`, riwayat ruang di halaman ruang, notifikasi lokal (web/Android/Windows) saat ditugaskan/disebut/kartu tugasku selesai. **Belum dicek di browser/HP.** Pembaca: tanpa tambah kartu/kolom, pengaturan kolom, geser, atau simpan kartu
- [x] **F. Penutup** (About #98): E2E Playwright A mengundang → B setuju & bergabung → B memindah kartu → A melihatnya; blueprint 11 & DoD §9 dicentang; README; langkah uji manual `docs/manual-tests/fase-5b-ruang-tim.md`. Dua bug ditemukan & diperbaiki (policy SELECT pembuat ruang, sync tambahan)
- [ ] Uji manual pemilik (`docs/manual-tests/fase-5b-ruang-tim.md`, dua akun/perangkat)
- [x] Migration `20261207000003_team_spaces.sql` ke cloud (2026-12-07, 19/19, About #99)

**Perapian UI/UX (menyela Fase 5 sebelum bagian D, About #82)**, branch `feat/fase-5-workspace`.
- [x] **1. Landing page web** `/welcome`: promosi, fitur, cara kerja, privasi, unduh (Android/Windows "Segera hadir" sampai tautan diisi), tombol **Coba via web**
- [x] **2. Pola tampilan umum**: `PageHeader` seragam (kembali, judul, penjelas, aksi), cari + urut satu baris, tab tampilan, ikon pengaturan bertuliskan "Pengaturan", Statistik menyorot Produktif, Jadwal kosong tanpa kalender kosong
- [x] **2b. Tema minimalis** (palet Charcoal/Warm Gray/Sand/Off-white, About #84) + **animasi landing** (GSAP + Lenis) + **transisi halaman aplikasi** (Motion, mati bila "kurangi animasi", About #87)
- [x] **3. Produktif ala Trello + Clockify** (About #86): tab **Catatan waktu** (bawaan) & **Papan**; bar timer "Sedang mengerjakan apa?" + jenis + ▶ Mulai (tombol pomodoro membuka lembar lengkap); sesi per hari dengan total, ▶ lanjutkan, ubah jenis/catatan/tanggal/jam & hapus sesi; waktu kerja di kartu, kolom, daftar board, dan riwayat waktu kartu. Dicek di browser (HP & desktop) dengan Supabase lokal
- [x] **4. Rapikan layar lain** (About #87): Hari Ini dua kolom di desktop (jadwal kiri; progres & kartu bertenggat kanan), tombol "Tambah jadwal" ganda disembunyikan saat hari kosong, tombol Pengaturan di header Jadwal cukup ikon di HP, Pengaturan berupa daftar menu (Tampilan → Pengaturan fitur → Akun). Buku & Workspace sudah rapi sejak bagian 2
- [x] **5. Penutup**: `pnpm verify`, README (catatan waktu), langkah uji manual di `docs/manual-tests/perapian-ui.md`

**Fase 5 (Workspace / Excalidraw): selesai di lokal, branch `feat/fase-5-workspace`** (dari `feat/fase-4-produktif`; sudah di-push sampai `68b4462`, commit bagian E–F belum di-push). Rencana: `docs/superpowers/plans/2026-12-07-fase-5-workspace.md` (revisi 1 disetujui pemilik 2026-12-07: `.blb` di Storage, gabung per elemen).
- [x] **A. Database & simpan whiteboard** (About #79): migration `20261207000002_whiteboard_blb.sql` (`scene_path`, RPC `save_whiteboard_file`, trigger pelindung), pgTAP 159/159; Dexie v3 (draf, cache isi, cache gambar); penyimpan `.blb` dengan gabung per elemen & salinan konflik (12 tes unit). **Sudah di cloud (2026-12-07, About #92)**
- [x] **B. Logika murni** `core/workspace` (About #80, TDD, 56 tes, cakupan 98,8%): format `.blb` + pembersih scene, gabung per elemen + nama salinan konflik, waktu aktif menyunting, 6 template (teks dari i18n), tabel (buat, baca, ubah ukuran dengan isi dipertahankan)
- [x] **C. Daftar & editor Excalidraw** (About #81): daftar (cari, urut, pin, ganti nama, hapus, 6 template), editor layar penuh (tema ikut aplikasi, `id-ID`, font offline), autosave draf 1,5 detik + server 10 detik / latar belakang / keluar, indikator simpan, salinan konflik + tautan, catatan layar < 360 dp, tool Tabel (sisipkan & ubah ukuran). 10 tes komponen; dicek di browser terhadap Supabase lokal. Thumbnail masih ikon template (bagian D)
- [x] **D. Gambar, thumbnail, ekspor/impor** (About #88): gambar ke Storage + cache offline (perangkat lain ikut melihat), thumbnail di daftar tiap simpan, ekspor PNG/SVG/`.blb`/`.excalidraw` lewat `FileExportPort` (web unduhan, Android lembar bagikan, Windows dialog simpan), impor `.blb`/`.excalidraw` jadi papan baru, ekspor CSV Statistik ikut berfungsi di Android. Dicek di Edge dengan Supabase lokal. Rust (`save_file_as`) lulus `cargo clippy`/`test` saat RAM lega (bagian F); Android: `pnpm android:sync` + `./gradlew testDebugUnitTest assembleDebug` berhasil; lembar bagikan Android & dialog Windows perlu uji manual (`docs/manual-tests/fase-5-workspace-d.md`)
- [x] **E. Integrasi** (About #90): tautan whiteboard di detail kartu + "Ditautkan ke kartu X" di editor; waktu menyunting dicatat sebagai sesi `workspace` bila diaktifkan di Pengaturan › Produktif (default mati, dilewati saat timer berjalan). Tes komponen lulus; belum dicek di browser
- [x] **F. Penutup** (About #91): E2E Playwright whiteboard (template → tabel & teks → `.blb` di Storage → gabung per elemen saat offline → salinan konflik), E2E total 5/5; `pnpm db:test` 159/159; `cargo clippy -D warnings` bersih + `cargo test` 7/7; Android `pnpm android:sync` + `./gradlew testDebugUnitTest assembleDebug` berhasil; DoD 06 §10 dicentang kecuali mode pesawat HP/PC (uji manual)
- [ ] Uji manual pemilik (`docs/manual-tests/fase-5-workspace-d.md`: gambar, ekspor/impor, lembar bagikan Android, dialog simpan Windows, integrasi kartu, mode pesawat)

> ✅ **Cloud sudah dimigrasi** (18/18 migration, termasuk `20261207000002_whiteboard_blb.sql`, 2026-12-07, About #92). Web demo Vercel bisa menyimpan whiteboard setelah commit terbaru di-push.

**Fase 4 (Produktif + fondasi ruang): selesai dikerjakan, branch `feat/fase-4-produktif`** (dari `feat/fase-3-jadwal`; belum di-push). Rencana: `docs/superpowers/plans/2026-12-07-fase-4-produktif.md` (disetujui pemilik 2026-12-07).
- [x] **A. Fondasi ruang**: migration `20261207000001_spaces.sql` (spaces, space_members, `space_id` + backfill, RLS keanggotaan, kolom 5B/5C), pgTAP 144/144, Zod + Dexie v2, sesi baca di Ruang Pribadi. **Diterapkan di lokal dan di cloud (2026-12-07, About #78)**
- [x] **B. Logika murni** `core/productivity` (TDD, 55 tes, cakupan 100% baris): posisi DnD + normalisasi, durasi/jeda/idle, pengaman 4 jam, pomodoro, validasi catat manual + batas kuota, agregat harian berbobot, target harian/mingguan, streak, heatmap 12 minggu, distribusi per jam, rasio aktif, ekspor CSV, skor harian dengan normalisasi (About #73)
- [x] **C. Board** (About #75): daftar board + arsip, board ala Trello dengan DnD kolom & kartu (mouse, sentuh, keyboard), WIP limit, satu kolom selesai (`completed_at` otomatis), detail kartu (Markdown, checklist, label, prioritas, tenggat, estimasi, jenis aktivitas, tautan buku, pindah kolom, hapus), filter label/prioritas/tenggat, kartu bertenggat di Hari Ini, pengingat tenggat 1 jam sebelum. Dicek di browser (desktop & HP) dengan Supabase lokal; tombol ▶ Mulai di kartu menyusul di bagian D
- [x] **D. Timer & aktivitas** (About #76): bar timer global di semua layar (jeda/lanjut/selesai, fase pomodoro, peringatan "Masih jalan?"), mulai bebas atau dari ▶ di kartu, dialog selesai (jenis, catatan, rating fokus 1–5, buang sesi), "Akhiri sesi sebelumnya?", catat manual (maks. 30 hari ke belakang, 1–720 menit), Pengaturan › Produktif (target harian, jenis aktivitas: tambah/ikon/warna/bobot 0–2, target per jenis harian/mingguan). Dicek di browser lokal; bentrok dua perangkat hanya dites lewat sync engine
- [x] **E. Statistik & skor** (About #77): layar Statistik (cincin target, per jenis, sesi hari ini, skor + rincian, minggu bertumpuk + hari target tercapai + rata-rata skor, target per jenis, heatmap 12 minggu, streak, jam paling produktif, rasio aktif, ekspor CSV) dan kartu "Progres produktif" di Hari Ini. Skor memakai produktif + event wajib + sholat; Guard/tidur/bangun menyusul. Ekspor CSV di Android perlu uji manual
- [x] **F. Penutup**: E2E Playwright Produktif (kartu → ▶ timer → selesai + rating → Statistik & skor → Hari Ini → sesi di server, di Ruang Pribadi, tertaut ke kartu), DoD 05 §9 & 11 §9 (Fase 4) dicentang, README, langkah uji manual di `docs/manual-tests/fase-4-produktif.md`. Verifikasi: core 306, platform 24, db 39, ui 18, app 142, typecheck, ESLint per paket, Prettier, build; E2E 4/4; `pnpm db:test` 144/144; `cargo clippy`/`cargo test` bersih; Android: `pnpm android:sync` + `./gradlew testDebugUnitTest assembleDebug` berhasil (dengan JDK 21 eksplisit, lihat §4)
- [ ] Uji manual pemilik (`docs/manual-tests/fase-4-produktif.md`)

> ✅ **Cloud sudah dimigrasi** (17/17 migration, 2026-12-07, About #78). Build dari branch ini (termasuk APK dengan `.env.local`) boleh dipakai terhadap cloud. Build lama (Fase 3) tetap bisa menyimpan karena `space_id` diisi otomatis oleh trigger.

**Fase 3 (Jadwal): selesai di lokal, branch `feat/fase-3-jadwal`** (dibuat dari `feat/fase-2-buku`; belum di-push). Rencana: `docs/superpowers/plans/2026-12-06-fase-3-jadwal.md` (disetujui pemilik 2026-12-06).
- [x] **A. Logika core** `packages/core/src/schedule` (TDD, cakupan core 96,7% statement / 99,4% baris): ekspansi kejadian, sholat Kemenag + jendela + celah, bentrok + saran slot + tidur sehat, pemilih RRULE, Rangkaian Rutinitas, edit berulang, rencana notifikasi. Semua kasus tepi 03 §8 dites
- [x] **B. Tampilan**: Hari Ini (sedang berjalan, berikutnya + hitung mundur, sholat berikutnya + celah, linimasa + garis sekarang, check-in Selesai/Telat/Lewati, "tadi hadir?" 2 jam setelah event Wajib, peringatan tidur pendek, ajakan membuat jadwal tidur dari draf onboarding), Jadwal (Minggu: grid 7 hari di layar lebar / per hari di HP, Agenda 30 hari, Bulan dengan titik kategori, daftar bentrok + saran slot), wizard 5 jenis + cek bentrok (bentrok berat butuh konfirmasi), detail + ubah/hapus berulang (3 cakupan), editor Rangkaian Rutinitas, Pengaturan › Jadwal & Sholat. 11 tes komponen; dicek di browser (desktop & HP) dengan Supabase lokal
- [x] **C. Pengingat**: rencana 14 hari (maks. 200 notifikasi + pengingat "buka aplikasi" hari ke-12) dipasang ulang otomatis saat app dibuka, data berubah/sync, izin berubah, dan tiap 30 menit. **Android**: `@capacitor/local-notifications`, channel jadwal/sholat/rangkaian, tombol Selesai · Tunda 5 mnt · Lewati (→ check-in), alarm bertahan setelah reboot (receiver plugin), layar penjelasan sebelum izin + ajakan izin "Alarm & pengingat". **Windows**: `scheduler.rs` + toast (termasuk saat di tray). **Web**: Notification API selama tab terbuka + banner "pasang aplikasi". Build `assembleDebug` berhasil; **belum diuji di HP/PC sungguhan**
- [x] **D. Penutup**: E2E Playwright jadwal (buat → bentrok berat + konfirmasi → Hari Ini & Agenda → check-in → tersimpan di server), label zona asli untuk jadwal dari zona lain (03 §8), DoD 03 §9 dicentang, README, langkah uji manual di `docs/manual-tests/fase-3-jadwal.md`. Verifikasi: `pnpm verify` hijau (core 224, app 128, platform 24, db 39, ui 18), E2E 3/3, `cargo clippy`/`cargo test` bersih, `./gradlew testDebugUnitTest assembleDebug` berhasil. `pnpm db:test`: 115/118, tiga tes katalog gagal **karena buku katalog uji milik pemilik di DB lokal** (tes menghitung semua baris); tidak di-`db:reset` agar data lokal pemilik tidak hilang. Fase 3 tidak mengubah skema
- [ ] Uji manual pemilik di HP & Windows (`docs/manual-tests/fase-3-jadwal.md`)
- ⚠️ Waktu sholat dites terhadap angka **sekunder** (api.myquran.com, menyatakan bersumber Kemenag) untuk Jakarta, Surabaya, Kota Probolinggo, 6 Des 2026. Pemilik bisa mencocokkan langsung di https://bimasislam.kemenag.go.id/jadwalshalat (formulir, tidak bisa diambil otomatis).

**Fase 2 (Buku): selesai di lokal, branch `feat/fase-2-buku`** (sudah di-push, belum di-merge, belum ada pull request). Jadi: data & Storage buku, **katalog khusus admin langsung di aplikasi** (unggah/ubah/hapus dengan password admin, About #62–#64), **pustaka = katalog** (buku katalog langsung tampil untuk pembaca, About #66), pustaka, detail buku, **reader PDF**, **reader EPUB** (foliate-js disalin dari repo resmi) dengan pengaturan baca, **E2E Playwright**, dan **review akhir** (2 reviewer terpisah; temuan Important diperbaiki). Data Insbook tidak diimpor (About #61). Menunggu: uji manual pemilik di HP & Windows dan merge (pemilik push sendiri).

Fase 1 selesai dan teruji di Supabase lokal. **Ke-16 migration sudah diterapkan ke project cloud** `Lazy-breaker` pada 2026-12-06 (About #67). `main` lebih maju 3 commit dokumen (blueprint 1.1) dari `origin/main` dan belum di-push.

**Blueprint 1.1 (2026-12-06):** pemilik menyetujui tiga tambahan setelah melihat demo tampilan (<https://claude.ai/artifact/T2LzyiBk99gPMToYPdjw7g>): **Ruang Tim** (5B), **Tracking Tim** (5C), dan **Keuangan pribadi** (5D). Spesifikasi di `docs/blueprint/11-fitur-tim.md` dan `12-fitur-keuangan.md`. Baru dokumen, belum ada kode atau migration.

| Fase | Status |
|---|---|
| 0A Audit Insbook | ✅ Selesai |
| 0B Fondasi | ✅ Selesai (Android menunggu uji pemilik) |
| 1 Supabase, Auth, Sync | ✅ Selesai (skema sudah di cloud) |
| 2 Buku | ✅ Selesai (skema sudah di cloud; uji manual HP/Windows dan merge menunggu pemilik) |
| 3 Jadwal | ✅ Selesai di lokal (uji manual HP/Windows menunggu pemilik; belum di-push) |
| 4 Produktif | ✅ Selesai (skema di cloud; uji manual menunggu pemilik) |
| 5 Workspace | ✅ Selesai di lokal (skema di cloud; uji manual menunggu pemilik) |
| 5B Ruang Tim | ✅ Selesai (skema di cloud; uji manual menunggu pemilik) |
| 5C Tracking Tim | ✅ Selesai (skema di cloud; uji manual menunggu pemilik) |
| 5D Keuangan | ✅ Selesai di lokal (branch `feat/fase-5d-keuangan`; migration belum di cloud; uji manual menunggu pemilik) |
| 6 Guard Android | ✅ Selesai, di `main` (uji HP fisik menunggu pemilik) |
| 7 Guard Windows | ⏳ |
| 8 Wake Up | ⏳ |
| 9 AI Coach | ⏳ |
| 10 Polish & Rilis | ⏳ |

### Progres Fase 2 (rencana `docs/superpowers/plans/2026-12-06-fase-2-buku.md`)
- [x] Logika murni di `packages/core/books` (TDD): lokasi, progres, bookmark maju, tawaran lanjut lintas perangkat, reducer Sesi Membaca, rects highlight, rak & cek file
- [x] Migration `book_catalog` + `app_admins` + `reading_progress.device_id` + batas bucket, pgTAP 12 tes baru (total 95/95)
- [x] Storage buku & sampul, katalog, cache file offline (uji integrasi 7/7 ke Supabase lokal)
- [x] Pustaka (rak, cari, urut, lanjutkan membaca, tab Catatan/Highlight/Bookmark lintas buku)
- [x] Pustaka = katalog: buku katalog langsung tampil, pembaca tanpa tambah/hapus (About #62 → #66)
- [x] Detail buku: progres, tandai selesai, menit membaca hari ini/7 hari, **Unduh ke perangkat** (file utuh), tersedia offline + hapus file offline
- [x] Reader PDF: virtualisasi, zoom, layar penuh, toolbar hilang 3 detik, Mode Zen, menu HP, lompat halaman, daftar isi, cari, highlight 4 warna + label, bookmark, catatan, tawaran lanjut & tandai selesai
- [x] Progres tersimpan (debounce 5 detik + saat keluar) dan Sesi Membaca otomatis
- [x] Reader EPUB (foliate-js disalin): mode halaman/gulir, daftar isi, cari, highlight, bookmark, catatan, progres CFI, penjaga konten berlapis + pengaturan baca tersinkron (`ui.reader`)
- [x] Katalog khusus admin di sheet "Kelola katalog": unggah PDF/EPUB (metadata + sampul), ubah judul/penulis, hapus; password admin sekali per 15 menit, dicek server (About #64). Migration `…000002`, pgTAP 109/109, integrasi 7/7, uji browser lokal (admin & pembaca)
- ~~Skrip impor Insbook~~ tidak dibuat (About #61)
- [x] E2E Playwright (`pnpm test:e2e`): admin unggah dengan password → pembaca daftar (Mailpit), langsung melihat buku katalog, unduh ke perangkat, baca ke hal. 5, buka lagi di hal. 5, progres `page:5` di server. Job E2E di `db.yml`
- [x] Review akhir terpisah (database/keamanan + UI/reader): tidak ada Critical; semua Important diperbaiki (lihat History)
- [ ] Checklist paritas §8.8: item bertanda _(uji manual)_ dicoba pemilik di HP & Windows

## 2. Yang Sudah Berjalan
- **Database (Supabase lokal):** 17 migration → 26 tabel tersinkron (termasuk `spaces`, `space_members`) + 2 tabel online (`book_catalog`, `app_admins`), RLS di semua tabel (106 policy), 2 view, RPC `save_whiteboard`, 4 bucket Storage privat (buku maks 50 MB di folder `catalog/`, sampul maks 5 MB), trigger data awal saat mendaftar.
- **Tes database:** `supabase/tests/` (pgTAP, 18 file, 144 tes, semua lulus termasuk dengan data lokal pemilik); CI `db.yml` menjalankannya + memastikan `database.types.ts` sesuai skema + E2E. Uji integrasi `pnpm test:int` 7/7 (sync dua perangkat + Storage/katalog buku). **E2E** `pnpm test:e2e` 2/2 (Playwright + Supabase lokal).
- **packages/core:** `newId`, `deterministicId`, skema Zod 24 tabel + 2 tabel online + `user_settings`, logika Buku (`books/`).
- **packages/db:** Dexie, sync engine offline-first, repository generik (bisa menerima id), gateway Supabase, `SupabaseBookStorage`, `SupabaseBookCatalog`, client yang **menolak** secret/service_role key.
- **Aplikasi:**
  - Auth, registrasi perangkat, onboarding, sync otomatis, Pengaturan › Sinkronisasi, banner offline (Fase 1).
  - **Buku (Fase 2):** pustaka yang langsung berisi katalog (About #66), "Kelola katalog" khusus admin (password admin), detail buku, reader PDF & EPUB lengkap (lihat §1), pengaturan baca EPUB tersinkron, Sesi Membaca otomatis, file buku tersedia offline (utuh) setelah dibuka sekali atau lewat "Unduh ke perangkat".
- Semua yang sudah ada di Fase 0B tetap berjalan (layout, navigasi, tema, bahasa, Android/Windows shell).

## 3. Yang Belum Ada
- Pengaturan baca (huruf, spasi, tema sepia/gelap) hanya untuk EPUB; PDF hanya zoom.
- Job CI & E2E belum pernah jalan di GitHub: workflow hanya terpicu oleh pull request ke `main` atau push ke `main`, jadi push branch saja tidak menjalankannya.
- Project cloud sudah berisi skema, tetapi **belum ada akun dan admin katalog** di sana. Daftar akun lewat aplikasi (mode biasa memakai `.env.local` = cloud), lalu isi `app_admins` lewat SQL Editor cloud (§5).
- Pengaturan Auth cloud (Site URL & Redirect URLs) belum dipastikan; tanpa itu tautan konfirmasi email bisa mengarah ke alamat salah.
- Belum ada admin katalog di cloud: baris `app_admins` diisi manual lewat SQL (lihat §5). Database lokal di-reset saat pengujian, jadi akun lokal pemilik perlu dibuat ulang.
- Langkah onboarding 7 (Wake Up) menunggu Fase 8. Langkah 6 (Lazy Guard) ada sebagai tombol di langkah Selesai (Android, About #110).
- Login Google (opsional 01 §5) belum.
- Deep link `com.oktapratama.lazybreaker://auth-callback` untuk email konfirmasi/reset di Android & Windows belum dipasang (Fase 6/7); di web sudah jalan.
- APK Android sudah terbangun (`assemblePlayDebug`/`assembleSideloadDebug`, Fase 6) tetapi **belum pernah dipasang di HP fisik**.

## 4. Bug & Keterbatasan yang Diketahui
- **Lazy Guard (Fase 6):**
  - Belum diuji di HP fisik: izin sistem, layar blokir di atas aplikasi lain, reboot, Doze, OEM agresif, dan baterai hanya bisa dibuktikan di HP (checklist `docs/manual-tests/fase-6-guard-android.md`). Tampilan juga belum dilihat di browser karena Docker/Supabase lokal mati saat penutup; layar diuji lewat tes komponen.
  - **Idle Android (layar mati) untuk Tracking Tim** belum dibuat; tidak ada di rencana Fase 6. `IdlePort` Android masih memakai adapter web.
  - Penalti pelanggaran tidur kemarin selalu 0 sampai ada data tidur aktual (Wake Up, Fase 8).
  - Pemblokiran Windows datang di Fase 7; di web dan Windows halaman Guard hanya menampilkan kuota & statistik.
  - Sisa minor review akhir (M4, M6) **sudah dikerjakan**: aplikasi bawaan terlindungi dibaca langsung oleh service (cache 10 menit); simpan terakhir saat service berhenti/HP dimatikan tidak lagi memakai `runBlocking` di main thread.
  - Paket Play: penjelasan `specialUse` di manifest akan direview Google; bila ditolak, varian `sideload` tetap bisa dipasang langsung.
- **Tes yang kadang gagal saat mesin sibuk:** `productivity.test.tsx` (board pertama) **sudah diperbaiki**: diukur 1,0–1,4 detik di suite penuh (rute lazy BoardPage dimuat setelah 4 tulisan Dexie) melawan batas `findBy` 1 detik; kini diberi batas 10 detik. `auth.test.tsx` (tombol Keluar) pernah gagal sekali dan belum muncul lagi; bila muncul, ukur dulu dengan cara yang sama sebelum menaikkan batas.
- Tes `AppShell` muat rute sudah dipecah per rute. Tes `auth` "sudah masuk tetapi belum onboarding" sekali gagal di `pnpm verify` saat mesin sibuk (dapat `/onboarding/continue`), lulus saat diulang sendiri maupun bersama semua tes app; pantau bila berulang.
- Teks template whiteboard yang terpotong sudah diperbaiki (About #85).
- **Buku (Fase 2):**
  - File di Storage **tidak ikut terhapus** saat buku dihapus dari pustaka atau dari katalog (soft delete). Pembersihan file yatim menunggu tugas server (About #49).
  - Buku katalog tidak bisa diganti filenya; hapus lalu unggah ulang. Pengguna yang sudah membukanya tetap memakai file lama.
  - Pustaka hanya diselaraskan dengan katalog saat **online**. Saat offline, pustaka menampilkan buku dari penyelarasan terakhir.
  - Buku yang dihapus admin dari katalog ikut hilang dari pustaka pembaca (soft delete), termasuk progresnya di tampilan; progres & catatan tetap ada di database.
  - Konfirmasi password admin disimpan di memori aplikasi; muat ulang halaman = diminta lagi.
  - Sampul memakai URL bertanda tangan 1 jam, jadi offline sampul diganti warna + judul.
  - Highlight hanya bisa dalam satu halaman; seleksi lintas halaman dipotong ke halaman awal.
  - Pencarian di buku membaca teks per halaman. PDF hasil scan (tanpa teks) tidak bisa dicari atau di-highlight.
  - Sesi Membaca berakhir jika tab/aplikasi tersembunyi lebih dari 60 detik (sesuai 07 §4); kembali membaca memulai sesi baru.
  - Reader belum diuji di WebView Android/Windows sungguhan.
  - **EPUB:** CSP tingkat aplikasi belum ada. Konten buku tetap dijaga 3 lapis (About #55), tetapi CSP aplikasi menunggu penanganan skrip inline Capacitor/tema.
  - **EPUB:** di mode gulir, gulir pertama setelah foliate menata ulang bab tidak memperbarui posisi (perilaku upstream). Dampaknya kecil karena gaya kini hanya diterapkan saat nilainya berubah.
  - **EPUB:** saat beberapa pengaturan diklik cepat, panel menyusul ±1 detik karena setiap perubahan membuat foliate menata ulang bab. Semua perubahan tetap tersimpan.
  - **EPUB:** judul buku yang metadatanya rusak memakai nama file. Buku tata letak tetap (komik) hanya bisa ganti tema.
  - **Sisa review akhir Fase 2 (minor, ditunda):** file katalog yatim jika baris katalog ditolak RLS (penghapusan juga ditolak) → tunggu pembersihan server; file katalog yang di-soft-delete masih bisa diunduh pengguna login; dua perangkat offline bisa menambah buku katalog yang sama dua kali (progres terpisah); `deleted_at` katalog memakai jam perangkat; setiap konfirmasi password admin membuat sesi login baru; membuka EPUB sudah dihitung "mulai dibaca"; satuan KB/MB, persen zoom, dan koma desimal belum lewat i18n; label highlight dari perangkat lain baru tampil setelah panel dibuka ulang; dua highlight di CFI yang sama tampil satu; sampul tetap placeholder setelah URL bertanda tangan kedaluwarsa sampai halaman dibuka ulang.
- **Diperbaiki 2026-12-06:** data lokal akun lama tampil untuk akun lain bila sesi berakhir tanpa "Keluar" (About #59). Perubahan akun lama yang belum terkirim ikut terhapus saat akun lain masuk, sama seperti Keluar saat offline.
- **Diperbaiki setelah review akhir:** pull inkremental ke Supabase sungguhan gagal (cursor id kosong); baris yang dibuat offline tidak terlihat perangkat lain (updated_at dari jam perangkat); akun kedua di perangkat bersama ditolak (id perangkat); kunci rahasia di env → layar putih; id deterministik untuk kunci alami belum ada; cek-antrean & tulis saat pull tidak atomik.
- **Temuan minor dari review akhir Fase 1 (ditunda):** keluar bisa bentrok dengan sync terjadwal dan bisa menggantung tanpa timeout jaringan; langkah onboarding tanpa profil lokal melempar error; RequireAuth kosong (tanpa loader) saat sync pertama lambat; baris anak masuk antrean gagal jika induknya gagal sementara (23503); skema belum di-deploy (PGRST205) dianggap error permanen; peringatan keluar tidak menghitung antrean gagal; halaman daftar membocorkan email yang sudah terdaftar (keputusan pemilik); halaman masuk mewajibkan sandi ≥ 8; placeholder email & nama perangkat belum i18n; coach_reports mengirim seluruh baris; schema `tests` memberi akses ke anon (jangan jalankan `supabase test db --linked`).
- **Realtime hanya untuk ruang tim (Fase 5C):** perubahan di ruang tim muncul seketika; data Ruang Pribadi tetap lewat sync ±30 detik / "Sinkronkan sekarang" / aplikasi kembali ke depan (Realtime penuh di Fase 10).
- **Idle (Fase 5C):** di web dan Windows hanya terdeteksi dari input di jendela aplikasi; idle seluruh sistem Windows datang di Fase 7, idle Android (layar mati) di Fase 6. Status langsung belum pernah diuji terhadap Realtime **cloud** (E2E memakai Supabase lokal).
- Keluar saat offline menghapus perubahan yang belum terkirim (sudah ada konfirmasi bernama yang menyebut jumlahnya).
- Jika profil gagal tersinkron saat pertama masuk di perangkat baru (offline), aplikasi menampilkan "Butuh internet sekali untuk memulai".
- Notifikasi web hanya berbunyi selama tab terbuka (sesuai 01 §3).
- Adapter Android dan Windows masih memakai adapter web (stub) sampai Fase 3/6/7/8 — termasuk penyimpanan sesi (localStorage) dan cache file buku (IndexedDB).
- Content Security Policy Tauri masih `null`; perlu domain Supabase + hash skrip tema di `index.html` (ditunda ke Fase 7 bersama penyimpanan sesi native).
- Chunk JS utama ±1 MB (312 KB gzip; isinya react-dom, Supabase, React Router, Zod, Dexie). Reader PDF ada di chunk lazy terpisah (worker pdf.js 1,27 MB, pdf.js 445 KB, reader 253 KB) dan aset `/pdfjs/` ±3 MB. Reader EPUB juga lazy (67 KB + paginator foliate 21 KB). Pemecahan vendor chunk di Fase 10.
- **Inset layar Android (edge-to-edge, targetSdk 37) belum diuji di perangkat.**
- Temuan minor dari review Fase 0B (ditunda): `engine-strict` tidak berlaku di pnpm 12; `gradlew` tanpa izin eksekusi; `toLocalDay` bergantung pola `en-CA`; `vercel.json` butuh Root Directory `apps/app`; nama file hook `use-*.ts`; `new Notification()` di Chrome Android; adapter desktop `guard.isSupported()` false.

- **Tes pgTAP katalog** (`15_book_catalog`, `16_catalog_files`) menghitung semua baris katalog, jadi gagal bila DB lokal berisi buku katalog hasil uji manual. Jalankan `pnpm db:reset && pnpm db:test` (menghapus data lokal) atau perbaiki tesnya agar menghitung relatif.
- **Tombol ✕ di Windows menutup aplikasi** (belum "sembunyi ke tray"); pengingat Windows hanya jalan selama aplikasi terbuka/diminimalkan. Datang di Fase 7.
- **Pengingat (Fase 3C):**
  - Toast Windows **tanpa tombol aksi** (check-in lewat linimasa) dan hanya berbunyi selama aplikasi berjalan (termasuk di tray). Pengingat yang terlewat > 10 menit (PC tidur) dibuang. Autostart datang di Fase 7.
  - Channel `sholat` memakai suara notifikasi bawaan; suara adzan belum ada (perlu berkas audio berlisensi jelas).
  - Tombol aksi Android membuka aplikasi sebentar untuk menyimpan check-in (perilaku plugin Capacitor).
  - Di web, notifikasi hanya muncul selama tab terbuka (keterbatasan browser).
## 5. ⚠️ Hal yang Perlu Diperhatikan
- **Aturan Android untuk Lazy Guard (targetSdk 37), dicek di developer.android.com 2026-12-14 (Fase 6):**
  1. **FGS `specialUse`:** butuh `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_SPECIAL_USE` dan `<property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE">` berisi penjelasan yang **direview Google Play**. Tidak ada batas waktu (batas 6 jam hanya `dataSync`/`mediaProcessing`). Sumber: *Foreground service types*, *FGS timeout*.
  2. **Menyalakan FGS dari latar belakang (Android 15+):** izin overlay hanya berlaku jika **jendela overlay sedang terlihat**. Pengecualian lain: transisi dari activity yang terlihat, `BOOT_COMPLETED`, ganti zona waktu/jam/locale, aksi pengguna pada notifikasi, optimasi baterai dimatikan. Maka GuardService hanya dinyalakan saat app di depan, saat boot, dan saat ganti zona/jam. Sumber: *Restrictions on starting a foreground service from the background*, *Behavior changes: Android 15*.
  3. **`BOOT_COMPLETED` (Android 15+):** dilarang untuk tipe `dataSync`, `camera`, `mediaPlayback`, `phoneCall`, `mediaProjection`, `microphone`. `specialUse` tidak termasuk, jadi boleh, tetapi wajib diuji di HP (`adb shell am broadcast -a android.intent.action.BOOT_COMPLETED`). Sumber: *Behavior changes: Android 15*.
  4. **Membuka layar blokir dari latar belakang:** pemegang izin overlay masih dikecualikan (Android 15/16/17). Android 17 meminta mode `ALLOW_IF_VISIBLE` untuk jalur `PendingIntent`/`IntentSender`, jadi BlockActivity dibuka langsung dengan `startActivity`, dengan cadangan jendela overlay. Sumber: *Restrictions on starting activities from the background*, *Behavior changes: Android 17*.
  5. **Predictive back (targetSdk 36+):** `onBackPressed` tidak dipanggil lagi, jadi pakai `OnBackPressedCallback`. Sumber: *Behavior changes: Android 16*.
  6. **UsageStatsManager:** pakai `ACTIVITY_RESUMED`/`ACTIVITY_PAUSED` (`MOVE_TO_*` sudah usang sejak API 29). Hasil `null` saat perangkat terkunci. Izin `PACKAGE_USAGE_STATS` diberikan pengguna lewat `Settings.ACTION_USAGE_ACCESS_SETTINGS`. Event hanya disimpan sistem beberapa hari. Sumber: *UsageStatsManager*, *UsageEvents.Event*.
- **Batas file buku 50 MB** (sama dengan batas Supabase Free, About #63). Aplikasi menolak file lebih besar sebelum diunggah.
- **Admin katalog** dibuat lewat SQL Editor (bukan dari aplikasi): `insert into public.app_admins (user_id) values ('<uuid akun>');` (uuid dari Authentication → Users). Sengaja tanpa policy tulis agar tidak ada yang bisa menjadikan dirinya admin. Akun admin harus punya **password** (bukan hanya magic link) karena perubahan katalog meminta password.
- **Uji reader terhadap Supabase lokal:** `apps/app/.env.localdb.local` (diabaikan git) berisi URL + publishable key Supabase **lokal**. Jalankan `pnpm --dir apps/app exec vite --mode localdb --port 5181` agar `.env.local` (project cloud) tidak terpakai.
- **Docker Desktop** dipasang per-user di `%LOCALAPPDATA%\Programs\DockerDesktop`; harus **dijalankan manual** dan berstatus "Engine running" sebelum `pnpm db:start`/`db:test`/`test:int`. Sempat mati sendiri di tengah sesi (kemungkinan memori).
- **Jangan pernah** mengisi `VITE_SUPABASE_ANON_KEY` dengan service_role/secret key (aplikasi akan menolak). Connection string "Direct" berisi password database — tidak dipakai aplikasi.
- **Node 24.13** sedikit di bawah syarat jsdom 31 (24.15+); tes tetap jalan. Perbarui Node bila sempat.
- **Lint memakai heap 6 GB** (lint bertipe atas skema Zod besar). Mesin 16 GB aman; CI GitHub juga. **Tapi** bila RAM bebas tinggal ±2 GB (banyak aplikasi terbuka), `pnpm lint` satu repo dan worker Vitest bisa crash (`Zone Allocation failed`). Sementara: lint per paket (`node node_modules/eslint/bin/eslint.js packages/core --cache`, dst.) dan `pnpm exec vitest run --maxWorkers=2` di `apps/app`; tutup aplikasi berat lalu ulangi `pnpm verify`.
- **Gradle bisa memakai JRE ekstensi Java VS Code** (tanpa `jlink`) sehingga `compileDebugJavaWithJavac` gagal. Jalankan dengan `./gradlew --no-daemon "-Dorg.gradle.java.home=$JAVA_HOME" …` atau set `org.gradle.java.home` di `~/.gradle/gradle.properties` ke JDK 21.
- **pnpm tidak ada di PATH terminal baru** (terpasang di `%APPDATA%\npm`).
- **`winget` tidak ada di PATH:** App Installer sudah terpasang, tetapi folder `%LOCALAPPDATA%\Microsoft\WindowsApps` belum masuk PATH. Jalankan dengan path lengkap atau tambahkan folder itu ke PATH pengguna.
- **`java` di PATH masih Java 8** (Oracle `java8path`). Setelah JDK 21 terpasang, `JAVA_HOME` harus menunjuk ke JDK 21 supaya Gradle tidak memakai Java 8.
- **Kompilasi Rust butuh RAM lega.** `cargo clean` sudah dijalankan (2026-12-07), jadi build berikutnya mengompilasi ulang semua crate; crate `windows` butuh ±3 GB dan gagal (`STATUS_STACK_BUFFER_OVERRUN`/os error 1450) saat RAM bebas ±2 GB (WSL/Docker memakai ±2,7 GB).
- **Kong Supabase lokal (port 54321) kadang memutus koneksi** (Storage/REST gagal "fetch failed"). Pulihkan dengan `docker restart supabase_kong_lazy-breaker`.
- **Capacitor 9.0.0** dikecualikan dari batas umur rilis pnpm (`minimumReleaseAgeExclude`); hapus setelah cukup umur.
- **TypeScript dikunci 6.0.x** (typescript-eslint belum mendukung TS 7).
- **`legacy/Insbook/` sudah dihapus** (About #60). Kunci Supabase Insbook masih aktif di project Insbook; nonaktifkan atau hapus project itu dari dashboard Supabase bila Insbook tidak dipakai lagi.
- **Hak buku katalog:** file yang kamu unggah ke katalog bisa dibaca semua pengguna. Unggah hanya buku milikmu sendiri, domain publik, atau yang kamu punya izin untuk membagikannya.
- Kebijakan Android, Google Play, merek HP, dan parameter waktu sholat: lihat catatan Fase 0A (tetap berlaku).
- **Rahasia:** jangan pernah commit `.env*`, service role key, API key Claude, keystore.
- **Blueprint 1.1 mengubah desain tabel Fase 4–5** (board, kartu, whiteboard, sesi mendapat `space_id`, RLS berbasis keanggotaan). Perubahan dibuat lewat **migration baru** di awal Fase 4, bukan mengedit migration 000001–000014. Lebih aman bila dikerjakan sebelum ada data board sungguhan di cloud.
- **Navigasi bawah sejak Fase 5D:** Hari Ini · Jadwal · Produktif · Keuangan · Lainnya; Buku ada di Lainnya.
- **Migration Keuangan (`20261214000001_finance.sql`) belum di cloud.** Build web yang memakai cloud akan gagal sinkron tabel `finance_*` sampai migration dikirim (`pnpm exec supabase db push --remote --dry-run` dulu).
- **Keuangan hanya alat catat & anggaran**, bukan saran keuangan; teks penafian ada di layar Keuangan.
- **Tanpa merek pihak lain di UI (About #93):** saat menambah pustaka/fitur, cek menu, dialog, dan teks bawaan pustaka; sembunyikan merek/tautan pihak lain. Saat memperbarui `@excalidraw/excalidraw`, ulangi audit editor (selektor di `editor-chrome.css` bisa berubah).
- **Tracking tim & UU PDP:** layar persetujuan anggota wajib ada sebelum tracking berjalan (11 §6).
- **Migration 5C sudah di cloud** (2026-12-10, About #103). Build lama (sebelum 5C) tetap jalan, tetapi tidak bisa memulai timer ruang tim tanpa kartu.
- **Docker: `postgresql.conf` kontainer DB lokal sempat rusak** (byte null di baris 803, 2026-12-10) sehingga DB gagal start. Dipulihkan dengan menyalin file keluar, membuang byte null, menyalin balik, lalu restart kontainer. Jika terulang, ulangi langkah itu (jangan `db:reset`, data lokal pemilik hilang).
- **Jangan menjalankan `prettier --write src` dari `apps/app`**: ignore root (`apps/app/src/vendor/`) tidak berlaku di sana sehingga file vendor ikut diformat. Jalankan dari root atau sasar folder tertentu.

## 6. Langkah Berikutnya
0. **Fase 5D selesai di lokal** (branch `feat/fase-5d-keuangan`, belum di-push). Pemilik: (a) setujui push/merge; (b) setujui kirim migration ke cloud (dry-run dulu); (c) uji manual `docs/manual-tests/fase-5d-keuangan.md`; (d) konfirmasi client soal Keuangan di v1; (e) bilang lanjut ke fase berikutnya (7 Guard Windows).
0. **Fase 6 sudah di `main`** (bersama 5B & 5C, 2026-12-14). Pemilik: (c) pasang APK `play` di HP dan jalankan `docs/manual-tests/fase-6-guard-android.md` (log: `adb logcat -s LazyGuard:*`); (d) catat konsumsi baterai 24 jam; (e) bilang lanjut ke fase berikutnya.
0. **Fase 5C selesai di lokal** (branch `feat/fase-5c-tracking-tim`, belum di-push). Pemilik: (a) ~~kirim migration ke cloud~~ selesai (About #103); (b) setujui push branch; (c) uji manual `docs/manual-tests/fase-5c-tracking-tim.md`; (d) bilang lanjut ke **Fase 5D (Keuangan)**.
- **Hosting web (Vercel, About #89):** `apps/app/vercel.json` siap. Pemilik: push branch, impor repo di vercel.com (Root Directory `apps/app`, env `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `ENABLE_EXPERIMENTAL_COREPACK=1`), set Production Branch, tambah domain Vercel ke Redirect URLs Supabase.
0. **Fase 5B selesai di lokal** (branch `feat/fase-5b-ruang-tim`, sudah di-push 2026-12-07). Pemilik: (a) ~~kirim migration ruang tim ke cloud~~ selesai (About #99); (b) uji manual `docs/manual-tests/fase-5b-ruang-tim.md` dengan dua akun; (c) ~~push~~ selesai, putuskan PR/merge ke `main`; (d) bilang lanjut ke **Fase 5C (Tracking Tim)**.
0. **Fase 5 selesai di lokal.** Pemilik: (a) uji manual `docs/manual-tests/fase-5-workspace-d.md`; (b) ~~kirim migration whiteboard ke cloud~~ selesai (About #92); (c) push commit bagian E–F; (d) bilang lanjut ke **Fase 5B (Ruang Tim)**.
- **Fase 4:** pemilik push `feat/fase-4-produktif` dan kroscek `docs/manual-tests/fase-4-produktif.md` (lokal atau cloud; migration `spaces` sudah di cloud sejak 2026-12-07). Setelah itu bilang lanjut ke Fase 5 (Workspace).
- **Fase 3:** pemilik kroscek (`docs/manual-tests/fase-3-jadwal.md`), push `feat/fase-3-jadwal`, lalu bilang lanjut ke Fase 4 (Produktif + fondasi ruang, termasuk migration `space_id` dari Blueprint 1.1).
1. **Pemilik mencoba reader EPUB** di Supabase lokal (akun lokal dibuat lewat "Buat akun", konfirmasi email di Mailpit http://127.0.0.1:54324).
2. **Pemilik mencoba katalog admin** di lokal dengan akun di `akun-lokal.md`: admin unggah lewat **Buku → Kelola katalog**, lalu masuk sebagai pembaca: buku langsung tampil, coba **Unduh ke perangkat**.
3. Uji manual checklist §8.8 (item _uji manual_) di HP & Windows setelah build Android/Windows pertama.
4. ~~Kirim skema ke project cloud~~ **selesai 2026-12-06** (16/16 migration, About #67). Migration berikutnya: `pnpm exec supabase db push --remote --dry-run` dulu (**`--remote` wajib**, tanpa itu CLI menyasar lokal), lalu tanpa `--dry-run`.
   Sisa langkah pemilik: daftar akun di aplikasi (mode cloud), jadikan akun itu admin di SQL Editor cloud (§5), lalu di dashboard: Authentication → URL Configuration (Site URL `http://localhost:5173` + Redirect URLs di README).
5. **Build Android pertama:** ~~pasang JDK 21~~ (sudah) → set `ANDROID_HOME` permanen (sementara saya set per perintah ke `%LOCALAPPDATA%\Android\Sdk`) → `pnpm android:sync` → `./gradlew assemblePlayDebug` (flavor `play`/`sideload` sudah ada sejak Fase 6) → APK di `apps/app/android/app/build/outputs/apk/debug/app-debug.apk` → uji di HP (inset layar, daftar/masuk, sync, reader, **pengingat**).
6. Urutan fase setelah itu: 3 Jadwal → 4 Produktif (+ fondasi ruang) → 5 Workspace → **5B Ruang Tim → 5C Tracking Tim → 5D Keuangan** → 6–10.

## 7. Info yang Ditunggu dari Pemilik
- [x] Source code Insbook → `legacy/Insbook/` (sudah dihapus setelah port, About #60)
- [x] Rekomendasi port vs tulis ulang (§8.7) disetujui saat memulai Fase 0B
- [x] **Supabase:** project baru untuk Lazy Breaker (pemilik sudah membuat dan mengisi `.env.local`)
- [x] **Pustaka reader EPUB:** foliate-js disalin dari repo resmi GitHub (dijawab 2026-12-06, About #54)
- [x] **Data Insbook di produksi:** tidak diimpor (dijawab 2026-12-06, About #61)
- [x] **Hak atas PDF katalog Insbook:** tidak relevan lagi karena katalog Insbook tidak diimpor; lihat catatan hak buku katalog di §5
- [x] **Batas unggah:** tetap Supabase Free, batas file buku 50 MB (dijawab 2026-12-06, About #63)
- [x] **Sumber buku:** hanya admin, lewat unggah file ke katalog (dijawab 2026-12-06, About #62)
- [x] **Push:** branch `feat/fase-2-buku` sudah di-push 2026-12-06 (termasuk 3 commit dokumen `main` yang menjadi dasarnya). `main` di GitHub belum berubah; masuk lewat pull request
- [x] **Nama folder legacy:** tidak relevan, folder dihapus (About #60)
- [ ] **Tautan unduhan landing page:** alamat APK Android dan installer Windows (mis. GitHub Releases), diisi di `VITE_DOWNLOAD_ANDROID_URL` / `VITE_DOWNLOAD_WINDOWS_URL`
- [ ] Merek & versi Android HP yang dipakai untuk uji
- [ ] Kota utama untuk verifikasi waktu sholat (mis. Probolinggo)
- [ ] **Keuangan:** konfirmasi client sudah tahu dan setuju fitur Keuangan masuk v1 (Fase 5D). Jika belum, Keuangan bisa digeser ke v1.1 tanpa mengubah fase lain
- [x] **Undangan tim (Fase 5B):** tanpa kirim email; undangan tampil di aplikasi atau tautan dibagikan sendiri (disetujui 2026-12-07, About #94). Penyedia email bisa ditambah nanti
- [ ] **Default tracking tim** sudah ditulis di blueprint: idle 5 menit (diatur Owner), laporan semua anggota hanya untuk Owner/Admin, timer tim wajib terhubung ke kartu. Beri tahu jika ada yang ingin diubah

## 8. Audit Insbook

> Diaudit 2026-12-01 dari `legacy/Insbook/` (23 file sumber, ±1.600 baris komponen). Tidak ada file di `legacy/` yang diubah.

### 8.1 Teknologi
| Bagian | Yang dipakai | Versi (`package.json`) | Cocok dengan stack Lazy Breaker? |
|---|---|---|---|
| Framework | React + TypeScript | react ^19.2.7, typescript ~6.0.2 | ✅ Sama |
| Build | Vite + `@vitejs/plugin-react` | vite ^8.1.1 | ✅ Sama |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`), `clsx`, `tailwind-merge` | tailwindcss ^4.3.3 | ✅ Sama |
| Ikon | lucide-react | ^1.28.0 | ✅ Sama |
| Routing | react-router-dom (BrowserRouter) | ^7.18.2 | ✅ Sama (mode SPA) |
| PDF | **react-pdf** (pembungkus `pdfjs-dist`) | ^10.4.1 | ✅ Bisa dipakai lagi |
| EPUB | — (tidak ada) | — | ➕ Fitur baru |
| Backend | `@supabase/supabase-js` (dipanggil langsung dari komponen) | ^2.111.0 | ⚠️ Lazy Breaker lewat Dexie + sync engine |
| Lain | `pg` | ^8.22.0 | ❌ Tidak dipakai di kode, jangan dibawa |
| Lint | oxlint | ^1.71.0 | ➖ Diganti ESLint (aturan lapisan) |
| Deploy | Vercel (`vercel.json`: semua rute → `/`) | — | ✅ Pola sama |
| Tes | — (tidak ada) | — | ❌ |
| i18n / state / validasi | — (string hardcode campuran Inggris–Indonesia, `useState` saja, tanpa Zod) | — | ❌ |

Kondisi kode: `tsc -b` lolos, oxlint 0 error dan 5 warning (dependensi `useEffect` tidak lengkap ×3, variabel `err` tak terpakai, fast-refresh di `AuthContext`).

### 8.2 Fitur yang terlihat pengguna
| Area | Fitur |
|---|---|
| Auth | Masuk, daftar (nama lengkap), lupa sandi (email reset → `/auth`), ganti sandi dari tautan recovery, tampilkan/sembunyikan sandi, rute terlindungi |
| Perpustakaan | Grid buku dengan **sampul = render halaman 1 PDF**, kartu "Lanjutkan Membaca" (progres terakhir), tab Notes / Highlights / Bookmarks lintas buku (dikelompokkan per buku, lompat ke halaman) |
| Admin | Tab "Add Book" hanya untuk satu email yang di-hardcode: tambah, ubah, hapus buku (judul, penulis, URL PDF) |
| Reader (PDF) | Gulir kontinu semua halaman, zoom, nomor halaman otomatis (IntersectionObserver), lompat ke halaman, layar penuh, toolbar hilang saat idle 3 detik, **Mode Zen** (kunci navigasi), menu mobile |
| Bookmark | Satu bookmark per buku per pengguna, **otomatis maju** ke halaman terjauh yang dibaca |
| Highlight | Pilih teks → 4 warna (`#fde047` kuning, `#86efac` hijau, `#f9a8d4` pink, `#fdba74` oranye) disimpan sebagai kotak-kotak koordinat per halaman; tampilkan/sembunyikan highlight; **label per warna** (mis. kuning = "Penting") |
| Catatan | Catatan per halaman atau **catatan umum** (ringkasan/ulasan seluruh buku), hapus catatan |
| Progres | Halaman terakhir disimpan otomatis (debounce 1 detik) dan dibuka lagi; `?page=` untuk lompat langsung |

### 8.3 Sumber buku
- **Katalog bersama yang dikelola admin.** Tabel `books` (id, title, author, pdfurl) **tidak punya `user_id`**: semua pengguna melihat buku yang sama.
- File PDF berupa **URL eksternal** (`pdfurl`), tidak ada upload dan tidak memakai Supabase Storage.
- Format: **PDF saja**. Tidak ada EPUB, kategori, pencarian, atau pengurutan.

### 8.4 Penyimpanan data
- **Supabase** (Auth email+password + PostgreSQL). Tidak ada data lokal kecuali **label warna highlight di `localStorage`** (tidak tersinkron antar perangkat).
- Tabel yang dipakai kode: `books`, `reading_progress` (unik `user_id, book_id`, `page_number`), `bookmarks`, `notes` (`page_number`, `content`, `is_general`), `highlights` (`page_number`, `text_content`, `rects` JSON, `color`, `label`).
- **Tidak ada file migration/SQL di repo**: skema dan RLS dibuat lewat dashboard Supabase, jadi policy yang sebenarnya belum bisa diaudit dari kode.
- Tidak ada mode offline.

**Pemetaan ke skema Lazy Breaker (02-database):**
| Insbook | Lazy Breaker | Catatan |
|---|---|---|
| `books` (katalog bersama) | **`book_catalog` baru** (dibaca semua pengguna login, ditulis admin) lewat migration baru, sesuai 02 §8 | Jangan dipaksakan ke `books` yang pribadi. Saat pengguna membuka buku katalog, dibuat baris `books` miliknya dengan `source = 'insbook'` + `external_url` |
| `reading_progress.page_number` | `reading_progress.location = "page:N"`, `percent = N ÷ total halaman` | |
| `bookmarks` | `book_annotations` `kind = 'bookmark'`, `location = "page:N"` | Perilaku "maju otomatis" dipertahankan sebagai opsi |
| `highlights` | `book_annotations` `kind = 'highlight'`, `excerpt = text_content`, `color`, `location` = JSON `{page, rects}` | Koordinat sudah dinormalisasi terhadap zoom, jadi bisa dipakai ulang |
| `notes` (halaman) | `book_annotations` `kind = 'note'`, `location = "page:N"` | |
| `notes` (`is_general`) | `book_annotations` `kind = 'note'`, `location = "book"` | Perlu konvensi lokasi khusus "seluruh buku" |
| label warna (`localStorage`) | `user_settings.ui.highlightLabels` | Jadi tersinkron |

Skrip impor (`supabase/scripts/import-insbook.ts`) dibuat di Fase 2 **jika** pemilik memutuskan data lama perlu dipindah (lihat §7).

### 8.5 UI/UX
- **Layak dipertahankan:** warna aksen oranye `#f97316` (sudah sama dengan "Breaker Orange" di blueprint), kartu "Lanjutkan Membaca", panel catatan di samping reader, palet 4 warna highlight + label, toolbar yang hilang saat idle, Mode Zen, halaman auth dua kolom.
- **Diganti/disesuaikan:** font Inter → Plus Jakarta Sans (self-host), `alert()`/`confirm()` → dialog & toast, teks Inggris–Indonesia campur → i18n Bahasa Indonesia, belum ada tema gelap, belum ada keadaan kosong/error sesuai 09-ui-ux §7.

### 8.6 Kualitas (rapuh / bug / tidak perlu dibawa)
| # | Temuan | Dampak |
|---|---|---|
| 1 | **Sampul = render halaman 1 PDF di setiap kartu** | Membuka perpustakaan mengunduh semua PDF. Berat dan lambat; di Lazy Breaker sampul diekstrak sekali lalu disimpan di `book-covers` |
| 2 | **Reader merender semua halaman sekaligus** (tanpa virtualisasi) | PDF ratusan halaman boros memori, terutama di HP |
| 3 | Admin ditentukan dari **email yang di-hardcode** di frontend | Hanya menyembunyikan menu; keamanan bergantung pada RLS yang tidak terlihat di repo |
| 4 | `deleteNote/Highlight/Bookmark` tidak memfilter `user_id`; hapus buku menghapus relasi satu per satu dari klien | Bergantung penuh pada RLS; tidak atomik. Lazy Breaker: FK `on delete cascade` + soft delete |
| 5 | Label highlight hanya di `localStorage` | Tidak tersinkron |
| 6 | Catatan umum disimpan dengan `page_number = 0` | Nilai ajaib, diganti `location = "book"` |
| 7 | Komponen memanggil Supabase langsung, tanpa lapisan data/validasi | Tidak bisa offline, sulit dites |
| 8 | Error ditangkap lalu hanya `console.error` → UI menampilkan daftar kosong | Pengguna tidak tahu ada kegagalan |
| 9 | README masih template Vite, belum ada tes | — |
| 10 | Dependensi `pg` tidak terpakai | — |

### 8.7 Rekomendasi: Port vs Tulis Ulang
| Bagian Insbook | Keputusan | Alasan |
|---|---|---|
| Reader PDF (`react-pdf`, pengaturan worker, zoom, deteksi halaman via IntersectionObserver, layar penuh, idle toolbar, Mode Zen) | **Port + perbaiki** | Teknologi sama dan sudah teruji pemilik. Tambah virtualisasi halaman, ganti panggilan Supabase dengan repository `packages/db` |
| Penangkapan highlight (seleksi teks → rects ternormalisasi) + overlay highlight | **Port** | Logika kecil dan benar; pindahkan perhitungan rects ke fungsi murni yang bisa dites |
| Panel catatan & highlight (`NotesPanel`) | **Port UI, tulis ulang data** | Tata letak bagus; data pindah ke `book_annotations` + label ke `user_settings` |
| Dashboard perpustakaan | **Tulis ulang** (desain kartu sebagai acuan) | Butuh rak, pencarian, upload, sampul dari Storage, EPUB; logika lama terikat katalog admin |
| Admin tambah/ubah buku | **Tulis ulang** sebagai pengelolaan `book_catalog` (peran admin dari database, bukan email hardcode) | Keamanan |
| Auth (`AuthPage`, `AuthContext`, `ProtectedRoute`) | **Tulis ulang** (desain dua kolom sebagai acuan) | Fase 1 memakai `SecureStoragePort`, onboarding, registrasi perangkat, i18n |
| `services/supabase.ts` | **Tidak dibawa** | Diganti Dexie + sync engine + Zod |
| EPUB | **Baru** (`foliate-js` atau `epub.js`, diputuskan di Fase 2) | Insbook tidak punya EPUB |

### 8.8 Checklist Paritas Fitur Insbook (wajib tercentang di Fase 2)
> Status 2026-12-06: semua item **sudah dibuat**. Diuji = tes otomatis (unit, pgTAP, integrasi, **E2E Playwright**) dan/atau uji browser ke Supabase lokal (History entri Fase 2). Item bertanda _(uji manual)_ belum dicoba langsung.
- [x] Masuk, daftar, lupa sandi, ganti sandi dari tautan email (Fase 1)
- [x] Rute terlindungi (belum login → halaman masuk) (Fase 1)
- [x] Perpustakaan: grid buku dengan sampul, judul, penulis
- [x] Kartu "Lanjutkan Membaca" dari progres terakhir
- [x] Tab lintas buku: semua catatan, semua highlight, semua bookmark (dikelompokkan per buku, ketuk → lompat ke halaman)
- [x] Katalog bersama: admin unggah/ubah/hapus buku di "Kelola katalog" dengan password admin; buku langsung tampil di pustaka pembaca (mengganti URL PDF Insbook, About #62/#64/#66). Diuji E2E + uji browser (ubah & hapus)
- [x] Reader PDF gulir kontinu + nomor halaman otomatis + lompat ke halaman
- [x] Zoom masuk/keluar, layar penuh _(uji manual: layar penuh)_
- [x] Toolbar hilang saat idle, Mode Zen (kunci navigasi), menu mobile _(uji manual: Mode Zen)_
- [x] Progres tersimpan otomatis dan dibuka kembali di halaman terakhir; `?page=` untuk lompat langsung (diuji E2E sampai ke server)
- [x] Bookmark satu per buku, bisa dihapus, maju otomatis ke halaman terjauh _(uji manual: hapus)_
- [x] Highlight dari seleksi teks dengan 4 warna, tampil/sembunyi, hapus _(uji manual: seleksi dengan jari di HP, tampil/sembunyi, hapus)_
- [x] Label per warna highlight (sekarang tersinkron) _(uji manual)_
- [x] Catatan per halaman + catatan umum seluruh buku, hapus catatan _(uji manual: catatan umum, hapus)_

## 9. Tool di Komputer Pemilik (dicek ulang 2026-12-01, Fase 0B)
| Tool | Status | Catatan |
|---|---|---|
| Node.js | ✅ v24.13.0 | npm 11.6.2, corepack 0.34.5 |
| pnpm | ✅ 12.25.1 (Fase 0B) | Dipasang `npm i -g pnpm` ke `%APPDATA%\npm`; folder itu **belum ada di PATH** terminal baru (tambahkan ke PATH atau `corepack enable pnpm` sebagai admin) |
| Git | ✅ 2.53.0 | |
| Docker Desktop | ❌ Belum ada | Dibutuhkan Supabase lokal (Fase 1). `winget install Docker.DockerDesktop`, aktifkan WSL 2 |
| Supabase CLI | ❌ Belum ada | Cukup sebagai devDependency proyek (`pnpm add -D supabase`), dipasang di Fase 1 |
| JDK | ✅ Microsoft OpenJDK 21.0.13 (dipasang 2026-12-06) | Di `C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot`, `JAVA_HOME` (pengguna) menunjuk ke sana. `java` di PATH masih Java 8 (Oracle `java8path`); Gradle memakai `JAVA_HOME` |
| Android Studio | ❌ Tidak terdeteksi | SDK ada di `%LOCALAPPDATA%\Android\Sdk` (platform android-37, build-tools 36, platform-tools, emulator, NDK), tetapi aplikasi Android Studio tidak ditemukan. `winget install Google.AndroidStudio` |
| ANDROID_HOME | ⚠️ Belum diset | Set ke `%LOCALAPPDATA%\Android\Sdk` |
| Rust | ✅ rustc/cargo 1.98.1, rustup 1.29.1 | Target `x86_64-pc-windows-msvc` |
| VS Build Tools (C++) | ✅ 2019 & 2022 | Untuk Tauri |
| WebView2 | ✅ 158.0 | Untuk Tauri |
| GitHub CLI (`gh`) | ➖ Opsional | `winget install GitHub.cli` |
