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
| U6 | Huruf 200%: tombol keluar dari panel, isi di kanan terpotong, jam di garis hari bertumpuk, nama menu bawah terpotong (T11) | Tombol dan judul bagian boleh turun baris, jam dan nama menu berhenti membesar saat tempatnya habis | ✅ keenam halaman di sidebar dan Profil |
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
| H17 | Lembar "Mulai sesi" mengulang kalimat yang sama sebagai judul dan contoh isian, ikonnya warna-warni | Satu lembar "Mulai fokus" dengan contoh isian yang nyata, dan ikonnya abu | ✅ |
| H18 | Jadwal baru dibuka jam 19.20 tetapi jam mulainya terisi 08.00 hari itu, jadi langsung lewat. Setelah disimpan mendarat di halaman rincian, bukan di tempat asal | Jam terisi yang akan datang, dan kembali ke asal | ✅ |
| H19 | Urutan kartu belum bisa diubah atau disembunyikan (T82), tombol cepat sudah ada (T83, About #261) | Menunggu arahan | 👤 |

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

## 2. Produktif

### Yang dicoba
Kelima tab (Jadwal, Fokus, Tugas, Buku, Tim) dan 32 formulir serta sub-halamannya dibuka dengan tiga akun, di HP dan PC. Enam pekerjaan yang paling sering dilakukan dijalankan dari awal sampai selesai sambil dihitung ketukannya, dan setiap tautan dibuka lalu ditutup lagi dengan panah kembali.

**Sudah baik:** tampilan pekan dan bulan di PC, halaman rapat, pilihan "hanya kejadian ini / semua" saat menghapus, tidak ada pesan galat, tidak ada geser ke samping di 320 px, dan tidak ada tombol tanpa nama untuk pembaca layar.

### Kesalahan dan seharusnya

| # | Yang ditemukan | Seharusnya | Status |
|---|---|---|---|
| **Semua tab** | | | |
| P1 | Di HP ada empat baris tombol sebelum isi. "Ruang Pribadi" selebar layar tidak berarti apa-apa bagi yang tidak punya tim | Pemilih ruang jadi satu baris kecil di bawah judul | ✅ |
| P2 | Panah kembali dari jadwal yang dibuka lewat Agenda, Bulan, atau hari lain selalu pulang ke hari ini. Dari pengaturan selalu pulang ke Fokus | Pulang ke tampilan dan tanggal yang tadi dilihat | ✅ |
| P33 | Huruf 200%, atau huruf 130% di layar 320 px: tombol lebih lebar dari layar sehingga seluruh halaman mengecil, tanggal tertimpa pilihan tampilan, dan tab yang dipilih tertinggal di luar layar | Tombol dan baris turun sendiri saat sempit, dan tab yang dipilih selalu terlihat | ✅ |
| **Jadwal** | | | |
| P3 | Pengguna baru hanya melihat "22.30 Tidur" bergembok dan ruang kosong | Ajakan membuat jadwal pertama, dengan contoh yang tinggal diketuk | ✅ |
| P4 | Jadwal lewat ditandai lewat "…" di sini, tetapi lingkaran di Hari Ini | Lingkaran yang sama di semua halaman | ✅ |
| P5 | Ikon gembok, senyap, dan alarm tidak dijelaskan di mana pun | Keterangan ikon di bawah daftar, hanya untuk ikon yang sedang tampil | ✅ |
| P6 | Jam 19.20 jadwal baru terisi 08.00. Sedang melihat Rabu, tanggalnya terisi Senin | Jam terdekat yang belum lewat, tanggal yang sedang dilihat | ✅ |
| P7 | Setelah disimpan mendarat di halaman rincian | Kembali ke tempat asal | ✅ |
| P8 | "Jadwal apa?" menambah satu langkah dengan lima jenis yang mirip: Sekali, Rutin, Berkala, Rangkaian, Tidur (T36) | Langsung satu formulir dengan pilihan "Berulang". Tidur dan persiapan ada sebagai tautan di atasnya | ✅ |
| P9 | Lama kegiatan memakan tiga baris, jam selesainya tidak tertulis, tombol Simpan tertutup menu bawah, dan ringkasannya "Penting · Tidak dibatasi · 1 pengingat" | Jam mulai dan jam selesai bersebelahan, ringkasannya berupa kalimat | ✅ |
| P10 | Rincian: delapan baris label dan isi, tombol Ubah di 799 px dari 812 px layar, "Suara HP: Ikut kategori", tautan di Lokasi tidak bisa ditekan, dan dari Cari yang tampil tanggal lama (T41) | Waktu dan pengulangan jadi satu kalimat di bawah judul, tombol di atas, yang bawaan tidak ditulis | ✅ |
| P11 | Persiapan sebelum jadwal: daftarnya tidak urut jam, "mulai 07.00 (-60 menit)", dan "Alarm Wake Up hadir di Fase 8" padahal sudah ada (T9) | Urut jam, "1 jam sebelumnya", dan tautan ke alarm | ✅ |
| P12 | "Tidur mengurangi tidur 37800 menit", dan jadwal tidur kedua bisa dibuat (T4) | Langsung membuka jadwal tidur yang sudah ada, dampaknya ditulis per malam | ✅ |
| **Fokus** | | | |
| P13 | Baris tanpa nama menulis jenisnya dua kali ("Bekerja / Bekerja"), ikonnya biru, oranye, merah muda, dan hijau (T40) | Sekali saja, ikon abu | ✅ |
| P14 | Catatan Sari 3.237 px di HP. Di PC nama dan lamanya terpisah 700 px kosong (T27) | Hari ini dan kemarin terbuka, hari lain satu baris. Di PC dua kolom | ✅ |
| P15 | Tombol jam tanpa tulisan di samping Mulai membuka lembar lain dengan kalimat yang sama dua kali, "Sesi bebas, tanpa kartu", dan "Pomodoro 25/5 menit" (T34, T38) | Satu saklar di bawah isian: "Ingatkan istirahat, tiap 25 menit" | ✅ |
| P16 | Timer yang sama tampil dua kali dengan detik berbeda (00.03 dan 00.02). Bilah atas menulis "Membaca", bukan "Revisi bab 2" (T43). Tombol berhenti di HP hanya kotak | Sekali di tab ini, bilah memuat nama pekerjaannya, tombolnya bertulisan | ✅ |
| P17 | Catatan manual dibuka dengan paragraf aturan Waktu Santai, dan mengubah sesi lama ditanya "Sedang mengerjakan apa?" | "Tadi mengerjakan apa?", aturannya cukup satu kalimat di bawah | ✅ |
| P34 | Pomodoro hanya menghitung mundur di layar dan tidak pernah mengingatkan. Istirahatnya malah memicu "Kamu sempat tidak aktif", dan waktunya bisa terpotong dua kali | Pengingat sungguhan saat waktunya istirahat dan saat mulai lagi. Istirahat tidak dianggap diam | ✅ |
| **Tugas** | | | |
| P18 | Isinya hanya satu baris "Papan Utama" dan ruang kosong. Menambah satu tugas dari Hari Ini butuh empat ketukan | Tugasku tampil langsung, dengan isian tambah di atasnya. Papan di sampingnya | ✅ |
| P19 | Kartu hanya bisa diselesaikan dengan digeser | Lingkaran di kartu, sama seperti di Hari Ini | ✅ |
| P20 | Saringan papan memakan empat baris (T23), formulir tambah kolom selalu terbuka di bawah papan, kepala kolom menulis "Selesai [Selesai] 4" (T58), kartu terbawah terpotong (T28) | Satu tombol Saring, tambah kolom di samping kolom terakhir, ikon centang, tepi yang memudar | ✅ |
| P21 | Rincian kartu mendahulukan "Gambar rancangan: Belum ada papan tulis di ruang ini", sedangkan tenggat ada di 942 px dari 1.644 px (T51). "Mendukung Markdown" istilah teknis | Judul, tenggat, prioritas, dan orangnya dulu. Yang jarang dipakai dilipat | ✅ |
| P22 | "Buat" pada papan baru pudar tanpa alasan (T67) | Bisa ditekan, lalu memberi tahu apa yang kurang | ✅ |
| P35 | Menutup rincian kartu dengan X, Esc, atau ketukan di luar membuang perubahan tanpa bertanya | Tersimpan saat ditutup, dengan Urungkan | ✅ |
| P36 | Tenggat yang hanya berisi tanggal hilang diam-diam. Menyimpan satu perubahan ikut menimpa isian lain, termasuk yang baru diubah teman satu tim | Jamnya boleh kosong, dan hanya yang diubah yang disimpan | ✅ |
| P37 | Pembaca di ruang tim melihat tombol atur papan, lalu bisa membuka ganti nama dan hapus | Tidak tampil untuk Pembaca | ✅ |
| **Buku** | | | |
| P23 | **Tulisan terakhir di buku sendiri hilang** bila halaman dimuat ulang atau ditutup sebelum 0,6 detik. Dicoba di HP dan PC: kalimat kedua hilang di keduanya | Selamat, seperti papan tulis | ✅ |
| P24 | Baris pertama halaman 1 PDF tertutup bilah alat (T8) | Terlihat | ✅ |
| P25 | "Lanjutkan membaca" memotong judul menjadi "Pengantar …", lalu buku yang sama muncul lagi di bawahnya. Sampulnya cokelat dan judulnya tertulis dua kali (T75) | Judul utuh, tidak berulang, sampul abu tanpa judul | ✅ |
| P26 | Contoh judul papan tulis "Kosong" (T38), jenis buku "PRD" tanpa penjelasan | Contoh yang nyata, "Rencana produk (PRD)" | ✅ |
| P27 | Kotak cari menutupi tab "Semua" di 1024 px (T16), "Terakhir dibac" terpotong (T17), panah menembus tulisan di templat peta pikiran (T66), PDF dan gambar papan putih terang di tema gelap (T61) | Muat, utuh, dan redup | ✅ |
| P38 | Buku EPUB putih terang di tema gelap, dan tombol di rincian buku keluar dari layar 320 px | Warna bacaan ikut tema aplikasi sampai pembaca memilih sendiri, dan tombolnya muat | ✅ |
| **Tim** | | | |
| P28 | Titikku abu padahal "Online", dan grafik berisi 0 mnt untuk semua orang | Titik biru, satu kalimat bila belum ada datanya | ✅ |
| P29 | Pengaturan tim melompat ke bawah saat dibuka karena kolom nama mengambil fokus (T5), "bergabung 26 / Des 2026" terbelah (T19) | Diam di atas, tanggalnya utuh | ✅ |
| P30 | Riwayat satu baris per kejadian dengan tanggal lengkap (T48), dan "Tanpa screenshot, keylogger, atau lokasi" | Dikelompokkan per hari, kalimat biasa | ✅ |
| P31 | Undangan yang sudah diterima tetap tampil di "Undangan aktif" | Hanya yang masih menunggu | ✅ |
| P39 | "Kamu menugaskan "Susun bab 1" ke Kamu", dan di pengaturan ruang tidak ada warna yang bertanda terpilih | "Kamu mengambil tugas "Susun bab 1"", dan warna yang dipakai selalu bertanda | ✅ |
| P32 | Warna ruang dan sampul buku masih cokelat dan zaitun (T63) | Menunggu arahan | 👤 |

### Dari kacamata tiga pengguna

**Gaptek (Yati, baru mendaftar)**
- Membuka Produktif dan langsung bertemu kotak "Ruang Pribadi". Ia mengira harus memilih sesuatu dulu.
- Satu-satunya jadwal adalah Tidur bergembok. Ia mengira HP-nya akan terkunci.
- Rutin, Berkala, dan Rangkaian Rutinitas terdengar sama. Ia memilih "Sekali" karena paling aman, lalu mengulanginya tiap minggu.
- Di Tugas hanya ada "Papan Utama". Ia tidak tahu tugasnya ditulis di mana.
- Tidak berani menekan tombol jam tanpa tulisan di samping Mulai.

**Profesional (Sari, jadwal padat, tiga tim)**
- Melihat pekan depan, membuka satu rapat, lalu kembali: tampilannya sudah pindah ke pekan ini.
- Menambah jadwal sambil melihat hari Rabu tetap terisi Senin. Dua kali salah tanggal.
- Yang dicari di Tugas adalah tugasnya sendiri, bukan daftar papannya.
- Tenggat dan penanggung jawab, dua hal yang paling sering diubah, ada di paruh bawah rincian kartu.
- Catatan waktu sepanjang empat layar tidak pernah ia gulir sampai habis. Totalnya sudah cukup.

**Kritikus (Raka)**
- Mengetik di buku, menutup tab, dan kalimat terakhirnya hilang. Sekali terjadi, buku ini tidak akan dipakai untuk kuliah lagi.
- "Hadir di Fase 8" terbaca oleh pengguna. Itu catatan pembuat aplikasi.
- "Tidur mengurangi tidur 37800 menit" membuatnya ragu semua angka lain juga salah.
- Dua penghitung waktu yang berbeda satu detik di layar yang sama.
- Ikon warna-warni dan sampul cokelat tidak seirama dengan halaman lain yang sudah rapi.

### Sesudah diperbaiki

Dicoba ulang dengan akun, jam, dan ukuran layar yang sama. "Ketukan" dihitung sampai pekerjaannya selesai.

| Yang diukur | Sebelum | Sesudah |
|---|---|---|
| Menambah satu tugas dari Hari Ini | 4 ketukan | 3 ketukan |
| Menambah jadwal jam 19.20 | terisi 08.00 yang sudah lewat, 3 ketukan, berakhir di rincian | terisi 19.30, 2 ketukan, kembali ke Hari Ini |
| Menambah jadwal saat melihat Rabu | terisi Senin, 4 ketukan | terisi Rabu, 3 ketukan |
| Letak tombol Ubah di rincian jadwal, HP 812 px | 799 px, di balik menu bawah | 24 px |
| Letak Tenggat di rincian tugas | 942 dari 1.644 px | 231 px |
| Tinggi tab Fokus Sari di HP | 3.237 px | 1.828 px |
| Tinggi tab Fokus Sari di PC | 3.109 px | 1.145 px |
| Penghitung waktu untuk satu timer | dua, detiknya berbeda | satu |
| Halaman pertama PDF di HP | baris pertama tertutup bilah alat | mulai di 61 px, bilahnya berakhir di 53 px |
| Isi yang keluar dari layar, huruf 200% | sampai 177 px | tidak ada |

---

## 3. Keuangan

### Yang dicoba
Halaman utama dan delapan halaman di bawahnya dibuka dengan tiga akun di HP dan PC: catat uang keluar, daftar uang keluar, uang masuk, target, atur aturan, laporan, pengaturan, dan layar mulai untuk pengguna baru. Yati menjalankan urutan yang wajar di hari pertama: mulai, catat gaji, catat belanja, lalu mengubah pembagiannya. Raka menyisihkan uang lalu menghapus targetnya. Sari mencatat gaji yang cair beberapa hari lebih awal. Salah isi, tema gelap, bahasa Inggris, huruf besar, dan panah kembali ikut dicoba.

**Sudah baik:** pertanyaan "Uangmu masuk seperti apa?" di awal, angka "Aman dipakai per hari", hitungannya selalu genap sampai rupiah terakhir, tanggal yang belum terjadi ditolak, uang keluar yang salah bisa dibuka dan diubah, dan tidak ada pesan galat.

### Kesalahan dan seharusnya

| # | Yang ditemukan | Seharusnya | Status |
|---|---|---|---|
| **Semua halaman** | | | |
| K1 | Dua nama untuk hal yang sama: "Uang keluar", "Catat pengeluaran", "Uang masuk", "Simpan pemasukan" | Satu pasang kata: uang keluar dan uang masuk | ✅ |
| K2 | Menyimpan tidak pernah memberi kabar. Salah tekan "Catat Rp3.000.000" harus dicari sendiri lalu dihapus, dan yang dihapus hanya disebut "Pengeluaran" (T42) | Pesan singkat yang menyebut namanya, dengan Urungkan | ✅ |
| K3 | Huruf 200%: enam dari delapan halaman bergeser ke samping 14 sampai 281 px. Di layar 320 px dengan huruf biasa pun halaman Target bergeser 50 px | Tidak ada yang keluar dari layar | ✅ |
| **Keuangan** | | | |
| K4 | Belum serupa dengan Hari Ini dan Produktif: tujuh kotak bertumpuk, dengan tiga menu berkotak di bawah | Satu panel utama, sisanya daftar biasa | ✅ |
| K5 | Hari pertama: empat kali "Terpakai Rp0 dari Rp0", "Aman dipakai per hari Rp0", dan dua tombol gelap yang sama kuat | Satu pertanyaan di panel utama: gajinya sudah masuk? | ✅ |
| K6 | Kebutuhan milik Sari tampak aman (Rp39.971.500), padahal Tagihan di dalamnya minus Rp2.215.000. Baru terlihat setelah dibuka | Tertulis di baris induknya | ✅ |
| K7 | Pos yang lewat batas hanya diberi warna merah. Tidak ada cara menutupnya dari pos lain | "Pindahkan uang" dari pos yang masih berisi | ✅ |
| K8 | Pos yang dibuka berisi segitiga bawaan peramban "Kenapa jatah … segini?" (T70), kalimat akhir periode yang selalu sama, dan tombol "Catat pengeluaran di pos ini" yang diam-diam memilih sub-pos pertama | Lembar pos: sisanya, hitungannya, catatan terakhirnya, dan tombol yang jelas tujuannya | ✅ |
| K9 | Target tabungan tidak terlihat di halaman utama | Tampil bersama kemajuannya | ✅ |
| **Catat uang keluar** | | | |
| K10 | Tombol Simpan ada di 1.156 px pada layar 812 px. Setiap belanja kecil butuh dua kali menggulir | Selalu terlihat | ✅ |
| K11 | Di PC ada 12 tombol angka besar, sedangkan mengetik angka langsung tidak berbuat apa-apa (T53) | Langsung bisa diketik. Tombol angka hanya di HP | ✅ |
| K12 | Simpan tanpa isi hanya memunculkan satu kalimat di bawah, satu per satu, tanpa menandai kolomnya | Semua yang kurang ditandai, layar menuju yang pertama | ✅ |
| K13 | Dibuka dari daftar uang keluar, tetapi pulangnya ke Keuangan | Pulang ke tempat asal | ✅ |
| **Uang keluar dan uang masuk** | | | |
| K14 | Satu kotak per hari: 26 catatan memakan 3.185 px, 40 catatan 4.314 px. Di PC separuh kanan kosong | Baris rapat, dan di PC ada ringkasan per pos | ✅ |
| K15 | Tidak bisa dicari, dan dua saringan selebar layar memakan 170 px sebelum isi | Kotak cari, saringan sebaris | ✅ |
| K16 | Uang yang disisihkan atau dipindah tidak tercatat di layar mana pun, jadi salah pindah tidak bisa dibatalkan | Satu Riwayat berisi uang keluar, masuk, dan pindah, seperti mutasi rekening | ✅ |
| K17 | Uang masuk yang salah nominal hanya bisa dihapus lalu dicatat ulang, dan uang masuk bulan lalu tidak bisa dilihat | Bisa dibuka dan diubah, bulan lain bisa dipilih | ✅ |
| K18 | Gaji yang cair 28 Desember untuk gajian tanggal 1 tertulis "sudah dibagi ke pos", lalu tidak tampil di mana pun | Tertulis untuk periode mana, dan terlihat di Riwayat | ✅ |
| K19 | Pembagian di tiap uang masuk urutannya acak dan hurufnya 12 px (T20) | Urut seperti pos di halaman utama | ✅ |
| K20 | Tanggal gajian dan gaji bulanan ada di bawah halaman Uang masuk, sedangkan halaman Pengaturan hanya menunjuk ke sana | Di Pengaturan Keuangan | ✅ |
| **Target** | | | |
| K21 | **Menghapus target ikut menghilangkan uangnya.** Rp500.000 yang sudah disisihkan tidak kembali ke pos mana pun, dan sisa uang tetap berkurang | Kembali ke pos asalnya, dan ditulis sebelum dihapus | ✅ |
| K22 | Menyisihkan Rp500.000 langsung diterima dari Kebutuhan, padahal jatah harian turun dari Rp18.500 menjadi Rp2.000. Boleh lebih besar dari isi posnya, dan pos Sari tertulis "Kebutuhan (Rp0)" | Dari pos yang bukan harian dulu, paling banyak sebesar isinya, dan akibatnya ditulis sebelum disimpan | ✅ |
| K23 | Nama dan angkanya terjepit di kolom 120 px: "Rp0 dari / Rp9.000.000 / (0%) · target 16 Jul", tanpa tahun (T24) | Nama selebar baris, tahun ditulis bila bukan tahun ini | ✅ |
| K24 | Dua formulir selalu terbuka, dan target yang salah ketik tidak bisa diubah | "Sisihkan" di tiap target. Tambah dan ubah di lembar | ✅ |
| K25 | Tidak menjawab "sebulan harus berapa?" | "Rp9.000.000 lagi, sekitar Rp1.286.000 per bulan" | ✅ |
| **Atur aturan** | | | |
| K26 | 3.155 px di HP: semua isian dari semua pos selalu terbuka (T51) | Satu baris per pos berisi nama dan bagiannya. Sisanya di lembar pos | ✅ |
| K27 | Menaikkan satu persen membuat totalnya 120%, dan itu baru diberitahukan setelah menekan Simpan di paling bawah. Persennya tanpa rupiah | Kelebihan atau kekurangannya terlihat sambil mengubah, dan tiap persen ditulis rupiahnya | ✅ |
| K28 | Sesudah diubah menjadi 70/10/10/10, halaman utama tetap 50/20/20/10. Penjelasannya di kalimat kecil paling bawah | Ditanya: dipakai mulai uang masuk berikutnya, atau uang bulan ini dibagi ulang | ✅ |
| K29 | Mengarsipkan pos langsung terjadi, tidak bisa dikembalikan, dan uangnya menjadi "belum masuk pos Rp165.000" yang tidak bisa dipakai | Uangnya dipindah ke pos pilihan, dan pos arsip bisa dikembalikan | ✅ |
| K30 | Keluar tanpa menyimpan membuang semua perubahan tanpa bertanya | Ditanya dulu | ✅ |
| K31 | Istilah pembuat aplikasi: "Atur aturan", "Persen dari sisa", "Sisa pembagian", "sub-pos", "Naikkan prioritas" | "Pembagian uang", "Persen", "Jumlah tetap", "Semua sisanya" | ✅ |
| **Laporan** | | | |
| K32 | Kolom Sisa, yang paling dicari, terpotong di layar 375 dan 320 px (T52) | Terbaca utuh | ✅ |
| K33 | Tidak menjawab "uangku habis ke mana?". Grafiknya hanya ada di PC, dan judulnya "Rencana vs realisasi" serta "Tren 1 periode" | Urut dari yang paling banyak, dengan grafik di HP juga | ✅ |
| **Pengaturan dan data** | | | |
| K34 | Judulnya "Keuangan", sama dengan halaman utamanya. Pengingatnya kotak centang, sedangkan pengaturan lain saklar | Judul yang berbeda dan saklar | ✅ |
| K35 | Uang dari pos beraturan "Kembalikan ke sisa uang" menumpuk sebagai "belum masuk pos" dan tidak bisa dipindah ke pos. Database menolak pemindahan yang tidak berasal dari sebuah pos | Butuh satu perubahan kecil di database | 👤 |
| K36 | Mengganti aturan akhir bulan sebuah pos ikut memindahkan uang bulan-bulan yang sudah lewat | Hanya berlaku untuk bulan yang belum selesai | ✅ |

### Dari kacamata tiga pengguna

**Gaptek (Yati, gaji Rp3.000.000 tiap bulan)**
- Mengisi gaji, menekan Mulai, lalu semuanya Rp0. Ia mengira isiannya gagal sampai membaca pertanyaan di atasnya.
- Mencatat beli makan Rp20.000: menekan angka, menggulir mencari Makan, menggulir lagi mencari Simpan. Sesudahnya tidak ada tanda berhasil.
- Ingin Kebutuhan 70%. Setelah disimpan muncul "Total persen pos utama 120%; harus tepat 100% (atau tambahkan pos "Sisa pembagian")". Ia harus menghitung sendiri tiga pos lain.
- Begitu berhasil, angka di halaman utama tidak berubah. Ia mengulang dari awal.
- Tidak tahu apa beda "Atur aturan" dengan ikon pengaturan di kanan atas.

**Profesional (Sari, gaji Rp125.750.000, tujuh pos)**
- Gajinya cair 28 Desember. Dicatat, "sudah dibagi ke pos", lalu tidak ada di daftar dan tidak ada di halaman utama. Ia hampir mencatatnya dua kali.
- Tagihan sudah lewat Rp2.215.000, tetapi halaman utama tidak mengatakannya.
- Mencari satu pembayaran di 40 catatan berarti menggulir lima layar.
- Di Laporan ia mencari kolom Sisa dan tidak menemukannya. Tabelnya ternyata bisa digeser.
- Mengubah satu persen dari tujuh pos berarti menggulir empat layar formulir.

**Kritikus (Raka, uang tidak tetap)**
- Target dihapus, uangnya ikut hilang. Untuk aplikasi pencatat uang, ini kesalahan yang tidak bisa dimaafkan.
- Menyisihkan Rp500.000 dari uang makan tanpa satu kalimat pun, lalu di halaman utama ditawari memakai simpanan karena uangnya menipis.
- Keinginan lewat batas Rp82.500, Sedekah masih Rp165.000. Tidak ada tombol untuk memindahkannya.
- Pos yang diarsipkan tidak bisa kembali. Tombolnya bahkan tidak bertanya.
- "Rencana vs realisasi" dan "Tren 1 periode" terdengar seperti laporan kantor yang belum jadi.

### Sesudah diperbaiki

Dicoba ulang dengan akun, jam, dan ukuran layar yang sama. "Ketukan" tidak menghitung angka nominalnya.

| Yang diukur | Sebelum | Sesudah |
|---|---|---|
| Letak tombol Simpan saat mencatat uang keluar, HP 812 px | 1.156 px | 752 px, selalu terlihat |
| Mencatat beli makan Rp20.000 | 3 ketukan dan 2 kali menggulir, tanpa kabar | 3 ketukan tanpa menggulir, lalu "Rp20.000 keluar dari Makan" dengan Urungkan |
| Memperbaiki nominal uang masuk | hapus, lalu catat ulang | buka, ubah, simpan |
| Menutup Keinginan yang lewat Rp82.500 | tidak bisa | 3 ketukan |
| Menghapus target berisi Rp500.000 | uangnya hilang | kembali ke pos asalnya, dan ditulis sebelum dihapus |
| Kebutuhan jadi 70% | menghitung sendiri tiga pos lain, lalu halaman utama tidak berubah | "Sesuaikan yang lain", lalu "Bagi ulang bulan ini" |
| Tinggi Pembagian uang Sari, HP dan PC | 3.155 dan 1.523 px | 837 dan 768 px |
| Tinggi daftar uang keluar Sari di HP | 4.314 px, tidak bisa dicari | 3.744 px, bisa dicari |
| Tinggi halaman utama di HP | 1.351 sampai 1.387 px | 1.674 sampai 1.696 px, karena sub-pos, riwayat, dan target sekarang terlihat |
| Isi yang keluar dari layar, huruf 200% | sampai 281 px | tidak ada |

---

## 4. Alarm & Kunci

### Yang dicoba
Halaman utama dan semua yang bisa dibuka dari sana: buat dan ubah alarm, bungkam, senyap saat ada jadwal, aplikasi yang dibatasi, statistik, pemasangan kunci, izin alarm, pengaturan, dan layar pagi. Kunci dan alarm hanya bekerja di Android, jadi selain di browser halaman ini juga dibuka dengan HP Android tiruan: izin, daftar aplikasi, dan layanan kuncinya dipalsukan. Dicoba dengan semua izin, tanpa izin, izin yang ditolak, kunci yang dimatikan, dan jatah yang sudah lewat. Yang tidak bisa diuji di sini, yaitu bunyi, kamera, dan layar kunci sungguhan, ada di `docs/manual-tests/`.

**Sudah baik:** alarm yang ikut jadwal dan waktu sholat, soal hitungan yang selalu ada bila kamera bermasalah, "Jangan bunyikan alarm" dalam tiga ketukan, senyap yang hanya menawarkan jadwal yang memang ada, penjelasan sebelum setiap izin, dan tidak ada pesan galat.

### Kesalahan dan seharusnya

| # | Yang ditemukan | Seharusnya | Status |
|---|---|---|---|
| **Semua halaman** | | | |
| A1 | Menyimpan, menghapus, dan menyalakan tidak pernah memberi kabar. Alarm yang terhapus tidak bisa dikembalikan | Pesan singkat yang menyebut kapan berbunyi, dengan Urungkan | ✅ "Alarm" berbunyi besok 04.30, 20 jam lagi |
| A2 | Huruf 200%: halaman utama bergeser 152 px, Statistik 325 px, pengaturan 50 px. Di layar 320 px dengan huruf 130% pun Statistik bergeser 136 px | Tidak ada yang keluar dari layar | ✅ |
| A3 | Istilah pembuat aplikasi: "Lazy Lock", "Patokan", "Geser", "Minimal progres target", "Sesi untuk membuka", "Bonus streak", "×2", dan tanda "→" (T34) | Kata sehari-hari | ✅ |
| **Alarm & Kunci** | | | |
| A4 | **Alarm sekali yang sudah lewat masih tampak menyala.** Dimatikan lalu dinyalakan lagi pun tanggalnya tetap kemarin, jadi tidak akan pernah berbunyi | Mati sesudah berbunyi. Dinyalakan lagi berarti berbunyi di jam itu berikutnya | ✅ |
| A5 | Tidak menjawab "alarm mana yang bunyi berikutnya, dan kapan?". Urutannya menurut kapan dibuat, dan alarm yang ikut jadwal hanya menulis jam tanpa hari | Panel utama: jamnya, harinya, dan berapa lama lagi | ✅ |
| A6 | Belum serupa dengan tiga halaman sebelumnya: empat kotak bertumpuk tanpa yang utama | Satu panel utama, sisanya daftar biasa | ✅ |
| A7 | Alarm sholat tanpa lokasi menyala, jamnya "–", dan tidak akan berbunyi. Penjelasannya kalimat kecil di bawah daftar, tanpa tautan | Ditulis di alarmnya, dengan tautan untuk mengisi kota | ✅ |
| A8 | Alarm rapat tim ikut berbunyi, tetapi tidak ada di daftar | Tampil di daftar | ✅ |
| A9 | Kunci yang dimatikan tidak terlihat: tetap "54 menit Waktu Santai, terpakai 26 dari 80 menit" | Tertulis mati, dan bisa dinyalakan di situ | ✅ |
| A10 | Jatah yang lewat ditulis "0 menit Waktu Santai, terpakai 142 dari 80 menit" | "Lewat 1 jam 2 mnt" | ✅ |
| A11 | Peringatan izin alarm dan izin kunci menumpuk di atas halaman setinggi 270 px | Di bagian yang terganggu | ✅ |
| **Buat dan ubah alarm** | | | |
| A12 | **"Ikut jadwal" bawaannya 10 menit sebelum jadwalnya selesai.** Alarm untuk kuliah jam 08.00 berbunyi jam 09.30 | Sebelum mulai. "Sebelum selesai" hanya untuk Tidur | ✅ |
| A13 | Tombol Simpan ada di 1.209 px pada layar 812 px. Ditekan tanpa mengisi nama, tidak ada yang berubah di layar: pesannya muncul di atas, di luar layar | Selalu terlihat, layar menuju yang kurang, dan nama boleh kosong | ✅ di 752 px, namanya boleh kosong |
| A14 | Tidak pernah menyebut kapan alarmnya berbunyi. "Sekali" jam 04.30 itu hari ini atau besok? | "Berbunyi besok 04.30, 20 jam lagi" sejak sebelum disimpan | ✅ |
| A15 | Satu pertanyaan "berapa lama sebelum jadwal?" dipecah dua: Patokan, lalu Geser | Satu pilihan: "30 mnt sebelum mulai" | ✅ |
| A16 | Cara mematikan alarm memakai dua kotak centang ditambah "Cara menjalankan", dan bisa dibiarkan kosong | Satu pilihan dari empat | ✅ |
| A17 | Lima suara dipilih hanya dari namanya, tidak bisa didengarkan | Tombol Dengarkan di sebelahnya | ✅ |
| A18 | Segitiga bawaan peramban dan kotak pilihan yang beda dari halaman lain (T70) | Sama dengan formulir jadwal | ✅ |
| A19 | Keluar tanpa menyimpan membuang perubahan tanpa bertanya. Menyimpan alarm yang mati diam-diam menyalakannya | Ditanya dulu, dan diberi tahu | ✅ |
| **Aplikasi yang dibatasi** | | | |
| A20 | "Batas harian (menit)" dan kotak kosong diulang di setiap aplikasi, dan angkanya harus diketik | Dipilih dari daftar | ✅ |
| A21 | Nama aplikasi terpotong "Mobile Legend…" (T14), dan kotak centang padahal yang lain sakelar | Nama utuh, sakelar | ✅ |
| **Statistik** | | | |
| A22 | **Grafiknya salah.** 111, 123, 133, 144, dan 153 menit digambar sama tinggi, 116 px | Tingginya sesuai angkanya | ✅ 93 sampai 125 px |
| A23 | Cincin "54 menit dari 80" tidak menyebut itu sisa atau terpakai (T30), dan "Dari mana angka ini?" harus dibuka | "Sisa 54 mnt" dan asalnya langsung terlihat | ✅ |
| A24 | Pengguna baru melihat empat angka nol, grafik kosong, dan dua kotak "Belum ada data" | Hanya penjelasannya, sampai ada datanya | ✅ |
| A25 | Judulnya "Statistik", sama dengan Statistik di Perkembangan | "Waktu Santai" | ✅ |
| **Memasang kunci dan izin** | | | |
| A26 | Satu izin hilang: "Perbaiki izin" mulai lagi dari langkah 1 dari 8, dan butuh lima ketukan sampai ke izin itu | Langsung ke izin yang kurang | ✅ satu ketukan |
| A27 | Izin yang tidak jadi diberikan: layarnya diam saja | "Belum diizinkan", dengan apa yang harus dicari | ✅ |
| A28 | Langkah terakhir bisa buntu: kedua tombolnya mati dan tulisannya "Kembali ke langkah izin", tanpa jalan ke sana | Tombol yang membawa ke izinnya | ✅ |
| A29 | Panah kembali selalu keluar dari pemasangan, tidak bisa mundur satu langkah | Mundur satu langkah | ✅ |
| **Pengaturan** | | | |
| A30 | 2.834 px di HP, dengan sebelas kotak angka yang selalu terbuka. "Peringatan sebelum habis" diketik "5, 1" (T33) | Dipilih dari daftar, yang jarang dipakai dilipat | ✅ 1.808 px |
| A31 | Tersimpan saat kursor keluar dari kotak, tanpa tanda apa pun (T71) | Sakelar dan pilihan yang langsung terlihat hasilnya | ✅ |
| A32 | "com.google.android.apps.maps" di daftar aplikasi yang selalu boleh dibuka (T33) | Nama aplikasinya | ✅ |
| A33 | Judulnya sama dengan halaman utamanya (T39) | "Pengaturan Alarm & Kunci" | ✅ |
| A34 | Mode Sakit terjepit di kolom 100 px sampai delapan baris (T18). Riwayat bangun 30 hari ada di dasar pengaturan, padahal bukan pengaturan | Selebar layar. Riwayatnya di halaman utama | ✅ |
| **Layar pagi** | | | |
| A35 | Matahari oranye (T85), empat kotak, dan kegiatan pertama ditulis dua kali | Satu panel dan satu daftar | ✅ |
| **Layar kecil** | | | |
| A36 | Kotak di dalam lembar Senyap, dan "Isi notifikasimu tidak dibaca" ditulis sebagai langkah ke-3 | Daftar biasa, janjinya di luar langkah | ✅ |
| A37 | Sakelar yang mati hampir tidak terlihat, kontrasnya 1,2 (T64) | Terlihat jelas | ✅ garis tepinya 3,8 di tema terang dan 5,1 di tema gelap |
| A38 | Huruf 200%: nama alarm pecah per huruf ("S / u / b / uh"), kepala sakelar tertinggal kecil di pojoknya, dan jam utamanya lebih kecil dari tulisan di atasnya. Huruf 130% saja sudah memotong tab "Ikut sholat" | Judul turun per kata, sakelar dan angka utama ikut membesar, tab jadi dua baris | ✅ |
| A39 | Memakai keyboard: setelah lembar atau kotak pertanyaan ditutup, fokusnya hilang ke awal halaman, jadi harus menekan Tab dari menu lagi. Berlaku di semua halaman | Kembali ke tombol yang membukanya | ✅ |
| A40 | Dua bonus Coach di hari yang sama tampil sebagai dua baris dengan nama yang sama | Satu baris per alasan | ✅ |

### Dari kacamata tiga pengguna

**Gaptek (Yati, belum pernah membuat alarm di aplikasi ini)**
- Mengisi jam 04.30, menggulir ke bawah, menekan Simpan. Tidak terjadi apa-apa. Ia menekan lagi, lalu mengira tombolnya rusak. Yang kurang ternyata nama alarm, di bagian paling atas yang sudah tergulir.
- Memilih "Ikut waktu sholat" untuk Subuh. Tersimpan, sakelarnya menyala, jamnya "–". Besoknya tidak bangun.
- Mengosongkan harinya, membaca "Tanpa hari dipilih = berbunyi sekali saja", dan tidak tahu itu hari ini atau besok.
- Di HP, delapan langkah pemasangan kunci berhenti di izin yang tidak ia temukan. Layarnya tidak berkata apa-apa.

**Profesional (Sari, banyak rapat)**
- Mengikatkan alarm ke rapat jam 08.00, membiarkan pilihannya, dan alarm berbunyi 10 menit sebelum rapat itu selesai.
- Alarm rapatnya ada, tetapi tidak terlihat di halaman alarm. Ia membuat satu lagi.
- Ingin tahu besok bangun jam berapa: harus membaca semua baris dan mencocokkan harinya sendiri.
- Hanya satu izin yang lepas sesudah HP diperbarui, dan ia harus melewati semua langkah lagi.

**Kritikus (Raka, sudah memakainya sebulan)**
- Alarm kereta kemarin masih menyala hari ini. Kalau dipakai lagi untuk besok, ia ketinggalan kereta. Untuk aplikasi alarm, ini kesalahan yang paling tidak boleh ada.
- Grafiknya bilang Selasa dan Minggu sama banyak, padahal bedanya 42 menit.
- Kunci sudah ia matikan, tetapi halaman utama masih berkata jatahnya tinggal 54 menit.
- "Minimal progres target 30%", "Sesi untuk membuka 25 menit", "5, 1". Pengaturan ini ditulis untuk yang membuatnya.
- Bangun tepat waktu 2 dari 12 pagi: angka paling menarik di halaman ini, dan letaknya di dasar pengaturan.

### Sesudah diperbaiki

Dicoba ulang dengan akun, jam, dan ukuran layar yang sama, termasuk HP Android tiruan.

| Yang diukur | Sebelum | Sesudah |
|---|---|---|
| Letak tombol Simpan saat membuat alarm, HP 812 px | 1.209 px | 752 px, selalu terlihat |
| Membuat alarm 04.30 tanpa mengisi nama | tombolnya seperti rusak | 2 ketukan, lalu "Alarm berbunyi besok 04.30, 20 jam lagi" |
| Alarm yang ikut jadwal, tanpa mengubah apa-apa | 10 menit sebelum jadwalnya selesai | 10 menit sebelum mulai |
| Alarm sekali yang sudah lewat, lalu dinyalakan lagi | tidak akan berbunyi | berbunyi besok |
| Memasang kunci dari awal | 14 ketukan | 10 ketukan |
| Sampai ke satu izin yang lepas | 5 ketukan, mulai dari langkah 1 dari 8 | 1 ketukan |
| Melengkapi izin alarm | 8 ketukan | 5 ketukan |
| Batang untuk 111 dan 153 menit | sama-sama 116 px | 93 dan 125 px |
| Tinggi pengaturan di HP Android | 2.834 px | 1.808 px |
| Tinggi halaman utama di HP | 1.072 sampai 1.209 px | 858 sampai 1.446 px, karena riwayat bangun sekarang ada di sini |
| Isi yang keluar dari layar, huruf 200% | sampai 325 px | tidak ada |

**Belum terbukti:** bunyi, getar, kamera, layar kunci sungguhan, dan suara di tombol Dengarkan hanya bisa diuji di HP Android fisik (`docs/manual-tests/penjaga.md` dan `fase-8-wake-up.md`).

## 5. Perkembangan

### Yang dicoba
Halaman utama, laporan mingguan dari AI, riwayat laporan, izin sebelum AI dinyalakan, target, pengaturan, dan unduhan CSV. Dibuka hari Senin jam 08.30 dan 14.30, dengan akun yang punya 79 dan 139 sesi, dan akun yang belum punya apa pun. Setiap tombol ditekan, termasuk membatalkan di tengah jalan dan menghapus jenis kegiatan yang sudah pernah dipakai.

**Sudah baik:** izin sebelum AI membaca apa pun, dengan daftar yang dikirim dan yang tidak pernah dikirim. Angka laporan dihitung aplikasi, bukan karangan AI. Tidak ada yang berubah tanpa ditekan. CSV-nya lengkap, dan tidak ada pesan galat.

### Kesalahan dan seharusnya

| # | Yang ditemukan | Seharusnya | Status |
|---|---|---|---|
| **Semua halaman** | | | |
| S1 | Huruf 200%: halaman bergeser 218 px, dan di laporan AI angkanya saling menimpa ("15 jam" dan "mnt" bertumpuk). Di layar 320 px "15 jam 40 mnt" terpotong tepi kotaknya (T19) | Tidak ada yang keluar atau bertumpuk | ✅ 0 px di layar 375 dan 320 px |
| S2 | Belum serupa dengan empat halaman sebelumnya: tujuh kotak sama besar tanpa yang utama, di laporan AI kotak di dalam kotak, dan di PC separuh isinya kosong | Satu panel utama, sisanya daftar biasa | ✅ |
| S3 | Istilah pembuat aplikasi: "Streak", "Rasio aktif", "Produktif vs target", "poin", "Per jenis", "Check-in tepat", "Jatah dasar", "Ekspor CSV" | Kata sehari-hari | ✅ |
| S4 | "11.7/45 poin" dan "4.1/5" memakai titik (T31), jam "06:30" dan "19:00", target "300 menit/minggu" | "4,1 dari 5", "06.30", "5 jam seminggu" | ✅ |
| **Halaman utama** | | | |
| S5 | **Tiap hari Senin halamannya kosong.** Satu batang, "Target tercapai 0 dari 7 hari" padahal enam harinya belum terjadi, dan rata-rata skornya sama dengan skor hari ini. Minggu lalu tidak bisa dilihat | Tujuh hari terakhir, kapan pun dibuka | ✅ dan minggu lalu punya tab sendiri |
| S6 | **Menghapus satu jenis kegiatan ikut menghapus kerja lamanya.** 57 jam 27 mnt dalam 12 minggu jadi 41 jam 55 mnt, namanya kosong, target dan skornya ikut turun. Padahal waktu menghapus tertulis "Sesi lama tetap tersimpan" | Tetap dihitung, dengan namanya | ✅ total 12 minggu dan skornya sama sebelum dan sesudah dihapus |
| S7 | "96 dari 3 jam" (T29): menit tanpa satuan. Isinya 58 dan 49 menit, jadi mestinya 107. Tidak ada yang menjelaskan bahwa "Lainnya" hanya dihitung 80% | "1 jam 36 mnt dari 3 jam", dan alasannya tertulis | ✅ |
| S8 | Tidak menjawab "aku membaik atau tidak?" | Dibandingkan dengan tujuh hari sebelumnya | ✅ |
| S9 | Kotak 12 minggu hanya menyebut angkanya saat ditunjuk dengan mouse. Di HP kotaknya 12 px dan tidak bereaksi, dan keyboard berhenti dua kali di gambar tanpa nama | Bisa diketuk dan dipilih dengan tombol panah, bacaannya tertulis | ✅ kotaknya 23 px |
| S10 | "Jam paling produktif" bersumbu 0 sampai 800, jumlah menit dalam empat minggu | Rata-rata sehari di jam itu | ✅ "Paling banyak pukul 10.00 sampai 11.00, rata-rata 23 mnt sehari" |
| S11 | Skor tidak pernah menghitung bangun tepat waktu dan Waktu Santai, padahal rencananya begitu dan datanya ada | Ikut dihitung bila alarm dan kuncinya dipakai | ✅ |
| S12 | "Hadir di jadwal wajib 0/15 poin": kenapa nol, dan harus bagaimana? | "0 dari 1 jadwal", dengan jalan untuk menandainya | ✅ |
| S13 | "Sesi hari ini" mengulang catatan waktu di Produktif | Cukup di satu tempat | ✅ dihapus |
| S14 | "Ekspor CSV" sendirian di satu baris (T69), dan tidak memberi kabar sesudah ditekan | Di bagian bawah, dengan kabar | ✅ "Unduh catatan waktu", dengan nama berkasnya |
| S15 | Pengguna baru: yang pertama terlihat ajakan AI, padahal belum ada yang bisa dibaca | Ajakan mulai fokus lebih dulu | ✅ |
| **Target** | | | |
| S16 | Target per jenis tidak bisa diubah, hanya dihapus lalu dibuat lagi. Target yang sama bisa dibuat dua kali | Diketuk untuk mengubah, yang kembar ditolak dengan alasannya | ✅ |
| S17 | "Belum ada target per jenis. Atur di Pengaturan › Perkembangan", tanpa tautan | Dibuat di tempat | ✅ |
| S18 | Diketik dalam menit. Tombol Simpan mati tanpa alasan (T67), menyimpan tanpa kabar, dan yang dihapus disebut "Target per jenis" (T42) | Dipilih "3 jam", dan pesannya menyebut target yang mana | ✅ |
| **Laporan dari AI** | | | |
| S19 | **"Buka form jadwal" langsung menulis sarannya "Diterapkan"**, walau formulirnya dibatalkan dan tidak ada jadwal yang dibuat | Diterapkan hanya kalau jadwalnya tersimpan | ✅ |
| S20 | **"Buat laporan minggu ini" yang ditekan hari Senin menghabiskan laporan seminggu.** Isinya satu hari, dan yang otomatis hari Minggu tidak dibuat lagi. Tidak ada peringatan | Diberi tahu dulu, dan bisa memilih menunggu | ✅ ditanya dulu kalau minggunya belum selesai |
| S21 | "Terapkan" langsung mengubah jatah atau target tanpa menyebut angka yang sekarang, tanpa kabar, dan tanpa Urungkan | "Jadi 50 mnt, sekarang 1 jam", dengan Urungkan | ✅ |
| S22 | "Abaikan laporan ini" tidak mengubah apa pun yang terlihat. Sarannya tetap bisa ditekan | Cukup mengabaikan sarannya satu per satu | ✅ tombolnya dihapus |
| S23 | Di HP, memilih laporan lama dari riwayat tampak tidak berbuat apa-apa: yang berganti ada 1.370 px di atas layar | Layar menuju laporannya | ✅ |
| S24 | Saran dari laporan lama masih bisa diterapkan | Hanya dari laporan terbaru | ✅ |
| S25 | Saran, bagian yang dicari, baru muncul 1.201 px ke bawah, setelah tujuh kotak angka | Saran di urutan pertama | ✅ sekarang di 429 px |
| S26 | Pengaturannya muncul di dua tempat (T74), memakai kotak centang, dan judulnya sama dengan halaman utamanya (T39) | Satu tempat, sakelar, "Pengaturan Perkembangan" | ✅ |
| S27 | Satu hal empat nama: "saran mingguan dari AI", "AI Coach", "Coach mingguan", dan "Coach" | Satu nama: "Saran mingguan" | ✅ |
| S28 | Laporan otomatis yang diatur hari Senin, Selasa, atau Rabu hanya membaca satu sampai tiga hari, lalu dianggap laporan minggu itu | Membaca minggu sebelumnya, Senin sampai Minggu | ✅ berlaku setelah fungsi di server dikirim |

### Dari kacamata tiga pengguna

**Gaptek (Yati, baru mendaftar, lalu dua minggu kemudian)**
- Membuka Perkembangan pertama kali. Yang paling atas bukan tentang dirinya, melainkan "Mau saran mingguan dari AI?".
- "Streak 0 hari", "Rasio aktif 91%", "24/45 poin". Tidak ada yang ia mengerti, dan tidak ada yang bilang ia sudah bagus atau belum.
- Mengetuk kotak abu-abu di "12 minggu terakhir". Tidak terjadi apa-apa.
- Menekan "Terapkan" di "Kurangi jatah dasar". Tulisannya berganti jadi "Diterapkan". Ia tidak tahu apa yang baru berubah, dan tidak ada tombol untuk mengembalikannya.

**Profesional (Sari, melapor tiap Senin pagi)**
- Butuh angka minggu lalu. Yang ada satu batang hari ini dan enam hari kosong.
- Ingin menaikkan target membaca dari 5 jam ke 6 jam. Tidak ada tombol ubah, jadi dihapus lalu dibuat lagi.
- "Jam paling produktif" setinggi 1.400. Seribu empat ratus apa?
- Mengunduh catatannya: berhasil, tetapi ia menekan dua kali karena tidak ada kabar.

**Kritikus (Raka, sudah memakainya sebulan)**
- 58 ditambah 49 itu 107. Kenapa ditulis 96?
- Membuka formulir jadwal dari saran, berubah pikiran, lalu kembali. Tertulis "Diterapkan". Aplikasinya bohong.
- Menekan tombol hitam paling besar di halaman itu hari Senin. Dapat laporan tentang satu hari, dan minggu itu tidak ada laporan lagi.
- Menghapus jenis yang sudah tidak dipakai, dan 15 jam kerjanya hilang dari grafik.
- Alarm dan kunci aplikasi sudah terpasang sebulan, tetapi skornya tidak pernah menyebut keduanya.

### Sesudah diperbaiki

Dicoba ulang dengan akun, jam, dan ukuran layar yang sama.

| Yang diukur | Sebelum | Sesudah |
|---|---|---|
| Yang bisa dibaca di hari Senin | satu hari | tujuh hari, dibandingkan dengan tujuh hari sebelumnya |
| Total 12 minggu setelah satu jenis dihapus | turun 27% | tidak berubah |
| Letak saran pertama di HP | 1.201 px | 429 px |
| Kembali dari formulir jadwal tanpa menyimpan | tertulis "Diterapkan" | sarannya masih menunggu jawaban |
| Menerapkan saran | tanpa kabar, tidak bisa dibatalkan | "Waktu Santai tiap hari jadi 50 mnt", dengan Urungkan |
| Memilih laporan lama di HP | yang berganti ada 1.370 px di atas layar | layarnya mulai dari atas laporan itu |
| Mengubah target | dihapus, lalu dibuat lagi dalam menit | diketuk, pilih "3 jam", Simpan |
| Kotak 12 minggu di HP | 12 px, tidak bereaksi | 23 px, bisa diketuk dan dipilih dengan tombol panah |
| Tinggi laporan di HP | 2.488 px | 1.968 px |
| Tinggi halaman utama di HP | 2.179 px | 3.473 px, karena skornya sekarang lima bagian dan tiap angka punya barisnya sendiri. Yang paling sering dicari ada di layar pertama |
| Isi yang keluar dari layar, huruf 200% | 218 px | tidak ada |

**Belum terbukti:** laporan yang benar-benar ditulis AI (kunci dan fungsinya belum di server), aturan minggu di S28 di server, dan berkas CSV yang dibuka di Excel berbahasa Indonesia.

---

## 6. Pengaturan

### Yang dicoba
Halaman depan Pengaturan dan semua isinya: email dan kata sandi, data dan sinkron, pengingat, izin Android, tampilan, bantuan, pengaturan Produktif (dua tab), dan Profil. Dengan tiga akun yang sama, di HP, PC, dan HP Android tiruan. Kata sandi benar-benar diganti memakai akun sekali pakai, internet dimatikan di tengah jalan, dan HP-nya dipindah ke zona waktu lain.

**Sudah baik:** semua tautan pulang ke Pengaturan. Tema dan bahasa langsung berubah dan tetap ada setelah dimuat ulang. Semua izin Android dijelaskan gunanya sebelum diminta. Keluar memperingatkan kalau ada yang belum terkirim. Unduhan datanya lengkap, dan tidak ada tombol di bawah 44 px.

### Kesalahan dan seharusnya

| # | Yang ditemukan | Seharusnya | Status |
|---|---|---|---|
| **Semua halaman** | | | |
| G1 | Huruf 200%: isi keluar layar 14 px di halaman depan, 113 dan 136 px di pengaturan Produktif, 44 px di Profil (T11) | Tidak ada yang keluar | ✅ 0 px di semuanya |
| G2 | Kotak di setiap bagian, judul melompat dari h1 ke h3 (T78), dan di PC separuh layarnya kosong | Sama dengan lima halaman sebelumnya | ✅ daftar biasa, h1 lalu h2, dan dua kolom di PC |
| **Halaman depan** | | | |
| G3 | **Kata "Keluar" tidak ada di Pengaturan.** Tombolnya di dalam "Email dan kata sandi" (T55) | Terlihat di bagian Akun | ✅ terlihat tanpa menggulir, dan selalu bertanya dulu |
| G4 | Satu halaman tersendiri hanya untuk memilih tema dan bahasa | Langsung di halaman depan | ✅ alamat lamanya dialihkan |
| **Pengaturan Produktif** | | | |
| G5 | **Batas tidur dan target tidur tidak bisa diubah.** Apa pun yang diketik kembali ke angka lama | Bisa diubah | ✅ dipilih dari daftar, dan sama di perangkat kedua |
| G6 | **Mengetik 20 di "Durasi sholat" tersimpan 50**, dan koreksi "-2" tersimpan 2 | Tersimpan seperti yang dipilih | ✅ dipilih dari daftar |
| G7 | "Target tidur" tidak dipakai di mana pun | Dihapus, atau ada gunanya | ✅ dihapus dari layar, datanya tidak disentuh |
| G8 | **Zona waktu tidak bisa diubah setelah mendaftar.** Di HP yang jamnya 15.30 WITA, aplikasi menulis "sekarang 14.30" tanpa penjelasan. Alarm ikut meleset satu jam | Bisa diubah, dan diberi tahu kalau zona HP-nya berbeda | ✅ Hari Ini bertanya sekali, dan jawabannya bisa diurungkan |
| G9 | Pengingat sholat selalu berbunyi dua kali, 10 menit sebelumnya dan saat masuk waktu. Tidak tertulis di mana pun, dan satu-satunya cara mematikannya adalah menyembunyikan waktu sholatnya | Bisa dipilih sendiri | ✅ enam pilihan, dari "Tanpa pengingat" sampai "15 mnt sebelumnya dan saat adzan" |
| G10 | Waktu sholat dimatikan, tetapi lima koreksi, durasi, kunci, dan check-in-nya tetap tampil | Hilang bersama yang dimatikan | ✅ |
| G11 | Judulnya "Produktif", sama dengan halaman utamanya (T39), dan terbagi dua tab setinggi 1.723 dan 1.475 px | "Pengaturan Produktif", satu halaman | ✅ satu halaman, 2.333 px |
| G12 | Cara menyimpan bercampur: sebagian langsung, sebagian harus menekan Simpan yang letaknya ikut panjang penjelasan (T26, T71) | Semua langsung tersimpan | ✅ |
| G13 | "Nilai 0–2: seberapa besar menit jenis itu dihitung" bersama kotak "Produktif": dua isian untuk satu hal | Satu pilihan: penuh, setengah, atau tidak dihitung | ✅ dengan contoh "1 jam dihitung 30 mnt" |
| G14 | Mengubah jenis aktivitas: Simpan tanpa kabar dan tetap terbuka, sedangkan yang ditinggal tanpa disimpan hilang diam-diam. Jenis bawaan tidak bisa dihapus tanpa alasan tertulis | Formulir kecil dengan kabar dan Urungkan | ✅ semua bisa dihapus kecuali "Membaca", dan alasannya tertulis |
| G15 | "Dihitung produktif" diulang tujuh kali, dengan ikon tujuh warna | Hanya yang berbeda yang ditulis | ✅ tinggal "Dihitung 80%" di Lainnya. Warnanya diredupkan, karena dipakai juga di grafik |
| G37 | **Jenis yang dihapus lalu dibuat lagi dengan nama sama ditolak server**, dan muncul "1 perubahan ditolak server". Di perangkat lain jenis itu tidak pernah ada | Terkirim seperti jenis lain | ✅ |
| G16 | Lama fokus dan istirahat (25 dan 5 menit) serta "kunci aplikasi selama fokus" ada di data, tetapi tidak ada tempat mengubahnya | Bisa dipilih | ✅ lima pilihan, dan sakelar untuk kuncinya |
| G17 | "Sholat dianggap bentrok hanya jika tidak ada celah sepanjang ini di jendelanya", "check-in sholat", "koreksi" | Kata sehari-hari | ✅ |
| **Email dan kata sandi** | | | |
| G18 | **Setelah diganti, kata sandi lama dan baru masih tertulis di isiannya** | Dikosongkan | ✅ lembarnya tertutup, dan kosong saat dibuka lagi |
| G19 | Kata sandi baru sama dengan yang lama: "Ada kendala di server. Coba lagi sebentar lagi." | "Kata sandi baru harus berbeda" | ✅ |
| G20 | Kata sandi sekarang salah: "Email atau kata sandi tidak cocok". Dikosongkan: "Minimal 8 karakter" | Menyebut isian mana yang salah | ✅ |
| G21 | Lupa kata sandi yang sekarang: tidak ada jalan dari halaman ini | Ada tautan lewat email | ✅ di bawah isian kata sandi yang sekarang |
| G22 | Dua formulir selalu terbuka, judulnya diulang, dan kabar yang satu tetap tampil saat mengerjakan yang lain | Dibuka saat dibutuhkan | ✅ lembar sendiri-sendiri |
| G23 | Akun tidak bisa dihapus sendiri. Google Play mewajibkannya | Bisa dari halaman Akun | 👤 butuh persetujuan pemilik (A2 di [kesiapan-publikasi.md](kesiapan-publikasi.md)) |
| **Data dan sinkron** | | | |
| G24 | Internet mati, tetapi tertulis "Tersinkron" di bawah pita "Offline" (T10). Dibuka saat offline: "Belum pernah sinkron" | Mengikuti keadaan sebenarnya | ✅ "Menunggu internet", dan waktu terakhirnya diingat |
| G25 | "Perubahan yang ditolak server" tampil besar walau tidak ada isinya | Hanya kalau ada | ✅ |
| G26 | Yang ditolak tidak disebut apa: hanya "kode 23514". "Buang perubahan" langsung menghapus tanpa bertanya | Nama datanya, dan bertanya dulu | ✅ Papan tugas "Papan Kuliah" beserta sebabnya, lalu Coba lagi atau Buang |
| G27 | "Antrean", "Tersinkron", "server" | "Semua tersimpan", "menunggu internet" | ✅ |
| G28 | Unduh data: "Data siap." Berkasnya apa dan di mana? | Menyebut nama berkasnya | ✅ |
| **Pengingat, izin, dan bantuan** | | | |
| G29 | Halaman Pengingat hampir semuanya tautan ke halaman lain. "Jadwal" membuka Produktif tanpa jalan pulang | Pengingatnya diatur di sini | ✅ jadwal baru dan sholat diatur di sini, sisanya tautan yang tahu jalan pulang |
| G30 | "Notifikasi diblokir. Aktifkan lewat pengaturan perangkat atau browser", tanpa caranya | Langkahnya tertulis | ✅ langkahnya menurut perangkatnya |
| G31 | Izin Android: yang sudah dan yang belum bercampur, 1.778 px | Yang belum lebih dulu | ✅ 1.283 px |
| G32 | Bantuan: tidak ada tanda bahwa pertanyaannya bisa dibuka (T70) | Panah yang sama dengan halaman lain | ✅ |
| G33 | **"Apa yang dilihat anggota tim?" jawabannya kurang.** Nama, foto, dan kesibukan di profil juga terlihat, dan angkanya bila dinyalakan | Ditulis lengkap | ✅ |
| G34 | Melapor hanya lewat GitHub, yang butuh akun | Lewat email | 👤 tombol emailnya sudah siap, tinggal alamatnya |
| **Profil** | | | |
| G35 | "66 jam 28 mnt" menempel di garis pembatasnya. Di huruf 200% menimpa "4 tugas" | Tidak bersinggungan | ✅ |
| G36 | Nama dikosongkan lalu Simpan: pesannya ada di atas layar, sedangkan yang terlihat hanya tombolnya | Layar menuju isian yang salah | ✅ |
| **Ditemukan sambil memperbaiki** | | | |
| G38 | "Menu Jadwal" masih disebut di layar pendaftaran dan Hari Ini, padahal menunya sudah digabung ke Produktif | Menyebut tempat yang ada | ✅ |
| G39 | Keluar saat ada perubahan yang ditolak: disarankan "Sambungkan internet", padahal internet tidak menolongnya | Diarahkan ke Data | ✅ |
| G40 | Hari Ini, huruf 200%: sapaannya terpenggal di tengah kata ("Selam / at sor / e") karena terdesak dua tombol di kanannya | Tombolnya yang pindah baris | ✅ |
| G41 | **Akun baru dengan internet lambat atau putus: "Lanjut" di langkah jam tidur mati selamanya.** Pengaturan akunnya belum selesai diunduh, dan tidak ada penjelasan | Menunggu dulu, atau minta internet | ✅ "Menyiapkan data akunmu…", lalu "Coba lagi" kalau internetnya putus |
| G42 | Jadwal, rapat, alarm, dan buku yang sudah dihapus, juga undangan tim yang salah: hanya satu kalimat tanpa tombol (T72) | Sebabnya, dan satu jalan keluar | ✅ |

### Dari kacamata tiga pengguna

**Gaptek (Yati, baru mendaftar)**
- Mau keluar karena memakai HP anaknya. Membuka Pengaturan, membaca semuanya dua kali, tidak menemukan "Keluar".
- "Perubahan yang ditolak server". Ia mengira aplikasinya rusak, padahal isinya kosong.
- Mengetik 20 di "Durasi sholat". Yang muncul 50. Dicoba lagi, jadi 55.
- "Nilai 0–2. 1 = dihitung penuh." Ditutup.
- Membuka Bantuan. Terlihat daftar pertanyaan, dan ia tidak tahu harus ditekan.

**Profesional (Sari, bekerja dari dua kota)**
- Terbang ke Makassar. Semua jam di aplikasi terlambat satu jam, dan alarm paginya juga. Tidak ada setelan zona waktu.
- Ingin waktu sholat tetap terlihat di linimasa, tetapi tidak berbunyi saat rapat. Tidak bisa.
- Bekerja 50 menit lalu istirahat 10. Aplikasi hanya mengenal 25 dan 5.
- Mengganti kata sandi di laptop kantor. Setelah berhasil, keduanya masih tertulis di isiannya.

**Kritikus (Raka, menekan semuanya)**
- Mengubah "Target tidur". Kembali sendiri ke 7. Dilihat kodenya: angkanya memang tidak dipakai di mana pun.
- Internet dimatikan. Pita di atas "Offline", kartu di bawahnya "Tersinkron". Yang mana?
- "Buang perubahan". Perubahan apa? Tertulis "kode 23514", dan sekali ditekan sudah hilang.
- Judul halamannya "Produktif", padahal ini pengaturan. Tiga halaman lain sudah benar.
- Halaman Bantuan menjamin apa yang tidak terlihat tim, tetapi lupa menyebut profilnya sendiri.

### Sesudah diperbaiki

Dicoba ulang dengan akun, jam, dan ukuran layar yang sama. Setelan yang diubah juga dibuka di perangkat kedua.

| Yang diukur | Sebelum | Sesudah |
|---|---|---|
| Mencari "Keluar" | tidak ada di Pengaturan | baris kelima, terlihat tanpa menggulir |
| Batas tidur | kembali sendiri ke 7 jam | tersimpan, dan sama di perangkat kedua |
| Memilih lama sholat 20 menit | tersimpan 50 | tersimpan 20 |
| HP pindah ke Makassar | semua jam terlambat satu jam, tanpa penjelasan | ditanya di Hari Ini, "Ganti ke WITA" atau "Tetap WIB" |
| Pengaturan Produktif di HP | dua tab, seluruhnya 3.198 px | satu halaman, 2.333 px |
| Menghapus lalu membuat lagi jenis yang sama | ditolak server | terkirim |
| Kata sandi sesudah diganti | tetap tertulis di isiannya | kosong |
| Internet mati | "Tersinkron" | "Menunggu internet", dengan jumlah yang belum terkirim |
| Perubahan yang ditolak server | "kode 23514", hilang sekali tekan | nama dan sebabnya, bertanya sebelum dibuang |
| Izin Android yang belum diberikan | bercampur, 1.778 px | di urutan pertama, 1.283 px |
| Halaman yang dibuka untuk mengganti tema | 2 | 1 |
| Tinggi halaman depan di HP | 1.141 px | 1.538 px, karena email, kata sandi, tema, bahasa, zona waktu, dan Keluar sekarang ada di sini |
| Isi yang keluar dari layar, huruf 200% | sampai 136 px | tidak ada |
| Mendaftar saat internet putus sebentar | "Lanjut" mati selamanya | menunggu, lalu bisa dilanjutkan |

**Belum terbukti:** layar izin Android yang sungguhan, bunyi pengingat sholat sesudah pilihannya diganti, dan alarm sesudah HP pindah zona hanya bisa diuji di HP fisik (`docs/manual-tests/pengaturan.md`). Email ganti kata sandi dan ganti email baru dicoba di kotak surat lokal; di situs aslinya butuh SMTP (A1).
