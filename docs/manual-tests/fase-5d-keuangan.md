# Uji Manual Fase 5D — Keuangan

> Spesifikasi: `docs/blueprint/12-fitur-keuangan.md`. Cukup **satu akun**; bagian 6 dan 7 butuh **dua perangkat/peramban** dengan akun yang sama.
> Layarnya diperbarui 2026-12-26 (`docs/uji-pemakaian.md` §3). Lokal: Supabase lokal menyala.

## 1. Pertama kali
1. Menu bawah (HP) → **Keuangan**. Pilih **Tetap**, isi **Tanggal gajian** (mis. 25) dan **Gaji per bulan** (mis. 8000000) → **Mulai**.
   - ✅ Bagian atas bertanya "Gaji bulan ini sudah masuk?". Di bawahnya tertulis bagian tiap pos (50%, 20%, 20%, 10%), bukan Rp0.
2. Tekan **Catat Rp8.000.000**.
   - ✅ Pesan "Rp8.000.000 masuk dan sudah dibagi ke pos" dengan **Urungkan**.
   - ✅ "Sisa tiap pos" dengan Total Rp8.000.000 dan satu toples per pos: Kebutuhan Rp4.000.000 (ketuk untuk melihat Makan Rp2.400.000, Transport Rp800.000, Tagihan Rp800.000), Tabungan Rp1.600.000, Keinginan Rp1.600.000, Sedekah Rp800.000.

## 2. Uang keluar
1. **Uang keluar** → tombol angka `2`, `5`, `000` → pilih **Makan**.
   - ✅ Di atas Simpan tertulis sisa Makan dan jatah per harinya. Simpan terlihat tanpa menggulir.
2. **Simpan** → ✅ kembali ke Keuangan dengan pesan "Rp25.000 keluar dari Makan". Coba **Urungkan**.
3. Catat yang melebihi isi pos → ✅ peringatan merah, tetap bisa disimpan. Toplesnya kosong dan menulis "Lewat Rp…". Bila yang lewat sub-pos (mis. Makan), tertulis "Makan lewat Rp…" di bawah toples Kebutuhan.
4. Ketuk pos itu → **Tutup dari pos lain** → **Pindahkan** → ✅ tidak merah lagi, dan pemindahannya ada di **Riwayat**.
5. **Riwayat → Lihat semua**: cari sebagian catatannya, buka, ubah nominalnya, lalu hapus dan **Urungkan**.
6. Di PC: buka **Uang keluar** lalu langsung ketik angkanya → ✅ masuk ke Nominal tanpa diklik dulu.

## 3. Pembagian uang dan target
1. **Pembagian uang** → ubah Tabungan jadi 30.
   - ✅ Langsung tertulis "Kelebihan 10%", dan Simpan tidak menyimpan. Tekan **Sesuaikan yang lain** → semuanya pas 100%.
2. **Simpan** → ✅ ditanya "Berlaku mulai kapan?". Pilih **Bagi ulang bulan ini** → sisa tiap pos berubah. Coba **Urungkan**.
3. Ubah satu persen, lalu tekan **Batal** → ✅ ditanya "Buang perubahan?".
4. Buka satu pos → **Arsipkan** → ✅ ditanya ke mana isinya pindah. Setelah disimpan, pos itu ada di "1 pos diarsipkan" dan bisa dikembalikan.
5. **Target** → **Target baru** "Laptop baru" Rp5.000.000 dengan tanggal → ✅ tertulis sekitar berapa per bulan.
6. **Sisihkan** Rp300.000 → hapus targetnya → ✅ tertulis uangnya kembali ke pos mana, dan benar kembali.

## 4. Hari Ini, pengingat, laporan
1. **Hari Ini** → ✅ "Boleh dipakai hari ini" dengan sisa bulan ini, serta tombol cepat **Uang keluar**.
2. **Pengaturan → Keuangan** → nyalakan **Catatan malam** jam beberapa menit dari sekarang.
   - ✅ Notifikasi "Sudah catat uang keluar hari ini?"; mengetuknya membuka **Catat uang keluar**.
3. Isi **Tanggal tagihan** di pos Tagihan = besok → ✅ (Android) notifikasi pukul 09.00 besok dan lusa.
4. **Laporan** → ✅ pos yang paling banyak keluar ada di atas; **Unduh uang keluar** terbuka rapi di Excel (jam lokal, huruf Indonesia benar).

## 5. Gaji yang cair lebih awal
1. Tanggal gajian 25, hari ini 20-an: **Uang masuk → Gaji**.
   - ✅ Bila gaji bulan ini sudah tercatat, "Untuk bulan" terisi bulan berikutnya, dan di atas Simpan tertulis dihitung untuk bulan mana.
2. **Simpan** → ✅ halaman Keuangan menulis "… untuk … sudah dicatat", dan gajinya ada di Riwayat.

## 6. Offline → online
1. Matikan internet (mode pesawat / DevTools Offline).
2. Catat 2 uang keluar dan 1 uang masuk.
   - ✅ Semua langsung tampil, tanpa pesan error.
3. Nyalakan internet → tunggu sinkron (≤ 30 detik) → buka di perangkat/peramban lain.
   - ✅ Catatan yang sama muncul; sisa uang sama di kedua perangkat.

## 7. Dua perangkat & pergantian bulan
1. Di **Pengaturan → Keuangan**, ubah tanggal gajian menjadi **hari ini** sehingga bulan lalu sudah tertutup.
2. Buka Keuangan di kedua perangkat bersamaan.
   - ✅ Lembar pos menulis "Dari bulan lalu" yang sama di kedua perangkat, tanpa ganda setelah sinkron.
3. Tekan **Catat Rp…** gaji di kedua perangkat (salah satunya offline), lalu sinkron.
   - ✅ Hanya **satu** gaji di bulan itu (yang terakhir menang), bukan dua.

## Catatan
- Keuangan adalah alat catat & anggaran, bukan saran keuangan (tertulis di Pengaturan Keuangan).
- Tulis hasil (✅/❌ + screenshot bila gagal) di bawah file ini atau kirim ke Claude.
