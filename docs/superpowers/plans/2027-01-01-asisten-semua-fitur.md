# Rencana: Asisten untuk semua fitur

> Permintaan pemilik 2027-01-01: Asisten bisa melakukan semua pekerjaan mencatat di aplikasi (alarm, papan tugas, catatan, jadwal, rapat tim, dan lainnya) **kecuali papan tulis**, lewat jalur belakang yang cepat, dengan sedikit bacaan dan tulisan supaya hemat token dan waktu. Diperbarui di hari yang sama agar minim risiko (About #285). **Menunggu persetujuan sebelum dikerjakan.**

## 1. Contoh yang harus berhasil
"tugas IOT membuat sensor kelembapan tanah dan menghidupkan penyiram air otomatis dengan deadline 1 minggu, membeli alatnya paling lambat 4 hari sebelum deadline" (ditulis 1 Januari) menjadi dua rancangan sekaligus:
1. Tugas "Buat sensor kelembapan tanah dan penyiram air otomatis", tenggat 8 Januari.
2. Tugas "Beli alat IOT", tenggat 4 Januari.

## 2. Jalur belakangnya
1. Satu pesan = **satu** panggilan AI. AI tidak membuka layar dan tidak bolak-balik bertanya ke aplikasi.
2. AI hanya menulis daftar perintah pendek, misalnya `[{"do":"task","title":"Beli alat IOT","due":"2027-01-04"}]`.
3. Aplikasi memeriksa tiap perintah dengan Zod, lalu menjalankannya langsung ke data di perangkat lewat jalur yang sama dengan formulir. Sync, hak akses tim, pengingat, dan alarm Android ikut seperti biasa.
4. **Mencari dan membaca terjadi di perangkat.** Untuk "besok ada apa?" AI hanya menjawab `{"do":"show","what":"schedule","day":"2027-01-02"}`; aplikasi yang menampilkan isinya. Untuk "undur jadwal Jumat ke jam 3" AI hanya menyebut kata yang dicari dan perubahannya; aplikasi yang mencari jadwalnya. Isi datanya tidak dikirim, jadi lebih hemat sekaligus lebih pribadi.
5. Yang ikut dikirim hanya **nama** tempat menyimpan yang dipakai: pos keuangan, kolom papan, tim, dan buku, masing-masing dengan nomor urut. Alarm tidak butuh nama apa pun.
6. Kalimat pendek yang polanya jelas ("alarm jam 5", "tugas beli tinta besok") dibaca di perangkat tanpa AI, seperti "makan siang 25rb" sekarang.

## 3. Pagar pengaman
Prinsipnya: AI boleh salah, tetapi salahnya harus terlihat sebelum tersimpan dan bisa dibatalkan sesudahnya.

1. **Tidak ada yang tersimpan sebelum pengguna menekan Simpan.** Aturan CLAUDE.md §9 tetap. Beberapa rancangan disimpan dengan satu tombol "Simpan semua"; tiap rancangan bisa dibuang atau dibetulkan dulu.
2. **Semua bisa diurungkan.** "Urungkan" mengembalikan semua yang disimpan bersama, bukan hanya yang terakhir.
3. **Hanya perintah yang terdaftar.** Perintah lain, isian yang janggal, atau lebih dari lima rancangan dalam satu pesan ditolak aplikasi, bukan ditebak.
4. **Tidak menebak.** Tanggal ditulis lengkap dengan harinya ("Jumat, 8 Januari"). Tanggal yang sudah lewat diberi tanda. Bila ada beberapa yang cocok, pengguna yang memilih.
5. **Mengubah selalu menampilkan sebelum dan sesudahnya**, misalnya "10.00 menjadi 15.00", satu hal per pesan. Bila datanya sudah berubah di perangkat lain sejak rancangan dibuat, rancangannya dibatalkan.
6. **Tulisan di dalam foto bukan perintah.** Foto hanya bisa menghasilkan rancangan baru, tidak pernah perubahan.
7. **Hak akses tidak bertambah.** Aplikasi menjalankannya sebagai pengguna itu sendiri, lewat jalur dan RLS yang sama dengan formulir.
8. **Satu panggilan per pesan,** dengan jatah harian dan batas biaya bulanan yang sudah ada. Gagal berarti berhenti dan memberi tahu, tidak mencoba berulang.
9. **Formulir biasa selalu jalan,** baik saat AI mati, salah, maupun jatahnya habis.

## 4. Yang bisa dan tidak
| Risiko | Yang dilakukan | Pengamannya |
|---|---|---|
| Rendah | Melihat jadwal, tugas, dan alarm | Dicari dan ditampilkan di perangkat |
| Rendah | Menambah tugas, checklist, jadwal, alarm, halaman buku, uang | Rancangan, Simpan, Urungkan |
| Sedang | Mengubah atau menandai selesai milik sendiri | Sebelum dan sesudah, satu hal per pesan |
| Sedang | Menambah tugas, rapat, dan uang di tim | Ada tulisan "terlihat oleh semua anggota tim"; pemberitahuan ke anggota baru keluar setelah Simpan |

**Tidak bisa sama sekali**, dan perintahnya memang tidak dibuat:
- **Menghapus apa pun.** Asisten hanya membukakan halamannya, pengguna yang menghapus.
- **Mematikan atau memundurkan alarm, dan melonggarkan kunci aplikasi.** Salah sedikit bisa membuat pengguna telat bangun.
- **Mengubah atau menandai selesai milik tim,** mengundang anggota, dan mengubah peran.
- **Akun, kata sandi, izin HP, dan halaman admin.**
- **Papan tulis** (permintaan pemilik) dan **saran keuangan**.

## 5. Tahap, dari yang paling aman
| Tahap | Isi | Risiko |
|---|---|---|
| A | Menambah tugas, jadwal, dan alarm; beberapa sekaligus | Rendah |
| B | Melihat ("besok ada apa?"), catatan, dan foto catatan jadi halaman buku | Rendah |
| C | Mengubah dan menandai selesai milik sendiri | Sedang |
| D | Menambah tugas, rapat, dan uang tim | Sedang |

Setiap tahap melewati urutan ini, dan tahap berikutnya baru dimulai setelah pemilik setuju:
1. Layarnya digambar dan disetujui.
2. Tes di `packages/core` dengan sedikitnya 50 kalimat Indonesia, termasuk yang ambigu dan yang menipu.
3. **Hanya akun admin yang bisa memakainya dulu** di versi online, dengan daftar uji berisi 20 kalimat memakai AI sungguhan.
4. Dibuka untuk semua orang bila tidak ada rancangan berbahaya dan sedikitnya 18 dari 20 kalimat benar.
5. Kalau bermasalah, admin mematikan tahap itu saja dari Pengaturan › Jatah Asisten. Uang dan tahap lain tetap jalan.

Data yang sudah ada tidak diubah bentuknya. Yang ditambah hanya sakelar per tahap di pengaturan Asisten.

## 6. Privasi
- Yang dikirim: tulisan dan foto dari kolom Asisten, tanggal, serta nama pos keuangan, kolom papan, buku, dan tim. Isi jadwal, tugas, catatan, saldo, dan percakapan tim tidak dikirim.
- Nama anggota tidak dikirim oleh aplikasi. Kalau pengguna menulis "untuk Rina", AI menyalin nama itu dan aplikasi yang mencocokkannya.
- Foto catatan lebih pribadi daripada struk. Layar izinnya diperbarui dan **ditanyakan sekali lagi** sebelum tahap A. Yang menolak tetap bisa memakai Asisten untuk uang.
- Aturan privasi AriaRouter belum dibaca karena halamannya butuh login. **Pemilik perlu memeriksanya sebelum foto catatan (tahap B) dibuka untuk semua orang.**

## 7. Biaya
Tiga pesan pertama yang dijawab AI secara online (2027-01-01) menghabiskan $0,000321, sekitar $0,0001 per pesan. Panduan untuk AI akan lebih panjang karena perintahnya lebih banyak; perkiraan kasarnya dua sampai tiga kali lipat per pesan. Diukur lagi setelah tahap A. Batas $5 per bulan tetap menghentikan AI apa pun yang terjadi.

## 8. Risiko yang tetap ada
- **AI salah membaca, lalu pengguna menekan Simpan tanpa memeriksa.** Diperkecil dengan rancangan yang pendek dan Urungkan, tidak bisa dihilangkan.
- **Alarm yang dibuat di web tidak berbunyi di HP sebelum HP tersinkron.** Rancangannya mengatakan itu, dan alarm bawaan sebagai cadangan (08 §6) tidak disentuh.
- **Layanan AI mati atau berubah harga.** Batas biaya menghentikannya; kalimat sederhana tetap terbaca di perangkat.

## 9. Yang perlu disetujui
Rencana ini, terutama tiga batasnya: Asisten tidak menghapus, tidak mematikan alarm, dan tidak mengubah data tim yang sudah ada. CLAUDE.md §9 dan 13 §1 disesuaikan untuk nama kolom papan, buku, dan tim yang ikut dikirim.
