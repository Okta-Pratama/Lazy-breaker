# Revisi Lima Poin: Cari, Produktif, Senyap, Hari Ini, Keuangan · Rencana

> **Status: menunggu persetujuan pemilik.** Belum ada kode atau tabel yang diubah.
> Gambar contoh: `docs/gaya-desain/revisi-hp-1.png`, `revisi-hp-2.png`, `revisi-keuangan.png`, `revisi-pc.png`.
> Sumber: dua pesan pemilik 2026-12-25 (empat revisi, lalu penghasilan yang tidak tetap).

## Permintaan pemilik

1. Cari tidak punya halaman sendiri. Taruh di Hari Ini atau di sidebar.
2. Buku dan Jadwal masuk ke Produktif. Pengguna bisa membuat buku sendiri (pekerjaan, PRD, pribadi, mata kuliah). Jadwal bisa untuk rapat tim dan bisa membunyikan alarm.
3. Kategori yang disenyapkan hanya muncul bila jadwalnya memang ada.
4. Hari Ini dan Pengaturan diperbarui mengikuti fitur yang sudah berubah.
5. Keuangan harus cocok untuk orang yang penghasilannya tidak tetap.

## Hasil akhir: menu dari 9 menjadi 6

Hari Ini · Produktif · Keuangan · Penjaga · Perkembangan · Pengaturan.
Di HP: Hari Ini · Produktif · Keuangan · Penjaga · Lainnya (Perkembangan dan Pengaturan).

## Poin 1: Cari

- **PC:** ikon Cari tetap di atas sidebar, tetapi membuka lembar di atas halaman yang sedang dibuka. Pintasan `Ctrl/⌘ K`.
- **HP:** ikon Cari di kanan atas Hari Ini.
- Menu dan halaman `/search` dihapus. Alamat lamanya dialihkan ke Hari Ini dengan lembar Cari terbuka.
- `features/search/lib/search.ts` dipakai apa adanya, lalu ditambah buku sendiri (judul dan isi halaman) dan rapat tim setelah fiturnya ada.

## Poin 2a: Produktif bertab Jadwal · Fokus · Tugas · Buku · Tim

- Produktif terbuka di **Jadwal**, karena itu yang paling sering dilihat. Di Hari Ini ada tautan "Lihat jadwal".
- Tab Jadwal mengikuti ruang aktif. Ruang Pribadi menampilkan semua jadwal milikku, termasuk rapat dari semua tim. Ruang tim menampilkan rapat dan tenggat tugas tim itu.
- **Buku** berisi tiga bagian dalam satu halaman: Buku saya, Papan tulis, Bacaan (katalog admin). Tab Papan tulis yang disetujui di About #166 pindah ke sini supaya tabnya tidak menjadi enam.
- Catatan, sorotan, dan penanda dari bacaan tetap ada, dibuka dari bagian Bacaan.
- `/schedule`, `/books`, dan `/focus?view=whiteboards` dialihkan. Alamat anak seperti `/schedule/new` dan `/books/:id/read` tidak berubah.

## Poin 2b: Buku sendiri

- **Jenis:** Catatan kuliah, PRD, Catatan rapat, Kosong. Papan tulis dibuat dari tombol yang sama.
- **Isi:** bab dan halaman; judul, tebal, daftar, daftar centang, tabel, kode, rumus, gambar, dan sisipan papan tulis. Halaman memanjang bila penuh.
- **Terhubung ke jadwal:** buku "Basis Data" ditautkan ke jadwal "Kuliah Basis Data". Saat kuliahnya berlangsung, Hari Ini menampilkan "Buka catatan" dan halaman barunya langsung bertanggal hari itu.
- **Tim:** buku di ruang tim memakai peran yang sudah ada. Penyunting ke atas boleh menulis, Pembaca hanya membaca.
- **Tanpa internet:** tersimpan di perangkat dulu, sama seperti fitur lain. Bila dua orang mengubah halaman yang sama bersamaan, tulisan kedua disimpan sebagai salinan, tidak menimpa. Menulis bersama secara langsung ala Google Docs tidak termasuk tahap ini.

**Database (migration baru):**

| Tabel            | Kolom penting                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------------- |
| `notebooks`      | `user_id`, `space_id`, `title`, `template`, `cover`, `linked_event_id` (hanya milik sendiri), `linked_meeting_id` |
| `notebook_pages` | `notebook_id`, `space_id`, `chapter`, `title`, `position`, `content jsonb`, `plain_text` (untuk Cari), `version`  |

RLS memakai `space_role()` seperti `whiteboards`. Gambar masuk bucket baru dengan batas ukuran.

**Butuh unduhan:** pustaka editor (usul: Tiptap) dan penampil rumus (usul: KaTeX). Lisensi dan ukurannya dicek dan dilaporkan dulu, lalu diunduh setelah pemilik mengizinkan.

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
| Akun     | Profil; Data dan sinkron                                                        |
| Fitur    | Produktif (jadwal, sholat, fokus, buku); Keuangan; Penjaga; Perkembangan (target, AI Coach) |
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

## Urutan pengerjaan

| Tahap | Isi                                                                  | Database   | Unduhan |
| ----- | -------------------------------------------------------------------- | ---------- | ------- |
| 1     | Cari jadi lembar (poin 1) dan senyap ikut jadwal (poin 3)            | Tidak      | Tidak   |
| 2     | Jadwal dan Buku masuk Produktif, Pengaturan dikelompokkan (2a, 4)    | Tidak      | Tidak   |
| 3     | Keuangan untuk penghasilan tidak tetap (poin 5)                      | Tidak      | Tidak   |
| 4     | Buku sendiri (2b)                                                    | 2 tabel    | Ya      |
| 5     | Rapat tim dan alarmnya (2c)                                          | 2 tabel    | Tidak   |
| 6     | Hari Ini versi lengkap, memakai hasil tahap 3 sampai 5 (poin 4)      | Tidak      | Tidak   |

Setiap tahap diverifikasi dan di-commit sendiri, lalu pemilik mencobanya sebelum tahap berikutnya.

## Risiko

- **Jadwal kehilangan tombolnya sendiri di menu bawah HP.** Ditutup dengan membuka Produktif langsung di Jadwal. Bila terasa lebih jauh saat dicoba, Jadwal bisa dikembalikan ke menu bawah menggantikan Penjaga.
- **Lima tab di layar 320 px** harus dicek tidak terpotong, juga dalam bahasa Inggris.
- **Tautan lama** (notifikasi, layar blokir Android, onboarding) memakai `/schedule` dan `/books`. Semuanya harus tetap sampai dan ada tesnya.
- **Editor menambah ukuran aplikasi.** Dimuat hanya saat buku dibuka.
- **Alarm rapat** baru terbukti setelah diuji di HP fisik.

## Dokumen yang ikut berubah saat dikerjakan

Blueprint 03 (rapat), 05 (tab Produktif), 06 dan 07 (Buku), 08 (alarm rapat), 09 §3 (menu), 11 (rapat dan buku tim), 12 §2, §3, dan §5 (penghasilan tidak tetap).
