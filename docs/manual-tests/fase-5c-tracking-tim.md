# Uji Manual Fase 5C — Tracking Tim

> Spesifikasi: `docs/blueprint/11-fitur-tim.md` §5–§6. Butuh **dua akun** (A = Owner, B = Editor) di dua peramban/perangkat yang sudah satu ruang tim (lihat `fase-5b-ruang-tim.md` untuk mengundang).
> Cloud: migration `20261210000001_team_tracking.sql` harus sudah dikirim dulu. Lokal: Supabase lokal menyala.

## 1. Timer ruang tim
1. B: **Produktif** → pilih ruang tim → buka board → ▶ pada kartu → pilih jenis → **Mulai**.
   - ✅ Bar timer menampilkan judul kartu.
2. A: **Produktif** → ruang tim yang sama → tab **Tim**.
   - ✅ Dalam ±3 detik, baris B bertitik biru dengan "Mengerjakan {tugas}" dan waktunya berjalan.
   - ✅ Baris A sendiri "Online". "Status belum diketahui" hanya tampil sebelum tersambung.
3. Ubah peran B menjadi **Pembaca**: ✅ tombol ▶ pada kartu hilang di perangkat B.
   Kembalikan ke Editor.

## 2. Deteksi idle (web)
1. A (Owner/Admin): Produktif → tombol pengaturan → **Pengaturan (nama ruang)** → **Tanya kalau tidak ada aktivitas** = 1 → Simpan.
2. B: nyalakan timer pada kartu, lalu **jangan sentuh** mouse/keyboard ±2 menit (atau pindah ke tab lain).
   - ✅ A melihat baris B menulis "Timer jalan, tanpa aktivitas".
3. B: gerakkan mouse.
   - ✅ Dialog "Tadi sempat berhenti?" dengan jam mulainya dan lamanya.
   - Pilih **Tetap hitung** → ✅ tercatat di riwayat ruang.
4. Ulangi, pilih **Jangan dihitung** → ✅ tercatat di riwayat; timer tetap berjalan.
5. Ulangi, pilih **Jangan dihitung, hentikan timer** → ✅ timer berhenti di jam aktivitas terakhir.
6. Ruang Pribadi: **Pengaturan → Produktif → Kalau timer ditinggal, tanya setelah** = "Tidak pernah" mematikan dialog di Ruang Pribadi.

## 3. Laporan & CSV
1. A: foto anggota di kanan atas → **Laporan lengkap** → **Minggu ini**, **Per anggota**.
   - ✅ Baris B: lamanya, jumlah catatan, jeda yang tidak dihitung, dan jeda yang ikut dihitung sesuai langkah 2.
2. Ganti ke **Per tugas** dan **Per hari**; rentang **Pilih tanggal** (dua tanggal).
3. **Unduh laporan** → buka di Excel/Google Sheets.
   - ✅ Nama beraksen tampil benar (UTF-8), kolom jam desimal dan `jj:mm`, baris Total.
   - Android: muncul lembar bagikan; Windows: dialog "Simpan sebagai".
4. B (Editor) membuka Laporan lengkap: ✅ hanya baris dirinya + catatan "Ini laporanmu sendiri".
5. Akun Pembaca: ✅ hanya **Riwayat**, tanpa laporan.

## 4. Hari Ini & skor pribadi
1. B: **Hari Ini** → ✅ "Timmu sekarang" dengan nama yang sedang online.
2. B: **Perkembangan** → ✅ menit sesi ruang tim ikut dihitung di target & skor pribadi.

## 5. Privasi
1. Sesi B di **Ruang Pribadi** tidak pernah muncul di laporan/status ruang tim.
2. Matikan internet B saat timer berjalan → A: status B berubah ke cadangan sync (≤ 30 detik setelah tersambung lagi) dan tidak ada error di layar.
3. Tidak ada izin peramban baru yang diminta (tanpa Idle Detection API).

## Yang belum bisa diuji di fase ini
- Idle Android (layar mati/terkunci) → Fase 6.
- Idle Windows seluruh sistem (`GetLastInputInfo`) → Fase 7. Saat ini aplikasi Windows memakai deteksi di jendela aplikasi.
