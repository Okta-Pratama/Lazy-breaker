# Uji Manual Fase 5D — Keuangan

> Spesifikasi: `docs/blueprint/12-fitur-keuangan.md`. Cukup **satu akun**; bagian 6 butuh **dua perangkat/peramban** dengan akun yang sama.
> Cloud: migration `20261214000001_finance.sql` harus sudah dikirim dulu. Lokal: Supabase lokal menyala.

## 1. Pertama kali
1. Navigasi bawah (HP) → **Keuangan**.
   - ✅ Urutan bawah: Hari Ini · Jadwal · Produktif · Keuangan · Lainnya. **Buku** ada di Lainnya.
2. Isi **Tanggal gajian** (mis. 25) dan **Gaji per bulan** (mis. 8000000) → **Mulai pakai Keuangan**.
   - ✅ Muncul "Gaji periode ini sudah masuk?" dengan tombol **Catat Rp8.000.000**.
3. Tekan **Catat Rp8.000.000**.
   - ✅ Sisa uang Rp8.000.000; batang pembagian Kebutuhan Rp4.000.000 · Tabungan Rp1.600.000 · Keinginan Rp1.600.000 · Sedekah Rp800.000.
   - ✅ Buka **Kebutuhan**: Makan Rp2.400.000, Transport Rp800.000, Tagihan Rp800.000; Makan & Transport menampilkan ±Rp…/hari.

## 2. Catat pengeluaran
1. **Catat pengeluaran** → keypad `2`, `5`, `000` → pilih **Makan**.
   - ✅ Pratinjau "Sisa setelah ini …, ±…/hari sampai gajian".
2. **Simpan pengeluaran** → ✅ kembali ke Keuangan; Makan "Terpakai Rp25.000 dari Rp2.400.000".
3. Catat pengeluaran yang melebihi sisa pos → ✅ peringatan "akan lewat batas", tetap bisa disimpan; pos menampilkan "Lewat batas …".
4. Pos → **Kenapa segini?** → ✅ rincian jatah, bawaan, transfer, terpakai, sisa cocok dengan angka di pos.

## 3. Aturan, pemasukan, target
1. **Atur aturan** → ubah Tabungan jadi 30% tanpa mengubah yang lain → **Simpan aturan**.
   - ✅ Ditolak: "Total persen pos utama 110% …". Kembalikan ke 20% → tersimpan.
   - ✅ Pembagian gaji yang sudah tercatat **tidak berubah**.
2. **Pemasukan** → Pemasukan lain Rp500.000 → ✅ pratinjau pembagian, lalu tersimpan dan sisa uang bertambah.
3. **Target** → buat "Laptop baru" Rp5.000.000 → **Sisihkan** Rp300.000 dari Tabungan → ✅ progres 6%; sisa Tabungan berkurang.

## 4. Hari Ini, pengingat, laporan
1. **Hari Ini** → ✅ kartu "Keuangan hari ini" = jumlah jatah harian Makan + Transport; tombol **Catat pengeluaran**.
2. **Pengaturan → Keuangan** → nyalakan **Pengingat malam** jam beberapa menit dari sekarang.
   - ✅ Notifikasi "Sudah catat pengeluaran hari ini?"; mengetuknya membuka **Catat pengeluaran**.
3. Atur **Tanggal tagihan** di pos Tagihan = besok → ✅ (Android) notifikasi tagihan pukul 09.00 besok dan lusa.
4. **Laporan** → ✅ tabel rencana vs realisasi; **Ekspor CSV pengeluaran** terbuka rapi di Excel (kolom waktu lokal, huruf Indonesia benar).

## 5. Offline → online
1. Matikan internet (mode pesawat / DevTools Offline).
2. Catat 2 pengeluaran dan 1 pemasukan lain.
   - ✅ Semua langsung tampil, tanpa pesan error.
3. Nyalakan internet → tunggu sinkron (≤ 30 detik) → buka di perangkat/peramban lain.
   - ✅ Pengeluaran & pemasukan yang sama muncul; angka sisa uang sama di kedua perangkat.

## 6. Dua perangkat & pergantian periode
1. Di kedua perangkat, ubah tanggal gajian menjadi **hari ini** (Pengaturan Keuangan → tautan Pemasukan → Gaji bulanan) sehingga periode lalu sudah tertutup.
2. Buka Keuangan di kedua perangkat bersamaan.
   - ✅ Pos menampilkan "Bawaan periode lalu" yang sama di kedua perangkat, tanpa ganda setelah sinkron.
3. Tekan **Catat Rp…** gaji di kedua perangkat (offline salah satunya), lalu sinkron.
   - ✅ Hanya **satu** gaji di periode itu (yang terakhir menang), bukan dua.

## Catatan
- Keuangan adalah alat catat & anggaran, bukan saran keuangan (penafian di bawah layar Keuangan).
- Tulis hasil (✅/❌ + screenshot bila gagal) di bawah file ini atau kirim ke Claude.
