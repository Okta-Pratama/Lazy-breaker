# Rencana: Asisten untuk semua fitur

> Permintaan pemilik 2027-01-01: Asisten bisa melakukan semua pekerjaan mencatat di aplikasi (alarm, papan tugas, catatan, jadwal, rapat tim, dan lainnya) **kecuali papan tulis**, lewat jalur belakang yang cepat, dengan sedikit bacaan dan tulisan supaya hemat token dan waktu. **Menunggu persetujuan sebelum dikerjakan.**

## 1. Contoh yang harus berhasil
"tugas IOT membuat sensor kelembapan tanah dan menghidupkan penyiram air otomatis dengan deadline 1 minggu, membeli alatnya paling lambat 4 hari sebelum deadline" (ditulis 1 Januari) menjadi dua rancangan sekaligus:
1. Tugas "Buat sensor kelembapan tanah dan penyiram air otomatis", tenggat 8 Januari.
2. Tugas "Beli alat IOT", tenggat 4 Januari.

## 2. Jalur belakangnya
1. Satu pesan = **satu** panggilan AI. AI tidak membuka layar dan tidak bolak-balik bertanya ke aplikasi.
2. AI hanya menulis daftar perintah pendek, misalnya `[{"do":"task","title":"Beli alat IOT","due":"2027-01-04"}]`.
3. Aplikasi memeriksa tiap perintah dengan Zod, lalu menjalankannya langsung ke data di perangkat lewat jalur yang sama dengan formulir. Sync, hak akses tim, pengingat, dan alarm Android ikut seperti biasa.
4. **Mencari dan membaca terjadi di perangkat.** Untuk "besok ada apa?" AI hanya menjawab `{"do":"show","what":"schedule","day":"2027-01-02"}`; aplikasi yang menampilkan isinya. Untuk "undur rapat Jumat ke jam 3" AI hanya menyebut kata yang dicari dan perubahannya; aplikasi yang mencari rapatnya. Isi datanya tidak dikirim, jadi lebih hemat sekaligus lebih pribadi.
5. Yang ikut dikirim hanya **nama** tempat menyimpan yang dipakai: pos keuangan, kolom papan, tim, dan buku, masing-masing dengan nomor urut. Alarm tidak butuh nama apa pun.
6. Kalimat pendek yang polanya jelas ("alarm jam 5", "tugas beli tinta besok") dibaca di perangkat tanpa AI, seperti "makan siang 25rb" sekarang.

## 3. Yang bisa dan tidak
| Bisa | Tidak |
|---|---|
| Tugas, checklist, tenggat, pindah kolom, selesai | Papan tulis |
| Jadwal, berulang atau sekali | Kata sandi, akun, dan izin HP |
| Alarm: buat, ubah jam, nyalakan, matikan | Pengguna, admin, dan jatah |
| Halaman buku sendiri, dari tulisan atau foto catatan | Menghapus atau mengubah tim, mengundang anggota |
| Uang masuk dan keluar, pribadi dan tim, serta target | Menonaktifkan penguncian aplikasi yang sedang berjalan |
| Tim: tugas, penanggung jawab, dan rapat | Saran keuangan |

## 4. Tahap
- **A. Tugas, jadwal, dan alarm**, beberapa sekaligus dalam satu kalimat. Menjawab contoh di atas.
- **B. Catatan dan foto catatan** menjadi halaman buku.
- **C. Tim:** tugas dengan penanggung jawab, rapat, dan uang tim.
- **D. Melihat, mengubah, menandai selesai, dan menghapus** yang sudah ada.

Tiap tahap dites di `packages/core` dulu, digambar bila layarnya berubah, dan bisa dipakai sendiri tanpa menunggu tahap berikutnya.

## 5. Biaya
Tiga pesan pertama yang dijawab AI secara online (2027-01-01) menghabiskan $0,000321, sekitar $0,0001 per pesan. Panduan untuk AI akan lebih panjang karena perintahnya lebih banyak; perkiraan kasarnya dua sampai tiga kali lipat per pesan. Diukur lagi setelah tahap A.

## 6. Yang perlu disetujui
- **Simpan tetap ditekan pengguna.** Aturan CLAUDE.md §9 dan 13 §1: AI tidak pernah menyimpan, mengubah, atau menghapus sendiri. Usulan: aturan ini tetap, tetapi beberapa rancangan disimpan dengan satu tombol "Simpan semua", dan bisa diurungkan.
- **Layar izin diperbarui dan ditanyakan sekali lagi,** karena nama kolom papan, tim, dan buku ikut dikirim. CLAUDE.md §9 dan 13 §1 disesuaikan.
- Nama anggota tim (tahap C) adalah data orang lain. Usulan: AI cukup menyalin nama yang ditulis pengguna, dan aplikasi yang mencocokkannya dengan anggota.

## 7. Risiko
- AI salah mengira jenisnya (tugas atau jadwal): jenisnya bisa diganti di rancangannya sebelum disimpan.
- Beberapa hal cocok dengan kata yang dicari: aplikasi menampilkan pilihannya, tidak menebak.
- Alarm yang dibuat di web tidak berbunyi di HP sebelum HP tersinkron; rancangannya harus mengatakan itu.
