# Rencana: papan tulis untuk merancang, bagiannya tampil di kartu tugas

> **Status:** ide pemilik 2026-12-25, maksudnya sudah dibenarkan pemilik. Disetujui 2026-12-25. **Bagian A dan B selesai (About #176); bagian C menunggu pemilik mencoba B.**
> Contoh gambar: [HP](../../gaya-desain/rancangan-hp.png) · [PC](../../gaya-desain/rancangan-pc.png)

## Idenya

Papan tulis dipakai merancang sesuatu, gabungan Figma dan Excalidraw. Satu bagian papan, misalnya "Halaman Masuk", tampil sebagai gambar di kartu tugas, seperti sampul kartu di Trello. Bedanya, gambar di kartu ikut berubah saat rancangannya diubah.

## Yang sudah ada

- Kartu bisa ditautkan ke satu papan tulis, tetapi hanya berupa tautan ke seluruh papan (`cards.linked_whiteboard_id`).
- Excalidraw sudah punya alat bingkai (frame) dan bisa mengekspor satu bingkai saja (`exportingFrame`). Tidak perlu pustaka baru.
- Papan sudah membuat gambar kecil saat disimpan. Cara yang sama dipakai untuk bingkai.

## Bagian A: papan baru cepat tersimpan

Berkas papan baru dikirim sebelum baris papannya sampai di server, lalu ditolak (`WHITEBOARD_NOT_FOUND`) dan baru berhasil saat diulang, sekitar 35 detik di uji lokal. Gambar di kartu bergantung pada penyimpanan ini, jadi diperbaiki lebih dulu: baris papan dikirim dulu, baru berkasnya. Ditambah tes yang gagal bila urutannya terbalik.

## Bagian B: bingkai tampil di kartu

**Yang dilihat pengguna**

1. Di papan tulis, buat bingkai dan beri nama.
2. Di kartu tugas, **Gambar rancangan** → pilih papan → pilih bingkainya, atau "Seluruh papan".
3. Gambarnya jadi sampul kartu. Di detail kartu gambarnya lebih besar; ketuk untuk membuka papan tepat di bingkai itu.
4. Papan menulis kartu mana yang memakainya: "Ditautkan ke kartu Halaman masuk (Nama bingkai)". _(Rencana awal: tulisan di bingkainya sendiri; Excalidraw tidak menyediakan tempatnya.)_

**Aturannya**

- Satu kartu satu gambar rancangan. Satu bingkai boleh dipakai banyak kartu.
- Kartu tanpa gambar tetap seperti sekarang.
- Sampul menampilkan bagian atas rancangan dengan tinggi tetap, supaya kolom tidak memanjang.
- Gambar disimpan dalam versi terang dan gelap, supaya tidak menyilaukan di tema gelap.
- Bingkai dihapus dari papan: kartunya kembali tanpa sampul, dan detail kartu memberi tahu sebabnya. Kartunya sendiri tidak berubah.
- Pilihan papan hanya dari ruang yang sama dengan kartunya. Yang boleh melihat gambar sama dengan yang boleh melihat papannya.
- Offline: gambar terakhir yang pernah dibuka tetap tampil.

**Kapan gambarnya berubah:** saat papan disimpan, hanya bingkai yang dipakai kartu dan isinya memang berubah yang digambar ulang. Anggota tim melihatnya setelah sinkron, jadi tidak seketika saat digambar.

**Database (migration baru)**

- Tabel `whiteboard_frames`: `space_id`, `user_id`, `whiteboard_id`, `element_id` (id bingkai di papan), `name`, `width`, `height`, `image_path`, `image_dark_path`, `content_hash`, dan kolom standar. Unik per papan dan bingkai. RLS dan 4 policy mengikuti `whiteboards`, index, FK komposit, pgTAP. Barisnya hanya dibuat untuk bingkai yang dipakai kartu.
- `cards.linked_whiteboard_frame_id`, boleh kosong. Papan yang sudah tertaut di kartu lama tidak berubah.
- Pembersih berkas yatim (`storage_orphans`) harus mengenali gambar bingkai. Bila lupa, gambarnya ikut terhapus setelah 30 hari. Wajib ada tesnya.

**Kode:** logika memilih dan membandingkan isi bingkai di `packages/core` (tes dulu); penyimpan papan di `packages/db`; `CardTile`, `CardSheet`, dan pemilih baru di `features/productivity`; pembuka papan di `features/workspace` menerima bingkai tujuan.

## Bagian C: alat merancang

Tombol **Rancang** membuka panel di kanan (PC) atau lembar dari bawah (HP):

- **Bingkai siap pakai:** HP (390 × 844) dan laptop (1366 × 768).
- **Komponen:** tombol, isian, kartu, daftar, tempat gambar, menu atas. Isinya bentuk Excalidraw biasa yang dikelompokkan, jadi teks dan warnanya bisa diubah.
- Bergaris rapi, bukan gaya coretan, supaya terlihat seperti rancangan layar.
- Perataan memakai alat bawaan Excalidraw.

Di HP tombol di atas papan sudah penuh. Tabel, Rumus, dan Rancang digabung ke satu tombol **Sisipkan** di layar kecil.

## Yang tidak dibuat

Prototipe yang bisa diklik, auto layout, komponen induk yang mengubah semua salinannya, dan menggambar bersamaan secara langsung. Masing-masing besar dan membuat aplikasi rumit. Bisa dibahas lagi setelah bagian A sampai C dipakai.

## Urutan

| Bagian | Isi | Database | Unduhan |
| --- | --- | --- | --- |
| A | Papan baru cepat tersimpan | Tidak | Tidak |
| B | Bingkai jadi sampul kartu | 1 tabel, 1 kolom | Tidak |
| C | Panel Rancang | Tidak | Tidak |

Tiap bagian diuji dan di-commit sendiri, lalu dicoba pemilik sebelum lanjut. Rencana ini terpisah dari tahap 4–8 di [revisi sembilan poin](2026-12-25-revisi-lima-poin.md).

## Risiko

- **Papan tugas jadi berat** bila banyak sampul. Gambarnya kecil dan dimuat saat kartunya terlihat.
- **Menyimpan jadi lebih lama** bila banyak bingkai dipakai. Hanya yang berubah yang digambar ulang; diukur saat pengerjaan.
- **Bingkai di HP** belum pernah dicoba di aplikasi ini. Dicek paling awal di bagian B.
- **Migration** perlu diterapkan pemilik ke project cloud bersama migration lain yang masih menunggu.

## Yang perlu diputuskan pemilik

1. Tampilannya cocok dengan contoh gambar?
2. Boleh mulai dari A dan B? Usul: C menyusul setelah B dicoba.

## Dokumen yang ikut berubah saat dikerjakan

Blueprint 02 (tabel), 05 (kartu), 06 (bingkai, Rancang, integrasi), README, Tech.
