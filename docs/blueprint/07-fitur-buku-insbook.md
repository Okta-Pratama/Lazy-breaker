# 07 — Fitur Buku: Kelanjutan Insbook (`books`)

> Bagian dari [blueprint.md](../../blueprint.md) · Tabel: `books`, `reading_progress`, `book_annotations` (+ `book_catalog` bila diperlukan) · Bucket `book-files`, `book-covers`

## 1. Posisi Insbook dalam Lazy Breaker
Lazy Breaker adalah **kelanjutan dari Insbook** (`insbook.vercel.app`). Insbook menjadi **modul Buku**. Prinsipnya:
1. **Paritas dulu.** Semua yang bisa dilakukan di Insbook harus bisa dilakukan di modul Buku sebelum fitur baru ditambahkan.
2. **Port, bukan tulis ulang**, jika kode Insbook memakai teknologi web yang cocok (JS/TS/React/HTML). Jika tidak cocok (mis. PHP/Laravel server-rendered), logika dan desainnya dijadikan acuan lalu modul ditulis ulang dalam React.
3. **Insbook lama tetap online** sampai modul Buku setara. Setelah itu `insbook.vercel.app` diarahkan (redirect) ke `/books` di web Lazy Breaker.

## 2. Audit Insbook (Fase 0), dilakukan Claude Code
Source ada di `legacy/insbook/`. Hasil audit ditulis di `AllInThis/Condition.md` bagian **"Audit Insbook"** dan di `AllInThis/About.md` (sejarah):

| Yang dicatat | Pertanyaan |
|---|---|
| Teknologi | Framework, bahasa, build tool, dependensi penting, versi |
| Fitur | Daftar fitur yang terlihat pengguna (perpustakaan, reader, pencarian, kategori, bookmark, dll.) |
| Sumber buku | Upload pengguna? Katalog statis? API eksternal? Format (EPUB/PDF/teks/HTML)? |
| Penyimpanan data | localStorage, IndexedDB, file JSON, Supabase/Firebase/DB lain? Ada akun pengguna? |
| UI/UX | Tema, warna, tipografi, komponen yang layak dipertahankan |
| Kualitas | Bagian yang rapuh, bug yang diketahui, hal yang tidak perlu dibawa |
| Keputusan | **Port** (bagian mana) vs **tulis ulang** (bagian mana), dengan alasan |

Claude Code **berhenti dan melapor** setelah audit, lalu menunggu persetujuan sebelum memindahkan kode.

## 3. Fitur Target Modul Buku
### 3.1 Perpustakaan
- "Sedang dibaca" paling atas dengan tombol **Lanjutkan membaca**, lalu daftar bersampul kecil: judul, penulis, progres %. Kotak cari dan pilihan rak (Sedang dibaca, Selesai, Semua) muncul mulai tujuh buku (About #209).
- **Pustaka = katalog** (About #66): semua buku di katalog admin **langsung tampil** di pustaka setiap pengguna; pembaca tidak menambah atau menghapus buku. Admin mengunggah EPUB/PDF (maks **50 MB**, About #63) lewat tombol **"Kelola katalog"** (hanya terlihat oleh admin); unggah, ubah, dan hapus katalog meminta **password akun admin** sekali per 15 menit (About #64). Unggah pribadi dan tautan ditiadakan (About #62).
- Metadata EPUB (judul, penulis, sampul) diekstrak otomatis saat upload.
- Cari dan urutkan (terakhir dibaca, judul, progres).

### 3.2 Reader
- **EPUB:** `foliate-js` atau `epub.js`. **Jika Insbook sudah memakai salah satunya, pertahankan.** Lokasi disimpan sebagai **CFI**.
- **PDF:** `pdfjs-dist`. Lokasi = nomor halaman.
- **Pengaturan baca:** ukuran font, jenis font, spasi baris, margin, tema (terang/sepia/gelap), mode halaman atau gulir. Temanya mengikuti tema aplikasi sampai pembaca memilih sendiri (About #209).
- Daftar isi, pencarian dalam buku, **penanda** halaman, **sorotan** (warna), **catatan** pada sorotan.
- **Kunci layar baca** (dulu Mode Fokus Baca): layar penuh, sembunyikan UI. Di Android, Guard mengunci aplikasi terbatas selama mode ini (lewat sesi produktif yang berjalan).

### 3.3 Progres & Sinkronisasi
- `reading_progress` diperbarui (debounce 5 detik) setiap ganti halaman/posisi. Sinkron lintas perangkat, dengan tawaran "Lanjutkan dari halaman 120 (dibaca di Windows)".
- `finished_at` diisi saat progres ≥ 98% dan pengguna menekan "Tandai selesai" (atau otomatis di halaman terakhir).

### 3.4 Offline
- File buku di-cache: Android/Windows di filesystem aplikasi (Capacitor Filesystem / Tauri fs), web di Cache Storage/IndexedDB. Ada indikator "Tersedia offline" dan tombol hapus cache.
- File disimpan **utuh**, tidak per halaman: lewat tombol **"Unduh ke perangkat"** di detail buku, atau otomatis saat buku dibuka online. Jadi buku tidak pernah terbuka setengah saat offline (About #66). "Hapus" di perangkat pembaca hanya menghapus file offline, bukan bukunya.

## 4. Sesi Membaca Otomatis (integrasi Produktif)
- Membuka reader memulai sesi `source = 'reader'`, `activity_type = membaca`, `book_id = …`. Jika ada sesi lain berjalan, tawarkan untuk menggantinya.
- **Jeda otomatis** jika tidak ada pergantian halaman/gulir selama `readerIdlePauseMinutes` (default 3 menit). Lanjut otomatis saat ada aktivitas.
- Keluar dari reader atau aplikasi ke latar belakang lebih dari 1 menit akan mengakhiri sesi.
- Sesi di bawah 1 menit tidak disimpan.
- **Target membaca** (mis. 30 menit/hari) memakai `goals` dengan jenis Membaca.

## 5. Statistik Membaca
Menit membaca per hari/minggu, buku selesai per bulan, rata-rata halaman per sesi, streak membaca. Ditampilkan di modul Buku dan di statistik Produktif.

## 6. Hak Cipta
Modul Buku hanya menampilkan buku dari katalog yang diunggah admin: buku milik admin sendiri, domain publik, atau yang boleh dibagikan. Lazy Breaker **tidak** mendistribusikan buku berhak cipta. File katalog berada di bucket **privat** (`book-files/catalog/{id}.{pdf|epub}`), hanya bisa dibaca pengguna yang login.

## 7. Definition of Done (Fase 2)
- [x] Laporan audit Insbook disetujui pemilik _(Fase 0A)_
- [x] Paritas fitur Insbook (checklist dari audit, semua tercentang) _(Condition §8.8; beberapa item masih perlu dicoba manual di HP/Windows)_
- [x] Upload EPUB/PDF + metadata + sampul ke Storage _(oleh admin ke katalog, About #62/#64; diuji E2E)_
- [x] Reader EPUB & PDF dengan pengaturan baca, daftar isi, cari, bookmark, highlight, catatan
- [x] Progres sinkron lintas perangkat + cache offline _(uji integrasi + E2E sampai server)_
- [x] Sesi Membaca otomatis tercatat dengan aturan jeda _(unit test reducer + uji browser)_
- [x] ~~Data Insbook lama (jika ada) berhasil dimigrasi lewat skrip impor~~ _(tidak diimpor, keputusan pemilik About #61)_

## 8. Buku Sendiri (revisi 2026-12-25, About #172, #182, #183)
Selain bacaan dari admin, pengguna menulis bukunya sendiri di tab Buku.
- **Jenis:** Catatan kuliah, PRD, Catatan rapat, Kosong. Di layar PRD ditulis "Rencana produk (PRD)", dan tiap pilihan disertai contoh isinya. PRD mengisi kerangka di halaman pertama; Catatan rapat di setiap halaman baru.
- **Halaman tetap 716 × 1099 satuan** (folio bergaris, 37 baris; About #245, dulu A5): letak dan patahan baris sama di semua perangkat, yang berbeda hanya pembesarannya. HP satu halaman selebar layar dan membesar saat menulis; laptop satu halaman besar yang digulir; layar lebar dua halaman berdampingan.
- **Isi halaman = kotak:** tulisan utama, kotak tulisan yang ditaruh bebas, gambar, papan tulis sisipan, dan goresan pena. Tulisan yang tidak muat pindah ke halaman berikutnya.
- **Tidak hilang saat ditutup:** halaman yang belum sempat tersimpan dicatat darurat di perangkat lalu dipulihkan saat bukunya dibuka lagi (About #204).
- **Ruang:** Ruang Pribadi atau ruang tim. Penyunting ke atas menulis, Pembaca membaca. Digabung per kotak; kotak yang sama diubah bersamaan menjadi salinan. Tidak ada kursor bersama secara langsung.
- **Terhubung ke:** jadwal dan rapat ("Buka catatan"), Cari (isi halaman), Hari Ini (Lanjutkan), dan profil.
- **Privasi:** isi buku tidak dikirim ke AI Coach. Teman satu tim hanya melihat jumlah buku, itu pun bila diizinkan.
