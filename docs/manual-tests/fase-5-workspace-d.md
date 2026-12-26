# Uji Manual · Fase 5 bagian D & E (gambar, thumbnail, ekspor/impor, integrasi)

> Prasyarat: Supabase lokal berjalan (`pnpm db:start`) dan aplikasi dengan mode lokal
> (`pnpm --dir apps/app exec vite --mode localdb --port 5181`), atau build yang memakai Supabase
> lokal. Skema whiteboard juga sudah di cloud (About #92), jadi bisa diuji di web demo Vercel setelah commit terbaru di-push.

## 1. Gambar tersinkron & offline (web)
1. Masuk, buka **Workspace → Whiteboard baru → Kosong**.
2. Seret file PNG/JPG ke kanvas (atau toolbar → gambar). Tunggu indikator "Tersimpan".
3. Kembali ke daftar: kartu whiteboard menampilkan **thumbnail** berisi gambar tadi.
4. Buka jendela **InPrivate** (cache kosong), masuk dengan akun yang sama, buka whiteboard itu → gambar tampil.
5. Di jendela InPrivate: DevTools → Network → **Offline**, muat ulang, buka whiteboard lagi → gambar tetap tampil (dari cache).
6. Hapus whiteboard dari daftar (konfirmasi **Hapus**). Di Studio lokal (http://127.0.0.1:54323 → Storage → `whiteboard-files`) file `img-…`, `scene-…`, dan `thumb-…` papan itu ikut terhapus.

## 2. Ekspor & impor (web)
1. Buka whiteboard berisi gambar → tombol **Ekspor** (ikon unduh) → **PNG**: file `.png` terunduh dan terbuka benar.
2. Ulangi untuk **SVG**, **.blb**, **.excalidraw**. Buka file `.excalidraw` di https://excalidraw.com (menu → Buka) → isi & gambar sama.
3. Di daftar whiteboard → tombol **Impor** → pilih file `.blb` tadi → whiteboard baru dengan judul yang sama muncul dan bisa dibuka.
4. Impor file teks biasa yang diganti namanya jadi `.blb` → muncul pesan bahwa file tidak bisa dibaca.

## 3. Android (HP fisik)
1. `pnpm android:sync`, lalu pasang APK debug (`apps/app/android/app/build/outputs/apk/debug/app-debug.apk`).
2. Buka whiteboard → **Ekspor → PNG** → **lembar bagikan Android** muncul; pilih "Simpan ke Drive"/WhatsApp/Files → file terkirim/tersimpan dengan nama judul whiteboard.
3. Tutup lembar bagikan tanpa memilih → tidak ada pesan error.
4. **Perkembangan → Unduh catatan waktu** → lembar bagikan muncul dengan file `.csv`.
5. Mode pesawat → buka whiteboard yang pernah dibuka → gambar tetap tampil.

## 4. Windows (Tauri)
> Butuh build Rust yang berhasil dulu: `cd apps/app/src-tauri && cargo clippy --all-targets -- -D warnings && cargo test`
> (sempat gagal karena RAM kurang, bukan karena kode; tutup aplikasi berat lalu ulangi).
1. `pnpm --dir apps/app tauri dev`.
2. Buka whiteboard → **Ekspor → SVG** → dialog **Simpan sebagai** Windows muncul dengan nama file terisi dan filter `SVG`.
3. Simpan ke Desktop → file ada dan terbuka di browser. Pesan "tersimpan" muncul di editor.
4. Ulangi, tapi tekan **Batal** → tidak ada file, tidak ada pesan error.

## 5. Integrasi kartu & sesi workspace (bagian E)
1. **Produktif → Papan** → buka sebuah kartu → **Tautan whiteboard** → pilih whiteboard → tautan **Buka whiteboard** muncul → **Simpan**.
2. Buka whiteboard itu: di bawah judul tampil "Ditautkan ke kartu …"; klik nama kartu → board terbuka dengan detail kartu itu.
3. **Pengaturan → Produktif → Waktu di papan tulis dicatat sebagai** → pilih "Belajar".
4. Pastikan tidak ada timer berjalan. Buka whiteboard, coret terus selama ±2 menit (jeda antar coretan < 2 menit), lalu kembali ke daftar.
5. **Produktif → Fokus**: ada catatan Belajar ±2 menit hari ini. Ulangi dengan timer berjalan → tidak ada sesi tambahan.
6. Kembalikan pengaturan ke "Tidak dicatat" → menyunting tidak menambah sesi.
