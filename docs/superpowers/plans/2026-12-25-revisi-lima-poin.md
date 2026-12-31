# Revisi Sembilan Poin · Rencana

> **Status:** tahap 1 sampai 3 disetujui pemilik 2026-12-25, dengan nama "Alarm". Tahap 4 sampai 8 disetujui pemilik di hari yang sama ("selesaikan semua tahapannya nanti saya review setelah selesai"). **Selesai: semua tahap** (tahap 6 selesai terakhir, About #182, #183), menunggu review pemilik.
> Gambar contoh: `docs/gaya-desain/revisi-hp-1.png`, `revisi-hp-2.png`, `revisi-keuangan.png`, `revisi-pc.png`, `revisi-profil.png`, `revisi-nama.png`, `revisi-buku-hp.png`, `revisi-laptop.png`.
> Sumber: tiga pesan pemilik 2026-12-25 (poin 1–4, lalu poin 5, lalu poin 6–9). Gambar lama masih menulis "Penjaga"; namanya ikut poin 7.

## Permintaan pemilik

1. Cari tidak punya halaman sendiri. Taruh di Hari Ini atau di sidebar.
2. Buku dan Jadwal masuk ke Produktif. Pengguna bisa membuat buku sendiri (pekerjaan, PRD, pribadi, mata kuliah). Jadwal bisa untuk rapat tim dan bisa membunyikan alarm.
3. Kategori yang disenyapkan hanya muncul bila jadwalnya memang ada.
4. Hari Ini dan Pengaturan diperbarui mengikuti fitur yang sudah berubah.
5. Keuangan harus cocok untuk orang yang penghasilannya tidak tetap.
6. Setiap akun punya profil.
7. Nama Penjaga diganti, karena tidak terlihat bahwa alarm ada di sana.
8. Buku dan papan tulis bisa disisipi rumus (akar, pangkat, dan seterusnya) dengan mudah.
9. Ukuran halaman buku sama di HP dan laptop, sehingga letak tulisan tidak berubah. Yang berbeda hanya cara menampilkannya. Tulisan bisa diletakkan di mana saja dan nyaman ditulis.

## Hasil akhir: menu dari 9 menjadi 6

Hari Ini · Produktif · Keuangan · Alarm & Kunci · Perkembangan · Pengaturan.
Di HP: Hari Ini · Produktif · Keuangan · Alarm · Lainnya (Perkembangan dan Pengaturan).

## Poin 1: Cari

- **PC:** ikon Cari tetap di atas sidebar, tetapi membuka lembar di atas halaman yang sedang dibuka. Pintasan `Ctrl/⌘ K`.
- **HP:** ikon Cari di kanan atas Hari Ini.
- Menu dan halaman `/search` dihapus. Alamat lamanya dialihkan ke Hari Ini dengan lembar Cari terbuka.
- `features/search/lib/search.ts` dipakai apa adanya, lalu ditambah buku sendiri (judul dan isi halaman) dan rapat tim setelah fiturnya ada.

## Poin 2a: Produktif bertab Jadwal · Fokus · Tugas · Buku · Tim

- Produktif terbuka di **Jadwal**, karena itu yang paling sering dilihat. Di Hari Ini ada tautan "Lihat jadwal".
- _(Diganti About #244: rapat tim ada di halaman timnya.)_ Tab Jadwal mengikuti ruang aktif. Ruang Pribadi menampilkan semua jadwal milikku, termasuk rapat dari semua tim. Ruang tim menampilkan rapat dan tenggat tugas tim itu.
- **Buku** berisi tiga bagian dalam satu halaman: Buku saya, Papan tulis, Bacaan (katalog admin). Tab Papan tulis yang disetujui di About #166 pindah ke sini supaya tabnya tidak menjadi enam.
- Catatan, sorotan, dan penanda dari bacaan tetap ada, dibuka dari bagian Bacaan.
- `/schedule`, `/books`, dan `/focus?view=whiteboards` dialihkan. Alamat anak seperti `/schedule/new` dan `/books/:id/read` tidak berubah.

## Poin 2b: Buku sendiri

- **Jenis:** Catatan kuliah, PRD, Catatan rapat, Kosong. Papan tulis dibuat dari tombol yang sama.
- **Isi:** bab dan halaman; judul, tebal, daftar, daftar centang, tabel, kode, rumus, gambar, coretan tangan, dan sisipan papan tulis. Ukuran dan letaknya diatur di poin 9.
- **Terhubung ke jadwal:** buku "Basis Data" ditautkan ke jadwal "Kuliah Basis Data". Saat kuliahnya berlangsung, Hari Ini menampilkan "Buka catatan" dan halaman barunya langsung bertanggal hari itu.
- **Tim:** buku di ruang tim memakai peran yang sudah ada. Penyunting ke atas boleh menulis, Pembaca hanya membaca.
- **Tanpa internet:** tersimpan di perangkat dulu, sama seperti fitur lain. Bila dua orang mengubah halaman yang sama, perubahan digabung per kotak tulisan, seperti papan tulis (About #94). Hanya bila kotak yang sama diubah bersamaan, tulisan kedua disimpan sebagai salinan. Menulis bersama secara langsung ala Google Docs tidak termasuk tahap ini.

**Database (migration baru):**

| Tabel            | Kolom penting                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------------- |
| `notebooks`      | `user_id`, `space_id`, `title`, `template`, `cover`, `linked_event_id` (hanya milik sendiri), `linked_meeting_id` |
| `notebook_pages` | `notebook_id`, `space_id`, `chapter`, `title`, `position`, `content jsonb` (kotak tulisan beserta letaknya), `plain_text` (untuk Cari). `version` diganti catatan per kotak (About #182) |

RLS memakai `space_role()` seperti `whiteboards`. Gambar masuk bucket baru dengan batas ukuran.

**Butuh unduhan:** pustaka editor (usul: Tiptap; intinya berlisensi MIT, tabel dan daftar centang termasuk yang gratis). Ukurannya dilaporkan dulu, lalu diunduh setelah pemilik mengizinkan.

## Poin 2c: Rapat tim

- Pemilik, Admin, dan Penyunting bisa membuat rapat: judul, waktu, berulang, tempat atau tautan. Pembaca hanya menjawab.
- Rapat muncul di Jadwal setiap anggota dan ikut dihitung saat jadwal bentrok. Anggota menjawab Datang, Mungkin, atau Tidak.
- **Notifikasi** 10 menit sebelumnya menyala dari awal. **Alarm** keras dipilih sendiri oleh tiap anggota, supaya satu orang tidak bisa membunyikan HP semua orang.
- Alarm rapat berhenti dengan satu tombol, tanpa tantangan bangun tidur, dan ikut diam saat "Jangan bunyikan alarm" aktif.
- Pilihan alarm dan suara HP bersifat pribadi. Yang terlihat tim hanya jawaban kehadiran.

**Database (migration baru):** `space_meetings` (ruang, judul, waktu, zona waktu, pengulangan, tempat, tautan, pembuat) dan `space_meeting_replies` (rapat, anggota, jawaban). Tabel `events` tidak diubah, karena seluruh isinya pribadi dan aturan aksesnya dibangun di atas itu.

**Batas yang perlu diketahui:** aplikasi hanya menyamakan data saat dibuka. Rapat baru atau jam yang diubah sampai ke HP anggota setelah aplikasinya dibuka dengan internet. Supaya sampai saat aplikasi tertutup perlu server pemberitahuan (E7 di `docs/kesiapan-publikasi.md`), keputusan terpisah.

## Poin 3: Senyap hanya dari jadwal yang ada

- Kategori muncul bila ada minimal satu jadwal aktif di kategori itu, lengkap dengan jumlahnya ("Kuliah, 3 jadwal").
- Sholat hanya muncul bila waktu sholat dinyalakan. Tidur hanya bila ada jadwal tidur. Rapat tim menyusul setelah fiturnya ada.
- Jadwal sekali yang sudah lewat tidak dihitung.
- Ringkasan di Penjaga hanya menyebut kategori yang tampil. Tanpa jadwal sama sekali: "Belum ada jadwal" dengan tombol Tambah jadwal.
- Pilihan lama tetap disimpan. Bila jadwal kuliah dihapus lalu dibuat lagi, pilihannya kembali.
- Logikanya di `features/guard/lib/silence.ts` (tes dulu). Tanpa perubahan database atau Android.

## Poin 4: Hari Ini dan Pengaturan

**Hari Ini**, dari atas: sapaan dan ikon Cari; panel Sekarang (Buka catatan, Mulai fokus, keterangan HP senyap); Berikutnya, termasuk rapat; Lanjutkan (buku sendiri dan bacaan terakhir); Tugas dekat tenggat; Tim sekarang; Sejauh ini (fokus, Waktu Santai, jatah uang, alarm besok). Bagian yang kosong tidak ditampilkan. Kata motivasi (rencana terpisah) nanti di bawah sapaan.

**Pengaturan** menjadi tiga kelompok:

| Kelompok | Isi                                                                             |
| -------- | ------------------------------------------------------------------------------- |
| Akun     | Profil (poin 6); Email dan kata sandi; Data dan sinkron                          |
| Fitur    | Produktif (jadwal, sholat, fokus, buku); Keuangan; Alarm & Kunci; Perkembangan (target, AI Coach) |
| Aplikasi | Pengingat; Izin di HP ini; Tampilan dan bahasa; Bantuan                         |

"Izin di HP ini" baru: semua izin Android di satu tempat, dengan status dan penjelasannya. Hanya tampil di Android.

## Poin 5: Penghasilan tidak tetap

**Kondisi sekarang.** `allocate.ts` sudah membagi setiap pemasukan ke pos, berapa kali pun masuknya. Yang mengandaikan gaji adalah pengaturan awal (tanggal gajian, gaji per bulan), jatah harian (`sisa ÷ hari sampai gajian`), pengingat gajian, dan sebagian kalimatnya.

**Usul.**

- Pengaturan awal bertanya "Uangmu masuk seperti apa?": **Tetap** atau **Tidak tetap**. Gaji dengan pekerjaan sampingan tetap memakai "Tetap", karena tambahan sudah bisa dicatat. Bisa diganti kapan saja dan riwayat tidak berubah.
- **Jatah harian** untuk yang tidak tetap: `sisa pos harian ÷ N hari`, dengan N pilihan pengguna (7, 14, atau 30). Hitungannya selalu dari hari ini, jadi pemasukan kecil tidak membuat angkanya melonjak atau jatuh.
- **Simpanan bulan sepi:** satu pos yang mendapat bagian dari setiap uang masuk. Saat uang Kebutuhan menipis, aplikasi menawarkan memindahkan sebagian. Pengguna yang memutuskan, tidak pernah otomatis.
- **Pedagang:** sakelar "Saya berdagang" menambah pos Modal yang disisihkan sebelum pembagian lain, karena uang masuk belum tentu untung. Pembukuan usaha (stok, utang, laba rugi) tidak termasuk.
- Laporan memakai bulan kalender. Sisa uang terbawa ke bulan berikutnya, memakai penutupan periode yang sudah ada. Tombol "Catat gaji" dan pengingat gajian tidak muncul.
- Contoh pembagian 60/20/10/10 hanya titik awal dan bisa diubah. Ini tetap alat catat, bukan saran keuangan.

**Data:** field baru di `user_settings.finance` (JSON): `incomeType`, `coverDays`, `bufferPocketId`. Bawaannya "tetap", jadi pengguna lama tidak merasakan perubahan. Tidak perlu migration.

**Sekalian dibereskan:** T2 (pengeluaran tercatat tidak bisa dilihat atau diperbaiki) dan T3 (laporan bertentangan dengan halaman Keuangan) di `docs/kekurangan-tampilan.md`.

## Poin 6: Profil di setiap akun

- **Isi:** foto, sampul bermotif (sama dengan sampul buku), nama, kesibukan ("Mahasiswa Informatika"), tentang saya, tiga angka bulan ini, Buku saya, dan Tim.
- **Dibuka dari** foto di samping ikon Cari di Hari Ini (HP), foto di bawah sidebar (PC), dan Pengaturan. Mengetuk nama anggota tim membuka profil orang itu.
- **Yang terlihat teman setim:** foto, sampul, nama, kesibukan, tentang, status fokus, dan tugas di tim itu. Angka hanya bila pemiliknya menyalakan "Tampilkan angka ke tim", dan bawaannya mati. Email, kota, jadwal, keuangan, dan buku pribadi tidak pernah terlihat.
- Tidak ada profil publik, pengikut, atau pencarian orang.
- **Kondisi sekarang:** nama dan foto sudah bisa diubah, tetapi foto hanya bisa dibuka pemiliknya. Teman setim baru melihat nama.
- **Database (migration baru):** kolom `headline`, `bio`, `cover`, `show_stats` di `profiles`; fungsi baru untuk membaca profil anggota satu ruang; aturan Storage supaya foto bisa dibuka sesama anggota. Tes pgTAP: orang di luar tim tidak bisa membaca keduanya.

## Poin 7: Nama pengganti Penjaga

| Nama              | Kelebihan                                 | Kekurangan                                                        |
| ----------------- | ----------------------------------------- | ----------------------------------------------------------------- |
| **Alarm** (usul)  | Alarm langsung terlihat, muat di menu HP  | Kunci aplikasi disebut di judul halaman: "Alarm & Kunci"          |
| Alarm & Kunci     | Paling lengkap                            | Lebarnya 80 px, jatah di menu bawah HP 71 px                      |
| Atur HP           | Mencakup alarm, kunci, dan senyap         | Kata alarm tidak terlihat, kurang pas di laptop                   |
| Kendali           | Singkat                                   | Isinya tetap harus ditebak                                        |

- Usul: menu bawah HP "Alarm"; sidebar PC dan judul halaman "Alarm & Kunci"; ikon jam alarm menggantikan perisai.
- Urutan halaman: Alarm paling atas, lalu Kunci aplikasi, lalu HP senyap.
- Baris "Alarm besok 04.45" di Hari Ini membuka halaman ini.
- Alamat `/guard` tetap, jadi tautan lama tidak rusak. Yang berubah hanya teks, ikon, dan urutan.

## Poin 8: Rumus di papan tulis dan buku

- Tombol **Σ** membuka papan ketik rumus: pecahan, pangkat, akar, akar pangkat n, kurung, nilai mutlak, lalu tab Simbol, Kalkulus, dan huruf. Rumus langsung terlihat jadi saat diketik, tanpa perlu menghafal kode.
- Di laptop bisa diketik cepat: `akar`, `^2`, dan `/` berubah sendiri menjadi √, pangkat, dan pecahan.
- Rumus yang sudah jadi diketuk untuk diubah, digeser, disalin, atau diperbesar.
- **Papan tulis:** tombolnya di sebelah tombol Tabel yang sudah ada. Rumus disimpan sebagai gambar SVG beserta tulisan aslinya, jadi tetap bisa diubah dan ikut saat papan diekspor.
- Aplikasi menampilkan rumus, tidak menghitung jawabannya.
- **Butuh unduhan:** MathLive untuk mengetik (npm mencantumkan lisensi MIT, punya papan ketik untuk HP, hasilnya LaTeX) dan MathJax untuk menggambar rumus menjadi SVG. Satu penggambar dipakai di buku dan papan tulis supaya tampilannya sama. KaTeX yang sudah ikut terpasang bersama Excalidraw hanya menghasilkan HTML, jadi tidak bisa masuk ke papan tulis. Ukuran keduanya dilaporkan sebelum meminta izin mengunduh.

## Poin 9: Halaman buku yang sama di HP dan laptop

- _(Ukurannya diganti folio 716 × 1099 satuan, 37 baris: About #245.)_
- **Satu ukuran halaman** untuk semua perangkat: 480 × 679 satuan, perbandingan kertas A5, 22 baris. Letak dan lebar tulisan disimpan dalam satuan halaman, bukan piksel layar. Yang berubah hanya besar kecilnya, seperti melihat kertas yang sama dari dekat atau jauh.
- **Di HP:** satu halaman selebar layar, digulir ke bawah ke halaman berikutnya. Huruf 18 satuan tampil sekitar 13 px di layar 375 px, masih terbaca tanpa diperbesar. Dua jari untuk memperbesar.
- **Di laptop:** dua halaman berdampingan seperti buku terbuka, dengan daftar halaman di kiri. Jendela sempit menampilkan satu halaman.
- **Menulis:** ketuk di mana saja lalu tulis di situ. Tanpa memilih tempat pun tulisan mengalir dari atas, jadi mencatat cepat tetap mudah.
- **Memindahkan:** tahan kotak tulisan lalu geser. Kotak menempel ke garis buku dan tepi tulisan lain supaya rapi. Pegangan di sisi kanan mengatur lebarnya.
- **Halaman penuh:** tulisan berlanjut ke halaman berikutnya. Kotak yang sudah diletakkan sendiri tidak ikut bergeser.
- Alat tulis ada di bawah layar HP, tepat di atas papan ketik, dan di atas halaman pada laptop. Urungkan selalu terlihat.
- Pas dicetak atau dijadikan PDF ukuran A5.
- Ini mengganti usul sebelumnya, yaitu halaman yang memanjang bila penuh.

## Urutan pengerjaan

| Tahap | Isi                                                                              | Database                  | Unduhan |
| ----- | -------------------------------------------------------------------------------- | ------------------------- | ------- |
| 1     | Cari jadi lembar (1), senyap ikut jadwal (3), ganti nama Penjaga (7)             | Tidak                     | Tidak   |
| 2     | Jadwal dan Buku masuk Produktif, Pengaturan dikelompokkan (2a, 4)                | Tidak                     | Tidak   |
| 3     | Rumus di papan tulis (8)                                                         | Tidak                     | Ya      |
| 4     | Keuangan untuk penghasilan tidak tetap (5)                                       | Tidak                     | Tidak   |
| 5     | Profil (6)                                                                       | 4 kolom dan aturan foto   | Tidak   |
| 6     | Buku sendiri: halaman tetap dan letak bebas (2b, 9), lalu rumus (8), lalu coretan | 2 tabel                   | Ya      |
| 7     | Rapat tim dan alarmnya (2c)                                                      | 2 tabel                   | Tidak   |
| 8     | Hari Ini versi lengkap, memakai hasil tahap 4 sampai 7 (4)                       | Tidak                     | Tidak   |

Rumus di papan tulis didahulukan karena kesulitannya sudah terasa sekarang, dan papan ketiknya dipakai lagi di buku. Setiap tahap diverifikasi dan di-commit sendiri, lalu pemilik mencobanya sebelum tahap berikutnya.

## Risiko

- **Jadwal kehilangan tombolnya sendiri di menu bawah HP.** Ditutup dengan membuka Produktif langsung di Jadwal. Bila terasa lebih jauh saat dicoba, Jadwal bisa dikembalikan ke menu bawah menggantikan Alarm.
- **Lima tab di layar 320 px** harus dicek tidak terpotong, juga dalam bahasa Inggris.
- **Tautan lama** (notifikasi, layar blokir Android, onboarding) memakai `/schedule` dan `/books`. Semuanya harus tetap sampai dan ada tesnya.
- **Editor menambah ukuran aplikasi.** Dimuat hanya saat buku dibuka.
- **Alarm rapat** baru terbukti setelah diuji di HP fisik.
- **Huruf besar di pengaturan HP** ikut membesarkan tulisan di aplikasi Android dan bisa menggeser baris buku. Halaman buku harus mengabaikannya; gantinya memperbesar dengan dua jari. Diuji dengan halaman yang sama di Android, Windows, dan web.
- **Layar 320 px** menampilkan huruf buku sekitar 11 px, jadi di sana memperbesar lebih sering dibutuhkan.
- **Rumus di papan tulis bertema gelap** harus tetap terbaca, karena Excalidraw memperlakukan gambar berbeda dari tulisan.

## Dokumen yang ikut berubah saat dikerjakan

Blueprint 03 (rapat), 05 (tab Produktif), 02 (profil), 06 dan 07 (Buku, halaman tetap, rumus), 08 (alarm rapat), 09 §3 (menu dan nama), 11 (rapat dan buku tim), 12 §2, §3, dan §5 (penghasilan tidak tetap).
