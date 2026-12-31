# Gaya Desain: Garis Ukur

> **Warnanya diganti di About #271 dan #272:** tema biru dan langit dengan warna alam di gambarnya, tanpa charcoal. Aturan yang berlaku ada di bagian 3; penyebutan charcoal di bagian lain adalah riwayat.

> **Status: disetujui pemilik 2026-12-24** (About #163). Sudah dipakai di aplikasi: bagian yang dipakai bersama (spasi, jarak, sudut, menu, tab, tombol, jendela formulir), dan keenam halaman di sidebar. Yang belum: pendaftaran, halaman masuk, dan halaman depan (lihat "Urutan pengerjaan").
> Gambar di halaman ini adalah contoh rancangan yang disetujui, bukan tangkapan aplikasi. "Sekarang" di gambar berarti tampilan sebelum gaya ini. Tidak ada fitur yang dihapus: yang tidak tergambar tetap ada.
> **Sesudah gambar ini dibuat, dua hal berubah** atas permintaan pemilik (About #164): sudutnya jauh lebih tegas daripada di gambar, dan sidebar PC hanya selebar ikon lalu melebar saat ditunjuk.
> **Diperbarui 2026-12-25 (About #165):** satu aturan huruf, sudut, dan tombol untuk semua halaman, ada di §2, §5, dan §8. Menu dan tab aktif ditandai abu, bukan garis biru.
> Pasangannya: [kekurangan-tampilan.md](kekurangan-tampilan.md), tempat nomor T1–T86 dijelaskan.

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
- Paling banyak 70 huruf per baris, jarak baris 1,5, ukuran terkecil 12 px.
- Ukuran di aplikasi hanya empat: 12 (keterangan), 14 (isi dan tombol), 16 (judul bagian dan isian di HP), 24 (judul halaman dan angka utama). Skor boleh 30. Landing boleh 18, 30, dan 44 untuk judul.
- Tebal hanya tiga: 400 untuk isi, 500 untuk nama baris, label, dan tombol, 600 untuk judul dan angka utama. Tidak ada 700.
- Tiap halaman diuji dengan judul 60 huruf, nominal Rp125.750.000, lebar 320 px, dan huruf 130% sebelum dinyatakan selesai.

### 3. Tiap warna punya satu tugas

| Warna | Tugasnya |
|---|---|
| Biru `#2A6AA3` | Tombol utama, "sekarang", isi bilah dan lingkaran waktu, ikon tombol cepat, cincin fokus, sakelar yang menyala, lingkaran logo |
| Langit muda | Panel utama (`ink-panel`), menu dan pilihan yang sedang dipakai |
| Biru tua `#1B2A36` | Tulisan. Di tema gelap: latar `#121D27` dengan tulisan terang |
| Warna alam | Hanya di dalam gambar khas tiap halaman: matahari kuning dan bukit hijau (Hari Ini), lonceng kuning (Alarm & Kunci), koin emas dan tutup kayu (Keuangan), daun hijau dan bunga warna-warni (Perkembangan, termasuk grafiknya), bendera merah (Pemberitahuan) |
| Putih dan abu kebiruan | Latar, kartu, dan garis tipis |
| Merah | Hanya lewat batas, terlambat, bentrok, dan hapus |
| Warna grafik redup | Hanya data di Statistik dan Keuangan |

**Tiap halaman punya gambarnya sendiri (About #265).** Langit hanya untuk Hari Ini, jam beker hanya untuk Alarm & Kunci, toples hanya untuk Keuangan, kebun hanya untuk Perkembangan, kotak surat hanya untuk Pemberitahuan, gunung (Tugas), jalan setapak (Jadwal per hari), dan rak kayu (Buku) hanya untuk Produktif (About #273). Yang sama di semua halaman: huruf, jarak, garis tipis, dan birunya.

Krem tidak dipakai lagi (T60). Warna ruang dan sampul buku memakai warna grafik redup yang sama (T63). Tema gelap memakai aturan yang sama di atas biru malam (About #271). Semua tulisan di contoh berkontras 5,2 atau lebih (batas aman 4,5).

### 4. Garis ukur

> Sejak About #268 garis ukur di dalam aplikasi diganti bilah halus (`Bar`) dan gambar khas tiap halaman. Bagian ini disimpan sebagai riwayat.

- Tiap garis mewakili jumlah yang sama. Garis tegas berarti terpakai atau tercapai, garis pudar berarti sisa, garis merah berarti lewat batas, dan jarum biru berarti sekarang.
- Selalu ada angka tertulis di dekatnya. Garisnya pelengkap, jadi pembaca layar cukup membaca angkanya.
- Dipakai untuk isi hari, timer, target, Waktu Santai, pos keuangan, target tabungan, dan kemajuan membaca.
- Tidak pernah dipakai sebagai hiasan latar. Lingkaran dan titik dilepas.
- **Pengecualian di Hari Ini (About #262):** memakai bilah dan lingkaran halus, karena garis rapat di banyak tempat sekaligus melelahkan mata.

### 5. Panel, daftar, dan formulir

- **Kartu sesedikit mungkin (About #266).** Bagian halaman dipisah judul, jarak, dan garis tipis, langsung di latarnya. Hari Ini, Alarm & Kunci, Pemberitahuan, dan Keuangan tidak memakai kartu putih (About #267).
- **Pengecualian: papan tugas (About #274).** Tugasnya kotak putih di kolom berlatar tipis, supaya mudah dibedakan. Di papan tim kotaknya memuat foto dan nama yang mengerjakan, dan milikku bertepi biru.
- Satu bidang berwarna per halaman, untuk gambarnya: langit di Hari Ini, jam beker di Alarm & Kunci. Sisanya daftar dengan garis tipis, tanpa kotak di dalam kotak.
- Yang terpilih memakai langit muda dengan garis tepi biru. Biru penuh hanya untuk tombol utama (T65).
- Di PC, isi dibagi dua atau tiga kolom supaya nama dan nilainya tidak berjauhan (T27).
- Formulir pendek di PC muncul di tengah layar, sedangkan detail dan ubah muncul di panel kanan (T7). Di HP tetap dari bawah.
- Bila tombol di jendela lebih dari satu, simpan di kanan dan hapus di kiri. Bila hanya satu, selebar jendelanya. Panel setinggi layar punya judul dan tombol tutup yang tetap terlihat saat isinya digulir (T84).
- Isian dan tombol di sampingnya sejajar dan sama tinggi, penjelasannya di bawah (T26).
- Bagian yang bisa dilipat memakai satu bentuk panah di seluruh aplikasi (T70).
- Sudut hanya dua: 8 px untuk yang ditekan dan diisi, 10 px untuk yang menampung isi (kartu, panel, jendela). Lencana 4 px dan bilah kemajuan 2 px. Lingkaran penuh hanya untuk titik penanda dan sakelar; tidak ada pil (About #165).
- Lebar isi sama dengan lebar judul halamannya. Halaman tim memakai seluruh lebar layar, karena papannya butuh ruang (About #248). Halaman formulir boleh lebih sempit, tetapi tetap rata kiri.
- Judul selalu rata dengan isi di bawahnya. Panah kembali di PC menggantung di kiri judul, sejajar baris pertamanya. Di HP panah punya baris sendiri di atas judul, karena tepi layarnya terlalu sempit (T25, T68).

- **Kepala halaman rincian (About #275):** judul atau angka utama di kiri, gambar kecil milik halaman itu di kanan, keduanya berdiri di satu garis tanah hijau 3 px. Gambarnya satu per topik, jadi halaman yang berbeda tidak terlihat sama. Di PC lebarnya 224 px, di HP paling lebar 144 px. Panel kecil memakai gambar yang sama selebar 96 px di samping judulnya.
- **Baris isian (About #260, #276):** nama dan keterangan pendek di kiri, nilainya di kanan tanpa kotak, dengan panah kecil. Ikon di depan nama hanya di rincian (tugas, jadwal, rapat). Kotak hanya untuk tulisan panjang dan formulir yang memang diketik.

### 6. Sidebar PC

- Selebar ikon saja (72 px), lalu melebar (236 px) selama ditunjuk dan mengecil lagi begitu kursor keluar. Tidak ada tombol untuk menciutkan (About #164).
- Saat melebar ia melayang di atas halaman, jadi isi halaman tidak bergeser. Ada jeda 0,1 detik supaya tidak terbuka karena kursor hanya lewat.
- Produktif dan tiap tim punya bagian yang terbuka di bawah namanya hanya selama kursor ada di menu itu atau di daftarnya, paling banyak satu (About #258, #259). Halamannya menulis nama bagian itu di samping judul.
- Bagian yang aktif: latar biru langit lembut dan garis biru di kiri. Pengaturan dan profil menetap di bawah (About #259). Saat sempit cukup ikon, tanpa tulisan.
- Pindah menu dengan keyboard juga melebarkannya. Tablet tidak punya kursor, jadi di sana nama menu selalu tertulis di bawah ikon.

### 7. Gerak

Sekali saja saat halaman dibuka: garis terisi dari kiri dan jarum bergeser ke tempatnya, paling lama 250 ms. Penanda menu dan tab meluncur 350 ms ke yang dipilih. Tidak ada gerak bila pengguna memilih "kurangi gerakan".

### 8. Tombol, menu, dan pilihan

- Semua tombol sama bentuk, tebal, dan ukuran hurufnya. Yang membedakan hanya warnanya: biru untuk aksi utama, bergaris untuk aksi lain, polos untuk ikon.
- Ikon di depan tulisan, kecuali panah yang menunjukkan arah.
- Yang aktif di sidebar dan menu bawah: latar langit muda. Di tab: kotak putih di dalam bilah kebiruan. Pilihan di formulir: langit muda dengan garis tepi biru.

## Yang berubah

| Bagian | Sebelumnya | Garis Ukur |
|---|---|---|
| Hiasan kartu | Lingkaran dan titik tanpa arti | Garis ukur yang berisi data |
| Kartu | Hampir semua isi memakai kotak putih bergaris | Satu panel utama, sisanya daftar polos |
| Menu aktif | Kotak charcoal | Latar abu lembut yang meluncur |
| Tab | Tombol di dalam kotak abu | Kotak putih yang meluncur di dalam bilah abu |
| Judul panjang | Dipotong "…" | Turun ke baris berikutnya |
| Sholat di Jadwal | Satu kotak per waktu sholat | Satu baris tipis |
| Judul Hari Ini | "Hari Ini" dengan sapaan kecil | Sapaan jadi judul, tanggal di atasnya |
| Sudut | Melengkung 6 sampai 20 px, ditambah pil dan ikon bulat | Dua ukuran saja: 8 dan 10 px |
| Sidebar PC | Selalu lebar, diciutkan lewat tombol | Selebar ikon, melebar saat ditunjuk |

## Gaya lain yang dipertimbangkan

| Gaya | Kenapa tidak dipilih |
|---|---|
| Kaca buram | Tulisan sulit dibaca, berat di HP murah, dan dilarang blueprint 09 |
| Timbul lembut (neumorphism) | Batas tombolnya samar dan kontrasnya rendah |
| Ceria seperti permainan | Usulan warna-warni sudah pernah ditolak |
| Bawaan Android (Material) | Aman, tetapi sama dengan banyak aplikasi lain dan terasa asing di PC |
| Abu polos tanpa motif | Rapi, tetapi membosankan |

## Yang belum dipastikan

- Halaman di luar enam contoh di atas tidak digambar lebih dulu. Hasilnya ditunjukkan sebagai gambar sebelum dan sesudah di tiap halaman ([uji-pemakaian.md](uji-pemakaian.md)).
- Aplikasinya belum dicoba di HP sungguhan dan belum dinilai pengguna lain.

## Urutan pengerjaan

- [x] Spasi kata dan jarak baku di tema.
- [x] Bagian yang dipakai bersama: panel, baris daftar, garis ukur, tab, menu, dan jendela formulir.
- [x] Hari Ini dan Jadwal.
- [x] Blueprint 09 dan Log Keputusan (About #163).
- [x] Sudut tegas di semua halaman dan sidebar yang melebar saat ditunjuk (About #164).
- [x] Huruf, sudut, tombol, dan tepi yang sama di semua halaman (About #165).
- [x] Keenam halaman di sidebar dan Profil, lewat uji pemakaian (About #199 sampai #239). Menunggu tinjauan pemilik.
- [x] Landing page: gaya kertas tua dan goresan tangan (About #252), lihat bagian di bawah.
- [ ] Pendaftaran, halaman masuk, dan layar alarm serta layar kunci Android (masih oranye).

Tiap halaman ditunjukkan sebelum dan sesudahnya. Gaya ini menjawab T7, T13–T15, T17, T19, T21–T27, T60, T63, T65, T68, dan T70. Yang sudah beres ditandai di [kekurangan-tampilan.md](kekurangan-tampilan.md).

## Landing page: kertas tua dan goresan tangan

Hanya untuk landing page (About #252). Di dalam aplikasi tetap memakai gaya Garis Ukur sampai pemilik memutuskan lain.

- **Kertas:** putih tulang (`#faf8f3`). Kuningnya hanya noda tua di sebagian pinggir, berselang kiri dan kanan; kertas yang kuning seluruhnya ditolak pemilik (About #253). Bayangan lipatannya sangat halus, bintiknya sedikit dan kebanyakan di pinggir. Percobaan yang lebih lecek ditolak karena mengganggu teks.
- **Huruf:** tulisan tangan (Excalifont) untuk semua teks, satu ketebalan, paling kecil 16. Berkasnya 25 KB dan disimpan sendiri, tidak diambil dari situs lain.
- **Goresan:** tombol dan gambar ditarik tangan, dan warnanya digeser sedikit dari garisnya seperti pensil warna. Dihitung sekali lewat `apps/app/brand/landing/generate.js`, bukan di browser pengunjung. Gambar fitur dan pondoknya dibaca dari `shared/pictures`, jadi selalu sama dengan di aplikasi (About #277). Jalankan lagi bila gambar aplikasinya berubah.
- **Warna:** warna alam (`--art-*`) di dalam gambar, tombol utama biru, tulisan tinta gelap. Selalu terang, juga saat perangkat memakai tema gelap.
- **Isi:** pembuka, empat fitur utama di sepanjang jalan setapak, empat fitur lain sebaris, unduhan dengan tampilan asli aplikasi, dan penutup. Tidak ada kartu.
- **Cerita:** orang yang tidur di ayunan di pembuka sudah bangun di penutup, di depan pondok berpintu terbuka yang muncul lagi di halaman daftar.
- **Tampilan asli aplikasi:** dibuat dengan `LANDING_SHOT=1 pnpm exec playwright test landing-shot` di `apps/app`, memakai akun contoh, satu set per bahasa. Buat ulang bila Hari Ini, Tugas, atau Keuangan berubah.
- **Gerak:** saat dibuka matahari atau bulan berjalan ke jam pengunjung, jalan setapak muncul mengikuti gulir, dan gambar digores sekali saat pertama terlihat. Sesudah itu hanya napas dan dengkur yang bergerak pelan. Semua gerak mati bila pengunjung meminta "kurangi gerakan".
- **Teks:** kalimat sehari-hari yang rapi dan langsung jelas. Tidak memakai kalimat kiasan atau yang menyindir pembaca.

## Asisten: percakapan tanpa kartu

- Pesan pengguna satu gelembung biru muda di kanan. Jawaban Asisten langsung di latar halaman.
- Jumlah uangnya yang paling besar di layar, karena itu yang harus dicocokkan. Rinciannya baris biasa.
- Tugas, jadwal, dan alarm jadi baris berikon dengan satu **Simpan semua**. **Ubah** membuka isiannya di baris itu juga.
- Robotnya punya tiga keadaan: memegang struk, melambai (izin dan admin), dan tidur (jatah habis).
- Kolom tulis menempel di tepi bawah. Di HP kepalanya satu baris saja.

## Bagian yang dipakai di kode

Halaman baru cukup menyusun bagian ini, bukan membuat kotak dan jarak sendiri.

| Bagian | Nama | Letak |
|---|---|---|
| Warna, spasi kata, sudut | token dan aturan dasar | `packages/ui/src/styles/theme.css` |
| Panel langit | `Panel` | `packages/ui/src/components/panel.tsx` |
| Bagian halaman dan baris daftar | `Section`, `ListRow` | `packages/ui/src/components/section.tsx` |
| Jendela formulir | `SheetContent` (`desktop="center"` atau `"right"`), `SheetHeader` | `packages/ui/src/components/sheet.tsx` |
| Angka besar di awal halaman | `Headline` | `apps/app/src/shared/Headline.tsx` |
| Tombol di bidang biru dan bilah halus | `SCENE_BUTTON`, `Bar` | `apps/app/src/shared/scene-button.ts`, `Bar.tsx` |
| Baris yang bisa dilipat | `Fold` | `apps/app/src/shared/Fold.tsx` |
| Tombol dan sakelar | `Button`, `Switch` | `packages/ui/src/components/` |
| Penanda yang meluncur | `useGlide` | `apps/app/src/shared/use-glide.ts` |
| Kepala halaman | `Page`, `PageHeader` (`picture`, `figure`, `above`) | `apps/app/src/shared/Page.tsx` |
| Kepala bergambar di tempat lain | `PictureHead` | `apps/app/src/shared/PictureHead.tsx` |
| Gambar tiap topik | `TentPicture`, `TrailPicture`, `VillagePicture`, dan lainnya; warnanya token `--art-*` | `apps/app/src/shared/pictures/` |
| Baris isian | `SelectRow`, `DateRow`, `TextRow`, `SettingRow` | `apps/app/src/shared/SettingRows.tsx` |
| Tab dan pilihan | `ChoiceGroup` | `apps/app/src/shared/ChoiceGroup.tsx` |
| Angka dengan satuannya | `formatMinutes` (spasinya tidak bisa pecah) | `apps/app/src/shared/format-minutes.ts` |
