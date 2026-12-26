# Kekurangan Tampilan: Daftar Catatan

> Audit 2026-12-24 di branch `feat/ux-awam` (commit `e72c4ed`), sebelum gaya desain baru dipasang. Yang sudah beres sesudahnya ditandai, lihat "Status".
> Pelengkap [kesiapan-publikasi.md](kesiapan-publikasi.md). Yang sudah tercatat di sana tidak diulang, hanya dirujuk nomornya (A9, D9, dan seterusnya).
> Cara memeriksa: semua menu dibuka dengan akun baru dan akun berisi data contoh, di HP (375×812) dan PC (1366×768), tema terang dan gelap. Halaman utama juga dicoba di lebar 320, 360, 820, 1024, dan 1920 px, jendela pendek 620 px, koneksi lambat, tanpa internet, huruf diperbesar, dan keyboard. Teks terpotong dan jarak diukur otomatis. Semuanya di browser otomatis (Chromium) di Mac, lalu dicocokkan dengan kodenya.

**Kolom Jenis:**

- **Rusak:** angka atau isinya salah, buntu, atau tidak tampil semestinya.
- **Kurang nyaman:** berfungsi, tetapi membingungkan atau merepotkan.
- **Selera:** penilaian saya, bukan kesalahan. Pemilik yang memutuskan.

Semua nomor bisa dikerjakan Claude. Tanda 👤 berarti perlu keputusan pemilik dulu. Letak kodenya ada di bagian akhir.

## Status

Diperbarui 2026-12-26 (Hari Ini, Produktif, Keuangan, dan Alarm & Kunci). Dimulai 2026-12-24, setelah gaya [Garis Ukur](gaya-desain.md) disetujui dan dipasang di bagian bersama, Hari Ini, dan Jadwal (About #163). Diukur ulang di 45 layar, HP dan PC.

**✅ Selesai (62):** T1, T2, T3 (2026-12-25, revisi tahap 4), T4, T5, T6, T7, T8, T9, T12, T13, T14, T15, T16, T17, T18, T19, T20, T23, T24, T25, T27, T28, T29, T30, T31, T32, T33, T36, T37, T38, T40, T41, T42, T43, T44, T45, T46, T47, T48, T49, T51, T52, T53, T54, T57, T58, T59, T60, T61, T62, T64, T65, T66, T69, T73, T74, T75, T76, T77, T84, T85. T1, T12, T76, dan T77 selesai 2026-12-25 bersama uji pemakaian halaman Hari Ini. T4, T5, T8, T9, T16, T23, T27, T28, T36, T38, T40, T41, T43, T45, T48, T58, T61, T66, dan T75 selesai 2026-12-26 bersama uji pemakaian halaman Produktif. T17, T20, T24, T51, T52, dan T53 selesai 2026-12-26 bersama uji pemakaian halaman Keuangan. T14, T18, T30, T32, T33, T64, T73, dan T85 selesai 2026-12-26 bersama uji pemakaian halaman Alarm & Kunci. T19, T29, T31, T42, T49, T69, dan T74 selesai 2026-12-26 bersama uji pemakaian halaman Perkembangan.

**🔶 Sebagian (14):**

| No | Sudah | Belum |
|---|---|---|
| T11 | Aman sampai huruf 130%, menu bawah tidak lagi melebar. Hari Ini, Produktif, Keuangan, Alarm & Kunci, dan Perkembangan aman sampai 200% (2026-12-26). Judul halaman berhenti membesar sebelum keluar dari layar | 200% di Pengaturan, diperiksa di [uji-pemakaian.md](uji-pemakaian.md) |
| T21, T22 | Hari Ini, Produktif, Keuangan, Alarm & Kunci, Perkembangan, dan semua jendela formulir | Halaman lain |
| T26 | Undang anggota, pengaturan ruang, dan Target baru | Pengaturan Produktif |
| T34 | "Batas WIP" jadi "Batas tugas", "Pomodoro" jadi "Ingatkan istirahat", dan "sesi" jadi "catatan waktu" di Produktif. "Atur aturan" jadi "Pembagian uang" dan "Sisa pembagian" jadi "Semua sisanya" di Keuangan. "Lazy Lock" jadi "Kunci malam", "akses darurat" jadi "Buka darurat", dan "Patokan" + "Geser" jadi "30 mnt sebelum mulai" di Alarm & Kunci. "Streak" jadi "Berturut-turut", "Rasio aktif" jadi "Jeda", "Ekspor CSV" jadi "Unduh catatan waktu", dan "AI Coach" jadi "Saran mingguan" di Perkembangan | Pengaturan |
| T39 | "Pengaturan Keuangan", "Pengaturan Alarm & Kunci", "Pengaturan Perkembangan" | Pengaturan Produktif |
| T50 | Label tugas dan nama hari di grafik 12 minggu 12 px | Contoh HP di halaman depan |
| T67 | Produktif, Keuangan, Alarm & Kunci, dan Perkembangan: tombolnya selalu bisa ditekan, lalu menyebut yang kurang | Halaman lain |
| T68 | Jadwal, detail buku, papan tugas, Keuangan, Alarm & Kunci, dan Perkembangan | Halaman lain |
| T70 | Produktif, Keuangan, Alarm & Kunci, Perkembangan, dan semua kotak pilih | Bantuan |
| T71 | Keuangan, Alarm & Kunci, dan Perkembangan: sakelar dan pilihan langsung tersimpan dan terlihat hasilnya | Pengaturan Produktif |
| T72 | Jadwal, buku, papan, ruang, catatan uang, dan alarm: penjelasan dan tombol pulang | Halaman lain |
| T78 | Alarm & Kunci dan Perkembangan: h1 lalu h2 | Pengaturan |
| T83 | "Mulai fokus" dan Waktu Santai ada di Hari Ini | Tombol "Catat" (dibahas bersama E11) |

Sisanya belum dikerjakan. Saat memasang gaya ini ditemukan dua hal baru, T84 dan T85.

## Kesimpulan

Ditulis sebelum gaya baru dipasang. Tidak ada halaman yang gagal dibuka dan tidak ada error dari aplikasi. Masalah terbesarnya bukan warna, melainkan layar yang **memberi tahu hal yang salah** atau **membuat buntu**. Lima yang paling mengganggu:

1. **T1:** setelah masuk di perangkat baru, akun yang berisi tampak kosong sampai datanya selesai diunduh.
2. **T2:** pengeluaran yang salah catat tidak bisa dilihat lagi, diperbaiki, atau dihapus.
3. **T3:** Laporan Keuangan bertentangan dengan halaman Keuangan.
4. **T5:** halaman Ruang tim melompat ke bawah sendiri saat dibuka.
5. **T7:** di PC, semua panel formulir menempel di tepi bawah layar seperti di HP.

Sesudah itu yang paling terasa adalah **tulisan yang terpotong dan jarak yang rapat** (bagian 2). Yang paling mudah dan paling luas dampaknya adalah T13: spasi antarkata.

## 1. Didahulukan: menyesatkan atau rusak

| No | Di mana | Yang kurang | Saran | Jenis |
|---|---|---|---|---|
| T1 ✅ | Setelah masuk di perangkat baru | Aplikasi terbuka sebelum data selesai diunduh, tanpa tanda memuat. Hari Ini menawarkan "Jadikan jadwal tidur", Keuangan menampilkan pengaturan awal lalu "Gaji periode ini sudah masuk?". Kalau ditekan, jadwal atau gaji berisiko tercatat dobel (belum dicoba). Lamanya ±1,5 detik di jaringan lokal dan ±11 detik saat tiap permintaan ditunda 0,3 detik | Tahan di layar "Menyiapkan data akunmu…" sampai data pertama selesai masuk, dan unduh beberapa tabel sekaligus | Rusak |
| T2 ✅ | Keuangan | Pengeluaran yang sudah dicatat tidak ditampilkan di layar mana pun, jadi salah ketik nominal tidak bisa diperbaiki atau dihapus (D7 baru menyinggung hapusnya). Tanggalnya selalu "sekarang". Hasil Cari untuk pengeluaran membuka halaman Keuangan yang tidak menampilkan pengeluaran itu | Daftar pengeluaran per pos dengan ubah dan hapus, plus isian tanggal | Rusak |
| T3 ✅ | Laporan Keuangan | Pos induk "Kebutuhan" tertulis Rp0, padahal di halaman Keuangan jatahnya Rp1.600.000 dan sisanya −Rp54.000. Di bawahnya tertulis "Belum ada pos yang lewat batas. Bagus.", padahal Transport dan Tagihan sudah minus | Jumlahkan sub-pos ke induknya. Sebutkan bahwa hitungan "lewat batas" hanya untuk periode yang sudah selesai | Rusak |
| T4 ✅ | Form Tidur dan daftar Bentrok | Kalau sudah punya jadwal tidur, form Tidur baru menulis "Tidur mengurangi tidur 37800 menit pada 90 tanggal". Itu jumlah 90 hari, bukan per malam, dan jadwal tidur kedua tetap bisa dibuat | Arahkan ke jadwal tidur yang sudah ada. Tulis dampak per malam dalam jam | Rusak |
| T5 ✅ | Detail Ruang tim | Halaman langsung melompat ke bawah (576 px di HP, 477 px di PC) karena kolom "Nama ruang" mengambil fokus sendiri. Di HP sungguhan papan ketik kemungkinan ikut muncul | Fokus otomatis hanya saat membuat ruang baru | Rusak |
| T6 ✅ | HP: detail Ruang tim dan Atur aturan | Meluber ke kanan 91 px (kotak pilih Peran berisi kalimat panjang) dan 70 px (baris pos). Papan tugas masih meluber 312 px, sudah tercatat di A9 | Batasi lebar kotak pilih, pindahkan tombol pos ke baris baru | Rusak |
| T7 ✅ | PC: semua panel formulir | Mulai sesi, Catat manual, Atur kolom, Papan tulis baru, Ruang tim baru, dan lainnya menempel di tepi bawah jendela seperti di HP | 👤 Pilih: jendela di tengah layar atau panel di sisi kanan | Kurang nyaman |
| T8 ✅ | HP: pembaca PDF | Bagian atas halaman 1 tertutup bilah alat dan tidak bisa digulir lebih ke atas. Baris pertama baru terbaca setelah bilahnya disembunyikan dengan ketukan | Beri jarak atas setinggi bilah | Rusak |
| T9 ✅ | Rangkaian rutinitas | Masih tertulis "Alarm Wake Up hadir di Fase 8" dengan kotak centang mati, padahal Wake Up sudah ada | Sambungkan ke alarm, atau hapus barisnya | Rusak |
| T10 | Pengaturan Sinkronisasi | Saat internet mati, statusnya tetap "Tersinkron" di bawah pita "Offline". Setelah halaman dimuat ulang sempat tertulis "Terakhir sinkron: Belum pernah". Kartu "Perubahan yang ditolak server" tampil walau kosong dan terdengar seperti ada masalah | Ikuti status koneksi, simpan waktu sinkron terakhir, sembunyikan kartu yang kosong | Rusak |
| T11 🔶 | HP dengan huruf besar | Huruf 130% aman. Pada 200%, menu bawah melebar sampai 500 px sehingga "Lainnya" keluar layar, Hari Ini meluber 104 px, dan Pengaturan 121 px. Blueprint menjanjikan aman sampai 200%. Ini simulasi, belum di HP sungguhan | Menu bawah hanya ikon saat huruf sangat besar, dan izinkan baris turun | Rusak |
| T12 ✅ | Skor harian | Keterangannya "Yang belum ada datanya hari ini tidak mengurangi skor", tetapi kegiatan yang belum ditandai dihitung 0 ("0/15 poin") sehingga skornya turun | Perjelas kalimatnya: yang belum ditandai dihitung 0 | Rusak |

## 2. Teks terpotong dan ruang bernafas

Diukur di 45 layar pada lebar 320, 375, 820, 1024, dan 1366 px, lalu dilihat satu per satu. Tiga sebab utamanya: spasi antarkata yang sempit (T13), teks yang dipaksa satu baris di 41 tempat (T14), dan jarak yang tidak punya patokan (T21, T22). Aturan jaraknya diusulkan di [gaya-desain.md](gaya-desain.md).

| No | Di mana | Yang kurang | Saran | Jenis |
|---|---|---|---|---|
| T13 ✅ | Semua tulisan | Spasi antarkata di huruf aplikasi hanya 0,17 em (Arial 0,28 em), dan judul dirapatkan lagi. "Hari Ini" terbaca "HariIni", "Rencana hari ini" terbaca "Rencana hariini", "2 jam 9 mnt" terbaca "2jam9mnt" | Longgarkan spasi kata 0,07 em dan kendurkan judul. Satu tempat di tema. Sudah dicoba di Hari Ini dan Produktif, tidak ada yang meluber | Kurang nyaman |
| T14 ✅ | Daftar di HP: Jadwal, Produktif, Wake Up, Lazy Guard | Judul dipaksa satu baris lalu dipotong karena lencana, durasi, dan tombol memakan tempat di sampingnya. "Kuliah Algoritma dan…" hanya terlihat 55% di 375 px dan 36% di 320 px. Sama untuk "Kerja paruh waktu di …", "Revisi halaman chec…", "Mobile Legends: B…", dan "90 menit sebelum Awal K…" | Judul boleh turun sampai tiga baris. Lencana dan durasi pindah ke baris di bawahnya | Kurang nyaman |
| T15 ✅ | PC: Jadwal, tampilan Minggu | Judul hanya mendapat 104 px di layar 1366 px dan 55 px di 1024 px: "Berang…", "Kuliah B…", "Kerja pa…". Beberapa kegiatan tidak bisa dikenali | Judul sampai tiga baris, sholat diringkas jadi satu baris tipis supaya ada tempat | Kurang nyaman |
| T16 ✅ | Buku di lebar ±1024 px | Kotak cari menutupi tab "Semua" | Kotak cari turun ke baris kedua bila tidak muat | Rusak |
| T17 ✅ | PC: kotak pilih | Tulisannya terpotong: "Persen dari sis", "Sisa pembagi", "Terakhir dibac", "Terakhir diuba" | Lebar mengikuti isi | Rusak |
| T18 ✅ | Mode Sakit, durasi sholat, Atur aturan, Target | Penjelasan terjepit di kolom sempit padahal di sebelahnya kosong: Mode Sakit 6 baris, durasi sholat 4 baris (di PC juga), "Pilihan lain · Sisa: …" 3–4 baris, "Rp0 dari / Rp9.000.000 (0%)" | Penjelasan selebar kartunya, tombol turun ke bawah teks | Kurang nyaman |
| T19 ✅ | Coach dan Ruang tim di HP | Angka terpisah dari satuannya: "15 jam 40 / mnt", "9 jam 40 mnt / dari 10 jam / 20 mnt", "bergabung 24 / Des 2026". Tinggi kotaknya jadi tidak sama | Angka dan satuannya selalu sebaris, angka pembanding ditulis kecil di bawahnya | Kurang nyaman |
| T20 ✅ | Pemasukan dan Keuangan | Tulisan menempel: "Rp640.000 Sedekah" berjarak 2 px, dan urutan posnya berbeda dari halaman Keuangan. Di keterangan warna, nama pos dan nominalnya berjarak 6 px, lalu di HP pecah tidak rata (1, 2, lalu 1 pos per baris) | Nominal rata kanan di kolomnya sendiri, urutan disamakan | Kurang nyaman |
| T21 🔶 | Jarak antarbagian | Halaman yang paling sering dibuka justru paling rapat: Jadwal, Produktif, Workspace, Buku, dan Keuangan 16–24 px, sedangkan halaman lain 32 px | Satu jarak antarbagian di semua halaman | Kurang nyaman |
| T22 🔶 | Jarak di dalam kartu | Tidak ada patokan: 6 ukuran jarak tepi (8 sampai 28 px) dan 13 ukuran jarak antarunsur. Yang dipakai 6 dari 10 kali adalah 8 dan 12 px, jadi yang sekelompok dan yang tidak tampak sama dekatnya | Pakai enam jarak baku saja | Kurang nyaman |
| T23 ✅ | Papan tugas, kalender Bulan, Produktif, Jadwal Minggu | Terlalu banyak yang tampil sekaligus. Hitungan kasar teks, ikon, dan tombol di layar pertama HP: papan tugas 142, Bulan 116, Produktif 73, sedangkan Hari Ini 44. Saringan papan memakan tiga baris sebelum kartu pertama | Saringan dilipat jadi satu tombol, sisanya dimunculkan saat dibutuhkan | Kurang nyaman |
| T24 ✅ | PC: kalimat panjang | Satu baris berisi 104–129 huruf di Bentrok, Pemasukan, dan Tracking (nyamannya 60–80). Di HP, jarak baris teks 12 px hanya 1,33 | Paling banyak 70 huruf per baris, jarak baris 1,5 | Kurang nyaman |
| T25 ✅ | Kepala halaman | Panah kembali melayang di tengah bila judul atau penjelasannya beberapa baris (Tracking, Atur aturan), dan judulnya bergeser 36 px dari isi di bawahnya | Panah sejajar baris pertama, judul rata dengan isi | Kurang nyaman |
| T26 🔶 | Pengaturan Produktif, Target baru, Undang anggota | Isian dan tombol tidak sejajar. "Simpan" mengikuti baris terakhir penjelasan, bukan kolom isiannya, jadi letaknya naik turun | Ratakan dengan kolom isian, penjelasan di bawahnya | Kurang nyaman |
| T27 ✅ | PC: Produktif dan Ruang tim | Nama di ujung kiri, durasi atau peran di ujung kanan, dengan ±700 px kosong di antaranya, jadi mata sulit mengikuti barisnya | Batasi lebar daftar atau bagi dua kolom | Kurang nyaman |
| T28 ✅ | Papan tugas | Kartu terbawah terpotong tepat di atas isian "Tambah kartu" tanpa tanda masih ada lanjutannya | Bayangan tipis di tepi bawah kolom | Kurang nyaman |

## 3. Angka, istilah, dan bahasa

| No | Di mana | Yang kurang | Saran | Jenis |
|---|---|---|---|---|
| T29 ✅ | Hari Ini, kartu Skor | Cincin menulis "118 dari 3 jam": angka pertama menit tanpa satuan, angka kedua jam. Tulisannya juga menyentuh garis cincin | "1 jam 58 mnt dari 3 jam", ditulis di samping cincin | Kurang nyaman |
| T30 ✅ | Lazy Guard | Cincin "0 menit dari 110" berarti sisa, tetapi di sampingnya tertulis "Terpakai 142 dari 110 menit" | Tulis kata "Sisa" di dalam cincin | Kurang nyaman |
| T31 ✅ | Statistik dan Coach | Angka pecahan memakai titik ("29.6/45 poin", "4.1/5"), padahal di Rupiah titik berarti ribuan | Pakai koma, ikut bahasa aplikasi | Rusak |
| T32 ✅ | Banyak halaman | Jam ditulis dengan dua gaya, "08.00" dan "08:00". Riwayat ruang menulis lama kerja "(01:05)" yang terbaca seperti jam | Satu gaya jam. Lama kerja ditulis "1 jam 5 mnt" | Kurang nyaman |
| T33 ✅ | Pengaturan Lazy Guard di web | Aplikasi yang diizinkan tampil sebagai "com.android.dialer" dan "com.google.android.apps.maps". "Peringatan sebelum habis" harus diketik "5, 1" | Tulis Telepon dan Google Maps. Ganti ketikan dengan pilihan | Kurang nyaman |
| T34 🔶 | Banyak halaman | Masih ada istilah sulit (lanjutan D3): "WIP", "Pomodoro", "Rasio aktif", "Nilai 0–2, 1 = dihitung penuh", "tidak ada celah sepanjang ini di jendelanya", dan lencana "Wajib / Fokus / Ketat" tanpa penjelasan | Ganti dengan kata sehari-hari, beri penjelasan singkat pada lencana | Kurang nyaman |
| T35 | Banyak halaman | Campuran Inggris: Workspace, Coach, Lazy Guard, Wake Up, Streak, Highlight, Bookmark, Tracking | 👤 Pilih mana yang nama fitur, mana yang diterjemahkan | Selera |
| T36 ✅ | Jadwal baru | "Rutin", "Berkala", dan "Rangkaian Rutinitas" sulit dibedakan karena ketiganya terdengar seperti jadwal berulang | 👤 Misalnya "Setiap minggu", "Beberapa minggu sekali", dan "Persiapan sebelum jadwal" | Kurang nyaman |
| T37 ✅ | Jadwal | Tab "Minggu" hanya menampilkan satu hari di HP dan di lebar 820 px. "Minggu" juga nama hari | "Harian" di layar kecil, "Pekan" di PC | Kurang nyaman |
| T38 ✅ | Produktif dan Papan tulis baru | Label dan contoh isian sama persis ("Sedang mengerjakan apa?"), dan dipakai juga saat mencatat sesi yang sudah lewat. Contoh judul papan tulis adalah "Kosong" | Contoh nyata seperti "Revisi bab 2". Untuk sesi lewat: "Tadi mengerjakan apa?" | Kurang nyaman |
| T39 🔶 | Menu dan judul halaman | Menu "Ruang Tim" membuka halaman "Ruang", menu "Coach" membuka "AI Coach". Pengaturan Produktif, Keuangan, dan Lazy Guard berjudul sama dengan halaman utamanya | Samakan nama. Tulis "Pengaturan Keuangan" dan seterusnya | Kurang nyaman |
| T40 ✅ | Produktif | Sesi tanpa nama menampilkan jenisnya dua kali ("Bekerja / Bekerja") | Tampilkan sekali saja | Kurang nyaman |
| T41 ✅ | Detail jadwal | Tertulis "Lokasi (opsional)" padahal sedang dibaca, bukan diisi. Kalau dibuka dari Cari, yang tampil tanggal mulai lama ("Kejadian Kamis, 26 November"), bukan kejadian berikutnya | "Lokasi", dan buka kejadian terdekat | Rusak |
| T42 ✅ | Hapus pemasukan, target tabungan, target per jenis | Pesan Urungkan menyebut jenis datanya, bukan isinya ("Target per jenis" dihapus) | Sebut nama atau nominalnya | Kurang nyaman |
| T43 ✅ | Bilah timer | Hanya menulis jenisnya ("Membaca"), bukan pekerjaannya ("Revisi bab 2"). Di Produktif, timer yang sama tampil dua kali: di bilah dan di kartu | Tampilkan nama pekerjaan, sembunyikan bilah di halaman Produktif | Kurang nyaman |

## 4. Tata letak di HP

| No | Di mana | Yang kurang | Saran | Jenis |
|---|---|---|---|---|
| T44 ✅ | Jadwal, tampilan Agenda (juga di PC) | 30 hari tampil sekaligus: ±20.500 px atau sekitar 25 layar dengan data contoh, sebagian besar baris sholat yang berulang | Tampilkan 7 hari dengan tombol "Muat lagi", ringkas sholat jadi satu baris | Kurang nyaman |
| T45 ✅ | Kepala halaman Produktif dan Workspace | Tombolnya memakan 3 baris dan 2 baris. Tombol pengaturan sendirian di baris ketiga, tanpa tulisan | Satu baris, sisanya masuk menu titik tiga | Kurang nyaman |
| T46 ✅ | Kotak centang | Mengecil bila tulisan di sampingnya panjang, jadi ukurannya tidak sama dalam satu daftar (aplikasi dibatasi, tantangan alarm, Sesuaikan tiap minggu). Ikon awan di detail Buku menyusut sampai hampir tidak terlihat | Kunci ukurannya | Rusak |
| T47 ✅ | Jadwal, bagian Bentrok | Kalimat panjang berisi tanggal sampai yang masih jauh ("19 Mar … dan 86 lainnya") tanpa tombol untuk membereskan. Judul "Bentrok" tampil walau tidak ada yang bentrok | Tampilkan 7 hari terdekat dan tombol "Ubah jadwal". Sembunyikan bila kosong | Kurang nyaman |
| T48 ✅ | Detail Ruang tim | Panjangnya 3.315 px. Riwayat menulis satu baris per sesi (sampai 20 baris) tanpa dikelompokkan, sehingga Undang anggota jauh di bawah | Pisahkan jadi tab Anggota, Riwayat, dan Pengaturan | Kurang nyaman |
| T49 ✅ | Tombol kecil | Blueprint menetapkan minimal 44 px. Yang lebih kecil: papan tugas 34 tombol, Ruang tim 27, Jadwal 9, Hari Ini 7, Buku 7. "Tambah jadwal", "Selesai", dan "Catat pengeluaran" 36 px, tautan judul jadwal 23 px, "Dari mana angka ini?" 20 px | Perbesar area sentuhnya, bentuknya boleh tetap | Kurang nyaman |
| T50 🔶 | Teks kecil | 10–11 px pada label kartu tugas, nama hari di grafik 12 minggu, dan contoh HP di halaman depan. Blueprint menetapkan minimal 12 px | Naikkan ke 12 px | Kurang nyaman |
| T51 ✅ | Atur aturan dan Detail kartu tugas | Masih panjang: 3.006 px (lanjutan D11, dulu ±4.400) dan 1.617 px. Semua pos terbuka sekaligus | Pos dilipat, dibuka satu per satu | Kurang nyaman |
| T52 ✅ | Laporan Keuangan | Kolom "Sisa", yang paling penting, terpotong di kanan pada 320 dan 375 px tanpa tanda bisa digeser | Di HP susun sebagai kartu per pos | Rusak |

## 5. Tata letak di PC

| No | Di mana | Yang kurang | Saran | Jenis |
|---|---|---|---|---|
| T53 ✅ | Catat pengeluaran | Papan angka ala HP tampil di kolom sempit di tengah, sedangkan judulnya di kiri | Di PC cukup kolom isian, rata kiri dengan judul | Kurang nyaman |
| T54 ✅ | Jadwal baru | Simpan dan Batal ada di kanan atas sejajar isian pertama, bukan di akhir formulir | Pindahkan ke akhir formulir | Kurang nyaman |
| T55 | Pengaturan | Ada celah kosong antara kartu Tampilan dan Akun. Grup "Pengaturan fitur" berisi Akun, Sinkronisasi, dan Bantuan yang bukan fitur. Akun muncul dua kali, tetapi tombol Keluar tidak ada di halaman Akun | Kelompokkan ulang: Akun, Tampilan, Fitur, Bantuan | Kurang nyaman |
| T56 | Lebar isi antarhalaman | Tidak sama: penuh (Hari Ini, Jadwal), rata kiri (Lazy Guard, Wake Up, pengaturan), di tengah (detail buku, Catat pengeluaran). Form alarm menyisakan separuh kanan kosong, kolom kanan Jadwal & Sholat hampir kosong, dan beberapa kartu Statistik kosong di separuh bawahnya | Tetapkan dua lebar baku dan isi kolom kanan dengan ringkasan | Kurang nyaman |
| T57 ✅ | Sidebar di layar pendek | Pada tinggi 620 px menu terpotong di tengah ("Wake Up" setengah terlihat) tanpa tanda bisa digulir | Bayangan tipis di tepi bawah | Kurang nyaman |
| T58 ✅ | Papan tugas | Kepala kolom terakhir menulis "Selesai [Selesai] 4". Formulir tambah kolom ada di bawah papan, bukan di samping kolom terakhir | Lencana jadi ikon centang, pindahkan formulirnya | Kurang nyaman |
| T59 ✅ | Jadwal, tampilan Minggu | Semua kegiatan berwarna abu-abu sama kecuali Tidur, jadi yang wajib tidak terlihat beda dari yang biasa | Garis tipis di kiri: tebal untuk yang wajib | Kurang nyaman |

## 6. Warna dan tema

| No | Di mana | Yang kurang | Saran | Jenis |
|---|---|---|---|---|
| T60 ✅ | Tema terang | Krem masih tersisa di cincin dan tautan kartu Skor, di panel kiri halaman masuk, dan samar di kartu Bentrok. Dulu sengaja disisakan sebagai aksen kecil di atas charcoal | 👤 Biarkan, atau ganti putih dan abu | Selera |
| T61 ✅ | Tema gelap | Halaman PDF dan gambar pratinjau papan tulis tetap putih terang di tengah layar gelap | Pilihan "redupkan halaman" di pembaca, pratinjau ikut tema | Kurang nyaman |
| T62 ✅ | Jadwal, tampilan Bulan | Titik kategori masih berwarna cerah tanpa keterangan, belum ikut diredupkan seperti grafik (C5). Di tema gelap, tanggal di luar bulan hampir hilang (kontras 2,8) | Pakai warna redup yang sama dan beri keterangan | Kurang nyaman |
| T63 | Warna ruang dan sampul buku | Pilihannya masih cokelat dan zaitun | 👤 Ganti ke palet redup yang sama dengan grafik | Selera |
| T64 ✅ | Sakelar yang mati | Abu muda di atas putih, kontras 1,2 (anjuran minimal 3), jadi hampir tidak terlihat | Beri garis tepi abu | Kurang nyaman |
| T65 ✅ | Pilihan yang terpilih | Tampil persis seperti tombol utama. Contoh: di Selesaikan sesi, "Lewati" sama kuatnya dengan "Simpan sesi" | 👤 Yang terpilih memakai garis tebal dan abu lembut, charcoal penuh hanya untuk tombol utama | Selera |
| T66 ✅ | Templat Mind Map | Panahnya menembus tulisan di semua gelembung | Panah berhenti di tepi gelembung | Rusak |
| T67 🔶 | Tombol yang belum bisa ditekan | Hanya dipudarkan (kontras 2,7–4,4) tanpa alasan kenapa belum bisa ditekan | Tambah keterangan singkat, misalnya "Isi nama dulu" | Kurang nyaman |

## 7. Tidak seragam antarhalaman

| No | Di mana | Yang kurang | Saran | Jenis |
|---|---|---|---|---|
| T68 🔶 | Tombol kembali | Ada dua pola: "← Kembali ke jadwal" di atas judul dan "←" di samping judul | Pakai satu pola | Kurang nyaman |
| T69 ✅ | Statistik | Ada di menu, tetapi punya tombol kembali. "Ekspor CSV" sendirian di satu baris. Tombol Statistik dan Pengaturan di Produktif berbeda gaya dengan di Lazy Guard | Samakan letak dan gayanya | Kurang nyaman |
| T70 🔶 | Bagian yang bisa dilipat | Sebagian memakai segitiga bawaan browser, sebagian memakai panah aplikasi | Pakai panah aplikasi | Selera |
| T71 🔶 | Cara menyimpan pengaturan | Lazy Guard tersimpan sendiri tanpa pesan, Produktif harus menekan "Simpan" di tiap isian | Simpan otomatis di semua halaman, dengan pesan "Tersimpan" | Kurang nyaman |
| T72 🔶 | Halaman "tidak ditemukan" | Undangan yang salah hanya teks polos tanpa tombol. Jadwal yang sudah dihapus hanya judul tanpa penjelasan | Penjelasan singkat dan tombol kembali | Kurang nyaman |
| T73 ✅ | Layar kosong | Tab di Buku memakai kalimat panjang sebagai judul. Wake Up mengulang kalimat yang sama dua kali | Judul pendek, penjelasan di bawahnya | Kurang nyaman |
| T74 ✅ | Coach | Kartu pengaturan yang sama muncul di bawah halaman Coach dan di Pengaturan | Cukup satu, sisanya tautan | Selera |
| T75 ✅ | Buku | Judul tampil di sampul lalu diulang di bawahnya, dan ada dua baris tab | Sampul tanpa judul, satu baris tab | Selera |
| T84 ✅ | HP: panel pembaca buku (daftar isi, cari, catatan, pengaturan baca) dan detail kartu tugas | Panelnya menutup seluruh layar tetapi tidak punya tombol tutup | Judul dan tombol tutup yang tetap terlihat di atas panel | Rusak |
| T85 ✅ | Halaman pagi Wake Up | Gambar mataharinya oranye, satu-satunya warna di luar palet | Ganti charcoal atau biru langit | Selera |

## 8. Keyboard dan pembaca layar

| No | Di mana | Yang kurang | Saran | Jenis |
|---|---|---|---|---|
| T76 ✅ | Semua halaman di PC | Tidak ada "Lewati ke isi" (hanya ada di halaman depan), jadi perlu 14 kali Tab melewati menu | Tambahkan tautan yang sama di dalam aplikasi | Kurang nyaman |
| T77 ✅ | Tab browser | Judul tab selalu "Lazybreaker" di semua halaman, sulit dibedakan bila membuka beberapa tab | "Keuangan · Lazybreaker" dan seterusnya | Kurang nyaman |
| T78 🔶 | Lazy Guard, Wake Up, Pengaturan | Urutan judul melompati satu tingkat (h1 ke h3), membingungkan pembaca layar | Judul kartu jadi h2 | Kurang nyaman |

## 9. Halaman depan website

| No | Di mana | Yang kurang | Saran | Jenis |
|---|---|---|---|---|
| T79 | Tombol "Unduh aplikasi" | Jadi tombol kedua terbesar, padahal belum ada yang bisa diunduh (Android dan Windows "Segera hadir") | 👤 Ganti "Lihat fitur" sampai aplikasinya rilis | Kurang nyaman |
| T80 | Daftar fitur | Keuangan, Ruang Tim, dan AI Coach tidak disebut, padahal Keuangan termasuk menu utama | Tambah tiga kartu | Kurang nyaman |
| T81 | Bagian bawah halaman | Isinya baru muncul saat digulir, jadi terlihat kosong sesaat bila digulir cepat | Munculkan lebih awal | Selera |

## 10. Janji blueprint yang belum ada di layar

| No | Di mana | Yang kurang | Saran | Jenis |
|---|---|---|---|---|
| T82 | Hari Ini (blueprint 09 §4) | Urutan kartu belum bisa diubah atau disembunyikan | 👤 Masih mau dibuat, atau dihapus dari blueprint | Selera |
| T83 🔶 | Hari Ini (blueprint 09 §4) | Tombol cepat "Mulai fokus" dan "Catat" serta kartu Waktu Santai belum ada. Memulai timer harus pindah ke Produktif | 👤 Dibahas bersama E11 (fitur saling terhubung) | Kurang nyaman |

## Yang sudah baik

- Di HP 375 px, 42 dari 45 halaman berisi data pas di layar. Halaman yang dicoba di lebar 320, 360, 820, 1024, dan 1920 px tidak ada yang meluber.
- Nominal besar (Rp125.750.000) tetap muat di Hari Ini dan semua halaman Keuangan.
- Tanpa internet, halaman tetap terbuka dan ada pita keterangan yang jelas.
- Timer terlihat di hampir semua halaman, "Buang sesi" meminta konfirmasi, dan Keluar memperingatkan bila ada perubahan yang belum terkirim.
- Cincin fokus terlihat di semua tombol yang dicoba dengan keyboard.
- Bahasa Inggris lengkap: 15 halaman dicek, yang masih berbahasa Indonesia hanya isi buatan pengguna.

## Yang tidak diperiksa

HP Android dan iPhone sungguhan, Safari, Firefox, Windows, website produksi, pembaca EPUB, layar blokir dan layar alarm Android, serta pembaca layar sungguhan (TalkBack, VoiceOver). Riwayat ruang yang berulang (T48) dan panjang Agenda (T44) diukur dengan data contoh, jadi angkanya bisa berbeda di pemakaian nyata.

## Urutan yang disarankan

1. **T1–T12**, T16, T17, dan A9: yang menyesatkan atau rusak.
2. **T13**: satu tempat di tema, langsung terasa di semua halaman.
3. **T14–T28**: teks dan jarak, setelah gaya desain disetujui karena jarak bakunya ditetapkan di sana.
4. **T29–T43:** angka dan kata-kata. Perubahannya kecil tetapi paling terasa untuk orang awam.
5. **T44–T52**, T64, dan T66: HP.
6. **T53–T59:** PC.
7. **T60–T75:** warna dan keseragaman, setelah pemilik memilih yang bertanda 👤.
8. **T76–T83:** keyboard, halaman depan, dan janji blueprint.

**Keputusan yang ditunggu dari pemilik (👤):** T35, T63, T79, T82, dan sisa T83. T7, T60, T63, dan T65 sudah dijawab dengan menyetujui [gaya-desain.md](gaya-desain.md); T63 dikerjakan bersama halaman Ruang tim dan Buku. Tidak ada yang menghalangi pengerjaan T1–T5, T8–T10, dan T12.

## Letak di kode

Hanya yang penyebabnya sudah dipastikan. `F` = `apps/app/src/features`. Nomor barisnya dari saat audit, jadi bisa bergeser.

| No | Letak |
|---|---|
| T1 | `apps/app/src/app/RequireAuth.tsx:35` hanya menunggu profil; `packages/db/src/sync/engine.ts:284` menarik tabel satu per satu |
| T2 | `F/finance/routes/ExpenseNewPage.tsx:74`, `F/search/lib/search.ts:102` |
| T3 | `packages/core/src/finance/report.ts:68` (sisa milik pos sendiri) dan `:76` (periode berjalan dilewati) |
| T4 | `F/schedule/components/ConflictList.tsx:68`, `packages/core/src/schedule/conflicts.ts:85` |
| T5 | `F/spaces/components/CreateSpaceSheet.tsx:36`, dipakai ulang di `SpaceDetail.tsx:268` |
| T6 | `F/spaces/components/InviteSection.tsx:108`, `F/finance/components/RulesEditor.tsx:110` |
| T7 | `packages/ui/src/components/sheet.tsx:13` dan `:21` |
| T8 | `F/books/components/PdfReader.tsx:226` |
| T9 | `F/schedule/routes/ScheduleSubpages.tsx:653` |
| T10 | `packages/db/src/sync/engine.ts:76` dan `:158`, `F/settings/routes/SyncSettingsPage.tsx` |
| T11 | `apps/app/src/app/layout/BottomNav.tsx` |
| T12, T31 | `packages/core/src/productivity/score.ts`, `F/productivity/components/ScoreBreakdown.tsx:23`, `F/coach/components/ReportView.tsx:91` |
| T13 | `packages/ui/src/styles/theme.css:112` (huruf), `tracking-tight` di 48 tempat |
| T14 | Kelas `truncate`: `F/schedule/components/OccurrenceItem.tsx:95`, `F/productivity/components/TimeLog.tsx:64`, `F/wakeup/components/AlarmCard.tsx:49`, `F/guard/components/AppRow.tsx:36`, `F/guard/components/StatsParts.tsx:36` |
| T15 | `F/schedule/components/CalendarViews.tsx:198` |
| T16 | `F/books/components/BooksView.tsx:120` (`md:w-[26rem]`) |
| T18 | `F/schedule/routes/ScheduleSettingsPage.tsx:148` (`w-40`), `F/wakeup/components/WakePanels.tsx:59` |
| T19 | `F/coach/components/ReportView.tsx:96` |
| T20 | `F/finance/components/IncomeList.tsx:49`, `F/finance/components/AllocationBar.tsx:52` |
| T21 | `apps/app/src/shared/Page.tsx:56` hanya dipakai sebagian halaman, sisanya mengatur jarak sendiri |
| T25 | `apps/app/src/shared/Page.tsx:29` (`items-center`) |
| T26 | `F/productivity/components/ProductivitySettingsSections.tsx:36` dan `:72` (`items-end`) |
| T28 | `F/productivity/components/BoardView.tsx:315` |
| T29 | `F/productivity/components/TargetRing.tsx` |
| T30 | `F/guard/components/QuotaRing.tsx:49` |
| T32 | `F/schedule/lib/time.ts:12`, `F/wakeup/lib/describe.ts:30` |
| T33 | `F/guard/components/SettingsFields.tsx` |
| T41 | `F/schedule/routes/ScheduleSubpages.tsx:248` dan `:374`, `F/search/lib/search.ts:59` |
| T42 | `F/finance/components/IncomeList.tsx:73`, `F/finance/routes/GoalsPage.tsx:127`, `F/productivity/components/ProductivitySettingsSections.tsx:325` |
| T43 | `F/productivity/components/TimerHost.tsx:314` |
| T44 | `F/schedule/routes/SchedulePage.tsx:31` |
| T46 | `F/schedule/components/Toggle.tsx:15`, `F/wakeup/components/AlarmForm.tsx:243`, `F/guard/components/AppRow.tsx:29`, `F/books/routes/BookDetailPage.tsx:248` (tanpa `shrink-0`) |
| T49 | `packages/ui/src/components/button.tsx:18` |
| T60 | `packages/ui/src/styles/theme.css:31`, `F/productivity/components/TodayProgress.tsx:46`, `apps/app/src/shared/SplitLayout.tsx:31`, `F/schedule/components/ConflictList.tsx:15` |
| T62 | `F/schedule/components/CalendarViews.tsx:327` |
| T63 | `packages/core/src/spaces/meta.ts:7` |
| T66 | `packages/core/src/workspace/templates.ts:75` |
| T71 | `F/guard/routes/GuardSettingsPage.tsx:39` |
| T78 | `packages/ui/src/components/card.tsx:37` |
| T81 | `F/landing/lib/use-landing-motion.ts` |
