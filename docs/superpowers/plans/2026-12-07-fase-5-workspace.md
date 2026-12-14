# Rencana Fase 5: Workspace (Excalidraw)

> Spesifikasi: [`docs/blueprint/06-fitur-workspace.md`](../../blueprint/06-fitur-workspace.md) · Roadmap: blueprint §11 baris 5
> DoD: kanvas bisa dipakai offline; **konflik membuat salinan, tidak menimpa**.
> Status: **disetujui pemilik 2026-12-07**; **bagian A–F selesai 2026-12-07** (uji manual HP & Windows menunggu pemilik). Revisi 1 (diskusi 2026-12-07): papan disimpan sebagai **file `.blb`** di Supabase Storage, ekspor `.blb` ke Google Drive dll. lewat menu bagikan, dan **gabung per elemen** (tanpa real-time) sebagai dasar kolaborasi tim di 5B.

## Keputusan dari diskusi dengan pemilik
- **Format `.blb` (board lazy breaker):** JSON kompatibel `.excalidraw` (elemen, `appState` terpilih, gambar) + metadata Lazy Breaker (judul, template, info tabel). Diganti ekstensi → bisa dibuka di excalidraw.com.
- **Tempat simpan utama tetap Supabase**, tetapi isi papan = **file `.blb` di Storage** (`whiteboard-files/{user}/{board}/scene-v{n}-{acak}.blb`); database hanya metadata (judul, versi, pin, `scene_path`, thumbnail). Hemat kuota database.
- **Google Drive tanpa OAuth:** ekspor `.blb` lewat menu bagikan (Android) / dialog simpan (Windows, bisa ke folder Google Drive for Desktop). Cadangan otomatis ke Drive = opsional Fase 10.
- **Kolaborasi tanpa real-time:** perubahan digabung **per elemen** (tiap elemen Excalidraw punya `version`); salinan konflik hanya bila elemen yang sama diubah di dua tempat. Di 5B ini menggantikan "kunci sunting" (blueprint 11 §4 diperbarui saat 5B dimulai).

## Titik awal
- Tabel `whiteboards` (scene jsonb, `version`, `is_pinned`, `template`, `thumbnail_path`, `space_id`), `whiteboard_files`, RPC `save_whiteboard(id, title, scene, base_version)` (konflik → `WHITEBOARD_VERSION_CONFLICT`), bucket privat `whiteboard-files` (folder pertama = user id). Semua **sudah ada di lokal & cloud**.
- `cards.linked_whiteboard_id` dan `activity_sessions.whiteboard_id` sudah ada; `productivity.workspaceCountsAs` sudah ada di pengaturan.
- Fitur `workspace` baru berisi placeholder (`WorkspacePage`, `EditorPage`).

## Temuan yang mengubah desain (berlaku untuk `scene_path`)
Sync engine mengirim **seluruh baris** lewat upsert. Untuk whiteboard berarti `scene` dan `version` ikut tertimpa tanpa lewat cek versi `save_whiteboard`: dua perangkat bisa saling menimpa diam-diam, bertentangan dengan DoD. Jalan keluarnya:
1. **Migration baru** `…_whiteboard_blb.sql`: kolom `scene_path`; `save_whiteboard` versi baru menerima `p_scene_path` (bukan scene jsonb) dan menaikkan `version` hanya bila `base_version` cocok; trigger `BEFORE UPDATE` mempertahankan `scene_path`/`version`/`thumbnail_path` lama kecuali perubahan datang dari RPC (penanda `set_config('lb.whiteboard_save', 'on', true)`). Judul, pin, hapus tetap lewat sync biasa. Isi `scene` lama (jika ada) tetap terbaca sebagai cadangan. Plus pgTAP.
2. **Draf lokal terpisah** (Dexie versi 3, tabel lokal `whiteboard_drafts`: scene + `baseVersion`): tarikan dari server tidak pernah menimpa coretan yang belum tersimpan. Simpan ke server = unggah `.blb` ke path baru → RPC; sukses → draf dihapus, file versi lama dibersihkan. Bila versi server sudah maju: unduh `.blb` server, **gabung per elemen** dengan draf, lalu simpan ulang. Hanya bila elemen yang sama berubah di dua tempat: draf disimpan sebagai **whiteboard baru** "Judul (salinan konflik, 7 Des 14.20)", editor memuat versi server, toast menjelaskan. File unggahan yang gagal dipakai dihapus.

## Tugas (berurutan, commit per bagian, laporan singkat tiap bagian)

### A. Database & sync whiteboard
1. Migration pelindung scene + pgTAP (upsert biasa tidak mengubah scene/version; RPC tetap bisa; konflik tetap terdeteksi).
2. Dexie v3: `whiteboard_drafts` + `whiteboard_file_cache` (dataURL gambar untuk offline).
3. Modul `packages/db` "simpan whiteboard": antrean draf → RPC, konflik → salinan, tes unit (gateway palsu).

### B. Logika murni `packages/core/src/workspace` (TDD)
4. **Template** (Kosong, Catatan Kuliah/Cornell, Mind Map, Rencana Mingguan, Diskusi/Brainstorm, Sketsa Kanban) sebagai *skeleton* elemen (data biasa, tanpa Excalidraw; aplikasi memanggil `convertToExcalidrawElements`).
5. **Generator tabel** (sel persegi + teks terikat, grup, baris judul, `customData.lbTable`) + ubah ukuran dengan isi sel dipertahankan.
6. Format `.blb` (serialisasi + validasi Zod + kompatibel `.excalidraw`), pembersih scene (buang elemen `isDeleted` lama, `appState` yang diizinkan, lepas dataURL dari `files`), **gabung per elemen** (base/lokal/server → hasil + daftar bentrok), nama salinan konflik, penghitung "waktu aktif menyunting" (perubahan dalam 2 menit terakhir).

### C. Daftar & editor
7. Pasang `@excalidraw/excalidraw`; rute editor lazy-load; **aset & font self-host** di `public/excalidraw-assets/` (disalin otomatis saat build) supaya offline.
8. Daftar whiteboard: grid + thumbnail, cari, urut, pin, buat dari 6 template, ganti nama, hapus.
9. Editor: tema ikut aplikasi, layar penuh (tanpa bottom nav di HP), autosave lokal 1,5 detik, simpan server tiap 10 detik / saat keluar / saat app ke latar belakang, indikator status simpan, toast konflik, tombol kembali Android = simpan lalu keluar, peringatan layar < 360 dp.
10. Tool **Tabel**: dialog baris/kolom/ukuran sel/baris judul; "Ubah ukuran tabel" untuk grup ber-`lbTable`.

### D. Gambar, thumbnail, ekspor/impor
11. Gambar ke Storage (`whiteboard-files/{user}/{board}/{fileId}`, batas 10 MB, kompres > 2 MB ke sisi 2048 px), baris `whiteboard_files`, dataURL dibuang dari payload server, unduh lewat signed URL + cache Dexie untuk offline.
12. Thumbnail (`exportToBlob` maks 480 px) setiap simpan ke server.
13. Ekspor PNG/SVG/**`.blb`**/`.excalidraw`, impor `.blb` & `.excalidraw`. Port platform baru **`FileExportPort`**: web = unduhan, Android = share sheet, Windows = dialog simpan. Port ini juga memperbaiki ekspor CSV Statistik di Android.

### E. Integrasi
14. Kartu ↔ whiteboard: pilih whiteboard di detail kartu; editor menampilkan "Ditautkan ke kartu X".
15. Opsional sesuai pengaturan `workspaceCountsAs`: waktu aktif menyunting dicatat sebagai sesi `workspace` (default mati; diatur di Pengaturan › Produktif).

### F. Penutup
16. E2E Playwright: buat whiteboard dari template → tambah tabel & teks → `.blb` tersimpan di Storage → perubahan "perangkat lain" pada elemen berbeda tergabung otomatis; pada elemen yang sama → salinan konflik muncul, tidak ada yang hilang.
17. Verifikasi (`pnpm verify`, `db:test`, E2E, gradle, cargo), AllInThis, README, DoD 06 §10, langkah uji manual (mode pesawat di Android & Windows, stylus, tombol kembali).

## Dependensi baru (perlu persetujuan)
- `@excalidraw/excalidraw` (MIT; sudah disebut di blueprint).
- Android: `@capacitor/filesystem`, `@capacitor/share` (ekspor lewat share sheet).
- Windows: `@tauri-apps/plugin-dialog` + `tauri-plugin-dialog`, `@tauri-apps/plugin-fs` + `tauri-plugin-fs` (dialog simpan), dengan izin Tauri dibatasi ke file yang dipilih pengguna.

## Di luar cakupan
- Berbagi papan ke ruang tim (Fase 5B; memakai gabung per elemen, bukan kunci sunting). `save_whiteboard` masih memeriksa `user_id = auth.uid()`; diubah di 5B.
- Mermaid → diagram (opsional di spesifikasi; ditunda kecuali waktu cukup).
- Kolaborasi real-time (kursor, live) — tidak diperlukan menurut pemilik; tetap opsi v2.

## Risiko
- **Bundel Excalidraw besar** (± 1–2 MB): hanya dimuat di rute editor; diukur sebelum/sesudah.
- **RAM mesin pengembang** sedang mepet (lint & Vitest sempat crash di Fase 4): verifikasi mungkin perlu dijalankan per paket.
- **Excalidraw di jsdom** terbatas (canvas): editor dites terutama lewat E2E di Chromium; logika di core dites unit.
- **Migration pelindung** mengubah perilaku tabel yang sudah ada di cloud. Tabelnya kemungkinan besar masih kosong di cloud; tetap `--dry-run` dulu dan **hanya setelah pemilik setuju**.
- Font CJK/handwriting Excalidraw menambah ukuran aset offline; hanya font yang dipakai yang disalin bila memungkinkan.

## Yang perlu disetujui pemilik
1. Rencana A–F ini (revisi 1): `.blb` di Storage, migration `scene_path` + pelindung, draf lokal, gabung per elemen + salinan konflik.
2. Dependensi baru di atas (npm + plugin Tauri).
3. Pencatatan waktu menyunting sebagai sesi produktif: **default mati** (diaktifkan di Pengaturan).
