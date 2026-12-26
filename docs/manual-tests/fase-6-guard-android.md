# Uji Manual: Fase 6 — Lazy Guard Android

Tes otomatis sudah mencakup mesin kuota, `decideBlock` (48 kasus fixture, dijalankan di Vitest **dan**
JUnit), pelacakan pemakaian, sinkron ledger/pemakaian, dan alur layar (onboarding, ringkasan,
statistik, pengaturan). Yang di bawah ini hanya bisa dibuktikan di **HP fisik**: izin sistem,
layar blokir di atas aplikasi lain, reboot, Doze, dan baterai.

Centang setelah dicoba. Kalau gagal, catat merek/tipe HP, versi Android, langkah terakhir, dan
potongan `adb logcat` (lihat bagian *Membaca log*).

## Persiapan

1. HP Android 8+ dengan **Opsi pengembang → Debugging USB** menyala, tersambung lewat kabel.
2. Build dan pasang (dari akar repo):
   ```powershell
   pnpm --dir apps/app build
   pnpm --dir apps/app exec cap sync android
   cd apps/app/android
   ./gradlew "-Dorg.gradle.java.home=C:/Program Files/Microsoft/jdk-21.0.13.103-hotspot" assemblePlayDebug
   adb install -r app/build/outputs/apk/play/debug/app-play-debug.apk
   ```
   Varian `sideload` (`assembleSideloadDebug`) isinya sama; bedanya hanya `BuildConfig.STORE`.
3. Siapkan minimal satu game, satu media sosial, satu aplikasi bank, dan pastikan aplikasi
   Telepon, SMS, dan Maps ada.
4. Masuk ke Lazybreaker, buka **Alarm** → bagian **Kunci aplikasi**. (Nama "Lazy Guard", "Lazy Lock", dan "Akses darurat" tidak dipakai lagi di layar: **kunci aplikasi**, **Kunci malam**, **Buka darurat**.)

## Membaca log

```powershell
adb logcat -s LazyGuard:*
```
Status service dan pemakaian dari sisi sistem:
```powershell
adb shell dumpsys activity services com.oktapratama.lazybreaker
adb shell dumpsys usagestats | Select-String com.mobile.legends
```
`dumpsys activity services` harus menampilkan `GuardService` dengan `isForeground=true` dan tipe
`specialUse` selama Guard menyala.

## A. Onboarding (04 §6)
- [ ] **Atur kunci aplikasi** → layar *Cara kerja kunci aplikasi*. Teks privasi dan daftar aplikasi aman terbaca.
- [ ] *Akses penggunaan*: penjelasan tampil **sebelum** layar pengaturan Android. Tidak ada tombol Lanjut/Lewati sampai izin diberikan. Beri izin → kembali → maju sendiri ke langkah berikutnya. Kembali tanpa memberi izin → "Belum diizinkan…".
- [ ] *Tampil di atas aplikasi lain*: sama seperti di atas.
- [ ] *Notifikasi* (Android 13+): dialog izin sistem muncul; boleh dilewati.
- [ ] *Jaga kunci tetap menyala*: panduan sesuai **merek HP yang dipakai** (Xiaomi/Samsung/Oppo/…); tombol optimasi baterai membuka dialog sistem; tautan dontkillmyapp.com terbuka di browser.
- [ ] *Pilih aplikasi*: game/sosial/video sudah tercentang, aplikasi bank tidak. Telepon, SMS, Maps, launcher, Pengaturan, dan Lazy Breaker **tidak ada** di daftar. Ikon aplikasi tampil.
- [ ] *Waktu Santai tiap hari*: pilih yang paling kecil, 15 menit. Untuk tes B, beri batas 15 menit juga di satu aplikasi supaya cepat habis.
- [ ] **Coba kunci** → buka game dalam 1 menit → layar kuncinya muncul lalu tertutup sendiri ±10 detik.
- [ ] **Selesai** → kembali ke halaman Alarm; notifikasi tetap "Kunci aplikasi menyala" muncul.

## B. Blokir & peringatan
- [ ] Jatah 15 menit, main game: peringatan **5 menit** dan **1 menit** muncul sebagai notifikasi.
- [ ] Jatah habis → layar blokir menutupi game. Tombol kembali (gesture) **tidak** membuka game lagi.
- [ ] Di layar blokir: **Mulai fokus 25 menit** membuka Lazy Breaker di Produktif dengan lembar mulai sesi terbuka.
- [ ] Alarm → **Kunci aplikasi** menulis "Sisa 0 mnt" atau "Lewat …". Ketuk **Waktu Santai**: "Jatah hari ini" menampilkan jatah harian dan tambahannya.
- [ ] Batas per aplikasi: di **Aplikasi yang dibatasi** ketuk satu aplikasi → *Paling lama sehari* 15 menit, dengan jatah umum yang lebih besar → aplikasi itu terkunci setelah 15 menit, yang lain tidak. **Selalu terkunci** → tidak bisa dibuka sama sekali.
- [ ] Selesaikan sesi produktif 30 menit → Waktu Santai bertambah (baris *Dari fokus hari ini*) dan game bisa dibuka lagi.

## C. Jadwal, darurat, tidur
- [ ] Buat event dengan Guard **Fokus** mulai 2 menit lagi → saat mulai, game terkunci walau jatah masih ada.
- [ ] Di layar kunci jadwal fokus: **Buka darurat** → hitung mundur, centang, **Buka sekarang** → game terbuka 5 menit lalu terkunci lagi. Besok, "Jatah hari ini" memuat *Buka darurat kemarin*.
- [ ] Batas darurat per hari tercapai → tombol darurat tidak tersedia.
- [ ] Event **Ketat** (atau jam tidur): game terkunci, **tanpa** tombol darurat.
- [ ] Di Produktif → Jadwal, jadwal itu bertanda gembok.

## D. Kunci malam (Lazy Lock)
- [ ] Pengaturan → Alarm & Kunci → **Kunci malam** → Ubah aturannya → *Mulai jam* beberapa menit lagi, dan hari itu belum cukup fokus → game terkunci pada jam itu ("Kunci malam aktif", tanpa Buka darurat). Halaman Alarm menulis "Kunci malam aktif".
- [ ] Selesaikan fokus 25 menit → kunci terbuka, dan tulisan "Kunci malam aktif" hilang.

## E. Sesi fokus
- [ ] Timer produktif berjalan dengan *kunci fokus* aktif → game terkunci.
- [ ] Matikan kunci fokus, timer berjalan, buka game → sesi berakhir pada detik itu; saat kembali ke Lazy Breaker muncul **Fokus dihentikan** dengan pilihan **Lanjut fokus**.

## F. Aplikasi yang tidak boleh terblokir
- [ ] Dengan jatah habis **dan** saat event Ketat: Telepon, SMS, Maps, aplikasi bank (tambahkan di *Pengaturan → Alarm & Kunci → Selalu boleh dibuka*), dan Lazy Breaker tetap terbuka normal.
- [ ] Panggilan masuk saat game terblokir tetap bisa diangkat.

## G. Ketahanan
- [ ] Restart HP → tanpa membuka aplikasi, notifikasi Guard muncul lagi dalam ±1 menit dan game tetap terblokir. Simulasi lewat adb:
  ```powershell
  adb shell am broadcast -a android.intent.action.BOOT_COMPLETED -p com.oktapratama.lazybreaker
  ```
- [ ] Swipe Lazy Breaker dari *recent* → Guard tetap berjalan (`dumpsys activity services`).
- [ ] Paksa berhenti (*Info aplikasi → Paksa berhenti*), buka lagi aplikasinya → Statistik menghitung waktu Guard mati; besok ada penalti Guard dimatikan.
- [ ] Cabut izin Akses Penggunaan → dalam ≤15 menit muncul notifikasi izin dicabut; halaman Alarm menulis **Izin kunci belum lengkap**; event `permission_revoked` tersinkron.
- [ ] Doze: layar mati, lalu
  ```powershell
  adb shell dumpsys deviceidle force-idle
  ```
  bangunkan HP (`adb shell dumpsys deviceidle unforce`), buka game → tetap terblokir.
- [ ] Ganti zona waktu di Pengaturan Android, lalu tekan **Ganti ke …** di Hari Ini → kunci tetap berjalan, dan harinya berganti mengikuti zona baru.

## H. Sinkron
- [ ] Setelah bermain, buka Lazybreaker di web/Windows → **Alarm & Kunci** menampilkan pemakaian yang sama (menit, statistik per aplikasi).
- [ ] Mode pesawat saat bermain → online lagi → pemakaian menyusul tanpa dobel.

## I. Baterai
- [ ] Setelah 24 jam pemakaian normal dengan Guard menyala: *Pengaturan → Baterai → Penggunaan per aplikasi* — Lazy Breaker **< 3%**. Catat angkanya di sini: ____ %.
