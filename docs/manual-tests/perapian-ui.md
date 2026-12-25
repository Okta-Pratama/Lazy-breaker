# Uji Manual: Perapian UI/UX (About #82–#87)

Tes otomatis sudah mencakup logika catatan waktu, tampilan dasar tiap layar, dan alur ubah/hapus
sesi. Yang di bawah ini perlu dilihat langsung (rasa animasi, layar sentuh, ukuran layar sungguhan).
Centang setelah dicoba; kalau ada yang janggal, catat perangkat, ukuran layar, dan langkah terakhir.

## Persiapan
- Web: `pnpm dev` → http://localhost:5173. Coba di HP (atau DevTools mode HP 390×844) **dan** desktop.
- Android/Windows: build seperti di `docs/manual-tests/fase-4-produktif.md`.

## Landing page (web saja)
- [ ] Buka situs dalam keadaan belum masuk → tampil landing `/welcome`. Gulir: judul muncul per baris, kartu muncul saat digulir, gulir terasa halus.
- [ ] Tautan menu (Fitur, Cara kerja, …) melompat ke bagian yang benar dan tidak tertutup header.
- [ ] **Coba via web** → halaman masuk. Muat ulang → langsung ke aplikasi, tidak kembali ke landing.
- [ ] Tombol unduh Android/Windows bertuliskan "Segera hadir" (tautan belum diisi).

## Tema & animasi
- [ ] Tema terang & gelap: charcoal, putih, dan abu dengan sedikit biru, tanpa krem. Teks keterangan tetap terbaca.
- [ ] PC: sidebar hanya selebar ikon. Tunjuk dengan mouse → melebar dan nama menunya terbaca, isi halaman tidak bergeser. Gerakkan mouse keluar → mengecil lagi. Klik satu menu lalu keluar → tetap mengecil.
- [ ] Tablet atau layar sentuh ≥ 640 px: nama menu selalu tertulis kecil di bawah ikon.
- [ ] Berpindah menu (Hari Ini → Jadwal → Produktif …): isi halaman muncul halus (pudar + naik sedikit), tidak terasa lambat.
- [ ] Nyalakan **kurangi animasi** (Windows: Pengaturan → Aksesibilitas → Efek visual → Efek animasi **mati**; Android: Aksesibilitas → Hapus animasi). Isi halaman hanya memudar tanpa bergerak, landing tanpa animasi gulir.

## Produktif ala Trello + Clockify
- [ ] **Produktif** terbuka di tab **Catatan waktu**. Tulis "Baca bab 3", pilih jenis, tekan **Mulai** → bar timer muncul di atas, bagian "Sedang dikerjakan" tampil di layar ini.
- [ ] **Selesai** → sesi tampil di hari ini dengan total hari itu.
- [ ] Ketuk sesi → ubah jam mulai/selesai → **Simpan**: durasi dan total berubah. Jam selesai lebih kecil dari jam mulai dianggap hari berikutnya.
- [ ] Coba jam selesai di masa depan → ditolak dengan pesan jelas.
- [ ] **Hapus** sesi → konfirmasi → sesi hilang dan total turun. Cek di perangkat lain setelah sinkron.
- [ ] ▶ di sesi lama → timer mulai dengan catatan & jenis yang sama.
- [ ] Tombol jam di sebelah **Mulai** → lembar lengkap (pomodoro, kartu).
- [ ] Tab **Papan** → daftar board dengan waktu kerja. Buka board, jalankan timer dari ▶ kartu: kartu menandai "timer berjalan"; setelah selesai, kartu & kolom menampilkan waktu kerja, detail kartu berisi **Riwayat waktu**. Tombol kembali membawa ke tab Papan.
- [ ] Di HP: bar "Sedang mengerjakan apa?" tidak terpotong, tombol header muat satu baris (Statistik & Pengaturan cukup ikon).

## Layar lain
- [ ] **Hari Ini** di desktop: panel "Sekarang" selebar halaman, lalu tiga kolom (Berikutnya, Tugas, Sejauh ini). Di HP satu kolom.
- [ ] **Hari Ini** di HP: tekan lingkaran di kiri tugas → tercoret, lalu hilang, dan muncul **Urungkan**. Buka "… sudah lewat" → **Tandai semua selesai** → Urungkan.
- [ ] Dari Hari Ini buka satu jadwal, satu tugas, buku, dan **Catat pengeluaran** → panah kembali di tiap halaman pulang ke Hari Ini.
- [ ] Hari tanpa jadwal: hanya satu ajakan "Tambah jadwal", bukan dua.
- [ ] **Jadwal** di HP: tombol Pengaturan cukup ikon, tombol header muat satu baris.
- [ ] **Pengaturan**: Tampilan (tema, bahasa) → daftar **Pengaturan fitur** (Jadwal & Sholat, Produktif, Sinkronisasi; ketuk → halamannya) → Akun.
- [ ] **Workspace**: template Catatan Kuliah & Rencana Mingguan tidak lagi terpotong ("Judul materi", "Catatan" utuh), juga di papan lama.
