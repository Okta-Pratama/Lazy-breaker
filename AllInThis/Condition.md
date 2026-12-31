# 🚦 Condition — Kondisi Saat Ini

> Selalu ditulis ulang agar mencerminkan **kondisi terkini** (lihat `CLAUDE.md` §3.4).
> **Terakhir diperbarui:** 2027-01-01 (Asisten tahap 1 di laptop; landing dengan jalan setapak dan tampilan asli aplikasi; halaman masuk, Pengaturan, dan rincian bergambar; Produktif dengan gunung, jalan setapak, dan rak kayu; kartu tugas berkotak dengan nama yang mengerjakan; tema biru dan langit dengan warna alam, Pemberitahuan dengan kotak surat, logo baru, Perkembangan dengan kebun fokus, Alarm & Kunci dengan jam beker dan waktu tidur, sakelar menyala biru, Pemberitahuan). Sebelumnya: 2026-12-30 (Daftar dan Papan di Produktif jadi satu; bagian Produktif dan tim terbuka di sidebar saat ditunjuk; landing menyebut semua fitur dan teksnya dirapikan; dapat gambar kamar pagi, gambar perangkat, dan gerakan halus; kertasnya putih tulang; contoh satu hari dan bagian privasi dihapus dari landing). Sebelumnya: 2026-12-29 (landing page bergaya kertas tua dan goresan tangan dengan teks baru). Sebelumnya: 2026-12-29 (papan dan isi tugas ala Trello dengan lampiran dan beberapa checklist; satu rak untuk buku dan papan tulis; bagian tim di sidebar, anggota dan pengaturan satu panel; tiap tim langsung punya satu papan; kertas buku jadi folio bergaris; timer dan papan jadi satu tab, tiap tim punya halaman sendiri). Sebelumnya: 2026-12-26 (uji pemakaian keenam halaman di sidebar selesai, menunggu tinjauan pemilik). Sebelumnya: 2026-12-25 (perubahan papan tidak lagi hilang saat halaman dimuat ulang). Sebelumnya: 2026-12-25 (pena dan gabung bentuk selesai; semua bagian papan lebih lengkap sudah jadi). Sebelumnya: 2026-12-25 (komponen induk selesai). Sebelumnya: 2026-12-25 (prototipe selesai). Sebelumnya: 2026-12-25 (susun otomatis selesai). Sebelumnya: 2026-12-25 (ikon, komponen baru, dan Komponen saya selesai). Sebelumnya: 2026-12-25 (gradasi, bayangan, dan sudut per pojok selesai). Sebelumnya: 2026-12-25 (panel Gaya di papan tulis selesai). Sebelumnya: 2026-12-25 (panel Lapisan di papan tulis selesai). Sebelumnya: 2026-12-25 (kedelapan tahap revisi selesai, menunggu review pemilik). Sebelumnya: 2026-12-25 (revisi tahap 4 sampai 8 disetujui, dikerjakan berurutan dan di-push per tahap). Sebelumnya: 2026-12-25 (revisi tahap 1 sampai 3 selesai). Sebelumnya: 2026-12-25 (tahap 1 selesai; tahap 2: Produktif selesai, Pengaturan belum). Sebelumnya: 2026-12-25 (menu Perkembangan dan Penjaga selesai, menu tinggal 9). Sebelumnya: 2026-12-25 (Produktif, Workspace, dan Ruang Tim jadi satu menu). Sebelumnya: 2026-12-25 (tampilan yang disamakan dipasang di `feat/ux-awam`, revisi lanjut per halaman). Sebelumnya: 2026-12-25 (contoh ketiga: satu huruf, satu bentuk tombol, dan tepi yang sama di semua halaman; menggantikan contoh kedua yang ditolak pemilik). Sebelumnya: 2026-12-25 (contoh diperbaiki sesuai masukan pemilik: judul landing lebih kecil, tombol kapsul, kapsul penanda yang meluncur; rencana kata motivasi menunggu persetujuan). Sebelumnya: 2026-12-24 (contoh landing page baru siap dinilai di branch lokal `usulan/landing`, belum dipasang). Sebelumnya: 2026-12-24 (sudut tegas di semua halaman dan sidebar PC yang melebar saat ditunjuk; branch `feat/ux-awam`, belum di-push, About #164). Sebelumnya: 2026-12-24 (gaya desain "Garis Ukur" disetujui pemilik dan dipasang di bagian bersama, Hari Ini, dan Jadwal; branch `feat/ux-awam`, belum di-push, About #163). Sebelumnya: 2026-12-24 (catatan kekurangan tampilan dan usulan gaya desain). Sebelumnya: 2026-12-24 (audit bagian C, D, E selesai di branch `feat/ux-awam`, belum di-push, About #158). Sebelumnya: 2026-12-23 (logo baru di header dan semua ikon, About #156; audit kesiapan publikasi, `docs/kesiapan-publikasi.md`). Sebelumnya: 2026-12-21 (revisi pemilik 1 & 2: UX pengguna awam dan UI lega bermotif di branch `feat/ux-awam`, About #154–#155). Sebelumnya: 2026-12-22 (**Fase 10: polish tanpa build rilis**; polish pertama di `main` (PR #6), perbaikan temuan di `main` (PR #7), lanjutan di `main` (PR #8), perbaikan CI di `main` (PR #9), pembersih file yatim di `main` (PR #10), Realtime pribadi di branch `feat/personal-realtime`; build rilis ditunda sampai pemilik menyatakan aplikasi final, About #138). Riwayat lengkap tiap fase ada di `History.md`; rincian progres fase lama dipadatkan menjadi tabel di §1.

## 1. Fase Aktif
**Fase 10 (Polish & Rilis), bagian polish.** Polish pertama sudah di `main` (PR #6); perbaikan temuan sudah di `main` (PR #7); lanjutan sudah di `main` (PR #8); perbaikan CI di `main` (PR #9); pembersih file yatim di `main` (PR #10); Realtime Ruang Pribadi di branch lokal `feat/personal-realtime` (**belum di-push**). Pemilik masih punya banyak ide dan revisi, jadi **build rilis (APK/AAB, installer, keystore, versi 1.0.0, tag) ditunda** (About #138).

**Checklist polish:**
- [x] Bug progres Buku hilang saat keluar reader lalu muat ulang → jurnal `localStorage` (About #140), E2E CSP 7/7
- [x] Performa bundle: rute sudah lazy; vendor chunk dicoba dan dibatalkan (About #139)
- [x] Aksesibilitas: kontras AA, cincin fokus global, pemindaian 14 halaman bersih (About #141)
- [x] Tes `team-cards` flaky diperbaiki (penyebab sebenarnya: panel ditutup navigasi tertunda)
- [x] Temuan review Fase 1 & 2 yang tertunda: sync 23503/PGRST205, batas waktu fetch, Keluar, sync pertama, format angka (About #142–#144)
- [x] File katalog terhapus tidak terbaca, nama perangkat ikut bahasa, `engineStrict` (About #148–#149)
- [x] Sisa temuan yang tidak butuh perangkat: Buku (mulai dibaca, label, highlight, sampul), coach_reports, toLocalDay, notifikasi Chrome Android, jam hapus katalog (About #145–#147)
- [x] Revisi pemilik 1: UX untuk pengguna awam (About #154), branch `feat/ux-awam`
- [x] Revisi pemilik 2: UI lega, kartu bermotif, palet charcoal + sand + biru langit, landing di web (About #155), branch `feat/ux-awam`
- [x] Audit bagian C, D, E (About #158); sisanya menunggu pemilik, lihat §7
- [x] Catatan kekurangan tampilan (85 butir) dan gaya desain "Garis Ukur", disetujui pemilik (About #163)
- [x] Gaya dipasang di bagian bersama (menu, tab, tombol, jendela formulir), Hari Ini, dan Jadwal
- [x] Sudut tegas di semua halaman dan sidebar PC yang melebar saat ditunjuk (About #164)
- [x] Tampilan yang konsisten di semua halaman: huruf, sudut, tombol, tepi (About #165)
- [x] Produktif, Workspace, dan Ruang Tim jadi satu menu bertab (About #166)
- [x] Statistik + AI Coach jadi "Perkembangan" (About #168)
- [x] Lazy Guard + Wake Up jadi satu halaman (sekarang "Alarm & Kunci"), dengan alarm darurat dan HP senyap otomatis (About #169); uji di HP: `docs/manual-tests/penjaga.md`
- [x] **Timer + papan di satu tab, tim di halaman sendiri** (About #243, #244), menunggu tinjauan pemilik. Tes unit dan E2E (21/21) lulus 2026-12-29; belum dicoba di HP fisik
- [x] **Satu papan otomatis per tim** (About #246), tanpa migration
- [x] **Daftar dan Papan jadi satu, bagian Produktif dan tim terbuka saat ditunjuk, Pengaturan menetap di bawah sidebar** (About #257, #258, #259), tanpa migration, menunggu tinjauan pemilik; belum dicoba di HP fisik
- [x] **Pengaturan disusun ulang**: sembilan bagian, daftar menetap di kiri di PC, satu layar di HP, kalimat lebih jelas (About #260), tanpa migration, menunggu tinjauan pemilik; belum dicoba di HP fisik
- [x] **Satu rak buku + papan tulis, bagian tim di sidebar, panel anggota + pengaturan, saringan orang berfoto** (About #247, #248), menunggu tinjauan pemilik; belum dicoba di HP fisik
- [x] **Papan dan isi tugas ala Trello, lampiran, beberapa checklist, timer di halaman tim** (About #249, #250), menunggu tinjauan pemilik; belum dicoba di HP fisik. Migration `20261229000001` sudah di cloud (2026-12-31)
- [x] **Keuangan tim: uang masuk dan keluar per project** (About #251), menunggu tinjauan pemilik; belum dicoba di HP fisik. Uji manual: `docs/manual-tests/keuangan-tim.md`. Migration `20261229000002` sudah di cloud (2026-12-31)
- [x] **Buku catatan jadi folio bergaris** 37 baris (About #245), menunggu tinjauan pemilik; membesar saat menulis dan cetak folio belum dicoba di HP fisik
- [x] Ide pemilik 2026-12-25: **anggaran tim** (About #251). Uang pribadi yang disisihkan dicatat di tim sebagai setoran; keuangan pribadi tetap tertutup
- [x] Revisi sembilan poin (Cari, Produktif + buku sendiri + rapat tim, senyap ikut jadwal, Hari Ini & Pengaturan, Keuangan tidak tetap, profil, nama Penjaga, rumus, halaman buku tetap): delapan tahap di `docs/superpowers/plans/2026-12-25-revisi-lima-poin.md` (About #170–#174). **Semua tahap selesai** (About #172–#174, #178–#183), menunggu review pemilik. Buku sendiri belum diuji di HP fisik: `docs/manual-tests/buku-sendiri.md`. Hasilnya: menu tinggal 6, tab Jadwal · Fokus · Tugas · Buku · Tim, Pengaturan yang dikelompokkan, rumus di papan tulis
- [x] **Papan tulis untuk merancang, bagian A sampai C** (About #176, #177): papan baru cepat tersimpan, bingkai papan jadi sampul kartu, panel Rancang, papan tim bisa dibuka dan disunting anggota. Belum diuji di HP fisik: `docs/manual-tests/papan-rancangan.md`
- [x] **Panel Lapisan di papan tulis** (About #186), bagian D dari rencana `docs/superpowers/plans/2026-12-25-papan-lebih-lengkap.md`. Belum diuji di HP fisik: `docs/manual-tests/papan-rancangan.md`
- [x] **Panel Gaya di papan tulis** (About #190), bagian E. Belum diuji di HP fisik: `docs/manual-tests/papan-rancangan.md`
- [x] **Gradasi, bayangan, sudut per pojok, dan latar bingkai** (About #191), bagian G. Belum diuji di HP fisik
- [x] **Ikon, komponen tambahan, dan Komponen saya** (About #192), bagian F. Butuh migration `20261225000007_design_components.sql`
- [x] **Susun otomatis** (About #193), bagian H. Satu jarak tepi untuk semua sisi; isi yang melebar otomatis belum ada
- [x] **Prototipe** (About #194), bagian I. Gulir di dalam halaman, dialog di atas halaman, dan tautan untuk dibagikan belum ada
- [x] **Komponen induk** (About #195), bagian J. Varian dan induk lintas papan belum ada
- [x] **Pena dan gabung bentuk** (About #196), bagian K. Rencana papan lebih lengkap (bagian D sampai K) selesai; menunggu tinjauan pemilik. Yang belum ada dibanding Figma dicatat di akhir tiap bagian rencananya
- [x] **Landing page** bergaya kertas tua dan tulisan tangan (About #252 sampai #256), lalu disusun ulang jadi satu jalan setapak dengan gambar berwarna dan tampilan asli aplikasi (About #277). **Menunggu tinjauan pemilik.** Kelancaran gerakannya belum dicoba di HP fisik. Tangkapan layarnya dibuat ulang bila Hari Ini, Tugas, atau Keuangan berubah: `LANDING_SHOT=1 pnpm exec playwright test landing-shot` di `apps/app`
- [ ] Revisi per halaman bersama pemilik, satu per satu. Sudah: sidebar (#259), Pengaturan (#260), Hari Ini dengan desain Langit (#262, tombol Catat waktu #263, **menunggu tinjauan pemilik**; bila cocok, warna dan lingkaran yang sama bisa dipakai di halaman lain)
- [x] **Alarm & Kunci dengan jam beker** (About #265): waktu tidur sampai alarm, lama tiap aplikasi dipakai, halaman Tambah alarm baru, sakelar biru di semua halaman. **Menunggu tinjauan pemilik.** Pemilih jam dan tampilannya di HP fisik belum dicoba. Halaman berikutnya: gambar sendiri per halaman, digambar dulu
- [x] **Keuangan dengan toples, tanpa kartu** (About #266): angka utama, rak toples, Riwayat, Target. **Menunggu tinjauan pemilik.**
- [x] **Hari Ini, Alarm & Kunci, dan Pemberitahuan tanpa kartu putih** (About #267). **Menunggu tinjauan pemilik.** Halaman berikutnya juga dirancang minim kartu
- [x] **Perkembangan dengan kebun fokus** (About #268): satu tanaman per hari, berbunga bila target tercapai. **Menunggu tinjauan pemilik.**
- [x] **Produktif dengan gunung, jalan setapak, dan rak kayu** (About #273) serta **kartu tugas berkotak dengan nama yang mengerjakan** (About #274). **Menunggu tinjauan pemilik.** Menggeser tugas dengan jari di HP fisik belum dicoba lagi sesudah kolomnya bersusun
- [x] **Masuk, Pengaturan, profil, dan semua halaman rincian dengan gambar sendiri** (About #275) dan **isian berupa baris** (About #276). **Menunggu tinjauan pemilik.** Belum dicoba di HP fisik: pemilih tanggal dan jam di baris, tombol angka, dan jam alarm di kepala halaman. Halaman utama tiap menu tidak ikut diubah
- [x] **Tema biru dan langit, gambar berwarna alam** (About #271, #272). **Menunggu tinjauan pemilik.** Warna baru layar kunci dan alarm di Android belum dilihat di HP. Template email di project cloud perlu ditempel ulang bila mau ikut biru
- [x] **Pemberitahuan dengan kotak surat, notifikasi HP bergambar dan bertombol** (About #269) serta **logo putih di lingkaran biru** (About #270). **Menunggu tinjauan pemilik.** Tombol notifikasi belum dicoba di HP fisik (langkahnya di `docs/manual-tests/pemberitahuan.md`)
- [x] **Pemberitahuan** (About #264): daftar dengan jenis tertulis, lonceng di sidebar dan Hari Ini, tulisan notifikasi HP diawali jenisnya. **Menunggu tinjauan pemilik.** Hanya mencatat sejak versi ini dibuka, tanda dibaca per perangkat, dan notifikasi di HP fisik belum dicoba
- [ ] Tagihan di jadwal (permintaan pemilik 2026-12-30): tagihan bertanggal bayar tampil di alur hari dan kalender, sekali ketuk tercatat sebagai uang keluar. Sekarang yang ada baru satu tanggal per pos (`finance_pockets.due_day`) dengan pengingat H-1 dan hari-H. Bentuknya **menunggu keputusan pemilik**
- [x] **Uji pemakaian per halaman sidebar** (permintaan pemilik 2026-12-25, catatannya di `docs/uji-pemakaian.md`): [x] Hari Ini (About #199 sampai #203) · [x] Produktif (About #204 sampai #211) · [x] Keuangan (About #212 sampai #217) · [x] Alarm & Kunci (About #218 sampai #225) · [x] Perkembangan (About #226 sampai #233) · [x] Pengaturan dan Profil (About #234 sampai #241). **Menunggu tinjauan pemilik**
- [ ] Kata motivasi harian di Hari Ini: rencananya di `docs/superpowers/plans/2026-12-25-kata-motivasi.md`, **menunggu persetujuan pemilik**
- [x] **Asisten tahap 1: struk dan uang** (About #279, `docs/blueprint/13-asisten.md`), sudah di `main` dan online (2027-01-01, About #280). Lewat AriaRouter (About #281, #282): `DEEPSEEK_BASE_URL` sudah dipasang dan fungsinya dipasang ulang. AI sudah menjawab online (3 pesan, $0,000321, 2027-01-01); foto struk asli dan HP fisik belum dicoba. ⚠️ Aturan privasi AriaRouter belum dibaca: `docs/manual-tests/asisten.md`
- [x] **Kelola Pengguna untuk admin** (About #283) sudah di `main` dan migration-nya di cloud (2027-01-01). **Menunggu tinjauan pemilik.** Uji: `docs/manual-tests/kelola-pengguna.md`
- [x] **Asisten tahap A: tugas, jadwal, dan alarm**, jatah perorangan, kontak donasi, dan Gemini lebih dulu (About #286, #287, #288) selesai di laptop, branch `feat/asisten-tahap-a`. **Belum online:** migration `20270102000001`, fungsi `assistant`, push, dan merge menunggu persetujuan. Terbuka untuk admin saja sampai 20 kalimat di `docs/manual-tests/asisten.md` lolos
- [ ] ⚠️ **Gemini:** kuncinya dipasang pemilik. Tingkat gratisnya boleh dibaca petugas Google dan tidak untuk aplikasi yang mungkin dipakai orang di bawah 18 tahun
- [ ] **Asisten tahap B sampai D** (About #284, #285): `docs/superpowers/plans/2027-01-01-asisten-semua-fitur.md`, setelah tahap A lolos dan pemilik setuju
- [x] Gaya di Pengaturan: ikut uji pemakaian per halaman di atas
- [x] Yang menyesatkan atau rusak di `docs/kekurangan-tampilan.md`: semuanya selesai, terakhir T10
- [x] Revisi pemilik 3: catatan seperti buku → buku sendiri di tab Buku (About #182, #183)
- [x] Revisi pemilik 4: fitur saling terhubung → tahap 6 sampai 8 rencana sembilan poin (buku ke jadwal, rapat ke jadwal dan alarm, tenggat tim di kalender)
- [ ] Build rilis ketiga platform + README final dengan screenshot (ditunda)

Semua migration sudah di cloud (2027-01-01). Fungsi `coach-weekly` dan `storage-cleanup` **belum** (deploy ditunda pemilik, §4).

**Sejak 2026-12-18 pengembangan pindah dari laptop Windows ke MacBook** (Apple Silicon, macOS 26.6, RAM 16 GB). Tool yang sudah/belum ada di Mac: §9.

| Fase | Status | Uji manual pemilik (`docs/manual-tests/`) |
|---|---|---|
| 0A Audit Insbook | ✅ Selesai | — |
| 0B Fondasi | ✅ Selesai | Android & Windows shell |
| 1 Supabase, Auth, Sync | ✅ Selesai, skema di cloud | — |
| 2 Buku | ✅ Selesai, skema di cloud | checklist paritas §8.8 (item _uji manual_) |
| 3 Jadwal | ✅ Selesai | `fase-3-jadwal.md` (HP & Windows) |
| Perapian UI/UX | ✅ Selesai | `perapian-ui.md` |
| 4 Produktif + fondasi ruang | ✅ Selesai, skema di cloud | `fase-4-produktif.md` |
| 5 Workspace | ✅ Selesai, skema di cloud | `fase-5-workspace-d.md` |
| 5B Ruang Tim | ✅ Selesai, skema di cloud | `fase-5b-ruang-tim.md` (dua akun) |
| 5C Tracking Tim | ✅ Selesai, skema di cloud | `fase-5c-tracking-tim.md` (dua akun) |
| 5D Keuangan | ✅ Selesai, skema di cloud | `fase-5d-keuangan.md` (offline → online) |
| 6 Guard Android | ✅ Selesai | `fase-6-guard-android.md` (HP fisik + baterai 24 jam) |
| 7 Guard Windows | ✅ Selesai (PR #3), CI Windows hijau | `fase-7-guard-windows.md` (laptop Windows) |
| 8 Wake Up | ✅ Selesai (PR #4) | `fase-8-wake-up.md` (HP fisik: Doze, terkunci, kamera, gelap) |
| 9 AI Coach | ✅ Selesai (PR #5); migration sudah di cloud, fungsinya **belum** | `fase-9-ai-coach.md` (cloud + kunci Claude) |
| 10 Polish & Rilis | 🚧 Polish (branch lokal); rilis ditunda | — |

Belum ada satu pun uji manual di atas yang dilaporkan selesai oleh pemilik.

## 2. Yang Sudah Berjalan
- **Database:** 35 migration, semuanya sudah diterapkan ke project cloud `Lazy-breaker` (terakhir `20261229000002_space_money.sql`, 2026-12-31). RLS di semua tabel, bucket Storage privat, trigger data awal saat mendaftar. Ringkasan skema: `Tech.md` §3.
- **Tes database:** `supabase/tests/` (pgTAP, 22 file, 252 tes, terakhir lulus 2026-12-14 di Windows). CI `db.yml` menjalankan migration + pgTAP + cek tipe + E2E.
- **Aplikasi (web, Android, Windows dari satu kode React):** auth + onboarding + sync offline-first; Buku (pustaka = katalog admin, reader PDF & EPUB); Jadwal (sholat, bentrok, persiapan, pengingat Android/Windows/web); Produktif (catatan waktu, tugas & papan, timer, pengingat istirahat, statistik & skor); Workspace (Excalidraw, `.blb` di Storage, gabung per elemen, ekspor/impor); Ruang Tim (undangan, peran, komentar, riwayat, notifikasi); Tracking Tim (status langsung Realtime, idle web, laporan + CSV); Keuangan (pos & pembagian gaji, pengeluaran, jatah harian, penutupan periode, target, laporan); Lazy Guard Android (kuota adaptif, layar blokir, Lazy Lock, darurat, statistik); landing page `/welcome`.
- **Setelah semua tahap (2026-12-25):** lint dan typecheck bersih; core 820, platform 56, db 101, ui 55, app 430; pgTAP 375 (32 file); E2E 12/12, offline 1/1, buku dan papan tulis di bawah CSP Tauri 2/2; build Android berhasil. Belum ada yang diuji di HP fisik.
- **Setelah tahap 3 (2026-12-25):** lint dan typecheck bersih; core 734, platform 56, db 89, ui 55, app 401; E2E 9/9, offline 1/1, Workspace di bawah CSP Tauri 1/1; build Android berhasil. Rumus dilihat di 320, 375, dan 1366 px, terang dan gelap; belum di HP fisik (`docs/manual-tests/rumus.md`).
- **Setelah tahap 2 (2026-12-25):** lint, format, dan typecheck bersih; core 718, platform 56, db 89, ui 55, app 399; E2E 9/9 dan offline 1/1 terhadap Supabase lokal; `pnpm android:sync` + `./gradlew testPlayDebugUnitTest assemblePlayDebug` berhasil.
- **Di Mac (2026-12-18/19):** `pnpm verify` hijau (core 613, platform 39, db 78, ui 24, app 241, build web); `cargo test` 7/7 + `cargo clippy -D warnings` bersih di `src-tauri` (bagian yang bisa dikompilasi di macOS); Android `pnpm android:sync` + `./gradlew testPlayDebugUnitTest assemblePlayDebug` berhasil (JUnit 12/12, APK `app-play-debug.apk` 13 MB). `apps/app/.env.local` berisi URL cloud + publishable key (diuji: Auth 200, RLS menolak baca tanpa login). Supabase CLI login + `link` ke `Lazy-breaker`, `migration list` 21/21 cocok. **Supabase lokal (2026-12-20):** `pnpm db:start` jalan (21 migration + seed), `pnpm db:test` **252/252** (22 file), `pnpm test:int` 7/7, `pnpm test:e2e` **7/7** (setelah browser Playwright diunduh dan tes Workspace diperbaiki agar memakai `ControlOrMeta+a`); `apps/app/.env.localdb.local` sudah dibuat. **Semua verifikasi CLAUDE.md §6 sudah hijau di Mac.**
- **Fase 9 (2026-12-21, branch `feat/fase-9-ai-coach`):** `pnpm verify` hijau; pgTAP 261/261 (23 file). `supabase functions serve` lokal + server Claude palsu (`ANTHROPIC_BASE_URL`): 403 sebelum opt-in, 201 → 409, 401 JWT palsu/rahasia cron salah, cron 200, clamp tersimpan, balasan rusak → template; request ke Claude berisi `json_schema` + effort `low` dan tanpa catatan pengguna. Layar `/coach` dicek di browser (desktop & HP) terhadap Supabase lokal, tanpa error konsol.
- **Fase 7 (2026-12-20, branch `feat/fase-7-guard-windows`):** `pnpm verify` hijau (core 613, platform 51, db 78, ui 24, app 253, build web); `cargo test` **58/58**; `cargo clippy --all-targets -D warnings` bersih untuk macOS **dan** target Windows (`--target x86_64-pc-windows-msvc`, cek kompilasi saja). `pnpm test:e2e:csp` 6/7 (satu-satunya yang gagal = race lama Buku, §4, gagal juga tanpa CSP).

## 3. Yang Belum Ada
- APK Android sudah pernah terbangun (di Windows) tetapi **belum pernah dipasang di HP fisik**.
- Job CI & E2E baru terpicu oleh pull request/push ke `main`; status CI GitHub setelah merge 2026-12-14 belum dicek.
- Project cloud: **belum ada akun dan admin katalog**, pengaturan Auth (Site URL & Redirect URLs) belum dipastikan (§6).
- Hosting web **sudah tayang** di https://lazy-breaker.vercel.app (dicek 2026-12-29, isinya sudah memuat Produktif gabungan dan papan rancangan dari `main` PR 17; perbaikan Pengaturan masih di `feat/ux-awam`). Belum ada header keamanan, metadata pratinjau, dan domain sendiri.
- Login Google (opsional) belum. Wake Up belum pernah berbunyi di HP fisik.
- Deep link `com.oktapratama.lazybreaker://auth-callback` (konfirmasi/reset email di Android & Windows) belum dipasang; di web sudah jalan.
- Idle Android (layar mati) untuk Tracking Tim belum dibuat; `IdlePort` Android masih adapter web.
- Guard Windows belum pernah dijalankan di Windows sungguhan; installer belum ditandatangani (Fase 10).
- Pengaturan baca (huruf, spasi, tema) hanya untuk EPUB; PDF hanya zoom.

## 4. Bug & Keterbatasan yang Diketahui
- Data lokal yang ditulis tepat saat halaman pertama kali membaca kadang tidak langsung tampil sampai ada perubahan berikutnya. Baru terlihat di tes ganti akun (sekitar 1 dari 5), belum pernah di aplikasi; sebabnya belum dipastikan.
- **Papan tulis:** perubahan yang belum sempat tersimpan kini dicatat saat halaman mati (About #197). Yang masih bisa hilang: bila aplikasinya mati mendadak tanpa pemberitahuan (baterai habis, macet) dalam 1,5 detik terakhir (paling lama 5 detik bila menggambar tanpa jeda), dan isi gambar baru yang lebih besar dari sekitar 4 MB. Baru diuji di Chromium; HP fisik, Windows, Firefox, dan Safari belum.
- **Pengingat istirahat (2026-12-26, About #207):** di web hanya berbunyi selama tabnya terbuka; di Android dan Windows lewat sistem. Dengan layar HP terkunci belum diuji (`docs/manual-tests/fase-4-produktif.md`).
- **Tes yang mengukur waktu** (`combine.test.ts`, form alarm) bisa gagal bila komputer sedang sibuk, misalnya saat tes browser berjalan bersamaan. Ulangi `pnpm test` sendirian sebelum mencari sebabnya di kode.
- **Pena di HP:** kanvas belum bisa dicubit selama menggambar (06 §4.11)
- **Tab Buku:** judul papan tulis yang panjang dipotong setelah dua baris.
- **Pengaturan (2026-12-26, About #234–#241):**
  - Dicoba di Chromium: 320 sampai 1920 px, terang dan gelap, huruf 200%, dua bahasa, HP Android tiruan, dan dengan akun sungguhan di server lokal sampai perangkat kedua. **HP fisik belum**: layar izin yang sebenarnya, bunyi pengingat sholat sesudah pilihannya diganti, dan alarm sesudah HP pindah zona (`docs/manual-tests/pengaturan.md`).
  - Email ganti kata sandi dan ganti email baru dicoba di kotak surat lokal. Di situs aslinya butuh SMTP.
  - Akun belum bisa dihapus sendiri (A2), menunggu persetujuan pemilik.
  - Tombol "Kirim email" di Bantuan baru tampil setelah `VITE_SUPPORT_EMAIL` diisi.
  - `sleep.targetMinutes` masih tersimpan tetapi tidak dipakai dan tidak ditampilkan.
- **Alarm & Kunci (2026-12-25, About #169; tampilannya 2026-12-31, About #265):**
  - Dicoba di Chromium dengan HP tiruan: 18 alur, 320 sampai 1920 px, terang dan gelap, huruf 200%, dua bahasa, dan keyboard saja. **HP fisik belum**: bunyi, getar, kamera, layar kunci sungguhan, dan suara di "Dengarkan".
  - Android 13 ke atas bisa mengunci sakelar izin untuk APK yang dipasang di luar Play Store ("setelan terbatas"). Petunjuknya belum ada di aplikasi; dicatat untuk diuji di `docs/manual-tests/penjaga.md`.
  - Menahan tombol Darurat 3 detik belum terbukti di emulator maupun HP fisik (`docs/manual-tests/penjaga.md`). Senyap, getar, dan alarm yang dimatikan sementara sudah terbukti di emulator Android 17.
  - Migration `20261225000001_wake_emergency.sql` sudah di cloud (2026-12-29), jadi catatan alarm darurat sekarang diterima server.
  - Jam senyap dikirim ke HP untuk 7 hari ke depan; kalau aplikasi tidak dibuka lebih lama dari itu, senyap otomatis berhenti sampai dibuka lagi.
  - Layar alarm dan layar blokir Android masih memakai warna oranye lama.
- **Gaya Garis Ukur (2026-12-24, About #163–#164):**
  - Lengkap di keenam halaman di sidebar dan Profil. Pendaftaran, halaman masuk, dan halaman depan baru memakai bagian bersamanya. Status per butir ada di `docs/kekurangan-tampilan.md`.
  - Dilihat di Chromium: HP 320 dan 375 px, PC 1024 dan 1366 px, terang dan gelap, huruf 130%. **HP fisik, Safari, Firefox, dan Windows belum.** Huruf 200% sudah diperiksa di semua halaman itu.
  - Sidebar yang melebar bergantung pada mouse atau trackpad (`hover: hover`). Laptop layar sentuh ikut bentuk mouse; belum dicoba di perangkat aslinya.
- **Audit C/D/E (2026-12-24):**
  - Web bisa dibuka tanpa internet (About #159) setelah dibuka sekali saat online. Baru diuji di Chromium; **HP fisik dan Safari belum**. Baru berlaku di website setelah branch ini di-merge.
  - Setelah rilis web baru, pengguna melihat versi lama sampai menekan "Muat ulang" atau menutup semua tab.
  - Pengingat web hanya berbunyi selama tab terbuka.
  - Template email Indonesia baru berlaku di Supabase lokal; di cloud harus ditempel manual (§7).
  - Urungkan hanya muncul beberapa detik; tidak ada tempat sampah.
- **Saran mingguan (AI Coach, Fase 9):**
  - Belum pernah memanggil Claude sungguhan; fungsi `coach-weekly` **belum di cloud**, jadi tombol "Buat sekarang" di mode cloud saat ini gagal dengan penjelasan di layarnya.
  - Aturan minggu yang baru (Senin sampai Rabu membaca minggu sebelumnya, About #230) ada di bundle yang sama, jadi ikut berlaku saat fungsinya dikirim.
  - Bundle `supabase/functions/_shared/coach-core.js` harus dibuat ulang (`pnpm coach:bundle`) setiap kali `packages/core` berubah; tes `coach-bundle` mengingatkan.
  - Laporan cron hanya dibuat paling cepat pada menit ke-5 setelah jam pilihan; maksimal 25 laporan per putaran (sisanya jam berikutnya).
  - Laporan baru tampil setelah sinkron (tombol memicu `syncNow`; laporan cron muncul saat aplikasi sinkron berikutnya). Notifikasi "Saran mingguanmu siap" muncul setelah laporan tersinkron saat aplikasi terbuka, bukan saat aplikasi mati.
  - Deno tidak terpasang di Mac; `index.ts` fungsi tidak ikut typecheck/lint (dites lewat `supabase functions serve`).
- **Lazy Guard (Fase 6):**
  - Belum diuji di HP fisik: izin sistem, layar blokir di atas aplikasi lain, reboot, Doze, OEM agresif, dan baterai hanya bisa dibuktikan di HP (`docs/manual-tests/fase-6-guard-android.md`). Tampilannya juga belum dilihat di browser (diuji lewat tes komponen).
  - Penalti pelanggaran tidur kemarin selalu 0 sampai ada data tidur aktual (Wake Up, Fase 8).
  - Di web halaman Guard hanya menampilkan kuota & statistik.
- **Lazy Guard Windows (Fase 7):**
  - Belum diuji di Windows: layar blokir di atas game, tray, autostart, kunci layar, idle sistem (`docs/manual-tests/fase-7-guard-windows.md`).
  - Game yang berjalan sebagai Administrator tidak bisa diminimalkan/ditutup; layar blokir tetap menutupinya. Game layar penuh eksklusif bisa menutupi layar blokir sampai Alt+Tab.
  - SmartScreen/antivirus bisa memperingatkan installer (belum ditandatangani, Fase 10).
  - Pemakaian Windows dihitung tiap 1 detik dari jendela depan; jendela kecil di monitor kedua tidak dihitung bila tidak di depan.
  - Paket Play: penjelasan `specialUse` di manifest akan direview Google; bila ditolak, varian `sideload` tetap bisa dipasang langsung.
- **Tes yang kadang gagal saat mesin sibuk:** `auth.test.tsx` (tombol Keluar, dan "sudah masuk tetapi belum onboarding") pernah gagal sekali di Windows, lulus saat diulang. Sejak 2026-12-24 semua tes aplikasi menunggu sampai 4 detik (`apps/app/src/test/setup.ts`), karena 5 tes lain gagal di batas bawaan 1 detik saat komputer sibuk. Bila muncul lagi, ukur dulu waktunya sebelum menaikkan batas (cara di History, Fase 6).
- **Buku (Fase 2):**
  - File di Storage tidak langsung terhapus saat buku dihapus (soft delete); pembersih mingguan `storage-cleanup` menghapusnya 30 hari kemudian **setelah dideploy dan mode uji coba dimatikan** (About #151, `docs/manual-tests/pembersih-file-yatim.md`).
  - Buku katalog tidak bisa diganti filenya; hapus lalu unggah ulang.
  - Pustaka hanya diselaraskan dengan katalog saat **online**.
  - Buku yang dihapus admin ikut hilang dari pustaka pembaca (progres & catatan tetap di database).
  - Konfirmasi password admin disimpan di memori; muat ulang halaman = diminta lagi.
  - Sampul memakai URL bertanda tangan 1 jam; offline sampul diganti warna + judul.
  - Highlight hanya dalam satu halaman. PDF hasil scan (tanpa teks) tidak bisa dicari atau di-highlight.
  - Sesi Membaca berakhir jika tab/aplikasi tersembunyi lebih dari 60 detik (07 §4).
  - Reader belum diuji di WebView Android/Windows sungguhan.
  - **EPUB:** CSP tingkat aplikasi ada di Windows (Fase 7) tetapi belum di web/Android (konten buku dijaga 3 lapis, About #55); di mode gulir, gulir pertama setelah foliate menata ulang bab tidak memperbarui posisi (upstream); panel pengaturan menyusul ±1 detik bila diklik cepat; buku tata letak tetap hanya bisa ganti tema.
  - **Sisa review akhir Fase 2 (minor, ditunda):** file katalog yatim jika baris ditolak RLS (dibersihkan `storage-cleanup` setelah deploy); setiap konfirmasi password admin membuat sesi login baru. Sudah diperbaiki 2026-12-22: mulai dibaca, label & highlight ganda, sampul kedaluwarsa, jam hapus katalog, file katalog terhapus tidak terbaca (About #146–#148).
- **Temuan minor review akhir Fase 1 (sisa, ditunda):** halaman daftar membocorkan email terdaftar (keputusan pemilik); schema `tests` memberi akses ke anon (**jangan** jalankan `supabase test db --linked`). Sudah diperbaiki 2026-12-22: Keluar menggantung (batas waktu fetch), onboarding tanpa profil, layar kosong saat sync pertama, 23503, PGRST205, peringatan Keluar & antrean gagal, placeholder email (About #142–#144).
- **Realtime:** ruang tim (Presence + bel) dan Ruang Pribadi (bel, About #153) sudah ada di kode, tetapi migration untuk Realtime pribadi baru dikirim ke cloud 2026-12-29. Belum pernah diuji terhadap Realtime **cloud** (status langsung tim maupun pribadi). Tidak berlangganan saat offline; perangkat yang membuka aplikasi memakai 1 koneksi Realtime (kuota gratis 200 bersamaan).
- **Idle:** di web hanya dari input di jendela aplikasi; di Windows dari seluruh sistem (Fase 7, belum diuji di Windows).
- Keluar saat offline menghapus perubahan yang belum terkirim (ada konfirmasi yang menyebut jumlahnya).
- Profil gagal tersinkron saat pertama masuk di perangkat baru (offline) → "Butuh internet sekali untuk memulai".
- **Pengingat:** web hanya selama tab terbuka; toast Windows tanpa tombol aksi dan hanya saat aplikasi berjalan (pengingat terlewat > 10 menit dibuang); channel `sholat` memakai suara bawaan (adzan belum ada); tombol aksi Android membuka aplikasi sebentar.
- **Windows:** CSP Tauri sudah ada (Fase 7); cadangan font Excalidraw dari esm.sh diblokir CSP (font lokal tetap dipakai).
- Adapter Windows untuk penyimpanan sesi (localStorage) dan cache file buku (IndexedDB) masih adapter web.
- Chunk JS awal ±465 KB gzip, hampir seluruhnya library inti; semua rute sudah lazy (About #139).
- **Inset layar Android (edge-to-edge, targetSdk 37) belum diuji di perangkat.**
- Temuan minor review Fase 0B (ditunda): `vercel.json` butuh Root Directory `apps/app` (sudah di README); nama file hook `use-*.ts`.
- **Lapisan tersembunyi:** "Buka semua kunci" di menu klik kanan Excalidraw juga membuka kunci benda yang disembunyikan, jadi benda tak terlihat itu bisa terpilih di kanvas. Tampilkan lagi lewat panel Lapisan (About #186).

## 5. ⚠️ Hal yang Perlu Diperhatikan
- **Fase 7 (Guard Windows) dan Mac.** Logika Guard dites `cargo test` di Mac. Kode Win32 bisa dicek kompilasinya dari Mac: `rustup target add x86_64-pc-windows-msvc`, lalu `cargo clippy --target x86_64-pc-windows-msvc --all-targets -- -D warnings` di `apps/app/src-tauri`. Butuh `llvm-rc` di PATH; untuk cek saja cukup skrip palsu yang menulis `.res` kosong (tidak ada di repo). Menjalankan dan menguji hanya bisa di Windows (CI `windows.yml` + laptop).
- **CI Windows** butuh variabel repo `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` (Settings → Variables, bukan Secrets) agar installer artifact terhubung ke cloud; tanpanya installer menampilkan "Server belum dikonfigurasi".
- **CSP Tauri:** bila menambah domain luar (mis. Edge Function di domain lain, gambar dari CDN), tambahkan ke `app.security.csp` di `tauri.conf.json`, lalu jalankan `pnpm --dir apps/app test:e2e:csp`.
- **Aturan Android untuk Lazy Guard (targetSdk 37),** dicek di developer.android.com 2026-12-14:
  1. **FGS `specialUse`:** butuh `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_SPECIAL_USE` dan `<property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE">` berisi penjelasan yang **direview Google Play**. Tanpa batas waktu (batas 6 jam hanya `dataSync`/`mediaProcessing`).
  2. **Menyalakan FGS dari latar belakang (Android 15+):** izin overlay hanya berlaku jika jendela overlay sedang terlihat. GuardService dinyalakan saat app di depan, saat boot, dan saat ganti zona/jam.
  3. **`BOOT_COMPLETED` (Android 15+):** dilarang untuk `dataSync`, `camera`, `mediaPlayback`, `phoneCall`, `mediaProjection`, `microphone`; `specialUse` boleh, wajib diuji di HP (`adb shell am broadcast -a android.intent.action.BOOT_COMPLETED`).
  4. **Layar blokir dari latar belakang:** pemegang izin overlay masih dikecualikan; BlockActivity dibuka langsung dengan `startActivity`, cadangan jendela overlay.
  5. **Predictive back (targetSdk 36+):** pakai `OnBackPressedCallback`.
  6. **UsageStatsManager:** pakai `ACTIVITY_RESUMED`/`ACTIVITY_PAUSED`; hasil `null` saat terkunci; izin lewat `Settings.ACTION_USAGE_ACCESS_SETTINGS`.
- **Aturan Android untuk Wake Up (targetSdk 37),** dicek di developer.android.com 2026-12-21 (About #129):
  1. **Ring service = FGS `mediaPlayback`** (`FOREGROUND_SERVICE_MEDIA_PLAYBACK`, tanpa syarat runtime). `systemExempted` sebenarnya diizinkan untuk pemegang `SCHEDULE_EXACT_ALARM`/`USE_EXACT_ALARM`, tetapi "reserved for system applications", jadi tidak dipakai agar review Play aman. `mediaPlayback` dilarang dimulai dari `BOOT_COMPLETED` (15+); Wake Up saat boot **hanya menjadwalkan ulang**, tidak membunyikan.
  2. **Mulai FGS dari latar:** dikecualikan bila dipicu alarm tepat waktu ("exact alarms aren't affected by foreground service launch restrictions").
  3. **`SCHEDULE_EXACT_ALARM` tidak otomatis diberikan** untuk instalasi baru (target 13+): cek `canScheduleExactAlarms()`, minta lewat `ACTION_REQUEST_SCHEDULE_EXACT_ALARM` setelah layar penjelasan, dengarkan `ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED` lalu jadwalkan ulang. Bila dicabut, semua alarm tepat dibatalkan OS. `setAlarmClock` termasuk alarm tepat (tanpa izin → `SecurityException`); fallback kita: `setAndAllowWhileIdle` (bisa telat). Flavor `sideload` memakai `USE_EXACT_ALARM` (otomatis, dibatasi kebijakan Play, jadi tidak di flavor `play`).
  4. **Full-screen intent (14+):** hanya untuk aplikasi telepon & alarm, bisa dimatikan pengguna; cek `canUseFullScreenIntent()`, arahkan ke `ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT`. Dokumen tidak tegas soal pemberian otomatis untuk instalasi baru → **wajib dicek di HP** (langkah izin di `/wakeup/setup`).
  5. Buka layar alarm dari service di latar bisa diblokir OS (BAL); jalur resmi = notifikasi kategori alarm dengan full-screen intent.
- **AI Coach & rahasia:** `ANTHROPIC_API_KEY`, `AI_MODEL`, `COACH_CRON_SECRET` hanya di **Supabase → Edge Functions → Secrets**, dan URL + rahasia cron di **Vault** (`coach_function_url`, `coach_cron_secret`). Jangan di `.env` frontend atau repo. Pemilik yang memasang sendiri. Urutan deploy: migration → `functions deploy coach-weekly` → secrets → Vault (langkah di `docs/manual-tests/fase-9-ai-coach.md`). Migration ini memasang extension `pg_cron` & `pg_net` di project cloud.
- **Migration:** kirim migration ke cloud **sebelum** push kode yang memakainya (tabel/kolom yang belum ada di cloud membuat sinkron berhenti di tabel itu). Perintah: `pnpm exec supabase db push --remote --dry-run` dulu (**`--remote` wajib**, tanpa itu CLI menyasar lokal), lalu tanpa `--dry-run`. Jangan edit migration yang sudah di cloud.
- **Admin katalog** dibuat lewat SQL Editor cloud: `insert into public.app_admins (user_id) values ('<uuid akun>');` (uuid dari Authentication → Users). Akun admin harus punya **password** karena perubahan katalog meminta password.
- **Batas file buku 50 MB** (Supabase Free, About #63). **Hak buku katalog:** unggah hanya buku milik sendiri, domain publik, atau yang punya izin dibagikan.
- **Uji terhadap Supabase lokal:** `apps/app/.env.localdb.local` (diabaikan git) berisi URL + publishable key **lokal**; jalankan `pnpm --dir apps/app exec vite --mode localdb --port 5181` agar `.env.local` (cloud) tidak terpakai. File ini sudah dibuat di Mac (2026-12-20); bila key lokal berubah, salin lagi dari `pnpm db:start`/`pnpm exec supabase status`. `.env.local` (cloud) sudah diisi di Mac 2026-12-19. **Pakai publishable key (`sb_publishable_…`), bukan secret key (`sb_secret_…`)**: secret key menembus RLS dan ditolak aplikasi.
- **Pintasan keyboard di tes E2E:** pakai `ControlOrMeta+…`, bukan `Control+…`. Di macOS, Excalidraw memakai Cmd, sehingga `Control+a` tidak memilih apa pun (About #117).
- **`supabase link` mencatat versi layanan cloud** di `supabase/.temp/*-version` (diabaikan git). PostgREST cloud melapor `v17.1`, tetapi image dengan tag itu tidak ada di registry mana pun, jadi `pnpm db:start` gagal (`ImagePrepullError`). Solusi: hapus `supabase/.temp/rest-version` agar CLI memakai versi bawaannya (v16.6). **Ulangi setiap kali selesai `supabase link`** (About #116).
- **Kong Supabase lokal (port 54321) kadang memutus koneksi:** `docker restart supabase_kong_lazy-breaker`. Bila `postgresql.conf` kontainer rusak (pernah terjadi di Windows), pulihkan file-nya, **jangan** `db:reset` bila ada data lokal yang ingin disimpan.
- **Jangan pernah** mengisi `VITE_SUPABASE_ANON_KEY` dengan service_role/secret key (aplikasi menolaknya). **Rahasia:** jangan commit `.env*`, service role key, API key Claude, keystore.
- **Lint memakai heap 6 GB.** Mac 16 GB cukup, tetapi bila RAM bebas tipis `pnpm lint` dan worker Vitest bisa crash. Sementara: lint per paket dan `pnpm exec vitest run --maxWorkers=2` di `apps/app`.
- **JDK untuk Android:** proyek dikompilasi untuk Java 21 (`JAVA_HOME` = Zulu 21 di `~/.zshrc`), tetapi **daemon Gradle 9.8 butuh JDK 25** (`gradle/gradle-daemon-jvm.properties`). Unduhan otomatis dari foojay bisa timeout, jadi di Mac `~/.gradle/gradle.properties` diisi `org.gradle.java.installations.paths=/Applications/Android Studio.app/Contents/jbr/Contents/Home` (JBR 25 bawaan Android Studio). Build pertama ±25 menit (mengunduh dependensi); berikutnya memakai cache.
- **Capacitor 9.0.0** dikecualikan dari batas umur rilis pnpm (`minimumReleaseAgeExclude`); hapus setelah cukup umur. **TypeScript dikunci 6.0.x** (typescript-eslint belum mendukung TS 7).
- **Jangan menjalankan `prettier --write src` dari `apps/app`** (file vendor ikut diformat). Jalankan dari root.
- **Rumus:** jangan mengimpor `mathlive/static.css`; isinya mengganti huruf seluruh halaman (About #174).
- **Tanpa merek pihak lain di UI (About #93):** saat memperbarui `@excalidraw/excalidraw`, ulangi audit editor (selektor di `editor-chrome.css`).
- **Tracking tim & UU PDP:** layar persetujuan anggota wajib sebelum tracking berjalan (11 §6).
- **Keuangan hanya alat catat & anggaran**, bukan saran keuangan; teks penafian ada di Pengaturan Keuangan.
- **Navigasi bawah:** Hari Ini · Produktif · Keuangan · Alarm · Lainnya (Perkembangan, Pengaturan). Jadwal dan Buku ada di Produktif.
- **Kunci Supabase Insbook** masih aktif di project Insbook; nonaktifkan dari dashboard bila Insbook tidak dipakai lagi.
- Waktu sholat dites terhadap angka **sekunder** (api.myquran.com) untuk Jakarta, Surabaya, Kota Probolinggo (6 Des 2026). Cocokkan langsung di https://bimasislam.kemenag.go.id/jadwalshalat.

## 6. Langkah Berikutnya
- ✅ 12 migration dikirim ke cloud 2026-12-29 atas izin pemilik; 44 tabel dan semua kolomnya terbaca. Menunggu pemilik memastikan website terbuka normal dengan akunnya.
- **Tampilan:** [`docs/kekurangan-tampilan.md`](../docs/kekurangan-tampilan.md) (T1–T86, status di bagian atas) dan [`docs/gaya-desain.md`](../docs/gaya-desain.md) (aturan, letak kode, dan urutan pengerjaan). Keenam halaman di sidebar selesai (`docs/uji-pemakaian.md`). Yang tersisa: T21, T22, T50, dan T67 sebagian, T80 dan T81 di halaman depan, dan yang menunggu keputusan pemilik (§7).

0. **Daftar lengkap kekurangan sebelum publikasi:** [`docs/kesiapan-publikasi.md`](../docs/kesiapan-publikasi.md) (audit 2026-12-23, urutan pengerjaan di bagian akhir). Paling mendesak: email pendaftaran (SMTP), hapus akun, kebijakan privasi, izin lokasi Android, papan tugas meluber di HP. Menunggu pemilik memilih mulai dari mana. Logo & ikon (A8) sudah selesai; ikon Windows belum dilihat di Windows sungguhan. Nama aplikasi sudah disamakan menjadi "Lazybreaker" (About #157); prompt Coach ikut berubah dan terbawa saat `coach-weekly` di-deploy.
1. Push branch `feat/ux-awam` → PR → merge (bila pemilik mau); Vercel ikut memperbarui website. Uji manual: buka website tanpa masuk (harus landing), Coba via web → daftar; di PC cek halaman masuk terbagi; di HP cek Hari Ini, Produktif (timer berjalan), dan tema gelap.
2. **Revisi sembilan poin** (About #170, #171): mulai dari tahap 1 dan 2 setelah pemilik setuju. Ide terkait: timer yang berjalan bisa tampil di kartu Sekarang di Hari Ini.
3. **Fase 9 ke cloud** (saat pemilik siap): `functions deploy coach-weekly` dan `storage-cleanup` → secrets → Vault (`fase-9-ai-coach.md`). Migration-nya sudah terkirim.
4. **Uji manual** (tabel §1): Wake Up & Guard di HP fisik, Guard Windows di laptop, Keuangan offline → online.
5. **Cloud & hosting:** akun admin, URL Configuration, Vercel (§5, README).
6. Branch lama `fix/ci-e2e-realtime` dan `backup/fase-7-sebelum-rewrite` boleh dihapus setelah merge (tanya pemilik).
7. Setelah aplikasi final: build rilis (keystore, AAB/APK, installer di CI, versi, tag, screenshot README).

## 7. Info yang Ditunggu dari Pemilik
- **Tahap 4 sampai 8 dari rencana sembilan poin** disetujui atau diubah. Untuk itu juga perlu izin mengunduh editor (tahap 6).
- **Papan rancangan:** pemilik mencobanya di laptop dan HP (`docs/manual-tests/papan-rancangan.md`), lalu memberi masukan.
- **Review per halaman:** keenam halaman di sidebar sudah selesai diperbaiki dan menunggu dilihat (`docs/uji-pemakaian.md`).
- **Rencana kata motivasi** disetujui atau diubah, lalu `DEEPSEEK_API_KEY` dipasang pemilik sendiri di Supabase secrets.
- **Asisten:** coba foto struk asli di versi online; cek aturan privasi AriaRouter. Admin aplikasi sudah ada, satu akun. Coba 20 kalimat tahap A setelah online.
- **Keputusan tampilan lain:** T35, T63, T79, dan T82 di `docs/kekurangan-tampilan.md`; P32 (warna ruang dan sampul) dan K35 (uang di luar pos, perlu migration kecil) di `docs/uji-pemakaian.md`.
- **Hapus akun (A2):** disetujui atau diubah dulu; Google Play mewajibkannya. Tempatnya sudah ada di Pengaturan, bagian Akun.
- **Paket Recharts:** dihapus atau dibiarkan (tidak dipakai lagi, About #233).
- **Keputusan audit:** E7 (push web). D9 (jumlah menu) ditunda pemilik, dibahas nanti.
- **Akun/berkas:** Google OAuth (E4), cara rilis untuk pemberitahuan versi (E6), audio adzan beserta izinnya (E9), `VITE_SUPPORT_EMAIL` (opsional).
- **Langkah manual:** tempel `supabase/templates/*.html` di Supabase › Authentication › Email Templates.
- [ ] **Fase 9:** pasang `ANTHROPIC_API_KEY` sendiri di Supabase secrets, lalu laporkan hasil `fase-9-ai-coach.md`
- [ ] **Fase 8:** hasil uji alarm di HP Android fisik (Doze, layar terkunci, kamera)
- [ ] **Fase 7:** hasil uji manual di laptop Windows
- [x] Perbaikan CI Realtime di `main` (PR #9, About #150)
- [x] Pembersih file yatim: migration + Edge Function `storage-cleanup`, mode uji coba bawaan (About #151)
- [x] Realtime Ruang Pribadi: bel `postgres_changes` → sync, E2E < 5 detik tanpa loop (About #153)
- [ ] **Keuangan:** konfirmasi client setuju Keuangan masuk v1 (bisa digeser ke v1.1 tanpa mengubah fase lain)
- [ ] **Tautan unduhan landing page:** APK Android & installer Windows (`VITE_DOWNLOAD_ANDROID_URL` / `VITE_DOWNLOAD_WINDOWS_URL`)
- [ ] Merek & versi Android HP untuk uji
- [ ] Kota utama untuk verifikasi waktu sholat (mis. Probolinggo)
- [ ] **Default tracking tim** (idle 5 menit, laporan semua anggota hanya Owner/Admin, timer tim wajib kartu): beri tahu jika ingin diubah
- Sudah dijawab sebelumnya: model AI Coach = Haiku (About #133), cara uji Fase 7 dari Mac (About #118), source & audit Insbook, port vs tulis ulang, project Supabase, foliate-js, data Insbook tidak diimpor, batas 50 MB, sumber buku hanya admin, undangan tim tanpa email (About #54, #60–#63, #94).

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


## 9. Tool di Komputer Pemilik (MacBook, dicek 2026-12-18)
> Sebelum 2026-12-18 pengembangan memakai laptop Windows (Docker Desktop + WSL 2, JDK 21, Android SDK, Rust MSVC, VS Build Tools, WebView2). Laptop itu masih dibutuhkan untuk menguji Windows (Fase 7).

MacBook Apple Silicon (arm64), macOS 26.6.2, RAM 16 GB.

| Tool | Status | Catatan |
|---|---|---|
| Node.js | ✅ v24.24.0 | npm 11.21.3; sudah memenuhi syarat jsdom 31 (24.15+) |
| pnpm | ✅ 12.25.1 | ada di PATH |
| Git | ✅ 2.39.5 (Apple) | dari Command Line Tools |
| Supabase CLI | ✅ 3.4.0 | devDependency proyek (`pnpm exec supabase`) |
| Homebrew | ✅ 7.0.21 | `/opt/homebrew`, terdaftar di `~/.zprofile` |
| Docker Desktop | ✅ 4.103 (Engine 29.10.2) | Lewat `brew install --cask docker-desktop`. Image Supabase baru sebagian terunduh (§3) |
| JDK 21 | ✅ Zulu 21.0.13 | `brew install --cask zulu@21`; `JAVA_HOME` di `~/.zshrc`. Daemon Gradle memakai JBR 25 Android Studio (§5) |
| Android Studio + SDK | ✅ 2026.2.3, SDK Platform 37, Build-Tools 36.0.0, Platform-Tools (`adb` 1.0.41), Emulator | `ANDROID_HOME=$HOME/Library/Android/sdk` + `platform-tools` di PATH (`~/.zshrc`). Command-line Tools (`sdkmanager`) belum dipasang (opsional) |
| Rust (rustup) | ✅ rustc/cargo 1.100.1 (`aarch64-apple-darwin`) | `~/.cargo/env` dimuat dari `~/.zshenv`. Kompilasi ke Windows tetap butuh Windows/CI (§5) |
| Xcode | ➖ Hanya Command Line Tools | Cukup untuk Git & Rust; Xcode penuh hanya perlu bila nanti ada build macOS/iOS |
| GitHub CLI (`gh`) | ➖ Opsional | `brew install gh` |
