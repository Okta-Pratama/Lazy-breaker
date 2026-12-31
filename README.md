<div align="center">

# 🧠 Lazybreaker

**Aplikasi pemecah rasa malas: jadwal, pembatas aplikasi adaptif, pelacak produktivitas, workspace, pembaca buku, dan alarm anti-malas dalam satu ekosistem.**

Android · Windows · Web — kelanjutan dari [Insbook](https://insbook.vercel.app)

![Status](https://img.shields.io/badge/status-dalam%20pengembangan-orange)
![Versi](https://img.shields.io/badge/versi-0.0.0-lightgrey)
![Lisensi](https://img.shields.io/badge/lisensi-TBD-lightgrey)
[![CI](https://github.com/Okta-Pratama/Lazy-breaker/actions/workflows/ci.yml/badge.svg)](https://github.com/Okta-Pratama/Lazy-breaker/actions/workflows/ci.yml)
[![Windows](https://github.com/Okta-Pratama/Lazy-breaker/actions/workflows/windows.yml/badge.svg)](https://github.com/Okta-Pratama/Lazy-breaker/actions/workflows/windows.yml)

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
| ✅ | **Akun & sinkron (Fase 1)** | Daftar, masuk, lupa sandi, keluar; onboarding (zona waktu, lokasi, jam tidur, target harian); **ubah profil & foto**, **unduh semua data**, **cari** di semua fitur (ikon Cari atau Ctrl/⌘ K), **Urungkan** setelah menghapus; web bisa **dipasang ke layar utama dan dibuka tanpa internet**; data **offline-first** yang tersinkron antar perangkat; keadaan datamu ditulis apa adanya (tersimpan, menunggu internet, atau perlu diperiksa). **Pengaturan** satu halaman: email, kata sandi, tema, bahasa, zona waktu, dan Keluar langsung di sana. Perubahan dari perangkat lain muncul dalam beberapa detik lewat **Realtime** (cadangan sync 30 detik). |
| ✅ | **Fondasi (Fase 0B)** | Monorepo, layout responsif (bottom nav di HP, sidebar di layar lebar), semua rute sebagai placeholder, tema terang/gelap, Bahasa Indonesia/English, kerangka Android & Windows. Pengguna baru dipandu: onboarding menjelaskan cara kerja, Hari Ini punya **Mulai di sini**, layar kosong menjelaskan manfaat tiap fitur. Tampilan charcoal, putih, dan abu dengan garis ukur sebagai ciri khas dan sudut tegas; di PC sidebar hanya selebar ikon dan melebar saat ditunjuk. |
| ✅ | **Jadwal · Fase 3** | ✅ Satu formulir untuk semua jadwal: sekali, setiap minggu, atau "tiap 3 minggu", dengan **persiapan** (mandi → sarapan → berangkat, dihitung mundur otomatis), jadwal tidur + peringatan tidur kurang, **waktu sholat otomatis** (parameter Kemenag, koreksi menit), **deteksi bentrok** per pasangan + saran slot, Hari Ini (panel "Sekarang" dengan garis hari, daftar berikutnya, tandai selesai sekali ketuk), tampilan Hari (HP) atau Pekan (PC), Agenda, Bulan, ubah/hapus jadwal berulang (ini saja / ini & berikutnya / semua), **pengingat** offline (Android: tombol Selesai/Tunda/Lewati, bertahan setelah reboot; Windows: toast; web: selama tab terbuka). 🚧 Uji manual di HP & Windows |
| ✅ | **Lazy Guard · Fase 6 (Android)** | ✅ Batasi game & sosmed dengan **Waktu Santai adaptif** (jatah dasar menyesuaikan target minggu lalu, + waktu produktif hari ini, bonus bangun/tidur/streak, penalti), layar blokir di atas aplikasi, peringatan 5 & 1 menit, **kunci otomatis** saat event fokus/ketat (sholat, tidur, kuliah), **Kunci malam** jam 20.00 bila hari itu belum cukup fokus, **Buka darurat** dengan biaya besok, batas harian per aplikasi, fokus mengunci game, asal jatah hari ini, grafik 7 hari, pemasangan izin yang hanya menanyakan yang kurang + panduan merek HP, daftar *Selalu boleh dibuka*. Telepon/SMS/peta/Lazybreaker tidak pernah diblokir. Web menampilkan kuota & statistik. 🚧 Uji manual di HP fisik |
| ✅ | **Lazy Guard · Fase 7 (Windows)** | ✅ Aturan yang **sama persis** dengan Android (fixture bersama di Rust) untuk game & aplikasi `.exe`: layar blokir penuh di atas aplikasi, aplikasi diminimalkan, **ditutup paksa dengan hitung mundur 10 detik** bila jadwal ketat atau terus dibuka, toast 5 & 1 menit, Buka darurat, daftar aplikasi dari jendela aktif + Start Menu (preset game), **tray** (sisa Waktu Santai, *Jeda kunci 15 menit* yang tercatat), **autostart** saat Guard menyala, satu instance, ✕ menyembunyikan ke tray, **idle seluruh Windows** untuk Produktif & Tracking Tim, CSP Tauri. Explorer, Task Manager, Settings, Maps, dan Lazybreaker tidak pernah diblokir. 🚧 CI Windows & uji manual di laptop Windows |
| ✅ | **Produktif · Fase 4** | ✅ **Tugas**: tambah sekali ketik, selesai sekali ketuk, termasuk yang ditugaskan kepadamu di tim, dengan hitungan tugas hari ini sebagai pendakian gunung, di satu **papan ala Trello** (kartu tim memuat nama yang mengerjakan; geser kolom & tugas dengan mouse, sentuh, atau keyboard; batas tugas per kolom; rincian dengan checklist, label, prioritas, tenggat, catatan Markdown, perkiraan waktu; saring; **waktu kerja** per tugas, kolom, dan papan; pengingat tenggat), ✅ **timer** di semua layar dengan **pengingat istirahat** 25/5 dan peringatan lupa dimatikan, mulai dari tugas atau bebas, ✅ **catatan waktu** per hari dengan total (lanjutkan, ubah jam, hapus), satu timer per akun, ✅ **catat manual**, ✅ jenis kegiatan (ikon, warna, dihitung penuh, setengah, atau tidak) & **target** harian/mingguan, ✅ fondasi **ruang** (Ruang Pribadi), ✅ **Perkembangan** (waktu fokus 7 hari dibandingkan dengan 7 hari sebelumnya, batang per jenis, target yang diubah di tempat, skor harian + rinciannya, 12 minggu terakhir yang bisa diketuk, jam paling fokus, unduh CSV) + ringkasannya di Hari Ini. 🚧 Uji manual di HP & Windows |
| ✅ | **Profil** | ✅ Foto, sampul balon udara, kesibukan, tentang, angka bulan ini, dan daftar tim. Teman satu tim bisa membukanya; angka hanya terlihat bila kamu izinkan, sedangkan email, kota, jadwal, dan keuangan tidak pernah terlihat |
| ✅ | **Rapat tim** | ✅ Buat rapat sekali atau berulang dengan tempat atau tautan; muncul di jadwal semua anggota dan ikut dicek bentroknya. Jawab Datang, Mungkin, atau Tidak. Tiap orang memilih sendiri mau dibangunkan alarm atau cukup notifikasi |
| ✅ | **Ruang Tim · Fase 5B** | ✅ Buat ruang tim, **undang lewat tautan atau email** (di aplikasi, tanpa kirim email), layar persetujuan sebelum bergabung, peran Pemilik/Admin/Editor/Pembaca, pindah kepemilikan, keluar/keluarkan anggota, **pemilih ruang** di Produktif & Workspace, **penanggung jawab tugas**, **komentar dengan @nama**, **keuangan tim** (uang masuk dan keluar per project, anggaran, nota, CSV), riwayat ruang, notifikasi lokal (ditugaskan, disebut, kartu tugasku selesai). 🚧 Uji manual dua perangkat |
| ✅ | **Tracking Tim · Fase 5C** | ✅ Timer ruang tim wajib pada tugas (menit tetap masuk skor pribadi), **status langsung** anggota di panel tim lewat Realtime (< 3 detik, cadangan sync 30 detik), **pertanyaan saat tidak ada aktivitas** (*Jangan dihitung · Tetap hitung*) dengan batas per ruang (1–30 menit), **laporan jam** per anggota/tugas/hari + **unduh CSV**, "Timmu sekarang" di Hari Ini. Owner/Admin melihat semua anggota, Editor hanya dirinya (dijaga RLS). Idle Windows dari seluruh sistem (Fase 7). 🚧 Idle Android (layar mati) |
| ✅ | **Keuangan · Fase 5D** | ✅ Gaji **langsung dibagi ke pos** (nominal tetap → persen → sisa; sub-pos seperti Makan/Transport/Tagihan), **penghasilan tetap atau tidak tetap** (simpanan bulan sepi, modal dagang), jatah harian yang aman dipakai, **catat uang keluar cukup nominal, pos, Simpan**, menutup pos yang lewat batas dari pos lain, satu **Riwayat** uang keluar, masuk, dan pindah yang bisa dicari dan diubah, sisa akhir bulan otomatis (bawa / ke target / kembalikan), **target tabungan** dengan nominal per bulan, laporan "uangku habis ke mana" + **CSV**, ringkasan di Hari Ini, pengingat gajian/tagihan/malam. Offline & tersinkron. Alat catat, bukan saran keuangan |
| ✅ | **Asisten** | ✅ Tulis "makan siang 25rb" atau foto struknya, lalu catatan uangnya disiapkan untuk diperiksa dan disimpan. Tugas, jadwal, dan alarm juga bisa, beberapa sekaligus (untuk admin dulu). Kalimat sederhana dibaca tanpa AI dan tanpa internet; sisanya dibaca Gemini atau DeepSeek setelah diizinkan. Jatah harian, jatah per orang, dan batas biaya diatur admin. Buku dan tim 🚧 |
| ✅ | **Kelola Pengguna** | ✅ Khusus admin: cari pengguna, atur jatah Asisten per orang, jadikan admin, nonaktifkan akun, dan lihat riwayatnya. Keuangan, jadwal, catatan, dan pesan orang lain tidak pernah tampil |
| ✅ | **Workspace** | Kanvas ala Excalidraw: teks, kotak, panah, **tabel**, **rumus matematika**, gambar, 6 template, **bingkai jadi sampul kartu tugas**, **panel Rancang** (bingkai HP/tablet/laptop, komponen dan ikon siap pakai, **Komponen saya**), **susun otomatis**, **prototipe** yang bisa diketuk, **komponen induk** yang salinannya ikut berubah, **pena** dan gabung bentuk, **panel Lapisan** (urutan, nama, kunci, sembunyi), **panel Gaya** (ukuran, warna, rata, warna proyek, gradasi, bayangan, sudut per pojok); offline, tersinkron (gabung per elemen + salinan konflik), ekspor PNG/SVG/`.blb`/`.excalidraw`, tautan ke kartu |
| ✅ | **Buku sendiri** | ✅ Catatan kuliah, PRD, catatan rapat, atau buku kosong. Ketuk di mana saja untuk menulis; judul, daftar centang, tabel, kode, **rumus**, gambar, coretan pena, dan papan tulis sisipan. Halamannya sama persis di HP dan laptop (kertas folio bergaris, 37 baris; layar lebar: dua halaman berdampingan). Offline, dan tulisan dua orang digabung per kotak. Tersambung ke jadwal (**Buka catatan** di Hari Ini), Cari, dan profil; cetak atau PDF folio, salin ke tim. 🚧 Uji manual di HP fisik |
| ✅ | **Buku (Insbook) · Fase 2** | ✅ Perpustakaan (rak, cari, urut, lanjutkan membaca), buku katalog **langsung tampil** di pustaka setiap pengguna, **katalog admin langsung di aplikasi** (unggah PDF/EPUB maks 50 MB, ubah, hapus; dilindungi password admin), detail buku, **reader PDF** (zoom, layar penuh, Mode Zen, daftar isi, cari, highlight 4 warna, bookmark, catatan), **reader EPUB** (mode halaman/gulir, tema terang/sepia/gelap, ukuran & jenis huruf, spasi, margin, daftar isi, cari, highlight, bookmark, catatan), progres lintas perangkat, **unduh ke perangkat** (file utuh untuk offline), sesi baca tercatat otomatis. 🚧 Uji manual di HP & Windows |
| ✅ | **Wake Up · Fase 8 (Android)** | ✅ Alarm keras yang **baru mati setelah tantangan selesai**: **wajah** dengan bukti hidup (kedip/menoleh, foto tidak lolos) dan/atau **matematika**. Tiga mode waktu: jam tetap, **ikut jadwal** (mis. 10 menit sebelum mulai, atau sebelum bangun untuk jadwal Tidur), **ikut waktu sholat**. Alarm sekali mati sendiri sesudah lewat, dan kapan berbunyinya selalu tertulis sebelum disimpan. Memakai jam alarm sistem (`setAlarmClock`) yang tetap berbunyi saat Doze, layar terkunci, senyap/DND, setelah reboot/ganti zona/update. Deteksi wajah berjalan **di HP**; gambar kamera tidak disimpan atau dikirim. Fallback aman: izin kamera tidak ada/kamera error/baterai < 5% → matematika, macet 90 detik atau gelap 60 detik → "Ganti dengan soal hitungan", layar putih terang saat gelap, **Mode Sakit** 24 jam, berhenti sendiri setelah batas menit. Snooze hanya setelah lulus wajah. Layar pagi + check-in otomatis + **bonus Waktu Santai +5** + statistik. Web bisa mengatur alarm. 🚧 Uji manual di HP fisik |
| ✅ | **Alarm & Kunci** | ✅ Lazy Guard dan Wake Up dalam satu halaman (di menu bawah HP namanya **Alarm**): alarm berikutnya dengan gambar jam beker dan lama tidurmu, lalu semua alarm, sisa Waktu Santai beserta lama tiap aplikasi dipakai, dan HP senyap. Izin yang hilang atau kunci yang mati ditulis di bagiannya, dengan satu tombol untuk membereskannya. **Senyap saat ada jadwal**: HP senyap atau bergetar selama kategori atau jadwal pilihanmu (hanya kategori yang punya jadwal), lalu kembali seperti semula. **Jangan bunyikan** untuk rumah sakit atau tempat tenang, dan tombol **Darurat** (tahan 3 detik) saat alarm berbunyi. 🚧 Uji manual di HP fisik |
| ✅ | **Saran mingguan (AI Coach) · Fase 9** | ✅ **Laporan mingguan** dari Claude (model diatur `AI_MODEL`, mis. Haiku): rangkuman ≤120 kata, hal yang berjalan baik, pola, dan paling banyak 3 saran. **Opt-in** dengan layar yang menjelaskan persis data yang dikirim (hanya angka agregat; nama aplikasi & persen pos keuangan hanya bila dinyalakan terpisah). Angka di kartu selalu dihitung aplikasi, bukan AI. Saran baru berlaku setelah **Terapkan**: jatah dasar & target dibatasi ±20%, bonus satu kali ≤15 menit, saran jadwal membuka formulir yang sudah terisi dan baru dihitung diterapkan setelah disimpan. Tiap saran menulis angka barunya dan angka sekarang, dan bisa diurungkan atau diabaikan. Laporan lama tetap bisa dibaca. Otomatis tiap minggu (hari & jam pilihan, zona waktumu) atau lewat tombol, maksimal 1 laporan per minggu. AI gagal/tidak dipasang → **laporan template** tetap jalan. 🚧 Uji dengan Claude sungguhan di project cloud |

**Ketersediaan per platform:**

| | Android | Windows | Web |
|---|:-:|:-:|:-:|
| Jadwal, Produktif, Workspace, Buku, Saran mingguan | ✅ | ✅ | ✅ |
| Pengingat andal di latar belakang | ✅ | ✅ | ⚠️ tab terbuka |
| Lazy Guard | ✅ | ✅ | ❌ |
| Alarm dan senyap otomatis | ✅ | ❌ | ❌ |

---

## 🛠 Tech Stack

| Lapisan | Teknologi |
|---|---|
| Frontend (satu kode) | React, TypeScript, Vite, React Router, Tailwind CSS, shadcn/ui, TanStack Query, Zustand, Zod |
| Android | Capacitor + @capacitor/local-notifications (pengingat) + plugin Kotlin (UsageStats, AlarmManager, CameraX, ML Kit Face Detection) |
| Windows | Tauri 2 + Rust (crate `windows` untuk Win32: jendela depan, minimalkan/tutup, idle, Start Menu; tray, autostart, single-instance, notifikasi) → installer `.exe` (NSIS) |
| Backend | Supabase: PostgreSQL + RLS, Auth, Storage, Realtime, Edge Functions |
| Offline | Dexie (IndexedDB) + sync engine |
| Fitur khusus | react-pdf + pdf.js (reader PDF), foliate-js (reader EPUB, disalin dari repo resmi), Excalidraw, MathLive + MathJax (rumus), @dnd-kit, rrule, adhan, Recharts |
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
| Docker Desktop (Mac Apple Silicon, atau Windows + WSL 2) | terbaru | Supabase lokal untuk pengembangan & tes database |
| Supabase CLI | 3.x (devDependency, tidak perlu dipasang global) | Migration, tes pgTAP, tipe |
| Akun Supabase | — | Project cloud untuk uji antar perangkat |

Pasang pnpm: `npm i -g pnpm` (di Windows tanpa hak admin, pastikan folder `%APPDATA%\npm` ada di `PATH`). Di Mac, set `JAVA_HOME=$(/usr/libexec/java_home -v 21)` dan `ANDROID_HOME=$HOME/Library/Android/sdk` sebelum build Android. Build & uji aplikasi Windows (Tauri) tetap butuh Windows.

---

## 🚀 Instalasi

```bash
git clone https://github.com/Okta-Pratama/Lazy-breaker.git
cd Lazy-breaker
pnpm install
```

### Database lokal (Docker)

```bash
pnpm db:start        # menyalakan Supabase lokal + menerapkan semua migration
pnpm db:status       # alamat API, Studio (http://127.0.0.1:54323), Mailpit (http://127.0.0.1:54324)
```

Email konfirmasi & reset sandi di mode lokal tidak benar-benar terkirim; buka **Mailpit** untuk melihatnya.

### Project Supabase cloud

1. Buat project baru di [supabase.com](https://supabase.com) (region Singapore). Simpan password database di password manager.
2. **Authentication → URL Configuration:** Site URL `http://localhost:5173`; Redirect URLs: `http://localhost:5173/**`, `tauri://localhost/**`, `http://tauri.localhost/**`, `com.oktapratama.lazybreaker://auth-callback`.
3. Kirim skema ke cloud (password database diketik di terminal, jangan ditempel ke mana pun):
   ```bash
   pnpm exec supabase login
   pnpm exec supabase link --project-ref <ref-project>
   pnpm exec supabase db push --remote
   ```
   `<ref-project>` adalah 20 huruf sebelum `.supabase.co` di Project URL (juga di **Project Settings → General → Project ID**), bukan URL lengkap. Tanpa `--remote`, Supabase CLI v3 mengirim ke database **lokal**.
4. Salin `apps/app/.env.example` menjadi `apps/app/.env.local`, lalu isi dari **Connect → Framework** di dashboard:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = Publishable key (`sb_publishable_…`) atau anon key — **bukan** service_role / secret key (aplikasi menolaknya).

Jika `.env.local` kosong, aplikasi menampilkan layar "Server belum dikonfigurasi" berisi langkah di atas.

**Saran mingguan dari AI (opsional).** Tanpa langkah ini laporannya tetap jalan, disusun otomatis dari angkanya.
1. Dashboard → **Edge Functions → Secrets:** `ANTHROPIC_API_KEY` (kunci dari [platform.claude.com](https://platform.claude.com)), `AI_MODEL` = `claude-haiku-5-5`, `COACH_CRON_SECRET` = teks acak panjang.
2. Deploy fungsinya:
   ```bash
   pnpm exec supabase functions deploy coach-weekly
   ```
3. Laporan otomatis mingguan: di **SQL Editor** simpan URL fungsi & rahasia yang sama ke Vault (`coach_function_url`, `coach_cron_secret`). Perintah lengkapnya ada di [`docs/manual-tests/fase-9-ai-coach.md`](docs/manual-tests/fase-9-ai-coach.md).

**Asisten (opsional).** Tanpa langkah ini kalimat sederhana tetap terbaca; foto dijawab "belum siap".
1. Dashboard → **Edge Functions → Secrets:** `DEEPSEEK_API_KEY`, dan `DEEPSEEK_BASE_URL` kalau kuncinya bukan dari DeepSeek langsung (AriaRouter: `https://router.ariaseta.com/v1`). Kalau `GEMINI_API_KEY` juga dipasang, Gemini ditanya lebih dulu; kunci gratis ditambah `GEMINI_FREE=true`.
2. Deploy fungsinya:
   ```bash
   pnpm exec supabase functions deploy assistant --remote
   ```
3. Jadikan satu akun sebagai admin supaya bisa mengatur jatah: [`docs/manual-tests/asisten.md`](docs/manual-tests/asisten.md).

**Pembersih file yatim (opsional).** Menghapus file Storage yang tidak dipakai lebih dari 30 hari, seminggu sekali.
1. Dashboard → **Edge Functions → Secrets:** `STORAGE_CLEANUP_CRON_SECRET` = teks acak panjang (berbeda dari rahasia Coach). Biarkan `STORAGE_CLEANUP_DRY_RUN` kosong dulu: fungsi hanya mencatat apa yang akan dihapus.
2. Deploy fungsinya:
   ```bash
   pnpm exec supabase functions deploy storage-cleanup
   ```
3. Simpan URL fungsi & rahasia ke Vault (`storage_cleanup_function_url`, `storage_cleanup_cron_secret`), periksa log uji coba, baru pasang `STORAGE_CLEANUP_DRY_RUN=false`. Langkah lengkap di [`docs/manual-tests/pembersih-file-yatim.md`](docs/manual-tests/pembersih-file-yatim.md).

### Hosting web (Vercel)

Pengaturan build ada di `apps/app/vercel.json` (pnpm, `vite build`, keluaran `dist`, semua rute → `index.html`).
1. vercel.com → **Add New → Project** → impor repo GitHub `Lazy-breaker`.
2. **Root Directory:** `apps/app` (centang "Include files outside of the Root Directory" agar paket `packages/*` ikut).
3. **Environment Variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (publishable key, sama dengan `.env.local`), dan `ENABLE_EXPERIMENTAL_COREPACK` = `1` (agar Vercel memakai pnpm versi `packageManager`). Opsional: `VITE_DOWNLOAD_ANDROID_URL`, `VITE_DOWNLOAD_WINDOWS_URL`.
4. **Settings → Environments → Production → Branch Tracking:** isi branch yang ingin tampil di domain utama (mis. branch fase yang sedang didemokan). Branch lain menjadi Preview yang dilindungi login Vercel.
5. Supabase dashboard → **Authentication → URL Configuration:** tambahkan `https://<nama-project>.vercel.app/**` ke Redirect URLs (dan jadikan Site URL bila web ini yang utama), agar tautan konfirmasi email & reset sandi kembali ke web.

Setelah itu setiap `git push` ke branch produksi otomatis membangun dan menerbitkan ulang web.

---

## ▶️ Cara Pakai

```bash
pnpm dev             # Web di http://localhost:5173
pnpm android:sync    # Build web lalu salin ke proyek Android
pnpm android:open    # Buka apps/app/android di Android Studio → Run ▶
pnpm desktop:dev     # Aplikasi Windows (Tauri) mode dev
pnpm desktop:build   # Installer Windows: .exe (NSIS) + .msi
```

**Mulai pertama kali:** buat akun → konfirmasi email → masuk → zona waktu & lokasi (opsional, untuk sholat) → jam tidur & bangun → target produktif harian → Hari Ini. Tema, bahasa, dan zona waktu ada di **Pengaturan → Umum**; email, kata sandi, **Keluar**, keadaan penyimpanan, dan unduh data di **Pengaturan → Akun & data**.

**Jadwal & pengingat:**
1. **Pengaturan → Sholat & tidur → Kota** agar waktu sholat muncul. Di bagian yang sama: geser atau sembunyikan tiap waktu sholat, kunci aplikasi saat sholat, dan batas tidur. Kapan jadwal dan sholat diingatkan ada di **Pengaturan → Pengingat**.
2. **Produktif → Jadwal → Tambah** → pilih jenis (Rutin, Berkala, Rangkaian, Sekali, Tidur). Jika bertabrakan dengan jadwal lain, bentrok tampil sebelum disimpan; bentrok berat (dua jadwal Wajib) harus dikonfirmasi.
3. **Hari Ini** menampilkan kegiatan yang sedang berjalan di atas pemandangan langit yang mengikuti jam, lalu **Berikutnya** (malam hari termasuk jadwal besok), **Tugas** (yang paling mendesak di atas), dan ringkasan uang serta waktu fokus. Tombol **Jadwal**, **Tugas**, dan **Uang keluar** menambah dengan cepat. Jadwal **Belajar** dan tugas tim punya lingkaran: ketuk untuk mencatat waktunya, ketuk lagi untuk jeda. Jadwal lain lewat **… → Catat waktu**. Yang sudah lewat ditandai dengan satu ketukan pada lingkarannya, atau **Tandai semua selesai**; semuanya bisa diurungkan. **Lonceng** membuka Pemberitahuan: pengingat jadwal, uang, tugas, dan kabar tim dalam satu daftar yang bisa disaring. Kartu **Pengingat** menjelaskan lalu meminta izin notifikasi; di Android 12+ juga izin "Alarm & pengingat" agar tepat waktu.
4. Jadwal berulang bisa diubah atau dihapus untuk satu kejadian, kejadian ini & berikutnya, atau semuanya.

**Buku (katalog admin):** jadikan akunmu admin lewat SQL Editor Supabase, ganti `<uuid>` dengan id akun dari Authentication → Users:

```sql
insert into public.app_admins (user_id) values ('<uuid>');
```

Lalu buka **Produktif → Buku → Kelola katalog**, pilih PDF/EPUB (maks 50 MB), dan masukkan password akunmu saat diminta (berlaku 15 menit). Tombol **Ubah** dan **Hapus** ada di daftar katalog yang sama. Pengguna biasa tidak perlu menambah apa pun: buku katalog langsung muncul di pustakanya. Tekan **Unduh ke perangkat** di detail buku agar buku bisa dibaca utuh tanpa internet.

**Produktif:**
1. **Produktif → Tugas**: tulis tugas, tekan **Tambah**. Lingkarannya menandai selesai. **Daftar** menampilkan semua tugasmu, termasuk yang ditugaskan kepadamu di tim; **Papan** menampilkan papan pribadimu (Akan Dikerjakan · Sedang Dikerjakan · Selesai) untuk digeser.
2. ▶ di sebuah tugas memulai timer di layar yang sama dan memindahkan tugasnya ke Sedang Dikerjakan. **Selesai** mencatat waktunya dan menanyakan apakah tugasnya juga selesai. **Mulai fokus** menjalankan timer tanpa tugas; di sana ada **Ingatkan istirahat** (bawaannya tiap 25 menit).
3. Ketuk tugas untuk rinciannya (tenggat, prioritas, checklist, label, catatan). Perubahan tersimpan saat ditutup. Tugas yang terlambat atau mendekati tenggat, dan tugas tim yang ditugaskan kepadamu, juga muncul di **Hari Ini**.
4. Di halaman lain timernya tampil sebagai bar di atas: **Jeda**, **Lanjut**, dan **Selesai** (ubah jenis, catatan, seberapa fokus 1–5, atau buang).
5. **Lihat catatan waktu** di tab Tugas: riwayat per hari, ubah atau hapus, dan **Catat manual** kalau lupa menyalakan timer (sampai 30 hari ke belakang).
6. **Pengaturan → Fokus**: lama fokus dan istirahat, kapan timer bertanya kalau lupa dimatikan, kunci aplikasi selama fokus, target harian, dan jenis kegiatan (ikon, warna, dan dihitung penuh, setengah, atau tidak). Target per jenis ada di **Perkembangan**.
7. **Perkembangan**: waktu fokus 7 hari terakhir atau minggu lalu, kebun fokus (satu tanaman per hari, berbunga bila target tercapai), lama tiap jenis, target (ketuk untuk mengubah), skor hari ini + rinciannya, 12 minggu terakhir, jam paling fokus, saran mingguan, dan **Unduh catatan waktu** (CSV). Ringkasannya juga tampil di **Hari Ini**.

**Buku sendiri:**
1. **Produktif → Buku → Tambah → Buku**, pilih jenis dan sampul, beri judul.
2. Ketuk garis mana pun dan tulis. Tulisan yang tidak muat pindah sendiri ke halaman berikutnya.
3. Pindahkan kotak: di HP tahan lalu geser, di laptop tarik pegangan di kirinya.
4. **⋯ → Ubah buku → Tautkan ke jadwal**: selama jadwalnya berjalan, Hari Ini menampilkan **Buka catatan**.
5. **Bagikan**: cetak atau simpan PDF, atau salin ke ruang tim.

**Workspace:**
1. **Produktif → Buku → Tambah → Papan tulis** → pilih template. Coretan tersimpan otomatis (offline juga) dan terkirim ke server tiap 10 detik.
2. Sisipkan gambar lewat toolbar editor atau seret file ke kanvas. Gambar ikut tersinkron ke perangkat lain dan tersedia offline setelah dibuka sekali; daftar whiteboard menampilkan thumbnail.
3. Tombol **Rumus** (Σ) di editor: ketuk papan ketiknya, atau ketik `akar`, `^2`, dan `/`. Ketuk dua kali pada rumus untuk mengubahnya.
4. Tombol **Rancang** (di HP: **+ → Rancang**): pilih bingkai HP atau laptop, lalu tambahkan tombol, isian, kartu, daftar, gambar, atau menu atas. Di laptop komponennya juga bisa ditarik ke papan.
   Tab **Gaya** di panel yang sama mengatur posisi, ukuran, putaran, sudut, warna, garis, dan teks benda yang dipilih, serta meratakannya ke bingkai. Di HP ketuk ikon palet. Warna yang sering dipakai bisa disimpan di **Warna proyek**. Kotak, lingkaran, dan wajik bisa diberi gradasi dan bayangan; bingkai bisa diberi latar.
   Tombol **Lapisan** (di HP: **+ → Lapisan**) menampilkan semua isi papan: pilih, cari, ganti nama, kunci, sembunyikan, ubah urutan, atau pindahkan ke bingkai lain.
5. Tombol **Ekspor** di editor: PNG, SVG, `.blb` (file Lazybreaker), atau `.excalidraw` (bisa dibuka di excalidraw.com). Web = unduhan, Android = lembar bagikan, Windows = dialog simpan.
6. **Tambah → Buka berkas papan tulis** membuka `.blb`/`.excalidraw` (maks 50 MB) sebagai whiteboard baru.
7. Di rincian tugas, buka **Gambar, buku, dan perkiraan waktu** → **Pilih gambar** → pilih papan dan bingkainya. Gambarnya jadi sampul tugas dan berubah saat papannya diubah; ketuk gambarnya untuk membuka papan di bingkai itu. **Pengaturan → Fokus → Catat waktu di papan tulis**: pilih jenis kegiatan agar waktu menggambar masuk catatan waktu.

**Ruang Tim:**
1. **Buat atau gabung tim** (PC: sidebar, HP: **Lainnya**) → **Buat tim** (nama + warna), atau tempel tautan undangan.
2. Buka timnya → foto anggota di kanan atas → **Undang** → pilih peran → **Buat undangan** → salin/bagikan tautan (tampil sekali). Isi email bila undangan hanya untuk satu akun; penerima melihatnya di atas halaman **Produktif**.
3. Penerima membuka tautan → masuk → baca layar persetujuan → centang → **Bergabung**.
4. Tim berisi **Tugas**, **Rapat**, dan **Buku**: di PC pilihannya di bawah nama tim di sidebar, di HP di atas halaman. Setiap tim punya satu papan yang langsung ada. **Saring** memilih menurut orangnya, tenggat, prioritas, atau label. Saat menambah tugas, pilih siapa yang mengerjakan. Komentar ada di rincian tugas (ketik `@` untuk menyebut anggota).
5. Foto anggota di kanan atas membuka satu panel untuk anggota dan pengaturan: atur peran (pilih **Pemilik** untuk memindahkan kepemilikan), nama, warna, dan batas tidak ada aktivitas, atau keluar dan hapus ruang. Waktu fokus minggu ini dan riwayat ada di panel yang sama.

**Tracking Tim:**
1. Di papan ruang tim, tekan ▶ pada tugas → pilih jenis → **Mulai**. Timer ruang tim selalu terhubung ke tugas.
2. Tinggalkan perangkat lebih dari 5 menit (bisa diatur per ruang). Saat kembali muncul pertanyaan: **Jangan dihitung** · **Tetap hitung** · **Jangan dihitung, hentikan timer**.
3. Halaman tim → foto anggota di kanan atas: siapa yang sedang mengerjakan apa, dan waktu fokus minggu ini. **Laporan lengkap** berisi jam per anggota, tugas, atau hari → **Unduh laporan**.
4. **Hari Ini** menampilkan "Timmu sekarang" dengan nama yang sedang online; ketuk untuk membuka panel anggotanya.

**Keuangan:**
1. **Keuangan** (navigasi bawah) → pilih penghasilan **Tetap** (isi tanggal gajian) atau **Tidak tetap** → **Mulai**. Pos awal penghasilan tetap: Kebutuhan 50% (Makan, Transport, Tagihan), Tabungan 20%, Keinginan 20%, Sedekah 10%.
2. Saat gajian, tekan **Catat Rp…** pada pertanyaan "Gaji bulan ini sudah masuk?", atau **Uang masuk** untuk nominal lain. Uangnya langsung terbagi ke pos.
3. **Uang keluar** → isi nominal → pilih pos → **Simpan**. Sisa pos dan jatah per harinya tertulis sebelum disimpan. Salah catat? Tekan **Urungkan**, atau buka catatannya di **Riwayat**.
4. Ketuk sebuah pos untuk melihat rinciannya atau **memindahkan uang** ke pos lain. **Pembagian uang** mengatur bagian tiap pos, **Target** untuk tabungan, dan **Laporan** untuk melihat uangmu habis ke mana (bisa diunduh sebagai CSV). Tanggal gajian ada di **Pengaturan → Keuangan**, pengingatnya di **Pengaturan → Pengingat**.

**Lazy Guard (Android):**
1. **Alarm & Kunci → Atur kunci aplikasi.** Setiap izin didahului layar penjelasan: Akses penggunaan → Tampil di atas aplikasi lain → Notifikasi → baterai (dengan panduan sesuai merek HP). Izin yang sudah ada tidak ditanyakan lagi.
2. Pilih aplikasi yang dibatasi (game/sosmed/video sudah dicentang sebagai saran; telepon, SMS, peta, dan Lazybreaker tidak tampil karena tidak pernah dikunci) → pilih **Waktu Santai tiap hari** → **Coba kunci** lalu buka salah satu aplikasi itu dalam 1 menit.
3. **Alarm & Kunci** menampilkan alarm berikutnya, semua alarm, dan sisa Waktu Santai dari semua perangkat. Ketuk **Rincian** untuk grafik 7 hari dan asal jatahnya, atau **Atur** di Aplikasi yang dibatasi untuk memberi satu aplikasi batasnya sendiri.
4. **Alarm & Kunci → tombol pengaturan**: jatah harian dan penyesuaiannya, peringatan sebelum habis, sisa ke besok, Kunci malam, Buka darurat, **Selalu boleh dibuka** (mis. aplikasi bank), dan nyala atau mati di perangkat ini.
5. Semua izin Android beserta statusnya ada di **Pengaturan → Izin di HP ini**.
6. Kunci per jadwal diatur di jadwalnya: **Game dan sosmed** (masih bisa dibuka darurat) atau **Hampir semua** (sampai jadwalnya selesai, mis. tidur).

**Lazy Guard (Windows):**
1. **Alarm & Kunci → Atur kunci aplikasi.** Tanpa langkah izin: cara kerja → pilih aplikasi (jendela yang sedang terbuka + Start Menu, atau pilih `.exe` sendiri) → Waktu Santai tiap hari → **Coba kunci** (layar kunci 10 detik).
2. Saat Waktu Santai habis atau jadwal fokus/ketat berjalan, aplikasi terbatas diminimalkan dan layar blokir menutupi layar. Jadwal **Ketat** atau membuka lagi 3× dalam 5 menit = aplikasi ditutup setelah hitung mundur 10 detik.
3. **Ikon tray** menampilkan sisa Waktu Santai; **Jeda kunci 15 menit** meminta konfirmasi dan tercatat di statistik. ✕ menyembunyikan jendela ke tray; keluar lewat menu tray.
4. Selama Guard menyala, Lazybreaker ikut berjalan saat Windows menyala (hanya ikon tray).

### Cara kerja Rust Lazy Guard Windows (analogi Laravel)

| File (`apps/app/src-tauri/src/guard/`) | Tugas | Mirip di Laravel |
|---|---|---|
| `commands.rs` | Perintah yang dipanggil JavaScript (`platform.guard.*`) | Controller |
| `service.rs` | Thread yang tiap 1 detik melihat jendela depan lalu menjalankan keputusan | Queue worker yang tidak pernah berhenti |
| `engine.rs` + `decision.rs` | Logika murni: blokir/peringatan/tutup paksa dari kuota & jadwal (`decision.rs` = salinan `decideBlock`) | Service class murni yang dites unit |
| `store.rs` | Simpan konfigurasi, pemakaian, event di `guard.json` | `Storage::put()` file JSON + cache |
| `win.rs` | Memanggil API Windows (jendela depan, minimalkan, tutup, idle) | Driver/adapter (mis. driver mail SMTP) |
| `os.rs` | Kontrak OS; di Mac/Linux diisi versi palsu agar tes jalan | Interface + fake di test (`Mail::fake()`) |

Alurnya sama dengan Android: aplikasi web menghitung kuota → `guard_apply_config` → engine bekerja offline → `guard_pull_usage` menarik pemakaian & event untuk disinkron ke Supabase.

### Cara kerja Keuangan (analogi Laravel)
- **`allocate()`** di `packages/core/src/finance` mirip *service class* murni: menerima nominal + aturan pos, mengembalikan pembagian. Tidak menyentuh database, jadi dites seperti unit test service di Laravel.
- **Hasil pembagian disimpan di kolom JSON** `finance_incomes.allocation`, seperti menyimpan snapshot harga di `order_items` agar perubahan aturan tidak mengubah transaksi lama.
- **Penutupan periode** seperti *scheduled command* yang idempoten: `FinanceSync` menghitung ulang semua penutupan dari data, lalu hanya menulis yang berubah (mirip `updateOrCreate` dengan kunci unik). Index unik di database menjaga agar dua perangkat tidak menggandakan.

### Cara kerja Kotlin Lazy Guard (analogi Laravel)

Kode native ada di `apps/app/android/app/src/main/java/com/oktapratama/lazybreaker/guard/`. Kalau terbiasa Laravel, padanannya kira-kira begini:

| File Kotlin | Tugas | Mirip di Laravel |
|---|---|---|
| `GuardPlugin.kt` | Jembatan dari JavaScript (`platform.guard.*`) ke native | Controller: menerima request, memanggil service, mengembalikan JSON |
| `GuardService.kt` | Berjalan terus di latar (foreground service), tiap 1–3 detik melihat aplikasi yang sedang dibuka lalu memutuskan blokir/peringatan | Queue worker (`php artisan queue:work`) yang tidak pernah berhenti |
| `DecisionEngine.kt` | Aturan blokir murni (tanpa Android), salinan 1:1 `decideBlock` di TypeScript | Class service/policy biasa yang mudah di-unit-test |
| `GuardStore.kt` (DataStore) | Simpan konfigurasi & status kecil (aktif, darurat terpakai) | `cache()` / `config()` yang tersimpan di file |
| `UsageDatabase.kt` (Room) | Tabel lokal pemakaian per aplikasi & event | Eloquent model + migration, tapi SQLite di HP |
| `BlockActivity.kt` | Layar blokir penuh di atas aplikasi lain | View Blade yang dirender ke layar, plus tombol aksi |
| `BootReceiver.kt` | Menyalakan Guard lagi setelah HP restart/ganti zona waktu | Event listener (`Event::listen`) untuk event sistem |
| `GuardHealth.kt` (WorkManager) | Tiap 15 menit memeriksa izin & service masih hidup | Task Scheduler (`$schedule->everyFifteenMinutes()`) |

Alurnya: aplikasi web menghitung kuota & jadwal → `applyConfig` (seperti mengirim job dengan payload JSON) → `GuardService` memakai konfigurasi itu tanpa perlu internet → pemakaian & event ditarik balik lewat `pullUsage` lalu tersinkron ke Supabase.

**Wake Up (Android):**
1. **Alarm & Kunci → Tambah alarm** (atau dari akhir onboarding), lalu **Lengkapi izin** bila diminta. Tiap izin didahului penjelasan: Alarm tepat waktu → Tampil penuh saat terkunci → Notifikasi → Kamera.
2. Pilih **Waktu bunyi** (Jam tetap / Ikut jadwal / Ikut sholat), kapan berbunyinya, dan **Cara mematikan** (wajah, soal hitungan, atau keduanya). Namanya boleh kosong. *Suara dan tunda* berisi suara yang bisa didengarkan dulu, volume, getar, dan tunda. Di atas **Simpan** selalu tertulis kapan alarmnya berbunyi.
3. **Uji bunyi** (di tombol pengaturan Alarm & Kunci) memutar alarm 5 detik. Saat alarm sungguhan berbunyi: tekan *Matikan alarm* → selesaikan tantangannya → **Layar pagi** terbuka (kegiatan pertama, lalu yang berikutnya).
4. Sedang sakit? **Mode Sakit** di tombol pengaturan Alarm & Kunci mengganti tantangan wajah dengan soal hitungan selama 24 jam.
5. Di rumah sakit atau tempat tenang? **Jangan bunyikan** di panel alarm. Kalau sudah telanjur berbunyi, tahan **Darurat** 3 detik.

**Senyap otomatis (Android):** Alarm & Kunci → nyalakan **Senyap saat ada jadwal** → beri izin Jangan Ganggu → ketuk kartunya untuk memilih kategori atau jadwal, getar atau senyap, dan siapa yang tetap boleh menelepon. Untuk satu jadwal saja: buka jadwalnya → Opsi lainnya → **Suara HP**.

### Cara kerja Kotlin Wake Up (analogi Laravel)

Kode native ada di `apps/app/android/app/src/main/java/com/oktapratama/lazybreaker/wakeup/`.

| File Kotlin | Tugas | Mirip di Laravel |
|---|---|---|
| `WakeAlarmPlugin.kt` | Jembatan dari JavaScript (`platform.wakeAlarm.*`): terima konfigurasi, tarik log | Controller |
| `AlarmPlanner.kt` + `WakeConfig.kt` | Logika murni: kapan alarm berikutnya berbunyi | Service class murni yang dites unit |
| `WakeScheduler.kt` + `AlarmReceiver.kt` + `WakeBootReceiver.kt` | Mendaftarkan jam ke `AlarmManager.setAlarmClock`, dan mendaftar ulang setelah reboot/ganti zona/update | Task Scheduler + event listener |
| `RingService.kt` + `TonePlayer.kt` | Membunyikan alarm (foreground service), volume, getar, timeout | Job yang sedang berjalan di queue worker |
| `AlarmActivity.kt` | Layar alarm di atas layar kunci, urutan tantangan | View Blade + controller form verifikasi |
| `CameraChallengeRunner.kt` | Kamera depan + deteksi wajah di HP; tiap frame dianalisis lalu langsung dibuang | Middleware yang memeriksa request lalu membuangnya |
| `FaceLiveness.kt`, `ChallengeGuards.kt`, `ChallengePlan.kt` | Aturan lulus/gagal & fallback, tanpa kode Android | Rule validasi kustom (`Rule` class) yang dites unit |
| `WakeStore.kt` + `WakeLogBook.kt` | Simpan konfigurasi & log bangun di `wake.json` | `Storage::put()` + tabel log |

Alurnya sama dengan Guard: aplikasi web menghitung jam bunyi 7 hari ke depan → `applyConfig` → alarm berbunyi tanpa internet → log ditarik lewat `pullLogs` → tersinkron ke `wake_logs` + check-in.

**Saran mingguan (AI Coach):**
1. **Perkembangan** → *Mau saran dari AI seminggu sekali?* → baca daftar data yang dikirim → nyalakan tambahan bila mau → **Nyalakan saran mingguan**.
2. **Buat sekarang**, atau tunggu laporan otomatis pada hari & jam di **Pengaturan → Saran mingguan**. Laporan yang dibuat Senin sampai Rabu membaca minggu sebelumnya.
3. Di laporannya: ringkasan (*ditulis AI* atau *disusun otomatis*), saran yang bisa **Terapkan** atau **Abaikan** (keduanya bisa diurungkan), lalu angka minggu itu yang selalu dihitung aplikasi.

### Cara kerja Edge Function saran mingguan (analogi Laravel)

| Bagian | Tugas | Mirip di Laravel |
|---|---|---|
| `packages/core/src/coach/` | Hitung metrik agregat, susun prompt, validasi balasan AI (Zod), clamp angka, laporan template, aturan "1 laporan per minggu" | *Service class* + *Form Request* validasi, dites unit tanpa database |
| `pnpm coach:bundle` → `supabase/functions/_shared/coach-core.js` | Menggabungkan logika core jadi satu file JS yang bisa dibaca Deno | `npm run build` sebelum deploy |
| `supabase/functions/coach-weekly/index.ts` | Adaptor tipis: cek JWT/rahasia cron, ambil data dengan service role, panggil Claude, simpan ke `coach_reports` | Controller tipis yang memanggil service |
| Migration `coach_cron` (pg_cron + pg_net + Vault) | Tiap jam memanggil fungsi; fungsi memilih pengguna yang jadwalnya sudah tiba | `$schedule->hourly()` yang memanggil URL dengan token rahasia |
| `coach_reports` (RLS tanpa INSERT untuk pengguna) | Laporan hanya bisa dibuat server; pengguna hanya mengubah status | Policy yang melarang `create` tapi mengizinkan `update` |
| Migration `storage_cleanup` + `supabase/functions/storage-cleanup/index.ts` | SQL `storage_orphans()` mendaftar file yang tidak dipakai > 30 hari; fungsi menghapusnya tiap Minggu (uji coba sampai dimatikan) | Query yang mencari file tanpa record + `$schedule->weekly()` yang memanggil `Storage::delete()` |

> 🚧 Panduan per fitur ditambahkan setiap fase selesai.

---

## 🧪 Testing

```bash
pnpm verify          # lint (ESLint + Prettier) + typecheck + unit test + build web
pnpm test            # unit test semua paket (Vitest)
cd apps/app/src-tauri && cargo test && cargo clippy --all-targets -- -D warnings   # Windows
```

Kode Win32 Lazy Guard hanya terkompilasi untuk Windows. CI [`windows.yml`](.github/workflows/windows.yml) menjalankan `cargo test` + `clippy` di `windows-latest` dan mengunggah installer NSIS sebagai artifact. Dari Mac/Linux bisa dicek kompilasinya (butuh `llvm-rc` di PATH):

```bash
rustup target add x86_64-pc-windows-msvc
cd apps/app/src-tauri && cargo clippy --target x86_64-pc-windows-msvc --all-targets -- -D warnings
```

Database (butuh Docker):

```bash
pnpm db:reset        # terapkan ulang semua migration dari nol
pnpm db:test         # 494 tes pgTAP: RLS semua tabel, Coach (1 laporan/minggu, cron per jam via Vault, pengguna tidak bisa memicu cron), ruang & peran, ruang tim (undangan, persetujuan, satu owner, komentar, riwayat), tracking tim (sesi wajib kartu, siapa melihat sesi siapa, kanal status privat), constraint, trigger, view, storage, katalog buku + password admin
pnpm db:types        # generate packages/db/src/database.types.ts setelah migration baru
pnpm test:int        # sinkronisasi + Storage/katalog buku terhadap Supabase lokal (dilewati jika mati)
```

E2E web (butuh Supabase lokal menyala; sekali saja: `pnpm --filter @lazy-breaker/app exec playwright install chromium`):

```bash
pnpm test:e2e        # Playwright: katalog buku → baca → progres di server; jadwal → bentrok → Hari Ini/Agenda → check-in di server; kartu → timer → Perkembangan & skor → sesi di server; whiteboard → tabel → `.blb` di Storage → gabung per elemen → salinan konflik; bingkai papan tim → sampul kartu → anggota lain menyunting → sampul berubah; panel Rancang → komponen tersimpan di dalam bingkainya; ruang tim: A mengundang → B setuju & bergabung → B memindah kartu → A melihatnya; tracking tim: B menyalakan timer → A melihat status < 3 detik → laporan cocok dengan sesi mentah; Realtime pribadi: jadwal dari perangkat lain muncul < 5 detik tanpa loop bel
```

Tes E2E membuat akun uji sendiri lalu menghapusnya lagi, dan hanya mau berjalan ke Supabase lokal.

Saran mingguan (Edge Function `coach-weekly`):

```bash
pnpm coach:bundle    # wajib setelah mengubah packages/core: bundle ulang logika Coach untuk Edge Function (dicek tes coach-bundle)
pnpm exec supabase functions serve coach-weekly --env-file <file-env>   # jalankan fungsi di Supabase lokal (Docker)
```

`<file-env>` berisi `COACH_CRON_SECRET`, dan bila ingin memanggil Claude, `ANTHROPIC_API_KEY` + `AI_MODEL`. Tanpa kunci, laporan memakai template.

```bash
pnpm --dir apps/app test:e2e:offline   # build produksi dengan service worker: tab baru dibuka tanpa internet, perubahan terkirim saat online
pnpm --dir apps/app test:e2e:csp   # E2E yang sama di build produksi dengan CSP Tauri sebagai <meta>: memastikan CSP tidak merusak fitur
```

Android (butuh `ANDROID_HOME` = folder Android SDK, dan JDK 21 di `JAVA_HOME`):

```bash
pnpm android:sync
cd apps/app/android && ./gradlew testPlayDebugUnitTest assemblePlayDebug assembleSideloadDebug lintPlayDebug
```

APK di `app/build/outputs/apk/{play,sideload}/debug/` (hanya ARM: arm64-v8a & armeabi-v7a; emulator di Mac Apple Silicon sudah arm64). `testPlayDebugUnitTest` menjalankan JUnit atas **fixture yang sama** dengan Vitest (`packages/core/fixtures/guard-decisions.json`, 48 kasus), jadi keputusan blokir Kotlin dan TypeScript dijamin sama. Flavor: `play` (Google Play) dan `sideload` (APK langsung); bedanya `BuildConfig.STORE` dan izin `USE_EXACT_ALARM` (Wake Up) yang hanya ada di `sideload`.

Melihat log di HP: `adb logcat -s LazyGuard:*` (Lazy Guard), `adb logcat -s LazyWake:*` (Wake Up).

Checklist uji manual (HP fisik & Windows): [`docs/blueprint/10-testing-rilis.md`](docs/blueprint/10-testing-rilis.md#4-checklist-uji-manual-hp-fisik--windows); pengingat & jadwal Fase 3: [`docs/manual-tests/fase-3-jadwal.md`](docs/manual-tests/fase-3-jadwal.md); produktif Fase 4: [`docs/manual-tests/fase-4-produktif.md`](docs/manual-tests/fase-4-produktif.md); Lazy Guard Fase 6: [`docs/manual-tests/fase-6-guard-android.md`](docs/manual-tests/fase-6-guard-android.md); Lazy Guard Windows Fase 7: [`docs/manual-tests/fase-7-guard-windows.md`](docs/manual-tests/fase-7-guard-windows.md); Wake Up Fase 8: [`docs/manual-tests/fase-8-wake-up.md`](docs/manual-tests/fase-8-wake-up.md); AI Coach Fase 9: [`docs/manual-tests/fase-9-ai-coach.md`](docs/manual-tests/fase-9-ai-coach.md).

---

## 🗄 Struktur Tabel

> Migration: `supabase/migrations/` (32 file). Tabel tersinkron + tabel online (lihat `AllInThis/Tech.md`), 151 policy RLS di `public` + 2 policy kanal Realtime privat, 2 view, 5 bucket Storage privat. Tabel ruang tim dan tabel Ruang Pribadi (kecuali `devices` dan log) terdaftar di publication Realtime.

Semua tabel memakai **Row Level Security** (`user_id = auth.uid()`; isi **ruang** seperti board & whiteboard: anggota ruang membaca, editor ke atas menulis; katalog buku: dibaca semua pengguna, ditulis admin). Skema lengkap: [`docs/blueprint/02-database.md`](docs/blueprint/02-database.md).

| Kelompok | Tabel | Kolom penting |
|---|---|---|
| Inti | `profiles` | `display_name`, `avatar_path`, `headline`, `bio`, `cover`, `show_stats`, `timezone`, `day_start_time`, `latitude`, `longitude` |
| | `user_settings` | `schedule`, `guard`, `productivity`, `wakeup`, `coach`, `finance`, `assistant`, `ui` (JSON) |
| | `devices` | `platform`, `name`, `capabilities`, `last_seen_at` |
| Ruang | `spaces` | `kind` (personal/team), `name`, `color` — setiap akun punya 1 Ruang Pribadi |
| | `space_members` | `space_id`, `user_id`, `role` (owner/admin/editor/viewer), `consented_at` — anggota baru hanya lewat undangan, tepat 1 owner |
| | `space_invites` | `space_id`, `email` (null = tautan), `role`, `token_hash` (SHA-256), `expires_at`, `max_uses`, `revoked_at` — online saja, tidak disinkronkan |
| | `card_comments` | `space_id`, `card_id`, `body`, `mentions` (anggota yang disebut) |
| | `card_attachments` | `space_id`, `card_id`, `name`, `url` atau `file_path`, `mime_type`, `size_bytes` |
| | `space_projects` | `space_id`, `name`, `budget` (rupiah, boleh kosong) |
| | `space_money` | `space_id`, `project_id` (null = Umum), `card_id`, `kind` (in/out), `amount`, `entry_date`, `note`, `receipt_path` |
| | `space_activity` | `space_id`, `user_id` (pelaku), `kind`, `ref_table`, `ref_id`, `payload` — ditulis trigger, hanya ditambah; sejak 5C juga sesi dimulai/selesai & idle dibuang/dihitung |
| Jadwal | `events` | `kind` (routine/recurring/step/once/sleep), `start_date`, `start_time`, `duration_minutes`, `rrule`, `anchor_event_id`, `priority`, `guard_mode` |
| | `event_exceptions` | `event_id`, `occurrence_date`, `action` |
| | `checkins` | `source`, `event_id`/`prayer`, `occurrence_date`, `status` |
| Produktif | `activity_types` | `slug`, `name`, `icon`, `color`, `is_productive`, `weight` (0–2) |
| | `goals` | `activity_type_id`, `period`, `target_minutes` |
| | `boards` / `board_columns` / `cards` | `space_id`, `position`, `is_done_column`, `due_at`, `checklist`, `labels`, `assignee_id`, `linked_whiteboard_frame_id` |
| | `activity_sessions` | `space_id`, `activity_type_id`, `card_id`, `source` (timer/pomodoro/manual/…), `started_at`, `ended_at` (null = berjalan, maks. 1 per akun), `paused_seconds`, `active_seconds`, `idle_seconds`, `idle_kept_seconds`, `note`, `focus_rating` — di ruang tim wajib `card_id`; Owner/Admin ruang ikut membaca |
| Buku | `books` | `title`, `format`, `catalog_id`, `file_path` (`catalog/…`), `cover_path`, `total_pages` |
| | `reading_progress` | `book_id`, `location`, `percent`, `finished_at`, `device_id` |
| | `book_annotations` | `kind` (bookmark/highlight/note), `location`, `excerpt`, `note`, `color` |
| | `book_catalog` _(online)_ | `title`, `author`, `format`, `file_path`, `cover_path`, `file_size_bytes` (tulis: admin + password ≤ 15 menit) |
| | `app_admins` _(online)_ | `user_id` (diisi lewat SQL) |
| Ruang | `space_meetings`, `space_meeting_replies` | `title`, `start_date`, `start_time`, `rrule`, `link`; `answer` per anggota |
| Workspace | `notebooks`, `notebook_pages` | `title`, `template`, `cover`; `position`, `content`, `plain_text` |
| Workspace | `whiteboards` | `space_id`, `scene_path` (`.blb` di Storage), `version`, `thumbnail_path` |
| | `whiteboard_files` | `excalidraw_file_id`, `storage_path` |
| | `design_components` | `name`, `content` (potongan rancangan milik sendiri) |
| | `whiteboard_frames` | `whiteboard_id`, `element_id`, `name`, `image_path`, `image_dark_path`, `content_hash`, `removed_at` |
| Lazy Guard | `guard_apps` | `device_id`, `app_id`, `category`, `daily_cap_minutes` |
| | `app_usage_daily` | `usage_date`, `app_id`, `foreground_seconds` |
| | `quota_ledger` | `ledger_date`, `delta_minutes`, `reason` |
| | `guard_events` | `kind`, `app_id`, `occurred_at` |
| Keuangan | `finance_pockets` | `parent_id` (maks. 2 tingkat), `rule` (fixed/percent/remainder), `rule_value` (rupiah / basis poin), `priority`, `is_daily`, `due_day`, `rollover` |
| | `finance_incomes` | `amount`, `period_start`, `kind` (salary/other), `allocation` (hasil pembagian) |
| | `finance_expenses` | `pocket_id`, `amount`, `spent_at`, `note` |
| | `finance_transfers` | `from_pocket_id`, `to_pocket_id`/`to_goal_id`, `amount`, `kind` (manual/rollover), `period_start` |
| | `finance_goals` | `name`, `target_amount`, `due_date`, `is_done` |
| Wake Up | `wake_alarms` | `time_mode`, `alarm_time`, `repeat_days`, `challenges` |
| | `wake_logs` | `scheduled_for`, `dismissed_by`, `challenge_results` |
| Coach | `coach_reports` | `period_start`, `period_end`, `metrics` (angka agregat), `summary`, `wins`, `patterns`, `suggestions` (+ status per saran), `suggested_base_quota_minutes`, `status`, `model`; unik per pengguna per minggu, hanya server yang bisa membuat |
| Asisten | `assistant_limits` | `money_access`, `plans_access`, `photos_per_day`, `messages_per_day`, `monthly_budget_micros`; satu baris, diubah admin |
| | `assistant_usage` | `usage_date`, jumlah foto, pesan, dan biaya per pengguna; tanpa isi percakapan |
| | `assistant_quotas` | jatah foto dan pesan khusus satu orang |
| Admin | `admin_actions` | `actor_id`, `target_id`, `action`, `detail`; riwayat tindakan admin |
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
```

---

## 📬 Kontak

**Okta Pratama** · Web Developer, Probolinggo, Indonesia

- 🌐 Portfolio: [okta-pratama.github.io](https://okta-pratama.github.io)
- ✉️ Email: [oktxip@gmail.com](mailto:oktxip@gmail.com)
- 🐙 GitHub: _(tambahkan tautan profil)_
- 📚 Proyek sebelumnya: [Insbook](https://insbook.vercel.app)
