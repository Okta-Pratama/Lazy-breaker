# 06 — Fitur Workspace (`workspace`)

> Bagian dari [blueprint.md](../../blueprint.md) · Tabel: `whiteboards`, `whiteboard_files` · RPC `save_whiteboard` · Bucket `whiteboard-files`
> **Blueprint 1.1:** whiteboard berada di dalam **ruang** (`space_id`). Whiteboard di ruang tim memakai kunci sunting (satu penyunting), lihat [11-fitur-tim.md](11-fitur-tim.md) §4.

## 1. Tujuan
Kanvas bebas ala **Excalidraw** untuk belajar, mencatat, dan berdiskusi: teks bebas, kotak, panah, garis, gambar tangan, gambar/foto, dan **tabel**.

## 2. Teknologi
- **Letak (About #172):** daftar papan tulis ada di tab Buku di Produktif, di atas daftar bacaan; editornya layar penuh.
- Komponen React **`@excalidraw/excalidraw`**, dibungkus `features/workspace/WhiteboardEditor.tsx`.
- **Rute di-lazy-load** karena bundelnya besar, supaya start aplikasi tidak melambat.
- **Aset & font di-host sendiri:** salin aset Excalidraw ke `apps/app/public/excalidraw-assets/` lalu set `window.EXCALIDRAW_ASSET_PATH`. Tanpa ini, font diambil dari CDN dan **gagal saat offline** (Android/Windows).
- Tema Excalidraw mengikuti tema aplikasi (terang/gelap). Bahasa UI Excalidraw: `id-ID` jika tersedia, selain itu `en`.

## 3. Daftar Whiteboard
- Satu rak kayu dengan buku sendiri (About #247, #273): papan tulis lebar dengan gambarnya sendiri dan namanya, buku tegak dengan punggung dan judul langsung di sampulnya. Papan bisa disematkan (pin); keduanya bisa dicari dan diurutkan begitu isinya tujuh atau lebih.
- **Tambah → Papan tulis** dari: Kosong · Rangkuman materi (Cornell) · Peta pikiran · Rencana mingguan · Kumpulkan ide · Alur tugas. Pilihannya menampilkan gambar isi template, dan setiap kotak di dalamnya berisi petunjuk (About #184).
- Template = fungsi di `packages/core/src/workspace/templates.ts` yang menghasilkan elemen awal (`convertToExcalidrawElements`).

## 4. Tool Tambahan: **Tabel**
Excalidraw **tidak punya elemen tabel bawaan**, padahal fitur ini diminta. Solusinya:
- Tombol "Tabel" di toolbar kustom → dialog: jumlah baris, kolom, lebar/tinggi sel, baris judul (ya/tidak).
- Generator membuat **persegi panjang per sel + teks terikat (bound text)**, lalu dikelompokkan (`groupIds`) agar bisa dipindah sebagai satu kesatuan. Baris judul diberi latar.
- **Batasan yang perlu dijelaskan di UI:** setelah dimasukkan, menambah baris atau kolom = buat ulang tabel (tombol "Ubah ukuran tabel" di header editor, muncul saat grup yang dikenali lewat `customData.lbTable` dipilih; menu konteks Excalidraw tidak bisa ditambah item, About #81). Isi sel tetap bisa diedit langsung.
- Simpan metadata di `customData` elemen: `{ lbTable: { id, rows, cols, row, col } }`.

### 4.1 Tool **Rumus** (About #174)
- Tombol "Rumus" (Σ) di sebelah Tabel → lembar berisi kolom ketik (MathLive) dan papan ketik sendiri: Dasar, Simbol, Kalkulus, Huruf. Di laptop `akar`, `^2`, dan `/` langsung berubah bentuk. Papan ketik bawaan MathLive tidak dipakai karena menutupi layar HP.
- Rumus digambar MathJax menjadi SVG dan disimpan sebagai elemen gambar; tulisan aslinya di `customData.lbFormula: { latex, width, height }`. Berkasnya diunggah seperti gambar biasa.
- Ubah lewat tombol "Ubah rumus", Enter, atau ketuk dua kali. Perbesaran dan letaknya dipertahankan.
- Rumus baru turun ke bawah isi yang sudah ada, dan diperkecil (paling kecil setengah) bila lebih lebar dari layar.
- Aplikasi hanya menampilkan rumus, tidak menghitung. Warnanya mengikuti tema, belum bisa dipilih.

### 4.2 Bingkai sebagai gambar kartu (About #176)
- Bingkai (alat bawaan Excalidraw) atau seluruh papan bisa dipasang di kartu tugas lewat **Gambar rancangan** di detail kartu. Satu kartu satu gambar; satu bingkai boleh dipakai banyak kartu.
- Gambarnya PNG terang dan gelap, sisi terpanjang 1200 px, di `whiteboard-files/{pengunggah}/{board}/frame-{acak}.png`, dicatat di `whiteboard_frames`. Hanya bingkai yang dipakai kartu yang punya baris.
- Digambar ulang setelah papan tersimpan di server, hanya bila isi bingkainya berubah (`content_hash`), lalu langsung dikirim. Yang gagal terkirim dicoba lagi saat papan tugas dibuka.
- Bingkai dihapus dari papan → `removed_at` diisi: sampulnya hilang, kartunya tetap, detail kartu menulis sebabnya. Bila bingkainya kembali, sampulnya juga.
- `/workspace/{id}?frame={element_id}` membuka papan tepat di bingkai itu.
- Sampul dimuat saat kartunya hampir terlihat, dan disimpan di perangkat (`whiteboard_frame_cache`) untuk offline.

### 4.3 Panel **Rancang** (About #177)
- Tombol "Rancang" membuka panel di kanan (layar ≥ 1024 px) atau lembar dari bawah. Di HP, Rancang, Tabel, dan Rumus digabung di tombol **Sisipkan** (+).
- Bingkai siap pakai: HP 390 × 844 dan laptop 1366 × 768. Bingkai baru berjajar di kanan yang sudah ada dan diberi nama yang belum dipakai ("HP 2").
- Komponen: tombol, isian, kartu, daftar, gambar, menu atas. Isinya bentuk Excalidraw biasa yang dikelompokkan, bergaris lurus dengan huruf Nunito, jadi teks dan warnanya bisa diubah.
- Diketuk: masuk ke bingkai yang dipilih (atau yang ada di tengah layar), di bawah isi yang sudah ada. Ditarik dengan mouse: ditaruh di tempat dilepas.
- Bentuk dan letaknya dihitung di `packages/core/src/workspace/design.ts`.

### 4.4 Panel **Lapisan** (About #186)
- Tombol "Lapisan" membuka panel di kiri (layar ≥ 1024 px), atau lembar yang menutup separuh bawah kanvas di layar lebih kecil (di HP lewat **+**). Di bawah 1280 px, Lapisan dan Rancang bergantian.
- Daftarnya bertingkat: bingkai → kelompok → elemen, yang paling depan di atas. Teks di dalam bentuk ikut bentuknya. Tabel dan rumus dikenali.
- Memilih di daftar = terpilih di kanvas, dan sebaliknya. Yang terkunci atau tersembunyi hanya ditandai di daftar.
- Urutan diubah dengan menarik pegangan atau tombol panah (laptop), atau lewat titik tiga (HP). Isi kelompok tetap di kelompoknya, dan bingkai tidak masuk ke bingkai lain. Yang pindah bingkai digeser supaya tetap terlihat.
- Nama elemen di `customData.lbName`, nama kelompok di `customData.lbGroupNames`, nama bingkai di `name` bawaan Excalidraw.
- Sembunyi = opasitas 0 dan terkunci; nilai asli di `customData.lbHidden: { by, opacity, locked }`. Bingkai yang disembunyikan tetap tergambar di sampul kartu.
- Logikanya di `packages/core/src/workspace/layers.ts`.

### 4.5 Panel **Gaya** (About #190)
- Panel Rancang di kanan punya dua tab: **Gaya** dan **Komponen**. Di laptop (≥ 1024 px) terbuka sejak awal. Di layar lebih kecil, Gaya jadi lembar yang menutup separuh bawah kanvas dengan tab Ukuran, Warna, serta Garis dan teks; dibuka lewat tombol palet Excalidraw atau **+ › Gaya**.
- Kotak gaya bawaan Excalidraw disembunyikan. Semua setelannya ada di panel ini; yang jarang dipakai di "Pengaturan lain".
- Posisi dihitung dari pojok kiri atas bingkainya; benda di luar bingkai memakai koordinat papan. Angka diterapkan saat Enter atau pindah isian; panah atas dan bawah mengubah 1, dengan Shift 10.
- Satu kelompok = satu benda. Isi, garis, dan sudut mengenai kotak terbesarnya; warna teks mengenai semua teksnya; tembus pandang mengenai semuanya. Nilai yang berbeda ditulis "Campuran".
- Mengubah ukuran tidak mengubah ukuran huruf. Teks di dalam bentuk dihitung ulang barisnya, dan wadahnya meninggi bila tidak muat. Gambar menjaga perbandingannya. Panah yang menempel ikut ujungnya.
- Satu benda diratakan ke bingkainya, beberapa benda satu sama lain. Jarak bisa disamakan mulai dari tiga benda.
- Tanpa pilihan, panel mengatur gaya untuk benda yang digambar berikutnya.
- **Warna proyek:** paling banyak 24 warna per papan di `appState.lbColors`, dipakai untuk baris warna yang terakhir disentuh. Saat dua perangkat bertemu, yang berubah menang atas yang tidak.
- Logikanya di `packages/core/src/workspace/inspect.ts`; mengukur huruf di `lib/measure-text.ts` karena butuh kanvas.

### 4.6 Gradasi, bayangan, sudut per pojok, dan latar bingkai (About #191)
- Baris **Isi** punya tombol gradasi: warna akhir dan arahnya (0° ke atas, 90° ke kanan, seperti CSS). **Bayangan** punya Turun, Kabur, Geser, Pekat, dan warna. Tombol di isian Sudut membuka keempat pojok; sudut boleh melebihi batas seperempat sisi milik Excalidraw, jadi tombol bisa berbentuk pil.
- Bingkai bisa diberi warna atau gradasi, tetapi tidak bayangan (isi bingkai dipotong di tepinya).
- **Cara menyimpannya:** setelan di `customData.lbFx` benda aslinya. Gambarnya elemen `fx-<id benda>` (terkunci, `customData.lbFxOf`), berkasnya `fx-<sidik isi>`. Warna yang digambar pendampingnya ditulis `#rrggbb01` di benda aslinya: tidak terlihat, tetapi dalamnya tetap bisa dipegang.
- Pendamping bukan isi papan: tidak muncul di Lapisan, tidak ikut dihitung saat menaruh benda, tidak diunggah (`filesToUpload`), dibuat lagi saat memuat (`effectFiles`), dan mengikuti bendanya saat dua perangkat digabung.
- Selama benda ditarik, gambarnya direntangkan dulu dan digambar ulang saat dilepas. Gambar baru dimuat sebelum dipasang supaya papan tidak berkedip (`lib/effect-loader.ts`).
- Di tema gelap Excalidraw membalik warna, jadi bayangan hitam terlihat sebagai pendar terang. Hasil ekspor memakai warna aslinya.
- Logikanya di `packages/core/src/workspace/effects.ts`.

### 4.7 Ikon, komponen tambahan, dan Komponen saya (About #192)
- **Bingkai:** HP, Tablet (820×1180), Laptop, dan Ukuran bebas. Yang terakhir membuka tab Gaya supaya lebar dan tingginya langsung bisa diisi.
- **Komponen:** Tombol, Isian, Kartu, Daftar, Gambar, Menu atas, Menu bawah, Tab, Dialog, Sakelar, Centang, Foto profil. Menu bawah menempel di tepi bawah bingkai, Dialog di tengahnya.
- **Ikon:** 30 ikon berupa garis biasa (bukan gambar), jadi warna dan tebalnya diatur di Gaya.
- **Komponen saya:** pilih benda, lalu **Simpan pilihan**. Bisa disisipkan di semua papan, diganti nama, dan dihapus (bisa diurungkan). Yang semula menempel di atas, di bawah, atau di tengah bingkai kembali ke tempat itu.
- Disimpan di tabel `design_components` (pribadi, ikut sinkron, bisa dipakai tanpa internet). Gambar ikut disimpan di dalamnya, paling besar 480 KB per komponen; lebih dari itu ditolak dengan pesan.
- Yang disisipkan adalah salinan: mengubah yang tersimpan tidak mengubah papan lama.
- **Papan** (tab Gaya saat tidak ada yang dipilih): sakelar **Kisi** dan **Garis bantu**. Keduanya menarik benda ke tempat yang berbeda, jadi hanya satu yang menyala. Kisi disimpan bersama papannya; Garis bantu mengikuti perangkat dan menyala sejak awal.

### 4.8 Susun otomatis (About #193)
- Sakelar **Susun otomatis** di Gaya, untuk satu bingkai, satu kelompok, atau beberapa benda yang dipilih (dijadikan satu kelompok). Setelan awalnya ditebak dari letak sekarang, jadi menyalakannya hampir tidak menggeser apa pun.
- Setelan: arah (ke samping atau ke bawah), perataan isi, **Jarak** antarbenda, dan **Tepi** (hanya bila ada bingkai atau kotak di belakang isinya). Kotak di belakang ikut membesar dan mengecil; ukuran bingkai tetap.
- Isi yang berubah ukuran, dihapus, atau ditambah membuat yang lain menyesuaikan. Menarik benda melewati tengah tetangganya mengubah urutannya. Posisi X, Y, dan Ratakan disembunyikan untuk benda di dalamnya.
- Tidak ikut berbaris: yang dikunci atau disembunyikan, panah yang menempel ke benda lain, dan benda yang menutupi seluruh bingkai. Yang menumpang di atas sebuah kotak (mis. tulisan di dalam isian) ikut kotaknya.
- Satu tingkat per susunan. Menu atas, Menu bawah, dan Dialog berisi baris di dalam baris, jadi paling baik disusun sebagai satu benda utuh di dalam bingkai. Tabel, rumus, dan ikon tidak bisa disusun.
- Disimpan di `customData`: `lbLayouts[<id kelompok>]` di setiap anggota, `lbLayout` di bingkai, dan `lbOn` di benda yang menumpang.

### 4.9 Prototipe (About #194)
- Tab **Prototipe** di panel kanan (di HP: tombol tambah, lalu **Prototipe**). Satu benda, satu kelompok, atau satu bingkai utuh diberi **Saat diketuk**: Tidak ada, Buka halaman, atau Kembali ke sebelumnya. Hanya yang berada di dalam bingkai yang bisa disambungkan, dan tidak ke bingkainya sendiri.
- Selama tab ini terbuka, sambungan digambar sebagai panah biru di atas kanvas, dan **titik biru** di sisi kanan pilihan bisa ditarik ke bingkai tujuan. Panahnya bukan elemen papan, jadi tidak ikut diekspor.
- **Gerakan**: Langsung, Memudar, atau geser ke empat arah. Kembali memakai gerakan kebalikannya. Pengaturan "kurangi gerakan" di perangkat dihormati.
- **Halaman pertama** bisa dipilih; tanpa pilihan, bingkai paling kiri.
- **Coba prototipe** membuka halaman setinggi layar. Ketukan di luar benda yang tersambung menyorot sebentar apa saja yang bisa diketuk. Tombol **Coba** juga ada di atas papan bila ada sambungan, termasuk untuk anggota tim yang hanya bisa melihat.
- Halaman tujuan yang dihapus: sambungannya tidak berlaku lagi dan panel menyebutnya. Komponen saya yang disisipkan di papan lain melepas sambungan ke halaman yang tidak ada di sana.
- Disimpan di `customData`: `lbLinks[<id kelompok> atau self]` = `{to, move}` di benda asalnya, dan `lbStart` di bingkai pertama.

### 4.10 Komponen induk (About #195)
- Tab **Gaya**, sakelar **Komponen induk**. Berlaku untuk satu kelompok (selain tabel) atau satu kotak, elips, belah ketupat, gambar, atau rumus. Bingkai, garis, dan teks sendirian tidak bisa.
- Salinannya dibuat dengan **Tambah salinan**, Ctrl+D, atau salin dan tempel. Menyalin sebuah salinan juga menghasilkan salinan dari induk yang sama.
- Yang diubah di induk (ukuran, warna, teks, efek, susunan, urutan tumpukan, bagian yang ditambah atau dihapus) ikut berubah di semua salinan. Letak salinan tidak ikut bergeser.
- **Yang dibuat berbeda di satu salinan tidak ditimpa**, per sifat: tulisan boleh lain sementara warnanya tetap mengikuti. **Samakan dengan induk** membuang semua perbedaannya kecuali nama lapisan dan sambungan prototipe; tombolnya hanya muncul bila memang ada bedanya.
- **Lihat induk** memilih induknya di kanvas. **Lepas** membuat satu salinan berdiri sendiri. Mematikan sakelar di induk melepas semua salinannya.
- Komponen boleh berada di dalam komponen lain.
- Induk yang dihapus: salinannya tetap ada dan bisa diubah sendiri. Kalau penghapusannya diurungkan, salinannya mengikuti lagi.
- Panel Lapisan memberi lambang berbeda untuk induk dan salinannya.
- Induk dan salinannya harus di papan yang sama. Komponen saya (§4.7) berdiri sendiri: yang disisipkan tidak mengikuti papan asalnya.
- Disimpan di `customData.lbCopies[<id komponen>]` setiap elemen, tanpa tabel baru. Perubahannya selalu dihitung dari papan sebelum dan sesudahnya, jadi hanya perangkat yang mengubah induk yang menulis salinannya, dan penggabungan dua perangkat (§5) tetap per elemen.

### 4.11 Pena dan gabung bentuk (About #196)
- Tombol **Pena** di bilah atas (di HP: menu Sisipkan). Selama dipakai, bilah alat Excalidraw diganti bilah kecil berisi petunjuk, hapus titik terakhir, Batal, dan Selesai.
- **Menggambar:** ketuk = titik sudut, tarik = titik lengkung. Mengetuk titik pertama menutup bentuknya. Enter, Esc, atau Selesai mengakhiri garis yang tetap terbuka; Shift meluruskan ke kelipatan 45 derajat. Bentuk yang dimulai di dalam bingkai menjadi isinya.
- **Ubah titik:** ketuk dua kali garis bentuk pena, atau tombol **Ubah titik** di Gaya. Titik dan pegangannya ditarik (Alt = satu pegangan saja), ketukan di garis menambah titik, ketukan ganda atau tombol di bilah mengganti sudut dan lengkung. Panah di papan ketik menggeser titik. Setiap perubahan langsung masuk papan, jadi Urungkan bekerja seperti biasa.
- Kotak, elips, belah ketupat, dan garis tertutup juga bisa diubah titiknya; sesudah itu menjadi bentuk pena. Tulisan di dalamnya dilepas tetapi tetap satu kelompok, dan panah yang menempel dilepas.
- **Gabung bentuk** muncul di Gaya bila yang dipilih minimal dua bentuk tertutup: **Satukan**, **Potong** (yang paling bawah dikurangi yang lain), **Irisan**, **Kecualikan**. Hasilnya satu bentuk dengan gaya bentuk yang paling bawah. Bila tidak ada bagian yang tersisa, papan tidak diubah dan muncul pemberitahuan.
- Bentuk pena punya warna, garis, gradasi, dan bayangan, tetapi tidak punya gaya coretan tangan. Bisa jadi komponen induk (§4.10).
- Di HP, kanvas belum bisa dicubit selama Pena dipakai; perbesar dulu sebelum mulai. Saat Ubah titik, menarik bagian kosong menggeser kanvas.
- Bentuk tanpa isi dipilih dari garisnya, sama seperti bentuk lain di Excalidraw.
- Disimpan sebagai elemen `freedraw` biasa dengan `customData.lbPath` (titik dan pegangannya); gambarnya memakai jalur efek (§4.6). Di Excalidraw lain bendanya tetap ada, tetapi garisnya nyaris tidak terlihat.

## 5. Penyimpanan & Sinkronisasi
- **Autosave lokal:** debounce 1,5 detik, paling lambat 5 detik bila menggambar tanpa jeda (About #187) → Dexie (`whiteboard_drafts`: scene + `baseVersion`, About #79). `baseVersion` = versi yang tampil di kanvas, bukan versi baris yang bisa sudah maju karena sync.
- **Halaman dimuat ulang atau ditutup** sebelum jeda itu habis: isinya dicatat seketika di `localStorage` (hanya gambar yang belum tersimpan yang ikut), dan menjadi draf saat papan atau daftarnya dibuka lagi. Catatannya dihapus begitu drafnya tersimpan dan saat keluar dari akun (About #197).
- **Papan yang sama di dua tab atau dua perangkat:** draf dari tempat lain digabung per elemen, tidak ditimpa, dan hasilnya tampil di kanvas yang masih terbuka tanpa menghapus riwayat Urungkan (About #197).
- **Simpan ke server:** setiap 10 detik bila ada perubahan, saat meninggalkan editor, dan saat aplikasi ke latar belakang → unggah file `.blb` ke `whiteboard-files/{user}/{board}/scene-v{n}-{acak}.blb` lalu RPC `save_whiteboard_file(id, title, scenePath, baseVersion)` (About #79). Papan yang benar-benar baru mengirim barisnya dulu, baru berkasnya. Konflik versi digabung per elemen dulu; salinan konflik hanya bila elemen yang sama berubah di dua tempat.
- **Konflik** (`WHITEBOARD_VERSION_CONFLICT`): jangan menimpa. Simpan versi lokal sebagai whiteboard **baru** "Judul (salinan konflik, 7 Des 14:20)", muat versi server di editor, lalu tampilkan toast yang menjelaskan apa yang terjadi.
- **Isi `scene`:** hanya `elements` (tanpa elemen `isDeleted`) dan sebagian `appState` (`viewBackgroundColor`, `gridSize`, `gridStep`, `gridModeEnabled`, `lbColors`). `theme` **tidak** disimpan karena tema editor mengikuti tema aplikasi di tiap perangkat (About #80). Jangan simpan seluruh `appState`.
- **File/gambar:** Excalidraw menyimpan gambar sebagai dataURL di `files`. Saat menyimpan (sebelum `.blb`): unggah ke bucket `whiteboard-files/{user_id}/{whiteboard_id}/img-{fileId}.{ext}`, catat di `whiteboard_files` (id deterministik), dan **hapus dataURL dari payload server**. Saat memuat: cache Dexie `whiteboard_file_cache` dulu, bila tidak ada unduh dari Storage lalu simpan ke cache. Batas 10 MB per gambar. Kompres tidak dibuat sendiri: Excalidraw 0.18 sudah memperkecil gambar sisipan ke 1440 px dan menolak > 4 MB (About #88).
- **Thumbnail:** `exportToBlob` ukuran kecil (maks 480 px) setiap kali menyimpan ke server, diunggah ke `whiteboard-files/{user_id}/{whiteboard_id}/thumb-v{n}-{acak}.png` (nama berversi agar cache signed URL tidak basi; yang lama dihapus, About #88).

## 6. Ekspor & Impor
- Ekspor PNG, SVG, `.blb`, dan `.excalidraw` (JSON) lewat `FileExportPort`. Di Android lewat share sheet, di Windows lewat dialog simpan (`save_file_as`), di web lewat unduhan (About #88).
- Impor `.blb` dan `.excalidraw` (maks 50 MB) sebagai whiteboard baru.
- Opsional: tempel teks Mermaid → diagram (`@excalidraw/mermaid-to-excalidraw`).

## 7. Pengalaman di Tiap Platform
- **Windows/Web:** layar penuh, pintasan keyboard Excalidraw aktif.
- **Android:** rute tanpa bottom nav (layar penuh), dukungan stylus, tombol kembali sistem menyimpan lalu keluar. Peringatan lembut bila layar < 360 dp.
- Semua platform bisa offline.

## 8. Integrasi
- Kartu Board bisa menampilkan bingkai whiteboard sebagai sampul (§4.2), dan whiteboard menampilkan "Ditautkan ke kartu X (nama bingkai)".
- **Opsional:** waktu aktif menyunting (ada perubahan dalam 2 menit terakhir) dicatat sebagai sesi `workspace` dengan jenis pilihan pengguna, mis. Belajar. Diatur di Pengaturan › Fokus (default mati); minimal 1 menit; tidak dicatat saat timer sedang berjalan (About #90).
- Pilihan whiteboard di kartu hanya dari ruang yang sama dengan board-nya.

## 9. Bukan Cakupan v1
- ~~Kolaborasi realtime, komentar~~ → **diganti blueprint 1.1:** whiteboard bisa dibagikan lewat Ruang Tim (Fase 5B) dengan **satu penyunting** (kunci sunting) dan anggota lain membaca; diskusi lewat komentar kartu tertaut.
- Tetap **bukan v1:** menggambar bersama secara live di satu kanvas dengan kursor anggota (rencana v2: Yjs/CRDT + Supabase Realtime broadcast) dan berbagi publik tanpa akun.
- Path Storage whiteboard ruang tim: `whiteboard-files/{pengunggah}/{whiteboard_id}/...`, sama dengan papan pribadi. Anggota ruang boleh membaca berdasarkan `whiteboard_id` di folder kedua; menulis hanya ke folder sendiri (About #176).

## 10. Definition of Done (Fase 5)
- [x] Daftar whiteboard + 6 template + editor Excalidraw (lazy-loaded, aset self-host)
- [x] Tool Tabel (buat + ubah ukuran) dengan metadata `customData`
- [x] Tool Rumus (sisipkan + ubah), tambahan 2026-12-25
- [x] Panel Rancang (§4.3), tambahan 2026-12-25
- [x] Panel Lapisan (§4.4), Gaya (§4.5), efeknya (§4.6), ikon dan Komponen saya (§4.7), Susun otomatis (§4.8), Prototipe (§4.9), Komponen induk (§4.10), serta Pena dan gabung bentuk (§4.11), tambahan 2026-12-25
- [x] Bingkai jadi sampul kartu (§4.2), tambahan 2026-12-25
- [x] Autosave lokal + simpan server + penanganan konflik tanpa kehilangan data (diuji: unit, komponen, E2E `e2e/workspace.spec.ts`)
- [x] Gambar ke Storage + cache offline + thumbnail
- [x] Ekspor PNG/SVG/.excalidraw (+ `.blb`), impor .excalidraw (+ `.blb`)
- [ ] Bisa dipakai offline di Android & Windows (diuji dengan mode pesawat) — _offline di web teruji (E2E: coretan saat offline tersimpan lalu tergabung); mode pesawat di HP & PC menunggu uji manual pemilik_
