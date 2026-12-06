# Uji Manual Fase 4: Produktif + Fondasi Ruang

Hal di bawah ini **tidak bisa diuji otomatis** (layar sentuh, dua perangkat sungguhan, unduhan di
Android/Windows, aplikasi ditutup). Tes otomatis sudah mencakup logika, tampilan dasar, dan alur
kartu → timer → statistik → server (`pnpm test:e2e`). Centang setelah dicoba; kalau gagal, catat
perangkat dan langkah terakhir.

## Persiapan
1. **Cloud belum dimigrasi untuk ruang (About #72).** Uji dengan Supabase **lokal**
   (`pnpm db:start`, akun lokal), atau minta migration `spaces` dikirim ke cloud dulu
   (`pnpm exec supabase db push --remote --dry-run`, lalu tanpa `--dry-run`).
2. Web: `pnpm dev` → http://localhost:5173. Android: `pnpm android:sync`, lalu di
   `apps/app/android`: `./gradlew assembleDebug`, pasang `app/build/outputs/apk/debug/app-debug.apk`.
   Windows: `pnpm desktop:dev`.

## Board (HP & desktop)
- [ ] **Geser kartu dengan jari** (Android): tahan kartu ±¼ detik lalu geser ke kolom lain. Menggulir board ke samping tanpa menahan **tidak** ikut menggeser kartu.
- [ ] **Geser kolom** dengan pegangan ⠿ di judul kolom (jari & mouse).
- [ ] Kartu yang digeser ke kolom **Selesai** dicoret/ditandai selesai; dikembalikan → tidak selesai lagi.
- [ ] **Keyboard** (desktop): Tab ke pegangan ⠿ kartu → Spasi → panah → Spasi; Enter pada kartu tetap membuka detail.
- [ ] Detail kartu di HP: sheet tidak tertutup keyboard saat mengetik deskripsi/checklist.
- [ ] Kartu bertenggat hari ini muncul di **Hari Ini**; pengingat tenggat 1 jam sebelumnya muncul (Android/Windows) dan membuka Hari Ini.

## Timer
- [ ] **Mulai fokus** → pilih jenis → **Mulai**: bar timer tampil di atas di semua layar (pindah ke Jadwal, Buku, Pengaturan: bar tetap ada).
- [ ] ▶ di kartu yang sudah punya jenis langsung mulai; kartu tanpa jenis membuka pilihan jenis.
- [ ] **Jeda** → angka berhenti; **Lanjut** → angka jalan lagi dari titik jeda.
- [ ] **Pomodoro**: centang Pomodoro saat mulai → bar menampilkan "Fokus 1" lalu "Istirahat pendek" setelah menit fokus habis; menit istirahat **tidak** masuk waktu aktif di dialog selesai.
- [ ] **Tutup aplikasi lalu buka lagi** (Android: geser dari Recent; web: tutup tab) → sesi masih berjalan, angka benar.
- [ ] **Dialog selesai**: ubah jenis, isi catatan, pilih rating 1–5, **Simpan sesi**. Coba juga **Lanjutkan sesi** dan **Buang sesi** (konfirmasi muncul, sesi tidak tercatat).
- [ ] **Akhiri sesi sebelumnya?**: saat sesi berjalan, tekan Mulai fokus lagi → dialog muncul → "Akhiri & mulai" → sesi lama tersimpan, pilihan jenis untuk sesi baru terbuka.
- [ ] **Dua perangkat**: mulai sesi di HP, lalu (tanpa menyelesaikannya) mulai sesi di web. Setelah sinkron (≤ 30 detik / buka ulang app), hanya sesi **terbaru** yang berjalan; sesi lama berakhir tepat saat sesi baru dimulai.
- [ ] **Lupa matikan**: Pengaturan bawaan 4 jam. (Opsional, lama) biarkan sesi tanpa menyentuh aplikasi > 4 jam → muncul "Masih jalan?"; tanpa jawaban sampai batasnya, sesi berhenti di **interaksi terakhir**, bukan di jam sekarang.

## Catat manual & pengaturan
- [ ] **Catat manual** 60 menit kemarin → muncul di Statistik pada hari kemarin.
- [ ] Waktu di masa depan atau > 30 hari lalu ditolak dengan pesan jelas.
- [ ] **Pengaturan › Produktif**: ubah target harian → cincin di Statistik & Hari Ini memakai target baru.
- [ ] Tambah jenis "Mengaji" dengan ikon & warna → bisa dipilih saat mulai sesi; jenis bawaan tidak punya tombol hapus.
- [ ] Tambah target per jenis (mis. Membaca 30 menit/hari) → progresnya tampil di Statistik.

## Statistik & skor
- [ ] Angka **Hari ini** cocok dengan sesi yang baru dibuat (menit per jenis, daftar sesi, rating).
- [ ] **Skor** berubah setelah sesi selesai; rinciannya menampilkan komponen yang berlaku (Produktif; Event wajib bila ada jadwal Wajib yang sudah lewat; Sholat bila lokasi diisi dan check-in sholat aktif).
- [ ] Grafik **Minggu ini**: arahkan kursor/ketuk batang → tooltip menit per jenis; legenda menampilkan nama jenis.
- [ ] **Heatmap**: arahkan ke kotak → tanggal & menit; **Streak** naik setelah target harian tercapai beberapa hari berturut-turut.
- [ ] **Ekspor CSV**: web & Windows → file `lazy-breaker-sesi-YYYY-MM-DD.csv` terunduh dan terbuka rapi di Excel (huruf Indonesia benar). **Android**: catat apakah unduhan berhasil (WebView mungkin perlu penanganan khusus).
- [ ] Mode gelap & terang: grafik, heatmap, dan cincin tetap terbaca.

## Ruang (fondasi)
- [ ] Akun baru: board "Papan Utama" otomatis ada; semua kartu & sesi tersimpan di Ruang Pribadi (cek di Supabase Studio: kolom `space_id` terisi).
