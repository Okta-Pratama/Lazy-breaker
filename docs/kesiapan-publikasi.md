# Kesiapan Publikasi: Daftar Kekurangan

> Audit 2026-12-23 pada branch `feat/ux-awam` (poin 1 & 2 sudah termasuk). Belum ada kode yang diubah oleh audit ini.
> Cara memeriksa: membaca kode & konfigurasi, mencoba sebagai pengguna baru di Supabase lokal (daftar → onboarding → semua halaman, HP 375 px dan PC 1440 px), membuka website produksi, `pnpm audit`, dan dokumen resmi Google/Supabase.
> **Tidak diperiksa:** HP Android fisik, laptop Windows, dan dashboard Supabase cloud.

**Pengerja:** 🤖 = bisa dikerjakan Claude · 👤 = harus pemilik · 🤝 = berdua (Claude menyiapkan, pemilik memasang/memutuskan)

## Kesimpulan
- **Web** paling dekat ke publik. Penghalangnya: email pendaftaran, hapus akun, kebijakan privasi, dan bug di bagian A.
- **Android** belum layak dibagikan: belum pernah dipasang di HP fisik dan waktu sholat tidak bisa jalan.
- **Windows** belum layak dibagikan: belum pernah dijalankan di Windows sungguhan.

## A. Wajib beres sebelum dibuka untuk umum

| No | Kekurangan | Bukti | Pengerja |
|---|---|---|---|
| A1 | **Orang asing kemungkinan besar tidak bisa daftar.** Konfirmasi email wajib, tetapi email bawaan Supabase hanya terkirim ke anggota tim project, maksimal 2 email per jam. Butuh SMTP sendiri dan sebaiknya domain sendiri | Pengaturan Auth cloud: konfirmasi email aktif. Tidak ada catatan SMTP di repo; **cek di dashboard** | 🤝 |
| A2 | **Tidak ada hapus akun.** Google Play mewajibkan jalur hapus akun di dalam aplikasi **dan** lewat tautan web | Pengaturan hanya punya Keluar. Tempatnya sudah ada: bagian Akun di Pengaturan | 🤖 |
| A3 | **Tidak ada Kebijakan Privasi dan Syarat Pemakaian**, padahal aplikasi menyimpan jadwal, lokasi, keuangan, pemakaian aplikasi, dan memakai kamera. Halaman daftar juga tidak meminta persetujuan | `/privacy` di website hanya membuka halaman utama; tidak ada teksnya di i18n | 🤝 |
| A4 | **Waktu sholat di Android belum bisa memakai lokasi.** Aplikasi tidak mendeklarasikan izin lokasi. Pilihan kota manual sudah ada di onboarding dan Pengaturan, jadi pengguna tidak lagi buntu | `AndroidManifest.xml` tanpa `ACCESS_*_LOCATION` | 🤖 |
| A5 | **Tautan konfirmasi & reset email dari aplikasi Android/Windows salah alamat.** Tautannya mengarah ke alamat internal aplikasi, bukan website atau aplikasi | `auth-service.ts`: `redirectBase` = `window.location.origin`; deep link belum dipasang | 🤖 |
| A6 | **Uji manual belum ada satu pun yang dilaporkan selesai**, termasuk alarm Wake Up dan pemblokiran Guard, dua fitur yang paling merugikan kalau gagal | `docs/manual-tests/` (12 checklist) | 👤 |
| A7 | **Dua fungsi belum di cloud** (`coach-weekly`, `storage-cleanup`). Saran mingguan gagal bila tombolnya ditekan, pembersih file belum jalan. Migration-nya sudah terkirim 2026-12-29 | `Condition.md` §1 & §4 | 🤝 |
| A8 | ✅ **Selesai 2026-12-23 (About #156).** Dulu: ikon dan splash Android masih gambar bawaan Capacitor, ikon Windows masih logo oranye lama | `mipmap-*`, `drawable-*/splash.png`, `src-tauri/icons` | 🤖 |
| A9 | **Papan tugas rusak di HP.** Halaman selebar 686 px di layar 375 px; formulir "Tambah kolom" terpotong | Diukur ulang 2026-12-24: masih meluber 312 px. Sudah diperbaiki 2026-12-25 (`137b977`). Dua halaman lain yang dulu ikut meluber (T6 di [kekurangan-tampilan.md](kekurangan-tampilan.md)) sudah beres | 🤖 |
| A10 | **Menu Buku kosong untuk pengguna umum.** Buku hanya bisa ditambah admin, dan pengguna tidak bisa mengunggah buku sendiri. Isi dulu dengan buku domain publik/berizin, atau izinkan unggah pribadi, atau sembunyikan menunya | Teks "Buku yang ditambahkan admin akan muncul di sini" | 👤 lalu 🤖 |

## B. Aturan toko & hukum

| No | Kekurangan | Pengerja |
|---|---|---|
| B1 | **Verifikasi developer Android sudah berlaku di Indonesia sejak 30 September 2026.** APK yang dibagikan langsung pun harus terdaftar atas developer terverifikasi. Tanpa itu, pengguna harus lewat ADB atau alur lanjutan yang rumit. Ada jalur hobi terbatas 20 perangkat | 👤 |
| B2 | **Akun Play pribadi baru wajib uji tertutup:** minimal 12 penguji selama 14 hari berturut-turut sebelum boleh rilis publik | 👤 |
| B3 | Formulir Play Console: Data Safety, izin Usage Access, foreground service khusus, alarm tepat waktu, notifikasi layar penuh, rating konten. Beberapa izin ditinjau manual dan bisa ditolak | 🤝 |
| B4 | Aset toko belum ada: ikon 512 px, gambar fitur, tangkapan layar, deskripsi singkat & panjang | 🤖 |
| B5 | Tanda tangan rilis Android (keystore) belum dibuat. Wajib dicadangkan di dua tempat | 👤 |
| B6 | Installer Windows belum ditandatangani, jadi SmartScreen akan memperingatkan pengguna | 👤 |
| B7 | **Pendaftaran PSE Komdigi:** perlu dicek apakah aplikasi ini memenuhi kriteria wajib daftar. Saya tidak menemukan jawaban pasti untuk aplikasi perorangan | 👤 |
| B8 | Halaman lisensi pihak ketiga belum ada di aplikasi (Excalidraw, foliate-js, PDF.js, MathLive, MathJax, font). Repo GitHub publik tetapi tanpa file `LICENSE` | 🤝 |

## C. Kurang sesuai (bug & salah perilaku)

> Status 2026-12-24: bagian C, D, dan E dikerjakan di branch `feat/ux-awam` (About #158). ✅ = selesai; sisanya menunggu pemilik.

| No | Masalah | Pengerja |
|---|---|---|
| C1 | **Jadwal tidur bawaan 22.30–05.30 menutupi Subuh.** Akibatnya muncul "Tidak ada celah untuk Subuh" setiap hari selama 90 hari. Dengan 4 jadwal contoh, daftar Bentrok berisi 70 baris dan halaman Jadwal di HP sepanjang ±9.300 px | ✅ |
| C2 | Bentrok sholat ditulis satu baris per tanggal, tidak digabung seperti bentrok jadwal biasa | ✅ |
| C3 | **Beberapa halaman di PC masih sempit di tengah seperti HP** (sisa poin 2 yang terlewat): Pengaturan Jadwal & Sholat, Jadwal baru, detail jadwal, halaman pagi Wake Up | ✅ |
| C4 | **Kotak centang masih biru terang bawaan browser**, di luar palet charcoal + sand | ✅ |
| C5 | Warna ungu/toska di grafik & ikon aktivitas serta warna-warni di pos Keuangan masih ada. Saya anggap warna data, tetapi mungkin tetap terasa ramai | ✅ diredupkan (About #161) |
| C6 | Kalender minggu tidak menandai hari ini dan tidak menandai jadwal yang bentrok | ✅ |
| C7 | Lokasi tampil sebagai angka `-6.20, 106.80`, bukan nama kota | ✅ |
| C8 | Akun yang baru dibuat malam hari langsung diminta check-in sholat dan jadwal dari pagi (sebelum akunnya ada) | ✅ |
| C9 | Landing menulis "tersinkron di HP, PC, dan web", padahal Android & Windows masih "Segera hadir". "Tetap bisa dipakai offline" di web hanya benar selama tab belum ditutup | ✅ |
| C10 | Email dari sistem berbahasa Inggris, memakai template dan nama pengirim bawaan | 🤝 template Indonesia siap di `supabase/templates/`; tinggal ditempel di dashboard + SMTP |
| C11 | Nomor versi tidak seragam: 0.0.0 (paket), 0.1.0 (Windows), 1.0 (Android) | ✅ |

## D. Kurang nyaman

| No | Masalah | Pengerja |
|---|---|---|
| D1 | Tiga tombol "Selesai / Telat / Lewati" berulang di setiap baris jadwal; daftar jadi panjang dan berat dilihat | ✅ |
| D2 | Jadwal hari ini mulai dari Subuh, jadi malam hari pengguna harus menggulir melewati yang sudah lewat | ✅ |
| D3 | Istilah yang belum ramah awam: board, whiteboard, idle, "dinormalisasi", "event wajib", "parameter Subuh 20°, ihtiyat". Board juga bercampur dengan "Papan tugas" | ✅ |
| D4 | Format waktu campur-campur: "1 j 30 m", "90 mnt", "1:30:00" | ✅ |
| D5 | Layar "Cek email kamu" tidak punya tombol **kirim ulang** atau "email salah?" | ✅ |
| D6 | Kata sandi tidak bisa ditampilkan (ikon mata) saat mengetik di HP | ✅ |
| D7 | _(Selesai untuk aksi hapus yang ada; tempat sampah tidak dibuat, dan pengeluaran memang belum bisa dihapus dari layar.)_ Tidak ada **Urungkan** setelah menghapus jadwal, kartu, transaksi, atau whiteboard, dan tidak ada tempat sampah. (Urungkan baru ada untuk check-in dan coretan whiteboard) | ✅ |
| D8 | Guard dan Wake Up tampil penuh di web padahal tidak berfungsi di sana; pengguna baru bisa merasa aplikasinya rusak | ✅ |
| D9 | Menu terlalu banyak untuk orang baru: 11 menu + Pengaturan sejak hari pertama | ✅ digabung (About #166, #168, #169): 13 → 9 menu |
| D10 | Menu Statistik dibuka dari "Lainnya", tetapi yang menyala di navigasi bawah adalah Produktif | ✅ |
| D11 | Pengaturan Produktif dan Aturan Keuangan sangat panjang di HP (±3.100 px dan ±4.400 px); perlu dipecah atau dilipat | ✅ |

## E. Belum ada

| No | Fitur | Pengerja |
|---|---|---|
| E1 | Ubah nama, email, kata sandi, dan foto profil. Sekarang nama tidak bisa diubah setelah daftar | ✅ |
| E2 | Unduh semua data saya (ekspor akun). Baru ada CSV statistik dan ekspor whiteboard | ✅ |
| E3 | Bantuan, FAQ, tombol kirim masukan/laporkan masalah, kontak, dan versi aplikasi di Pengaturan | ✅ |
| E4 | Masuk dengan Google. Mengurangi gesekan daftar dan ketergantungan pada email konfirmasi | 🤝 |
| E5 | Pasang ke layar utama & buka tanpa internet di web (PWA). Ada di blueprint 10 §5, belum dibuat | ✅ |
| E6 | Pemberitahuan versi baru: updater Windows dan pengecekan versi untuk APK langsung | 🚧 web ✅ (pesan "Versi baru tersedia"); Windows & APK 🤝 menjelang rilis |
| E7 | Pengingat di web saat tab tertutup (push notification) | 👤 putuskan (butuh server push; jam jadwal & sholat jadi diketahui server) |
| E8 | Pencarian menyeluruh (jadwal, tugas, catatan, transaksi) | ✅ |
| E9 | Notifikasi "laporan Coach siap" dan suara adzan | 🚧 notifikasi Coach ✅; suara adzan menunggu berkas audio dari pemilik |
| E10 | **Catatan seperti buku di Workspace** (permintaan poin 3): rencananya tahap 6 di `docs/superpowers/plans/2026-12-25-revisi-lima-poin.md` | 👤 setujui, lalu 🤖 |
| E11 | **Fitur saling terhubung** (permintaan poin 4): tahap 6 sampai 8 di rencana yang sama. Contoh yang terasa kurang: catatan tidak bisa dikaitkan ke jadwal kuliah, tenggat tugas hanya muncul di Hari Ini dan tidak di kalender, buku & workspace tidak menunjuk ke jadwal | 👤 setujui, lalu 🤖 |

## F. Keamanan & operasional

| No | Kekurangan | Pengerja |
|---|---|---|
| F1 | **Tidak ada pelaporan error.** Kalau aplikasi rusak di HP orang, kita tidak tahu | 🤝 |
| F2 | **Paket gratis Supabase:** project dijeda setelah 1 minggu tanpa aktivitas dan tidak ada backup otomatis. Pertimbangkan paket Pro (mulai $25/bulan) sebelum ada pengguna sungguhan | 👤 |
| F3 | Batas gratis lain: 500 MB database, 1 GB file (satu buku bisa 50 MB), 200 koneksi realtime | 👤 |
| F4 | Website belum memasang pelindung CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` | 🤖 |
| F5 | Tidak ada captcha di pendaftaran, jadi rawan akun bot dan menghabiskan kuota email | 🤝 |
| F6 | Cadangan otomatis Android aktif (`allowBackup`), jadi sesi login dan data lokal bisa ikut tersalin ke cadangan | 🤖 |
| F7 | Sesi login di Android & Windows masih di `localStorage`, belum di penyimpanan aman | 🤖 |
| F8 | 11 peringatan keamanan dependensi (7 tinggi), semuanya dari pustaka whiteboard. Dampak nyata ke aplikasi belum dinilai | 🤖 |
| F9 | Biaya AI Coach belum punya batas total; hanya dibatasi satu laporan per minggu per orang. Pasang batas belanja di akun Claude | 👤 |
| F10 | CI belum membangun Android; hanya web, database, dan Windows | 🤖 |
| F11 | Website tanpa deskripsi, gambar pratinjau saat dibagikan (WhatsApp dll.), `robots.txt`, dan `sitemap.xml` | 🤖 |
| F12 | Belum ada domain sendiri (masih `vercel.app`), juga dibutuhkan untuk email di A1 | 👤 |
| F13 | README tanpa tangkapan layar, padahal repo publik | 🤖 |

## G. Yang sudah baik
Jangan dibongkar tanpa alasan:
- Aturan akses data (RLS) aktif di semua tabel dan diuji; data tetap bisa dipakai saat koneksi putus.
- CI di `main` hijau (web, database, Windows). Tes otomatis lulus di branch ini pada 2026-12-21, E2E 8/8.
- Kontras warna memenuhi standar AA; Bahasa Indonesia dan Inggris lengkap (2.092 teks, tidak ada yang bolong).
- 28 dari 29 tampilan yang diukur pas di layar HP.
- Onboarding pendek, layar kosong menjelaskan manfaat, dan ada panduan "Mulai di sini".

## Urutan yang disarankan

Kekurangan tampilan dicatat terpisah di [kekurangan-tampilan.md](kekurangan-tampilan.md) (T1–T86), dan gayanya di [gaya-desain.md](gaya-desain.md) (disetujui, About #163).

1. **Perbaikan cepat:** A4, A5, A9, C1–C4, D5, D6.
2. **Syarat akun & legal:** A2, A3, E1, E3, F4, F6, F11.
3. **Pekerjaan pemilik (paralel):** A1 + F12 (domain & email), A6 (uji di HP), A7 (deploy cloud), keputusan A10 dan D9.
4. **Beta tertutup di web** dengan 10–20 orang, setelah F1 terpasang.
5. **Diskusi lalu bangun** E10 dan E11, sambil menerima masukan beta.
6. **Android** (B1–B5, F7, F10), terakhir **Windows** (B6, E6).

## Sumber
- [Supabase: SMTP untuk Auth](https://supabase.com/docs/guides/auth/auth-smtp) · [Harga & batas Supabase](https://supabase.com/pricing)
- [Verifikasi developer Android](https://developer.android.com/developer-verification/guides?hl=id)
- [Google Play: uji tertutup akun pribadi baru](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) · [Google Play: syarat hapus akun](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)
- [Siaran pers Komdigi soal PSE](https://infopublik.id/kategori/siaran-pers/989544/siaran-pers-perketat-pengawasan-komdigi-minta-25-pse-lingkup-privat-penuhi-kewajiban-pendaftaran)
