# 09 — UI/UX & Navigasi

> Bagian dari [blueprint.md](../../blueprint.md). Berlaku untuk semua platform. Komponen dasar ada di `packages/ui` (berbasis shadcn/ui + Tailwind).

## 1. Prinsip Desain
1. **Tenang dan fokus, bukan ramai.** Aplikasi anti-malas tidak boleh terasa seperti game kasino: tanpa confetti berlebihan, glassmorphism, atau gradien pelangi.
2. **Satu layar, satu tugas utama.** Tombol utama di setiap layar jelas dan berupa kata kerja ("Mulai fokus", "Simpan jadwal").
3. **Tegas tapi tidak mempermalukan.** Guard dan Lazy Lock memakai bahasa suportif yang selalu menunjukkan jalan keluar.
4. **Selalu bisa dijelaskan.** Setiap angka (kuota, skor) punya tautan "Kenapa?" yang menampilkan rinciannya.
5. **Offline itu normal.** Tidak ada spinner tanpa akhir. Data lokal langsung tampil, lalu sync berjalan diam-diam.

## 2. Gaya Visual
| Token | Nilai awal (bisa disesuaikan) |
|---|---|
| Font | **Plus Jakarta Sans** (dirancang di Indonesia, lisensi OFL, di-host sendiri); angka timer memakai `font-variant-numeric: tabular-nums` |
| Warna (sejak About #84 → #155 → #161 → #162) | **Charcoal #343434** (tombol utama, progres; di tema terang juga menu aktif, pilihan terpilih, lencana) + **abu netral** (latar, kartu sorotan) + **Sand #E9DCBE** (hanya aksen kecil di atas charcoal di tema terang), sedikit **Biru langit #2A6AA3** sebagai tanda (sedang berjalan, tautan, fokus isian, tidur), sisanya hitam/putih/abu. Tidak ada warna lain di antarmuka |
| Status | Biru langit = selesai/tidur, kuning tua = peringatan, merah = hapus/bentrok berat. Warna milik pengguna (kategori, highlight buku, pos keuangan) tetap |
| Kartu | Putih bergaris tipis untuk isi biasa. Kartu sorotan memakai nada **lembut** (sekarang/timer: abu lembut di kedua tema), **charcoal** (progres), atau **langit muda**, dengan motif tipis: **lingkaran konsentris** (fokus) atau **grid titik**. Daftar = baris bergaris, bukan kotak bertumpuk |
| Tema | Terang & gelap (ikut sistem, bisa diganti); di gelap tombol utama abu `#B8B8B8` dengan teks hitam, tanpa krem dan cokelat |
| Radius / jarak | Lencana 6 · tombol & isian 10 · kartu 16 · dialog & sheet 20 px; jarak antar bagian 32 px; teks paling kecil 12–13 px |
| Tata letak PC | Halaman memakai lebar sampai 1200 px; masuk/daftar/onboarding terbagi (panel merek bermotif di kiri, formulir di kanan); web tanpa sesi selalu membuka landing |
| Gerak | 150–250 ms, ease-out; hormati `prefers-reduced-motion` |
| Ikon | lucide-react, garis 1,75 |

## 3. Navigasi
**Android (bottom nav, 5 item):**
`Hari Ini · Jadwal · Produktif · Buku · Lainnya` (sampai Fase 5D)

**Sejak Fase 5D (blueprint 1.1):** `Hari Ini · Jadwal · Produktif · Keuangan · Lainnya`
- **Buku pindah ke Lainnya.** Tim tidak mendapat tab sendiri: pemilih ruang ada di kanan atas layar Produktif, dengan chip *Board · Whiteboard · Tracking*.
- *Lainnya* berisi Buku, Workspace, Ruang Tim, Lazy Guard, Wake Up, Statistik, AI Coach, Pengaturan.
- Demo tampilan: <https://claude.ai/artifact/T2LzyiBk99gPMToYPdjw7g>
- **Bar timer** melayang di atas bottom nav saat sesi berjalan.
- Workspace dan Reader tampil layar penuh (bottom nav disembunyikan).

**Windows & Web (sidebar kiri, bisa diciutkan):**
`Hari Ini · Jadwal · Produktif · Workspace · Ruang · Keuangan · Buku · Lazy Guard · Wake Up · Statistik · Coach · Pengaturan`
- Windows punya **ikon tray**: sisa Waktu Santai, sesi berjalan, buka aplikasi, jeda Guard.
- Di Web, menu yang tidak didukung diberi badge "Aplikasi" dan membuka halaman ajakan unduh.

**Rute (React Router, mode SPA):**
```
/                    → Hari Ini
/schedule            → Jadwal (?view=day|week|agenda|month)
/schedule/new        → Wizard jadwal
/schedule/:id        → Detail/ubah
/schedule/routine/:anchorId → Editor Rangkaian Rutinitas
/focus               → Produktif (board terakhir)
/focus/boards/:id    → Board
/focus/stats         → Statistik produktif
/workspace           → Daftar whiteboard
/workspace/:id       → Editor (layar penuh)
/books               → Perpustakaan
/books/:id/read      → Reader (layar penuh)
/guard               → Ringkasan Lazy Guard
/guard/apps          → Aplikasi dibatasi
/wakeup              → Daftar alarm
/wakeup/morning      → Layar pagi
/coach               → Laporan AI Coach
/spaces              → Daftar ruang (pribadi + tim)          [5B]
/spaces/:id          → Anggota, peran, pengaturan ruang      [5B]
/spaces/:id/tracking → Status langsung + laporan jam tim     [5C]
/invite/:token       → Terima undangan (+ persetujuan)       [5B]
/finance             → Keuangan: sisa uang & pos             [5D]
/finance/expense/new → Catat pengeluaran                     [5D]
/finance/rules       → Atur pos & aturan alokasi             [5D]
/finance/income      → Pemasukan                             [5D]
/finance/goals       → Target tabungan                       [5D]
/finance/report      → Laporan keuangan                      [5D]
/settings/*          → Pengaturan (akun, jadwal, guard, produktif, wakeup, coach, sinkronisasi, tentang)
/onboarding/*        → Onboarding
```

## 4. Layar Hari Ini (Beranda)
```
┌────────────────────────────────────────┐
│ Selamat pagi, Okta 👋        Sen, 7 Des │
├────────────────────────────────────────┤
│ ▸ BERIKUTNYA                            │
│   Kuliah Algoritma · 08:00 (48 mnt)     │
│   🔒 Mode Fokus aktif selama kuliah     │
├──────────────────┬─────────────────────┤
│ 🕌 Dzuhur  11:52  │ ⏳ Waktu Santai      │
│   celah 12:00 ✓  │   45 / 75 mnt  Kenapa?│
├──────────────────┴─────────────────────┤
│ 🎯 Produktif hari ini  1j 20m / 3j      │
│ ████████░░░░░░░░░░  44%   Skor 62       │
├────────────────────────────────────────┤
│ ☑ Rangkaian pagi: Mandi ✓ Sarapan ◻ …  │
│ 📌 Kartu tenggat hari ini (2)           │
├────────────────────────────────────────┤
│ [ ▶ Mulai fokus ] [ + Jadwal ] [ ✎ Catat ]│
└────────────────────────────────────────┘
```
Urutan kartu bisa diubah dan disembunyikan (`user_settings.ui.todayCards`). Kartu "Lengkapi setup" muncul selama ada langkah onboarding yang dilewati.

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
- Sidebar ciut (640–1024 px) menampilkan nama menu kecil di bawah ikon (tablet tidak punya hover untuk tooltip).
- Form jadwal: isian utama saja (nama, kategori, tanggal, jam, durasi dengan pilihan cepat 30 mnt–2 jam, hari); batas akhir, prioritas, pembatasan HP, pengingat, dan lokasi ada di **Opsi lainnya** dengan ringkasan nilai bawaan. Rutin cukup memilih hari; "Ubah pola" membuka tiap-N/bulanan. Jenis jadwal diurutkan: Sekali, Rutin, Berkala, Rangkaian, Tidur.
- Pemilih ruang hanya tampil bila pengguna sudah punya ruang tim; menu **Ruang Tim** ada di sidebar dan Lainnya.
- Layar kosong memberi 2–3 poin manfaat (EmptyState `highlights`); Lazy Guard tanpa data hari ini menampilkan **Cara kerja Waktu Santai**.

## 6. Inventaris Layar (minimal)
| Modul | Layar |
|---|---|
| Auth | Masuk, Daftar, Lupa sandi |
| Hari Ini | Beranda, Layar pagi, Detail skor ("Kenapa?") |
| Jadwal | Hari/Minggu/Agenda/Bulan, Wizard, Detail, Editor Rangkaian, Daftar bentrok, Pengaturan sholat & tidur |
| Produktif | Daftar board, Board, Detail kartu (sheet), Selesai sesi (dialog), Catat manual, Statistik, Jenis aktivitas & target |
| Workspace | Daftar, Editor, Dialog tabel, Pilih template |
| Buku | Perpustakaan, Detail buku, Reader, Pengaturan baca, Daftar anotasi |
| Lazy Guard | Ringkasan, Dari mana angka ini (dulu "Kenapa kuotaku segini"), Aplikasi dibatasi, Statistik, Onboarding izin, Panduan merek HP, Layar blokir (native) |
| Wake Up | Daftar alarm, Editor alarm, Pemilih tantangan, Uji tantangan, Layar alarm/tantangan (native), Riwayat |
| Coach | Laporan mingguan, Riwayat laporan |
| Ruang Tim | Daftar ruang, Anggota & peran, Undang (sheet), Terima undangan + persetujuan, Komentar kartu, Riwayat aktivitas, Tracking (Sedang apa / Laporan), Dialog kembali dari idle |
| Keuangan | Ringkasan & pos, Catat pengeluaran, Atur aturan, Pemasukan, Target, Laporan |
| Pengaturan | Akun, Perangkat, Notifikasi, Sinkronisasi (status + antrean gagal), Tampilan, Bahasa, Tentang, Hapus akun |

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
Lebar 360–1440 px tanpa scroll horizontal. Breakpoint: `< 640` mobile (bottom nav), `640–1024` tablet (sidebar ciut), `> 1024` desktop (sidebar penuh, Board multi-kolom, Minggu 7 kolom).
