# Uji Pemakaian per Halaman

> Permintaan pemilik 2026-12-25: tiap halaman di sidebar dicoba dulu, dicatat kesalahannya dan seharusnya bagaimana, dilihat dari kacamata tiga tipe pengguna, lalu diperbaiki. Urutannya mengikuti sidebar: Hari Ini, Produktif, Keuangan, Alarm & Kunci, Perkembangan, Pengaturan.

**Cara menguji.** Tiga akun dengan data yang wajar dibuat di database lokal, lalu aplikasinya dipakai sungguhan di beberapa jam, ukuran layar (HP 320 dan 375 px, tablet 820 px, PC 1366 dan 1920 px), tema terang dan gelap, bahasa Inggris, huruf 130% dan 200%, tanpa internet, dan hanya dengan keyboard. Setiap tautan dan tombol utama di halaman itu ditekan.

| Akun | Tipe | Keadaannya |
|---|---|---|
| Yati | Gaptek | Baru selesai mendaftar, belum mengisi apa pun |
| Raka | Mahasiswa, dipakai juga sebagai **kritikus** | Kuliah, kerja paruh waktu, sholat, buku, tim tugas akhir, penghasilan tidak tetap |
| Sari | Profesional | Nama panjang, jadwal bertumpuk, 13 kartu, 3 tim, gaji Rp125.750.000 |

**Belum diuji di sini:** HP Android fisik, Windows, Firefox, dan Safari. Yang butuh perangkat ada di `docs/manual-tests/`.

**Status:** ✅ diperbaiki · 👤 menunggu keputusan pemilik · 📝 dicatat, dikerjakan di halaman lain

---

## Berlaku di semua halaman

| # | Yang ditemukan | Seharusnya | Status |
|---|---|---|---|
| U1 | Perubahan baru meninggalkan perangkat tiap 30 detik, dan tidak dikirim saat aplikasi ditutup. Mendaftar di HP lalu membuka laptop semenit kemudian: laptop masih meminta pendaftaran diulang | Terkirim sesaat setelah diubah, dan saat itu juga bila aplikasi ditinggalkan | ✅ 2,1 detik, dari sekitar 30 detik |
| U2 | Masuk di perangkat baru menampilkan angka yang salah sampai semua data selesai diambil: "Sisa Rp0", "0 mnt dari 3 jam", "Tidak ada yang mendekati tenggat". Di jaringan HP tiruan berlangsung 10 detik | Tunggu sebentar di layar "Menyiapkan data akunmu", lalu semua angka langsung benar | ✅ 1,6 detik, tanpa angka yang salah |
| U3 | Panah kembali tidak pulang ke halaman yang membuka: jadwal, buku, papan tugas, dan catat pengeluaran yang dibuka dari Hari Ini malah kembali ke Produktif atau Keuangan. Panah di "Ubah rapat" tidak berbuat apa-apa | Selalu kembali ke tempat asal | ✅ 17 tautan di Hari Ini dicoba, semua panahnya pulang ke Hari Ini |
| U4 | Judul tab peramban selalu "Lazybreaker" di semua halaman (T77) | Nama halamannya, supaya beberapa tab bisa dibedakan | ✅ |
| U5 | Pengguna keyboard harus melewati 8 menu sidebar sebelum sampai ke isi (T76) | Tautan "Lewati ke isi" di urutan pertama | ✅ |
| U6 | Huruf 200%: tombol keluar dari panel, isi di kanan terpotong, jam di garis hari bertumpuk, nama menu bawah terpotong (T11) | Tombol dan judul bagian boleh turun baris, jam dan nama menu berhenti membesar saat tempatnya habis | ✅ Hari Ini; halaman lain diperiksa saat gilirannya |
| U7 | Di tablet nama menu "Perkembangan" terpotong, dan inisial profil berhuruf 11 px (batas terkecil 12 px) | Muat utuh dan terbaca | ✅ |

## 1. Hari Ini

### Yang dicoba
Dibuka jam 06.50, 08.30, 09.00, 10.15, 11.15, 12.10, 19.15, 21.35, dan 23.10. Setiap tautan dan tombol ditekan, termasuk pengguna yang baru pertama kali masuk.

**Sudah baik:** semua tautan membuka halaman yang benar, "Tandai selesai" bereaksi dalam 0,2 detik, pemberitahuan tanpa internet jelas, tidak ada pesan galat, tidak ada geser ke samping di 320 px, dan tema gelap serta bahasa Inggris rapi.

### Kesalahan dan seharusnya

| # | Yang ditemukan | Seharusnya | Status |
|---|---|---|---|
| H1 | "Mulai di sini" tetap memajang langkah yang sudah selesai (dicoret), sehingga panel Sekarang terdorong dan tombolnya tertutup menu bawah | Hanya langkah yang tersisa. Setelah langkah pertama selesai, panduannya pindah ke bawah panel Sekarang | ✅ |
| H2 | Sapaan memakai nama lengkap, sampai tiga baris untuk nama panjang | Nama panggilan saja | ✅ |
| H3 | "Antar anak sekolah tadi hadir?" terdengar aneh, dan tiap pertanyaan memakan satu kotak | Satu kotak "Sudah selesai?" berisi beberapa baris, tombolnya Selesai dan Tidak | ✅ |
| H4 | Saat rapat, HP menaruh "Mulai fokus" di atas "Buka tautan rapat". Padahal yang dicari saat itu tautannya | Tautan rapat paling atas, "Mulai fokus" tidak ditawarkan selama rapat | ✅ |
| H5 | "Batalkan check-in" memakai istilah yang tidak dikenal | "Urungkan" | ✅ |
| H6 | "Mengunci aplikasi" tertulis di web, padahal tidak ada yang dikunci | Hanya di HP yang kuncinya benar-benar menyala | ✅ |
| H7 | "Tugas bertenggat" memajang kartu tim yang jadi tugas orang lain | Hanya tugasku, dan kartu buatanku yang belum ditugaskan ke siapa pun | ✅ |
| H8 | "Min … Terlambat sejak 23.59" harus ditebak artinya | "Terlambat sejak kemarin", "Terlambat 3 hari", "Besok, 20.00" | ✅ |
| H9 | Tugas tidak bisa diselesaikan dari sini: harus buka papan, cari kartunya, lalu geser | Lingkaran di kiri tugas: tekan sekali selesai, ada Urungkan | ✅ |
| H10 | Tugas mendesak tampil semua tanpa batas, ditambah daftar "Ditugaskan ke saya" yang mirip. Halaman Sari lebih dari 4 layar | Satu daftar "Tugas", paling mendesak di atas, sisanya dilipat | ✅ |
| H11 | "12 sudah lewat, 12 belum ditandai" terasa menagih, termasuk untuk mandi dan sarapan. Setelah dibuka, tiap baris tinggi karena tombolnya di bawah judul | "12 sudah lewat". Barisnya pendek dengan lingkaran di kanan, dan ada "Tandai semua selesai" | ✅ |
| H12 | "Atur lokasi agar waktu sholat muncul" tidak bisa dihilangkan oleh yang tidak membutuhkannya | Bisa ditutup, dan tidak muncul bila waktu sholat dimatikan | ✅ |
| H13 | Di HP tidak ada tombol tambah jadwal; di PC ada | "+ Tambah" di samping Berikutnya, sesuai gambar blueprint | ✅ |
| H14 | "Skor hari ini 44" tidak menjelaskan 44 dari berapa dan dari mana (T12) | "44 dari 100", bisa ditekan untuk melihat rinciannya | ✅ |
| H15 | Tim: "1 online" ternyata diri sendiri, dan judul "Sedang apa sekarang" tidak jelas siapa | "Timmu sekarang" dengan nama orangnya, tanpa menghitung diri sendiri. Tidak tampil bila tidak ada yang online | ✅ |
| H16 | Saat timer berjalan, panel Sekarang menyisakan ruang kosong di bawah garis hari | Tidak ada ruang kosong | ✅ |
| H17 | Lembar "Mulai sesi" mengulang kalimat yang sama sebagai judul dan contoh isian, ikonnya warna-warni | Dirapikan bersama Produktif | 📝 Produktif |
| H18 | Jadwal baru dibuka jam 19.20 tetapi jam mulainya terisi 08.00 hari itu, jadi langsung lewat. Setelah disimpan mendarat di halaman rincian, bukan di tempat asal | Jam terisi yang akan datang, dan kembali ke asal | 📝 Produktif |
| H19 | Urutan kartu belum bisa diubah atau disembunyikan (T82), tombol cepat "Catat" belum ada (T83) | Menunggu arahan | 👤 |

### Dari kacamata tiga pengguna

**Gaptek (Yati, baru mendaftar)**
- Terbantu "Mulai di sini": tahu harus mulai dari mana. Tetapi langkah yang sudah dicoret membuatnya mengira masih ada yang salah.
- Tidak tahu arti "check-in", "streak", dan angka skor tanpa keterangan.
- Bingung ada "1 sudah lewat, 1 belum ditandai" di hari pertama, padahal belum membuat jadwal apa pun (itu tidur semalam).
- Mencari tombol tambah di HP dan tidak menemukannya.
- Menekan lingkaran jauh lebih mudah daripada membuka papan lalu menggeser kartu.

**Profesional (Sari, jadwal padat)**
- Yang dibutuhkan pagi hari: rapat berikutnya, tautannya, dan apa yang terlambat. Ketiganya ada, tetapi tersebar di lebih dari empat layar.
- Saat rapat, tombol pertama harus tautan rapat.
- Dua daftar tugas yang berbeda membuatnya memeriksa dua kali.
- "3 tim, masing-masing 1 online" tidak memberi tahu apa-apa karena orang itu dirinya sendiri.
- Ingin menandai beberapa jadwal yang lewat sekaligus di sore hari.

**Kritikus (Raka)**
- Aplikasinya mengklaim "Mengunci aplikasi" di laptop. Sekali ketahuan tidak benar, klaim lain ikut diragukan.
- "Sisa Rp0" setelah masuk di perangkat baru membuat kaget. Angka yang salah lebih buruk daripada menunggu dua detik.
- Tugas orang lain muncul di daftarnya.
- Panah kembali membawa ke halaman yang belum pernah ia buka.
- Tampilannya sendiri sudah rapi: satu panel gelap, sisanya daftar bergaris tipis. Yang mengganggu bukan gayanya, tetapi jumlah barisnya.

### Sesudah diperbaiki

Dicoba ulang dengan akun, jam, dan ukuran layar yang sama.

| Yang diukur | Sebelum | Sesudah |
|---|---|---|
| Tinggi halaman Sari di HP, jam 11.15 | 3.393 px | 2.374 px |
| Tinggi halaman Sari di PC, jam 11.15 | 1.857 px | 1.217 px |
| Menyelesaikan satu tugas | buka papan, cari kartunya, geser ke kolom selesai | satu ketukan, bisa diurungkan |
| Menandai 10 jadwal yang lewat | 10 kali tombol | satu tombol, bisa diurungkan |
| Isi yang terpotong di tepi kanan, huruf 200% | tombol, judul bagian, dan jam | tidak ada |
