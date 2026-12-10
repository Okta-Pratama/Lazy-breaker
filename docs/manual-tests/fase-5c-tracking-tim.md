# Uji Manual Fase 5C — Tracking Tim

> Spesifikasi: `docs/blueprint/11-fitur-tim.md` §5–§6. Butuh **dua akun** (A = Owner, B = Editor) di dua peramban/perangkat yang sudah satu ruang tim (lihat `fase-5b-ruang-tim.md` untuk mengundang).
> Cloud: migration `20261210000001_team_tracking.sql` harus sudah dikirim dulu. Lokal: Supabase lokal menyala.

## 1. Timer ruang tim
1. B: **Produktif** → pilih ruang tim → buka board → ▶ pada kartu → pilih jenis → **Mulai**.
   - ✅ Bar timer menampilkan judul kartu.
2. A: halaman ruang → **Tracking tim** (atau chip **Tracking** di Produktif).
   - ✅ Dalam ±3 detik, B tampil hijau "Sedang mengerjakan · {kartu}" dan jamnya berjalan.
   - ✅ Teks "Status langsung" di atas daftar (bukan "Belum tersambung langsung").
3. Ubah peran B menjadi **Pembaca**: ✅ tombol ▶ pada kartu hilang di perangkat B.
   Kembalikan ke Editor.

## 2. Deteksi idle (web)
1. A (Owner/Admin): halaman ruang → **Pengaturan** → **Batas idle** = 1 → Simpan.
2. B: nyalakan timer pada kartu, lalu **jangan sentuh** mouse/keyboard ±2 menit (atau pindah ke tab lain).
   - ✅ A melihat B berwarna kuning "Idle".
3. B: gerakkan mouse.
   - ✅ Dialog "Kamu sempat tidak aktif" dengan jam mulai idle dan lamanya.
   - Pilih **Tetap hitung** → ✅ riwayat ruang: "… tetap menghitung N menit idle …".
4. Ulangi, pilih **Buang, lanjut kerja** → ✅ riwayat: "… membuang N menit idle …"; timer tetap berjalan.
5. Ulangi, pilih **Buang dan hentikan timer** → ✅ timer berhenti; sesi selesai di jam input terakhir.
6. Ruang Pribadi: **Pengaturan → Produktif → Jeda otomatis saat idle** = 0 mematikan dialog di Ruang Pribadi.

## 3. Laporan & CSV
1. A: **Laporan jam** → rentang **Minggu ini**, kelompok **Anggota**.
   - ✅ Baris B: kolom Aktif, Idle dibuang, Idle dihitung, Sesi sesuai langkah 2.
2. Ganti kelompok ke **Kartu** dan **Hari**; rentang **Kustom** (dua tanggal).
3. **Ekspor CSV** → buka di Excel/Google Sheets.
   - ✅ Nama beraksen tampil benar (UTF-8), kolom jam desimal dan `jj:mm`, baris Total.
   - Android: muncul lembar bagikan; Windows: dialog "Simpan sebagai".
4. B (Editor) membuka Tracking: ✅ hanya baris dirinya + catatan "Kamu melihat laporanmu sendiri".
5. Akun Pembaca: ✅ hanya status langsung, tanpa laporan.

## 4. Hari Ini & skor pribadi
1. B: **Hari Ini** → ✅ kartu "Tim … · N online".
2. B: **Produktif → Statistik** → ✅ menit sesi ruang tim ikut dihitung di target & skor pribadi.

## 5. Privasi
1. Sesi B di **Ruang Pribadi** tidak pernah muncul di laporan/status ruang tim.
2. Matikan internet B saat timer berjalan → A: status B berubah ke cadangan sync (≤ 30 detik setelah tersambung lagi) dan tidak ada error di layar.
3. Tidak ada izin peramban baru yang diminta (tanpa Idle Detection API).

## Yang belum bisa diuji di fase ini
- Idle Android (layar mati/terkunci) → Fase 6.
- Idle Windows seluruh sistem (`GetLastInputInfo`) → Fase 7. Saat ini aplikasi Windows memakai deteksi di jendela aplikasi.
