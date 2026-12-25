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

## Tugas dan papan (HP & desktop)
- [ ] **Tugasku**: buka Produktif › Tugas, tulis tugas baru, tekan **Tambah** → langsung ada di atas. Tekan lingkarannya → selesai, dan **Urungkan** mengembalikannya.
- [ ] **Geser tugas dengan jari** (Android): buka satu papan, tahan tugas ±¼ detik lalu geser ke kolom lain. Menggulir papan ke samping tanpa menahan **tidak** ikut menggeser tugas.
- [ ] **Geser kolom**: ikon pengaturan di judul kolom › **Geser ke kiri / kanan** (jari), atau tarik judulnya (mouse).
- [ ] Tugas yang digeser ke kolom **Selesai** dicoret; dikembalikan → tidak selesai lagi.
- [ ] **Keyboard** (desktop): Tab ke pegangan ⠿ tugas (muncul saat difokus) → Spasi → panah → Spasi; Enter pada judulnya tetap membuka rincian.
- [ ] Rincian tugas di HP: isian tidak tertutup papan ketik saat menulis catatan atau checklist. Ubah judulnya lalu tutup dengan X → tersimpan, ada **Urungkan**.
- [ ] Tugas bertenggat hari ini muncul di **Hari Ini**; pengingat tenggat 1 jam sebelumnya muncul (Android/Windows) dan membuka Hari Ini.

## Timer
- [ ] **Mulai fokus** → pilih jenis → **Mulai**: bar timer tampil di atas di semua layar (pindah ke Jadwal, Buku, Pengaturan: bar tetap ada).
- [ ] ▶ di tugas yang sudah punya jenis langsung mulai; tugas tanpa jenis membuka pilihan jenis.
- [ ] **Jeda** → angka berhenti; **Lanjut** → angka jalan lagi dari titik jeda.
- [ ] **Ingatkan istirahat**: nyalakan saklarnya, tekan **Mulai**, lalu **kunci layar HP**. Setelah 25 menit ada notifikasi "Waktunya istirahat", 5 menit kemudian "Istirahat selesai". Ketuk → tab Fokus terbuka. Menit istirahat **tidak** masuk lamanya, dan tidak muncul pertanyaan "Tadi sempat berhenti?".
- [ ] Tekan **Selesai** atau **Jeda** sebelum 25 menit → pengingatnya batal.
- [ ] **Tutup aplikasi lalu buka lagi** (Android: geser dari Recent; web: tutup tab) → sesi masih berjalan, angka benar.
- [ ] **Dialog selesai**: ubah jenis, isi catatan, pilih seberapa fokus 1–5, **Simpan**. Coba juga **Belum selesai** dan **Buang** (konfirmasi muncul, waktunya tidak tercatat).
- [ ] **Selesaikan yang tadi dulu?**: saat timer berjalan, tekan ▶ di tugas lain → dialog muncul → **Simpan, lalu mulai** → yang lama tersimpan, yang baru berjalan.
- [ ] **Dua perangkat**: mulai sesi di HP, lalu (tanpa menyelesaikannya) mulai sesi di web. Setelah sinkron (≤ 30 detik / buka ulang app), hanya sesi **terbaru** yang berjalan; sesi lama berakhir tepat saat sesi baru dimulai.
- [ ] **Lupa matikan**: Pengaturan bawaan 4 jam. (Opsional, lama) biarkan sesi tanpa menyentuh aplikasi > 4 jam → muncul "Masih jalan?"; tanpa jawaban sampai batasnya, sesi berhenti di **interaksi terakhir**, bukan di jam sekarang.

## Catat manual & pengaturan
- [ ] **Catat manual** kemarin 19.00 sampai 20.00 → muncul di Fokus dan di Perkembangan pada hari kemarin.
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
