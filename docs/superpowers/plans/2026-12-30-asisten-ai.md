# Asisten AI: chat dan foto yang jadi catatan

> Status: **tahap 1 disetujui dan selesai di laptop** (2026-12-31, About #279). Spesifikasinya di `docs/blueprint/13-asisten.md`. Tahap 2 sampai 4 belum dikerjakan. Jatahnya jadi 5 foto dan 20 pesan per hari, bukan 20 permintaan.
> Mengganti bagian "Agentic AI: usulan tahap pertama" di `2026-12-25-kata-motivasi.md`.

**Tujuan:** pengguna menulis atau mengirim foto, lalu AI menyiapkan catatannya di tempat yang benar. Pengguna memeriksa dan menekan **Simpan**.

| Yang dikirim                          | Yang disiapkan AI                                               |
| ------------------------------------- | --------------------------------------------------------------- |
| Foto struk                            | Uang keluar: jumlah, tanggal, toko, dan pos yang paling cocok   |
| Foto catatan tulisan tangan           | Halaman baru di buku pilihan, sudah jadi teks yang bisa diubah  |
| "gaji masuk 5 juta"                   | Uang masuk                                                      |
| "besok jam 8 kuliah basis data 2 jam" | Jadwal baru                                                     |
| "ingatkan kumpulkan laporan Jumat"    | Tugas dengan tenggat                                            |

## Cara memakainya

- Satu tombol **Asisten** di sidebar PC dan di menu Lainnya di HP. Isinya kolom ketik dan tombol foto.
- Jawabannya kartu berisi hasil bacaan, dengan **Simpan**, **Ubah**, dan **Batal**. AI tidak pernah menyimpan, mengubah, atau menghapus sendiri. Sesudah disimpan tetap ada Urungkan.
- Kalau ragu, AI bertanya satu hal saja, misalnya "Ini masuk pos Makan atau Belanja?".
- Tanpa internet kolomnya tetap terbuka dan mengatakan perlu internet.

## Jalur belakang

Satu pintu saja: Edge Function `assistant` di Supabase.

```
Aplikasi → assistant → cek masuk, izin, dan jatah hari ini → DeepSeek → periksa jawabannya → kartu di layar
```

- API key hanya ada di Supabase secrets (`DEEPSEEK_API_KEY`), dipasang pemilik sendiri.
- Jawaban AI diperiksa dengan Zod di `packages/core/src/assistant/`. Jumlah, tanggal, dan pos yang tidak masuk akal ditolak.
- Alamat dan nama model ditulis di pengaturan server, jadi bisa diganti tanpa memperbarui aplikasi.
- Tulisan di dalam foto dianggap isi, bukan perintah. Karena AI hanya bisa membuat rancangan, foto yang berisi "hapus semua" tidak berakibat apa-apa.

## Supaya kuotanya kecil

1. Kalimat sederhana seperti "makan 25rb" dibaca aplikasi sendiri, tanpa AI.
2. Foto dikecilkan di perangkat sebelum dikirim.
3. Model termurah (`deepseek-flash`), mode berpikir dimatikan, jawaban pendek.
4. Petunjuk untuk AI selalu sama di awal permintaan, jadi DeepSeek menghitungnya dengan harga cache.
5. Yang diingat hanya beberapa pesan terakhir, bukan seluruh obrolan.
6. Foto yang sama tidak dibaca dua kali.
7. Ada jatah per pengguna per hari dan batas pengeluaran per bulan untuk semua pengguna. Kalau habis, layarnya bilang begitu dan formulir biasa tetap jalan.

**Perkiraan biaya per foto:** sekitar 1.024 token foto, 900 token petunjuk, dan 300 token jawaban, yaitu $0,0005 (atau $0,001 di jam sibuk). Sepuluh foto sehari selama sebulan sekitar $0,14 sampai $0,28 per pengguna. Ini hitungan dari daftar harga, belum diukur.

## Yang harus diputuskan pemilik

1. **Foto dan kalimat pengguna dikirim ke DeepSeek.** CLAUDE.md §9 sekarang hanya mengizinkan angka ringkasan. Kebijakan DeepSeek menyebut datanya disimpan di Tiongkok, dan tidak ditemukan kepastian apakah dipakai melatih model.
   _Usulan:_ boleh, dengan syarat: mati sejak awal, ada layar penjelasan sebelum dinyalakan, hanya mengirim yang sengaja dimasukkan pengguna beserta nama pos dan bukunya, dan foto tidak disimpan di server kita. Aturan §9, layar persetujuan, dan teks privasi di landing diubah bersamaan.
2. **Jatah per hari.** _Usulan:_ 20 permintaan per pengguna.
3. **Yang dikerjakan lebih dulu.** _Usulan:_ tahap 1 di bawah.

## Tahap

1. **Struk dan uang.** Pintu server, jatah, layar persetujuan, layar Asisten, foto struk, dan kalimat uang masuk atau keluar.
2. **Buku.** Foto catatan menjadi halaman buku.
3. **Jadwal dan tugas** lewat kalimat.
4. **Bagikan foto dari galeri HP** langsung ke Asisten (Android).

Tiap tahap selesai dengan tes, lalu ditinjau pemilik sebelum lanjut.

## Berkas yang disentuh di tahap 1

- `supabase/migrations/`: tabel `assistant_usage` (jumlah permintaan per pengguna per hari, tanpa isi percakapan), RLS, dan tes pgTAP.
- `packages/core/src/assistant/`: pembaca kalimat sederhana, bentuk jawaban, dan pemeriksaannya. Tes ditulis lebih dulu.
- `supabase/functions/assistant/`: polanya sama dengan `coach-weekly`.
- `apps/app/src/features/assistant/`: layar, foto, dan kartu hasil. Penyimpanan memakai jalur Keuangan yang sudah ada.
- `CLAUDE.md` §9, `docs/blueprint/`, landing, dan README.

## Risiko

- **Angka struk bisa salah baca,** terutama yang pudar atau terlipat. Karena itu jumlahnya selalu ditampilkan besar untuk diperiksa.
- **Tulisan tangan berbahasa Indonesia belum dicoba.** Tahap 2 dimulai dengan mencoba beberapa foto asli.
- **Butuh deploy ke Supabase cloud,** yang masih ditunda. Sebelum itu hanya jalan di laptop.

## Sumber (dicari 2026-12-30)

- Foto: <https://api-docs.deepseek.com/guides/vision/> (`deepseek-flash`; JPEG, PNG, GIF, WebP; paling banyak 1.024 token per foto. Catatan rilis model lama menyebut 384.)
- Harga: <https://api-docs.deepseek.com/quick_start/pricing/> (`deepseek-flash` per sejuta token: masuk $0,15, keluar $0,60, cache $0,003; dua kali lipat di jam sibuk)
- Privasi: sumbernya di `2026-12-25-kata-motivasi.md`
