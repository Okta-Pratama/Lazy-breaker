# Gaya Desain: Garis Ukur

> **Status: usulan, menunggu persetujuan pemilik** (2026-12-24). Belum ada tampilan aplikasi yang diubah, dan `docs/blueprint/09-ui-ux.md` belum disentuh.
> Gambar di halaman ini adalah contoh rancangan dengan data contoh, bukan aplikasi yang sudah jadi. Tidak ada fitur yang dihapus: yang tidak tergambar tetap ada.
> Pasangannya: [kekurangan-tampilan.md](kekurangan-tampilan.md), tempat nomor T1–T83 dijelaskan.

## Ringkasnya

Gaya yang cocok untuk Lazybreaker adalah **tenang seperti alat ukur**. Aplikasi ini pada dasarnya menakar tiga hal: waktu, uang, dan jatah layar. Jadi hiasannya diambil dari penggaris dan stopwatch: deretan garis tipis dengan satu jarum biru yang menunjuk "sekarang".

Warnanya tetap yang sudah disetujui: charcoal, putih, abu, dan sedikit biru langit. Yang berubah:

1. **Ada ruang bernafas.** Hanya enam ukuran jarak, dan layar pertama tidak memuat semuanya sekaligus.
2. **Tulisan tampil utuh.** Judul boleh turun baris, lencana pindah ke bawah judul, spasi antarkata dilonggarkan.
3. **Satu panel utama per layar.** Isinya jawaban terpenting halaman itu. Sisanya daftar polos tanpa kotak di dalam kotak.

## Contoh

**HP, Hari Ini: sekarang dan usulan**

![Hari Ini di HP, sekarang dan usulan](gaya-desain/hp-hari-ini.png)

**HP, Jadwal dan Keuangan.** Judul "Kuliah Algoritma dan Struktur Data Lanjut" tampil utuh.

![Jadwal dan Keuangan di HP](gaya-desain/hp-jadwal.png)

**HP, tema gelap, Produktif, dan Lazy Guard**

![Tema gelap, Produktif, dan Lazy Guard](gaya-desain/hp-lain.png)

**PC, Hari Ini**

![Hari Ini di PC, sekarang dan usulan](gaya-desain/pc-hari-ini.png)

**PC, Jadwal**

![Jadwal di PC, sekarang dan usulan](gaya-desain/pc-jadwal.png)

## Kenapa cocok

- **Sesuai isi aplikasinya.** Pertanyaan pengguna hampir selalu "sekarang apa" dan "sisa berapa". Penggaris dengan jarum menjawab keduanya sekali lihat.
- **Tetap bermotif, tetapi tidak ramai.** Kartu yang bermotif pernah diminta supaya tidak kaku. Lingkaran dan titik yang sekarang hanya hiasan. Garis ukur menggantikannya dan selalu berisi data.
- **Tidak warna-warni.** Biru hanya berarti "sekarang", merah hanya berarti "lewat atau terlambat".
- **Sesuai blueprint 09 §1:** tenang, dan satu tugas utama per layar.

## Aturan

### 1. Ruang bernafas

Hanya enam jarak yang dipakai. Sekarang ada 13 (T22).

| Jarak | Dipakai untuk |
|---|---|
| 4 px | Judul dan keterangannya |
| 8 px | Ikon dan tulisannya, label dan isiannya, judul bagian dan isinya |
| 16 px | Atas dan bawah tiap baris daftar, antartombol |
| 24 px | Tepi dalam panel, antarisian formulir, kepala halaman ke isi |
| 40 px | Antarbagian |
| 56 px | Tepi halaman dan antarkolom di PC |

- Tepi layar HP 20 px.
- Jarak antarkelompok selalu jelas lebih besar daripada jarak di dalam kelompok, supaya mata tahu mana yang sekelompok.
- Layar pertama di HP: satu panel, satu daftar pendek, satu tombol utama. Sisanya digulir atau masuk menu titik tiga.
- Tombol utama setinggi 48 px, yang lain paling kecil 44 px.

### 2. Tulisan

- Huruf tetap Plus Jakarta Sans. Spasi antarkata ditambah 0,07 em, dan judul tidak dirapatkan (T13).
- Judul boleh turun sampai tiga baris, di daftar maupun di kolom kalender. Tanda "…" hanya jalan terakhir.
- Kotak pilih selebar isinya, jadi pilihannya tidak terpotong (T17).
- Di kanan judul hanya boleh ada angka pendek atau satu tombol. Lencana jadi teks kecil di bawah judul. Mode Fokus dan Ketat cukup di halaman detail.
- Angka dan satuannya selalu sebaris: "15 jam 40 mnt" tidak boleh pecah.
- Paling banyak 70 huruf per baris, jarak baris 1,5, ukuran terkecil 12 px. Angka terpenting 44–60 px.
- Tiap halaman diuji dengan judul 60 huruf, nominal Rp125.750.000, lebar 320 px, dan huruf 130% sebelum dinyatakan selesai.

### 3. Tiap warna punya satu tugas

| Warna | Tugasnya |
|---|---|
| Charcoal | Tulisan, panel utama, dan satu tombol utama per layar |
| Putih dan abu | Latar, garis tipis, dan pilihan yang sedang terpilih |
| Biru langit | Hanya "sekarang": jarum, kegiatan yang berjalan, menu dan tab yang aktif |
| Merah | Hanya lewat batas, terlambat, bentrok, dan hapus |
| Warna grafik redup | Hanya data di Statistik dan Keuangan |
| Koral | Hanya di logo |

Krem tidak dipakai lagi (T60). Warna ruang dan sampul buku memakai warna grafik redup yang sama (T63). Tema gelap memakai aturan yang sama di atas abu netral. Semua tulisan di contoh berkontras 5,2 atau lebih (batas aman 4,5).

### 4. Garis ukur

- Tiap garis mewakili jumlah yang sama. Garis tegas berarti terpakai atau tercapai, garis pudar berarti sisa, garis merah berarti lewat batas, dan jarum biru berarti sekarang.
- Selalu ada angka tertulis di dekatnya. Garisnya pelengkap, jadi pembaca layar cukup membaca angkanya.
- Dipakai untuk isi hari, timer, target, Waktu Santai, pos keuangan, target tabungan, dan kemajuan membaca.
- Tidak pernah dipakai sebagai hiasan latar. Lingkaran dan titik dilepas.

### 5. Panel, daftar, dan formulir

- Satu panel charcoal per layar. Sisanya daftar dengan garis tipis, tanpa kotak di dalam kotak.
- Yang terpilih memakai abu lembut dengan garis tepi. Charcoal penuh hanya untuk tombol utama (T65).
- Di PC, isi dibagi dua atau tiga kolom supaya nama dan nilainya tidak berjauhan (T27).
- Formulir pendek di PC muncul di tengah layar, sedangkan detail dan ubah muncul di panel kanan (T7). Di HP tetap dari bawah.
- Isian dan tombol di sampingnya sejajar dan sama tinggi, penjelasannya di bawah (T26).
- Bagian yang bisa dilipat memakai satu bentuk panah di seluruh aplikasi (T70).
- Panah kembali sejajar baris pertama judul, dan judul rata dengan isi (T25, T68).

### 6. Gerak

Sekali saja saat halaman dibuka: garis terisi dari kiri dan jarum bergeser ke tempatnya, paling lama 250 ms. Tidak ada gerak bila pengguna memilih "kurangi gerakan".

## Yang berubah dari sekarang

| Bagian | Sekarang | Usulan |
|---|---|---|
| Hiasan kartu | Lingkaran dan titik tanpa arti | Garis ukur yang berisi data |
| Kartu | Hampir semua isi memakai kotak putih bergaris | Satu panel utama, sisanya daftar polos |
| Menu aktif | Kotak charcoal | Tulisan tebal dengan garis biru, di PC ditambah abu lembut |
| Tab | Tombol di dalam kotak abu | Tulisan dengan garis biru di bawahnya |
| Judul panjang | Dipotong "…" | Turun ke baris berikutnya |
| Sholat di Jadwal | Satu kotak per waktu sholat | Satu baris tipis |
| Judul Hari Ini | "Hari Ini" dengan sapaan kecil | Sapaan jadi judul, tanggal di atasnya |

## Gaya lain yang dipertimbangkan

| Gaya | Kenapa tidak dipilih |
|---|---|
| Kaca buram | Tulisan sulit dibaca, berat di HP murah, dan dilarang blueprint 09 |
| Timbul lembut (neumorphism) | Batas tombolnya samar dan kontrasnya rendah |
| Ceria seperti permainan | Usulan warna-warni sudah pernah ditolak |
| Bawaan Android (Material) | Aman, tetapi sama dengan banyak aplikasi lain dan terasa asing di PC |
| Abu polos tanpa motif | Rapi, tetapi membosankan |

## Yang belum dipastikan

- Papan tugas, Workspace, Buku, Ruang Tim, Wake Up, Coach, dan Pengaturan belum digambar. Aturannya sama, gambarnya dibuat sebelum halaman itu dikerjakan.
- Contoh ini belum dicoba di HP sungguhan dan belum dinilai pengguna lain.

## Kalau disetujui

1. Spasi kata dan enam jarak baku di tema.
2. Bagian yang dipakai bersama: panel, baris daftar, garis ukur, tab, menu, dan jendela formulir.
3. Hari Ini dan Jadwal, lalu Keuangan, Produktif, dan Lazy Guard, kemudian halaman lain. Tiap halaman ditunjukkan sebelum dan sesudahnya.
4. Blueprint 09 dan Log Keputusan diperbarui.

Gaya ini sekaligus menjawab T7, T13–T15, T17, T19, T21–T27, T60, T63, T65, T68, dan T70.
