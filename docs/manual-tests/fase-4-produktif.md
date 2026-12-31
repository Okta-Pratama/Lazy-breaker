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
- [ ] **Tulis cepat**: buka Produktif › Tugas, tulis tugas baru, tekan **Tambah** → langsung ada paling atas di **Akan Dikerjakan**. Tekan lingkarannya → pindah ke Selesai, dan **Urungkan** mengembalikannya.
- [ ] **Dari tim**: minta anggota tim menugaskan satu tugas kepadamu → muncul di kolom **Dari tim** (PC paling kiri, HP di bawah kolom yang belum selesai). Diselesaikan di sini → selesai juga di papan timnya.
- [ ] **Geser tugas dengan jari** (Android): Produktif › Tugas, tahan tugas ±¼ detik lalu geser ke kolom di atas atau di bawahnya. Menggulir halaman tanpa menahan **tidak** ikut menggeser tugas.
- [ ] **Gunung** (About #273): selesaikan satu tugas hari ini → angkanya naik dan jalur kuningnya bertambah satu titik. Mulai fokus → api unggun menyala, Selesai → padam.
- [ ] **Papan tim** (About #274): tiap tugas menulis nama yang mengerjakan, milikmu bertepi biru dengan tulisan **Kamu**, yang kosong **Belum ada yang ambil**.
- [ ] **Geser kolom**: ikon pengaturan di judul kolom › **Geser ke kiri / kanan** (jari), atau tarik judulnya (mouse).
- [ ] Tugas yang digeser ke kolom **Selesai** dicoret; dikembalikan → tidak selesai lagi.
- [ ] **Keyboard** (desktop): Tab ke pegangan ⠿ tugas (muncul saat difokus) → Spasi → panah → Spasi; Enter pada judulnya tetap membuka rincian.
- [ ] Rincian tugas di HP: isian tidak tertutup papan ketik saat menulis catatan atau checklist. Ubah judulnya lalu tutup dengan X → tersimpan, ada **Urungkan**.
- [ ] Tugas bertenggat hari ini muncul di **Hari Ini**; pengingat tenggat 1 jam sebelumnya muncul (Android/Windows) dan membuka Hari Ini.

## Timer
- [ ] **Mulai fokus** → pilih jenis → **Mulai**: bar timer tampil di atas di semua layar (pindah ke Jadwal, Buku, Pengaturan: bar tetap ada).
- [ ] ▶ di tugas → tugasnya pindah ke **Sedang Dikerjakan** dan menulis waktu yang berjalan. **Selesai** › **Sudah selesai** › **Simpan** → pindah ke kolom Selesai.
- [ ] ▶ di tugas yang sudah punya jenis langsung mulai; tugas tanpa jenis membuka pilihan jenis.
- [ ] **Jeda** → angka berhenti; **Lanjut** → angka jalan lagi dari titik jeda.
- [ ] **Ingatkan istirahat**: nyalakan saklarnya, tekan **Mulai**, lalu **kunci layar HP**. Setelah 25 menit ada notifikasi "Waktunya istirahat", 5 menit kemudian "Istirahat selesai". Ketuk → tab Tugas terbuka. Menit istirahat **tidak** masuk lamanya, dan tidak muncul pertanyaan "Tadi sempat berhenti?".
- [ ] Tekan **Selesai** atau **Jeda** sebelum 25 menit → pengingatnya batal.
- [ ] **Tutup aplikasi lalu buka lagi** (Android: geser dari Recent; web: tutup tab) → sesi masih berjalan, angka benar.
- [ ] **Dialog selesai**: ubah jenis, isi catatan, pilih seberapa fokus 1–5, **Simpan**. Coba juga **Lanjut dulu** dan **Buang** (konfirmasi muncul, waktunya tidak tercatat).
- [ ] **Selesaikan yang tadi dulu?**: saat timer berjalan, tekan ▶ di tugas lain → dialog muncul → **Simpan, lalu mulai** → yang lama tersimpan, yang baru berjalan.
- [ ] **Dua perangkat**: mulai sesi di HP, lalu (tanpa menyelesaikannya) mulai sesi di web. Setelah sinkron (≤ 30 detik / buka ulang app), hanya sesi **terbaru** yang berjalan; sesi lama berakhir tepat saat sesi baru dimulai.
- [ ] **Lupa matikan**: Pengaturan bawaan 4 jam. (Opsional, lama) biarkan sesi tanpa menyentuh aplikasi > 4 jam → muncul "Masih jalan?"; tanpa jawaban sampai batasnya, sesi berhenti di **interaksi terakhir**, bukan di jam sekarang.

## Catat manual & pengaturan
- [ ] **Catat manual** kemarin 19.00 sampai 20.00 → muncul di Fokus dan di Perkembangan pada hari kemarin.
- [ ] Waktu di masa depan atau > 30 hari lalu ditolak dengan pesan jelas.
- [ ] **Perkembangan**: ketuk **Fokus hari ini** di Target, pilih 4 jam, Simpan → garis target, skor, dan Hari Ini memakai target baru.
- [ ] Tambah jenis "Mengaji" dengan ikon & warna → bisa dipilih saat mulai sesi; jenis bawaan tidak punya tombol hapus.
- [ ] **Tambah target** untuk Membaca, tiap minggu, 5 jam → tampil di daftar. Membuat yang sama sekali lagi ditolak dengan alasannya. Ketuk targetnya untuk mengubah atau menghapus.

## Perkembangan & skor
- [ ] **7 hari terakhir** cocok dengan catatan waktu di Produktif, dan **Minggu lalu** menampilkan Senin sampai Minggu sebelumnya.
- [ ] **Kebun fokus**: hari yang lebih lama fokusnya lebih tinggi, yang mencapai target berbunga, dan hari kosong hanya tanah. Di HP, ketuk satu hari → tulisan di bawahnya berganti ke hari itu. Garis putus-putusnya target harian.
- [ ] Hapus satu jenis yang pernah dipakai (Pengaturan › Fokus) → waktunya tetap ada di Perkembangan, dengan namanya.
- [ ] **Skor** berubah setelah sesi selesai. Rinciannya menampilkan yang berlaku hari itu: Waktu fokus; Jadwal wajib bila sudah ada yang lewat; Sholat bila lokasinya diisi; Bangun tepat waktu bila alarmnya berbunyi; Waktu Santai bila ada aplikasi yang dibatasi. Jumlah bagiannya sama dengan skornya.
- [ ] **12 minggu terakhir**: ketuk satu kotak → tanggal dan waktunya tertulis. "Berturut-turut sekarang" naik setelah target harian tercapai beberapa hari berturut-turut.
- [ ] **Unduh catatan waktu**: web & Windows → file `lazybreaker-catatan-waktu-YYYY-MM-DD.csv` terunduh, muncul kabar "tersimpan", dan terbuka rapi di Excel (huruf Indonesia benar). **Android**: lembar bagikan muncul dengan filenya.
- [ ] Mode gelap & terang: batang, kotak 12 minggu, dan takaran tetap terbaca.

## Ruang (fondasi)
- [ ] Akun baru: board "Papan Utama" otomatis ada; semua kartu & sesi tersimpan di Ruang Pribadi (cek di Supabase Studio: kolom `space_id` terisi).
