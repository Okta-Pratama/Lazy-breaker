# 09 — UI/UX & Navigasi

> Bagian dari [blueprint.md](../../blueprint.md). Berlaku untuk semua platform. Komponen dasar ada di `packages/ui` (berbasis shadcn/ui + Tailwind).

## 1. Prinsip Desain
1. **Tenang dan fokus, bukan ramai.** Aplikasi anti-malas tidak boleh terasa seperti game kasino: tanpa confetti berlebihan, glassmorphism, atau gradien pelangi.
2. **Satu layar, satu tugas utama.** Tombol utama di setiap layar jelas dan berupa kata kerja ("Mulai fokus", "Simpan jadwal").
3. **Tegas tapi tidak mempermalukan.** Kunci aplikasi dan Kunci malam memakai bahasa suportif yang selalu menunjukkan jalan keluar.
4. **Selalu bisa dijelaskan.** Setiap angka (kuota, skor) punya tautan "Kenapa?" yang menampilkan rinciannya.
5. **Offline itu normal.** Tidak ada spinner tanpa akhir. Data lokal langsung tampil, lalu sync berjalan diam-diam.

## 2. Gaya Visual: Garis Ukur
Disetujui pemilik 2026-12-24 (About #163). Aturan lengkap, contoh gambar, dan letak kodenya ada di [gaya-desain.md](../gaya-desain.md). Hari Ini, Jadwal, menu, tab, dan jendela formulir sudah mengikutinya; halaman lain menyusul.

| Token | Nilai |
|---|---|
| Font | **Plus Jakarta Sans** (dirancang di Indonesia, lisensi OFL, di-host sendiri), spasi antarkata +0,07 em, judul dirapatkan paling banyak 0,01 em; angka memakai `font-variant-numeric: tabular-nums` |
| Warna (About #84 → #155 → #161 → #162 → #163 → #271 → #272) | Tema biru dan langit. **Biru #2A6AA3**: tombol utama, "sekarang", isi bilah, cincin fokus. **Langit muda**: panel utama dan yang terpilih. **Biru tua**: tulisan, dan latar di tema gelap. **Warna alam** (kuning, hijau, merah, ungu, merah muda): hanya di dalam gambar khas tiap halaman. Warna grafik redup hanya untuk data. Charcoal, koral di logo, dan krem tidak dipakai lagi |
| Status | Biru = sekarang, merah = lewat batas, terlambat, bentrok, dan hapus, kuning tua = peringatan. Selesai memakai centang hijau (About #273). Warna milik pengguna (kategori, highlight buku, pos keuangan) hanya tampil sebagai data |
| Panel & daftar | Jawaban terpenting halaman ada di kepalanya: judul atau angka utama di samping gambar khas halaman itu, di atas garis tanah (About #275). Sisanya daftar polos dengan garis tipis, tanpa kotak di dalam kotak. Pengecualian: kartu tugas di papan (About #274) |
| Garis ukur | Deretan garis tipis yang selalu mewakili data dan selalu punya angka tertulis: tegas = terpakai atau tercapai, pudar = sisa, merah = lewat, jarum biru = sekarang. Bukan hiasan latar |
| Tema | Terang & gelap (ikut sistem, bisa diganti); di gelap tombol utama abu `#B8B8B8` dengan teks hitam, tanpa krem dan cokelat |
| Radius (About #165) | Yang ditekan dan diisi 8 px · kartu, panel, dialog & sheet 10 px · lencana 4 px. Lingkaran penuh hanya untuk titik penanda dan sakelar; tanpa pil |
| Ukuran huruf (About #165) | 12 · 14 · 16 · 24 px; tebal 400, 500, dan 600 (600 hanya judul dan angka utama) |
| Jarak | Hanya enam: 4 · 8 · 16 · 24 · 40 (antarbagian) · 56 px (tepi dan antarkolom PC). Tepi layar HP 20 px |
| Teks | Judul boleh turun sampai tiga baris, tidak dipotong "…"; angka dan satuannya selalu sebaris; paling banyak 70 huruf per baris; paling kecil 12 px |
| Jendela formulir | HP: dari bawah. PC: isian pendek di tengah layar, detail dan ubah di panel kanan. Panel setinggi layar selalu punya tombol tutup |
| Tata letak PC | Halaman memakai lebar sampai 1280 px; masuk/daftar/onboarding terbagi (pondok kayu di kiri, formulir di kanan, About #275); web tanpa sesi selalu membuka landing, yang memakai gaya kertas tua dan goresan tangan sendiri (About #252) |
| Gerak | 150–250 ms, ease-out; penanda menu dan tab 350 ms; hormati `prefers-reduced-motion` |
| Ikon | lucide-react, garis 1,75 |

## 3. Navigasi
Menu yang aktif: latar abu lembut yang meluncur. Tab: kotak putih yang meluncur di dalam bilah abu (About #165).

**Android (bottom nav, 5 item):**
`Hari Ini · Jadwal · Produktif · Buku · Lainnya` (sampai Fase 5D)

**Sejak Fase 5D (blueprint 1.1):** `Hari Ini · Jadwal · Produktif · Keuangan · Lainnya`
- **Buku pindah ke Lainnya.** Tim tidak mendapat tab sendiri: pemilih ruang ada di kanan atas layar Produktif, dengan chip *Board · Whiteboard · Tracking*.
- **Sejak About #166:** Produktif menampung Workspace dan Ruang Tim sebagai tab *Fokus · Tugas · Papan tulis · Tim* (Tim hanya saat ruang tim aktif). Pemilih ruang selalu tampil; membuat dan bergabung ke ruang tim juga dari sana.
- **Sejak About #172:** `Hari Ini · Produktif · Keuangan · Alarm · Lainnya`. Jadwal dan Buku menjadi tab Produktif: *Jadwal · Fokus · Tugas · Buku · Tim* (papan tulis ada di tab Buku; Tim hanya saat ruang tim aktif). *Lainnya* berisi Perkembangan dan Pengaturan. Cari adalah lembar yang dibuka dari Hari Ini, tanpa halaman sendiri.
- **Sejak About #243, #244:** tab Produktif tinggal *Jadwal · Tugas · Buku*; timer ada di tab Tugas. Pemilih ruang dihapus. Tiap tim punya halaman sendiri (*Tugas · Rapat · Buku · Anggota*), terdaftar di bawah judul "Tim" di sidebar PC dan di *Lainnya* di HP.
- **Sejak About #258:** di layar bersidebar, bagian Produktif dan tiap tim dipilih di sidebar dan terbuka saat namanya ditunjuk. Baris tab hanya ada di HP.
- Demo tampilan: <https://claude.ai/artifact/T2LzyiBk99gPMToYPdjw7g>
- **Bar timer** melayang di atas bottom nav saat sesi berjalan.
- Editor papan tulis dan Reader tampil layar penuh (bottom nav disembunyikan).

**Windows & Web (sidebar kiri, selebar ikon, melebar selama ditunjuk; About #164):**
`Cari · Hari Ini · Produktif · Keuangan · Alarm & Kunci · Perkembangan · Pengaturan` (sejak About #172; Cari juga lewat Ctrl/⌘ K)
- Windows punya **ikon tray**: sisa Waktu Santai, sesi berjalan, buka aplikasi, jeda Guard.
- Di Web, menu yang tidak didukung diberi badge "Aplikasi" dan membuka halaman ajakan unduh.

**Rute (React Router, mode SPA):**
```
/                    → Hari Ini
/schedule            → dialihkan ke /focus (Ruang Pribadi, tab Jadwal)
/schedule/new        → Wizard jadwal
/schedule/:id        → Detail/ubah
/schedule/routine/:anchorId → Editor Rangkaian Rutinitas
/focus               → Produktif: tab Jadwal (?show=agenda|month); ?view=log|boards|books|team untuk tab lain
/focus/boards/:id    → Board
/focus/stats         → Perkembangan: waktu fokus, target, skor, dan ringkasan saran mingguan
/workspace           → dialihkan ke /focus?view=books
/workspace/:id       → Editor (layar penuh)
/books               → dialihkan ke /focus?view=books
/books/notes         → Catatan, highlight, dan bookmark semua buku
/books/:id/read      → Reader (layar penuh)
/guard               → Alarm & Kunci: Waktu Santai, alarm, saat ada jadwal
/guard/apps          → Aplikasi dibatasi
/wakeup              → dialihkan ke /guard
/wakeup/morning      → Layar pagi
/coach               → Saran mingguan (?report= membuka laporan lama)
/spaces              → Timku, buat tim, gabung lewat tautan [5B]
/spaces/:id          → Halaman tim (?view=meetings|books, ?panel=people membuka panel anggota dan pengaturan) [5B]
/spaces/:id/settings → dialihkan ke panel anggota dan pengaturan (About #248)
/spaces/:id/tracking → Laporan jam + riwayat (status langsung ada di panel anggota) [5C]
/invite/:token       → Terima undangan (+ persetujuan)       [5B]
/finance             → Keuangan: uang harian, pos, target (?pocket= membuka lembar pos) [5D]
/finance/history     → Riwayat: uang keluar, masuk, dan pindah [5D]
/finance/expense/new, /finance/expense/:id → Catat dan ubah uang keluar [5D]
/finance/income/new, /finance/income/:id   → Catat dan ubah uang masuk  [5D]
/finance/rules       → Pembagian uang                        [5D]
/finance/goals       → Target tabungan                       [5D]
/finance/report      → Laporan keuangan                      [5D]
/profile             → Profil saya (About #179); foto di Hari Ini (HP) dan di bawah sidebar (PC)
/schedule/meeting/new, /schedule/meeting/:id → Rapat tim (About #180)
/spaces/:id/members/:userId → Profil teman setim
/settings            → Pengaturan: daftar bagian (HP) atau bagian Umum (PC) (§3.1)
/settings/*          → general, reminders, prayer, focus, finance, guard, coach, account, help, permissions. Alamat lama dialihkan: productivity ke focus, schedule ke prayer, sync ke account, appearance ke general (About #260)
/onboarding/*        → Onboarding
```

### 3.1 Pengaturan (About #172, #173, #234 sampai #239, #260)
Sembilan bagian dalam tiga kelompok. Di PC daftarnya selalu ada di kiri dan isinya di kanan. Di HP daftarnya muat satu layar, tiap baris menulis pilihan yang sedang berlaku, dan isinya dibuka sebagai halaman sendiri.

| Bagian | Isi |
|---|---|
| Umum | Tema · Bahasa · Zona waktu · Izin di HP ini (hanya Android) |
| Pengingat | Menyala atau belum di perangkat ini · Jadwal baru · Sholat · Hari gajian · Tagihan · Catat uang keluar |
| Sholat & tidur | Waktu sholat, kota, jam, tanda selesai, kunci · Jam tidur dan batasnya |
| Fokus | Timer · Target tiap hari · Jenis kegiatan · Catat waktu di papan tulis |
| Keuangan | Cara uang masuk · Tanggal gajian dan gaji · Pembulatan uang harian · Pos cadangan |
| Alarm & Kunci | Mode Sakit · Waktu Santai · Kunci malam · Buka darurat · Selalu boleh dibuka |
| Saran mingguan | Persetujuan, hari, dan jam laporan |
| Akun & data | Profil · Email dan Kata sandi (lembar) · Keluar (selalu bertanya, dan menyebut yang akan hilang) · Keadaan penyimpanan · Unduh data |
| Bantuan | Pertanyaan umum · Lapor masalah |

- **Bentuk baris:** nama dan keterangan pendek di kiri, pilihannya di kanan. Yang tidak muat turun ke bawah namanya (`shared/SettingRows.tsx`).
- **Kalimatnya** menyebut kejadian sehari-hari ("Kalau timer lupa dimatikan"), dan waktu ditulis utuh ("25 menit").
- **Cara menyimpan:** semuanya dipilih dari daftar atau sakelar dan langsung tersimpan. Yang memakai tombol Simpan hanya lembar formulir (email, kata sandi, jenis kegiatan).
- **Data:** "Semua tersimpan di akunmu", "Menunggu internet", atau "Sebagian belum terkirim", dengan waktu terakhirnya. Perubahan yang ditolak server disebut jenis, nama, dan sebabnya, lalu Coba lagi atau Buang. Bagian itu hanya tampil kalau ada isinya.
- **Pengingat:** sudah menyala atau belum di perangkat ini (dan langkah menyalakannya), lalu kapan jadwal baru dan sholat diingatkan.
- **Zona waktu:** dipilih dari daftar. Kalau perangkatnya memakai zona yang jamnya berbeda, Hari Ini bertanya sekali: ganti, atau tetap.
- **Izin di HP ini:** delapan izin Android dengan gunanya, yang belum diizinkan lebih dulu. Layar penjelasan sebelum izin di tiap fitur tetap ada.
- Tombol Kembali pulang ke halaman yang membukanya: dari Pengaturan ke Pengaturan, dari fitur ke fiturnya.

## 4. Layar Hari Ini (Beranda)
Susunan **Langit** (About #262), menggantikan garis alur hari dan kotak charcoal. Kegiatan sekarang ada di atas pemandangan langit, sisanya langsung di latar halaman tanpa kartu (About #267). Di HP:
```
┌────────────────────────────────────────┐
│ Rabu, 30 Desember                       │
│ Selamat malam, Okta                     │
│ ┌────────────────────────────────────┐ │
│ │ Sekarang, 20.25               (▷) … │ │ ← langit: matahari atau bulan
│ │ Belajar Statistika      Catat waktu │ │   sesuai jamnya
│ │ Sampai 21.00, sisa 35 mnt           │ │
│ └────────────────────────────────────┘ │
│ [ + Jadwal ] [ + Tugas ] [ + Uang keluar ]│
│ Berikutnya              10 sudah lewat ⌄│
│ 22.30  Tidur                     7 jam  │
│ Subuh 04.14 besok                       │ ← sholat cukup sebaris
│ Lihat jadwal                          › │
│ Tugas                      Semua tugas  │
│ ○ Desain logo galon        50 mnt (▷)   │
│ Boleh dipakai hari ini        Keuangan  │
│ Rp65.000   ▓▓▓▓▓▓▓▓░░░                  │
│ Fokus hari ini            Perkembangan  │
│ 1 jam 35 mnt   ▓▓▓▓▓░░░░                │
│ Terakhir dibuka (bila ada)              │
│ Timmu sekarang (bila ada yang online)   │
└────────────────────────────────────────┘
```
- **PC:** langit, Berikutnya, dan Terakhir dibuka di kiri; Tugas, ringkasan, dan Timmu sekarang di kanan. Tombol cepat di kepala halaman. Yang berikutnya tampil 6 di PC dan 4 di HP, sisanya di balik "Tampilkan N lagi".
- **Langit:** siang 06.00 sampai 18.00, sisanya malam. Letak matahari atau bulan mengikuti jam (`skyAt` di core). Hanya gambar: jamnya selalu tertulis, dan jalurnya tidak melewati tulisan. Di tema gelap warnanya lebih redup.
- **Jadwal besok** ikut tampil bila sisa kegiatan hari ini kurang dari tiga, kecuali tidur.
- **Pencatat waktu (About #263):** di kartu langit berupa tombol pendek di bawah judul, di baris tugas berupa lingkaran 32 px; bidang sentuhnya 44 px. Lingkarannya: garis tepinya terisi sesuai waktu yang tercatat, sekali ketuk langsung mencatat atau menjeda. Tampil sendiri hanya untuk jadwal berkategori **Belajar**, tugas **tim** yang ditugaskan kepadaku, dan saat waktu luang. Jadwal lain lewat "…" → **Catat waktu**. Satu putaran = lamanya jadwal; pada tugas = 1 jam. Angkanya selalu tertulis di dekatnya.
- **Ringkasan** berisi angka besar dengan bilahnya. Skor harian ada di Perkembangan. Catatan di atas Berikutnya hanya muncul bila ada yang perlu dijawab atau diketahui ("Sudah selesai?" untuk jadwal wajib, izin pengingat, tidur kurang).
- Sholat ditulis sebaris di bawah daftar, yang terdekat berwarna biru. Keterangannya hanya muncul bila tidak ada celah atau masuk di jam tidur.
- **Pengguna baru** hanya melihat "Mulai dari sini" dengan empat langkah (jadwal, catat waktu, keuangan, waktu sholat). Bagian lain muncul sesudah salah satunya dipakai atau panduannya ditutup.
- Kartu langit hanya menulis "Mengunci aplikasi" atau "HP senyap" di perangkat yang benar-benar melakukannya. Saat rapat, tombol utamanya tautan rapat.
- Sesudah satu langkah selesai, **Mulai dari sini** memuat langkah yang tersisa, di atas Tugas.
- **Pemberitahuan (About #264):** lonceng di bawah Cari di sidebar (panel di sampingnya, halaman tetap terang) dan di kepala Hari Ini di HP (halaman sendiri). Kotak surat menunjukkan ada yang baru atau tidak; urutannya Baru, Jadwal hari ini (satu baris kecil), lalu Sudah dibaca (About #269). Tiap surat: perangko dan nama jenis, judul, keterangan, jam atau tanggal. Biru berarti belum dibaca; angka di lonceng hanya menghitung uang, tugas, tim, dan saran. Saringan: Semua, Jadwal (termasuk sholat), Uang, Tugas & tim.
- Belum dibuat dari rancangan awal, menunggu keputusan pemilik: urutan kartu yang bisa diubah atau disembunyikan (`user_settings.ui.todayCards`, T82).

## 5. Onboarding (pertama kali)
1. **Selamat datang** (3 slide: masalah → cara kerja → janji privasi)
2. **Akun:** daftar/masuk
3. **Zona waktu & lokasi:** pilih WIB / WITA / WIT (atau "Zona lain" yang diketik); lokasi untuk waktu sholat, bisa dilewati
4. **Jadwal dasar:** jam tidur & bangun (bawaan 22:30–05:30), **langsung menjadi jadwal tidur harian** (About #154)
5. **Target produktif harian** (default 3 jam)
6. *(Android/Windows)* **Lazy Guard:** izin + aplikasi + kuota (bisa dilewati)
7. *(Android)* **Wake Up:** izin + alarm pertama + uji tantangan (bisa dilewati)
8. **Selesai**: "Begini cara kerjanya" (Rencanakan → Kerjakan dengan timer → Dapatkan Waktu Santai), lalu Hari Ini

**Sejak About #154 (UX untuk pengguna awam):**
- Hari Ini menyapa ("Selamat siang, Okta") dan, untuk akun baru, menampilkan **Mulai di sini**: buat jadwal pertama, jalankan timer pertama, atur keuangan. Tercentang otomatis dari data, hilang setelah selesai atau ditutup.
- Perangkat tanpa mouse (tablet) menampilkan nama menu kecil di bawah ikon sidebar, karena tidak punya hover untuk melebarkannya.
- Form jadwal: isian utama saja (nama, kategori, tanggal, jam, durasi dengan pilihan cepat 30 mnt–2 jam, hari); batas akhir, prioritas, pembatasan HP, pengingat, dan lokasi ada di **Opsi lainnya** dengan ringkasan nilai bawaan. Rutin cukup memilih hari; "Ubah pola" membuka tiap-N/bulanan. Jenis jadwal diurutkan: Sekali, Rutin, Berkala, Rangkaian, Tidur.
- ~~Pemilih ruang hanya tampil bila pengguna sudah punya ruang tim; menu Ruang Tim ada di sidebar dan Lainnya.~~ Diganti About #166: pemilih ruang selalu tampil di Produktif, dan tidak ada menu Ruang Tim. Diganti lagi About #244: pemilih ruang dihapus, tim ada di sidebar dan Lainnya.
- **Menu tinggal 6 (About #166, #168, #169, #172):** Statistik dan AI Coach jadi Perkembangan; Lazy Guard dan Wake Up jadi Alarm & Kunci (sempat bernama Penjaga); Jadwal, Buku, Workspace, dan Ruang Tim jadi tab Produktif. Alamat lama tetap jalan.
- **Buku sendiri (About #182, #183):** selayar penuh di HP (alat di bawah, di atas papan ketik), sidebar tetap ada di PC (dua halaman berdampingan, daftar halaman di kiri). Tab Buku punya tombol sendiri untuk tiap bagian: **Buku baru** dan **Papan baru** (About #184). Diganti About #247: buku dan papan tulis satu rak dengan satu tombol **Tambah**.
- Layar kosong memberi 2–3 poin manfaat (EmptyState `highlights`); Lazy Guard tanpa data hari ini menampilkan **Cara kerja Waktu Santai**.

## 6. Inventaris Layar (minimal)
| Modul | Layar |
|---|---|
| Auth | Masuk, Daftar, Lupa sandi |
| Hari Ini | Beranda, Layar pagi, Detail skor ("Kenapa?") |
| Jadwal (tab Produktif) | Hari (HP) atau Pekan (PC), Agenda, Bulan, Wizard, Detail, Editor Rangkaian, Daftar bentrok |
| Produktif | Daftar board, Board, Detail kartu (sheet), Selesai sesi (dialog), Catat manual, Jenis aktivitas |
| Papan tulis (tab Buku di Produktif) | Rak bersama buku, Editor, Dialog tabel, Pilih template |
| Buku sendiri (tab Buku) | Daftar bersampul, Buku, Daftar halaman, Atur halaman, Rumus, Bagikan & cetak |
| Bacaan (tab Buku) | Perpustakaan, Detail buku, Reader, Pengaturan baca, Daftar anotasi |
| Alarm & Kunci: kunci aplikasi | Ringkasan, Dari mana angka ini (dulu "Kenapa kuotaku segini"), Aplikasi dibatasi, Statistik, Onboarding izin, Panduan merek HP, Layar blokir (native) |
| Alarm & Kunci: alarm | Daftar alarm, Editor alarm, Pemilih tantangan, Uji tantangan, Layar alarm/tantangan (native), Riwayat |
| Perkembangan | 7 hari terakhir, Minggu lalu, Target (dialog), Saran mingguan (persetujuan, laporan, laporan lama), Pengaturan Perkembangan |
| Ruang Tim | Timku, Halaman tim (Tugas, Rapat, Buku, Keuangan), Panel anggota dan pengaturan, Undang (sheet), Terima undangan + persetujuan, Komentar kartu, Riwayat aktivitas, Tracking (Sedang apa / Laporan), Dialog kembali dari idle |
| Keuangan | Ringkasan, Lembar pos, Catat uang keluar, Catat uang masuk, Pindahkan uang, Riwayat, Pembagian uang, Target, Laporan |
| Pengaturan | Profil, Email (lembar), Kata sandi (lembar), sembilan bagian (§3.1), Izin di HP ini |

## 7. Keadaan Layar (wajib di setiap daftar dan halaman)
- **Kosong:** ilustrasi sederhana + satu tombol aksi ("Belum ada jadwal. **Buat jadwal pertama**").
- **Memuat:** tanpa indikator < 100 ms; skeleton untuk muatan > 300 ms.
- **Error:** tidak menyalahkan pengguna, menjelaskan apa yang terjadi dan apa yang bisa dilakukan, plus tombol coba lagi.
- **Offline:** banner tipis "Offline. Perubahan tersimpan di perangkat dan dikirim saat online."
- **Tidak didukung di platform ini:** penjelasan + tautan unduh aplikasi.

## 8. Gaya Bahasa (Microcopy)
- Sapaan "kamu", santai tapi sopan. Bahasa Indonesia sebagai bahasa utama; English tersedia lewat i18n.
- Tombol diawali kata kerja: "Simpan jadwal", "Mulai fokus", "Matikan alarm". Hindari "OK", "Submit", "Proses".

| ❌ Hindari | ✅ Gunakan |
|---|---|
| "Kamu malas sekali hari ini." | "Hari ini baru 40 menit produktif. Yuk 25 menit fokus dulu." |
| "AKSES DITOLAK" | "Waktu Santai habis untuk hari ini. Besok mulai lagi dari 60 menit." |
| "Error 500" | "Gagal menyimpan ke server. Tenang, datanya aman di perangkat dan akan dicoba lagi." |
| "Bentrok!" | "Olahraga bertabrakan dengan Rapat Organisasi pada 12 Des. Geser ke 09:00?" |

## 9. Aksesibilitas
- Target sentuh ≥ 44×44 px; kontras teks minimal WCAG AA.
- Semua tombol ikon punya `aria-label` dan tooltip (desktop).
- Navigasi keyboard penuh di desktop/web: fokus terlihat, dialog mengunci fokus, Esc menutup. DnD Board bisa memakai keyboard.
- Mendukung pembesaran font sistem Android hingga 200% tanpa layout rusak.
- Tidak mengandalkan warna saja: status juga memakai ikon atau teks.

## 10. Responsif
Lebar 360–1440 px tanpa scroll horizontal. Breakpoint: `< 640` mobile (bottom nav), `640–1024` tablet, `> 1024` desktop (Board multi-kolom, Pekan 7 kolom). Sidebar mulai 640 px: dengan mouse 72 px dan melebar ke 236 px selama ditunjuk, tanpa mouse 88 px dengan nama menu di bawah ikon.
