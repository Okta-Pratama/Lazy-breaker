# Uji Manual: Perapian UI/UX (About #82–#87)

Tes otomatis sudah mencakup logika catatan waktu, tampilan dasar tiap layar, dan alur ubah/hapus
sesi. Yang di bawah ini perlu dilihat langsung (rasa animasi, layar sentuh, ukuran layar sungguhan).
Centang setelah dicoba; kalau ada yang janggal, catat perangkat, ukuran layar, dan langkah terakhir.

## Persiapan
- Web: `pnpm dev` → http://localhost:5173. Coba di HP (atau DevTools mode HP 390×844) **dan** desktop.
- Android/Windows: build seperti di `docs/manual-tests/fase-4-produktif.md`.

## Landing page (web saja)
- [ ] Buka situs dalam keadaan belum masuk → tampil landing `/welcome` bergaya kertas tua. Jarum birunya berjalan ke jam sekarang, dan jam dinding di gambar menunjuk jam yang sama. Gulir terasa halus.
- [ ] Tunjuk atau sentuh garis di bawah gambar kamar: jam dan jaraknya dari sekarang tertulis di bawahnya.
- [ ] Gulir sampai bawah: tiap gambar tergores sendiri saat pertama terlihat, dan gerakannya tidak tersendat di HP.
- [ ] Di PC, tunjuk ketiga gambar fitur: alarm bergetar, kartu biru pindah ke kolom selesai, isi toples berkurang.
- [ ] Tema perangkat gelap: landing tetap putih tulang dengan sedikit kuning di pinggir, dan semua teksnya terbaca.
- [ ] Tautan menu (Fitur, Unduh) melompat ke bagian yang benar dan tidak tertutup header.
- [ ] **Coba gratis** → halaman daftar akun. Muat ulang → langsung ke aplikasi, tidak kembali ke landing.
- [ ] Tombol unduh Android/Windows bertuliskan "Segera hadir" (tautan belum diisi).

## Tema & animasi
- [ ] Tema terang & gelap: charcoal, putih, dan abu dengan sedikit biru, tanpa krem. Teks keterangan tetap terbaca.
- [ ] PC: sidebar hanya selebar ikon. Tunjuk dengan mouse → melebar dan nama menunya terbaca, isi halaman tidak bergeser. Gerakkan mouse keluar → mengecil lagi. Klik satu menu lalu keluar → tetap mengecil.
- [ ] PC: tunjuk **Produktif** → Jadwal, Tugas, Buku terbuka di bawahnya, dan yang sedang dibuka bertanda biru. Pindah ke menu lain → daftarnya menutup. Nama tim bekerja sama. Pengaturan selalu terlihat di bawah walau timnya banyak.
- [ ] Tablet atau layar sentuh ≥ 640 px: nama menu selalu tertulis kecil di bawah ikon.
- [ ] Berpindah menu (Hari Ini → Jadwal → Produktif …): isi halaman muncul halus (pudar + naik sedikit), tidak terasa lambat.
- [ ] Nyalakan **kurangi animasi** (Windows: Pengaturan → Aksesibilitas → Efek visual → Efek animasi **mati**; Android: Aksesibilitas → Hapus animasi). Isi halaman hanya memudar tanpa bergerak, landing tanpa animasi gulir.

## Produktif (kelima tab, About #205 sampai #210)
- [ ] **Jadwal** di HP: geser ke Rabu, tekan **+** → tanggalnya sudah Rabu. **Simpan** → kembali ke hari Rabu, bukan ke hari ini.
- [ ] **Jadwal**: tekan lingkaran di jadwal yang lewat → selesai, ada **Urungkan**. Arti ikon tertulis di bawah daftar.
- [ ] **Fokus**: tulis "Baca bab 3", pilih jenis, tekan **Mulai** → panel "Sedang dikerjakan" muncul di tempat isiannya. Pindah ke halaman lain: barnya memuat "Baca bab 3".
- [ ] **Selesai** → catatannya tampil di Hari ini dengan total hari itu. Ketuk → ubah jam mulai/selesai → **Simpan**: lamanya dan totalnya berubah. Jam selesai di masa depan ditolak dengan pesan jelas.
- [ ] ▶ di catatan lama → timer mulai dengan nama & jenis yang sama.
- [ ] **Tugas**: satu baris tulis cepat di atas papan. Buka satu tugas → panel di kanan, isinya tidak bergeser. Di HP selayar penuh.
- [ ] Papan di HP: geser antar kolom dengan jari terasa halus, kolomnya berhenti rapi di tepi, dan tepi yang memudar menandakan masih ada lanjutannya.
- [ ] **Buku**: halaman 1 PDF terlihat utuh di bawah bilah alat. Di tema gelap EPUB ikut gelap, dan pratinjau papan tulis tidak menyilaukan.
- [ ] **Tim**: titik biru di baris sendiri. **Undang** → tautannya bisa langsung disalin atau dibagikan.

## Layar lain
- [ ] **Hari Ini** di desktop: langit dan Berikutnya di kiri, Tugas dan ringkasan di kanan. Di HP satu kolom, tiga tombol cepat tepat di bawah kartu langit.
- [ ] **Langit:** buka pagi, siang, sore, dan malam → matahari atau bulan pindah sesuai jam, dan tidak pernah menutupi tulisan. Coba juga tema gelap, serta HP dengan pengaturan "kurangi gerakan" (awannya diam).
- [ ] Malam hari, saat jadwal hari ini tinggal sedikit → jadwal besok ikut tampil dengan tulisan "Besok".
- [ ] Buat jadwal berkategori **Belajar** yang sedang berjalan → ada tombol pendek **Catat waktu** di bawah judulnya. Mudah ditekan dengan jempol. Ketuk → langsung menghitung, ketuk lagi → jeda. Kunci layar HP 5 menit saat menghitung → angkanya tetap benar.
- [ ] **Pemberitahuan** di PC: klik lonceng di bawah Cari → panel terbuka di samping sidebar, halaman di belakangnya tetap terang. Klik lonceng lagi, tekan Esc, atau klik di luar → tertutup.
- [ ] **Pemberitahuan** di HP: ketuk lonceng di Hari Ini → halaman sendiri. Pilih **Uang** → hanya soal uang. Ketuk satu baris → pindah ke tempatnya, dan angka di lonceng berkurang. **Tandai dibaca** → angkanya hilang.
- [ ] **Notifikasi di HP Android:** buat jadwal yang mulai 15 menit lagi dengan pengingat 10 menit, beri tanggal bayar besok pada satu pos sebelum jam 9 pagi, dan buat tugas bertenggat 65 menit lagi. Kunci layar → tulisannya diawali "Jadwal:", "Uang:", dan "Tugas:". Ketuk yang tugas → kartunya terbuka. Di Setelan Android › Aplikasi › Lazybreaker › Notifikasi ada saluran **Uang** dan **Tugas**.
- [ ] Jadwal Kuliah yang berjalan → tidak ada tombolnya; "…" → **Catat waktu** membuka lembar mulai.
- [ ] **Hari Ini** di HP: tekan lingkaran di kiri tugas → tercoret, lalu hilang, dan muncul **Urungkan**. Buka "… sudah lewat" → **Tandai semua selesai** → Urungkan.
- [ ] Dari Hari Ini buka satu jadwal, satu tugas, buku, dan **Catat pengeluaran** → panah kembali di tiap halaman pulang ke Hari Ini.
- [ ] Hari tanpa jadwal: hanya satu ajakan "Tambah jadwal", bukan dua.
- [ ] **Jadwal** di HP: tombol di kepala halaman muat satu baris.
- [ ] **Pengaturan** di HP: kesembilan bagian terlihat tanpa menggulir, dan tiap baris menulis pilihannya sekarang. Buka satu bagian → panah kembali pulang ke daftarnya. Di PC daftarnya tetap di kiri. Selebihnya di `pengaturan.md`.
- [ ] **Workspace**: template Catatan Kuliah & Rencana Mingguan tidak lagi terpotong ("Judul materi", "Catatan" utuh), juga di papan lama.

## Halaman rincian bergambar (About #275, #276), di HP

- [ ] Buka satu tugas. Judulnya bisa langsung diubah, dan **Tenggat** membuka pemilih tanggal bawaan HP begitu diketuk.
- [ ] Setelah tanggalnya diisi, jamnya muncul di sampingnya dan juga membuka pemilih jam.
- [ ] **Keuangan** → catat uang keluar. Papan ketik HP tidak muncul; nominalnya diisi lewat tombol angka di bawah. Ketuk toples untuk memilih posnya.
- [ ] Buka satu alarm. Ketuk jam besarnya, pemilih jam HP terbuka, dan "Berbunyi …" di bawahnya ikut berubah.
- [ ] Perbesar huruf HP ke ukuran terbesar, lalu ulangi. Tidak ada tulisan yang terpotong atau keluar layar.
