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
4. Masuk ke Lazy Breaker, buka **Lazy Guard**.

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
- [ ] **Atur Lazy Guard** → layar *Cara kerja*. Teks privasi dan daftar aplikasi aman terbaca.
- [ ] *Akses Penggunaan*: penjelasan tampil **sebelum** layar pengaturan Android. Tidak ada tombol Lanjut/Lewati sampai izin diberikan. Beri izin → kembali → "Izin sudah diberikan".
- [ ] *Tampil di Atas*: sama seperti di atas.
- [ ] *Notifikasi* (Android 13+): dialog izin sistem muncul; boleh dilewati.
- [ ] *Jaga Guard tetap menyala*: panduan sesuai **merek HP yang dipakai** (Xiaomi/Samsung/Oppo/…); tombol optimasi baterai membuka dialog sistem; tautan dontkillmyapp.com terbuka di browser.
- [ ] *Pilih aplikasi*: game/sosial/video sudah tercentang, aplikasi bank tidak. Telepon, SMS, Maps, launcher, Pengaturan, dan Lazy Breaker **tidak ada** di daftar. Ikon aplikasi tampil.
- [ ] *Jatah dasar*: isi 1 (supaya cepat habis untuk tes B), simpan.
- [ ] *Coba blokir* → buka game dalam 1 menit → layar blokir uji muncul lalu tertutup sendiri ±10 detik.
- [ ] **Selesai** → kembali ke ringkasan; notifikasi tetap "Lazy Guard aktif" muncul.

## B. Blokir & peringatan
- [ ] Jatah 6 menit, main game: peringatan **5 menit** dan **1 menit** muncul sebagai notifikasi.
- [ ] Jatah habis → layar blokir menutupi game. Tombol kembali (gesture) **tidak** membuka game lagi.
- [ ] Di layar blokir: **Mulai fokus 25 menit** membuka Lazy Breaker di Produktif dengan lembar mulai sesi terbuka.
- [ ] Ringkasan Guard: cincin sisa 0, "Kenapa kuotaku segini?" menampilkan jatah dasar & tambahan.
- [ ] Batas per aplikasi: di **Aplikasi dibatasi** isi batas 1 menit untuk satu aplikasi yang jatah umumnya masih ada → aplikasi itu terblokir setelah 1 menit, aplikasi lain tidak.
- [ ] Selesaikan sesi produktif 30 menit → Waktu Santai bertambah (baris *Dari waktu produktif hari ini*) dan game bisa dibuka lagi.

## C. Jadwal, darurat, tidur
- [ ] Buat event dengan Guard **Fokus** mulai 2 menit lagi → saat mulai, game terkunci walau jatah masih ada.
- [ ] Di layar blokir fokus: **Akses darurat** → hitung mundur, centang komitmen, buka → game terbuka 5 menit lalu terkunci lagi. Besok, ledger memuat penalti pemakaian darurat.
- [ ] Batas darurat per hari tercapai → tombol darurat tidak tersedia.
- [ ] Event **Ketat** (atau jam tidur): game terkunci, **tanpa** tombol darurat.
- [ ] Kartu *Kunci berikutnya* di ringkasan menampilkan event tersebut.

## D. Lazy Lock
- [ ] Set jam cek Lazy Lock ke beberapa menit lagi, progres hari ini < syarat → game terkunci pada jam itu (alasan Lazy Lock, tanpa darurat). Ringkasan menunjukkan **Terkunci**.
- [ ] Selesaikan sesi produktif ≥ 25 menit → kunci terbuka; ringkasan menunjukkan **Aman**.

## E. Sesi fokus
- [ ] Timer produktif berjalan dengan *kunci fokus* aktif → game terkunci.
- [ ] Matikan kunci fokus, timer berjalan, buka game → sesi berakhir pada detik itu; saat kembali ke Lazy Breaker muncul **Sesi dihentikan** dengan pilihan **Lanjutkan sesi**.

## F. Aplikasi yang tidak boleh terblokir
- [ ] Dengan jatah habis **dan** saat event Ketat: Telepon, SMS, Maps, aplikasi bank (tambahkan di *Pengaturan → Lazy Guard → Selalu diizinkan*), dan Lazy Breaker tetap terbuka normal.
- [ ] Panggilan masuk saat game terblokir tetap bisa diangkat.

## G. Ketahanan
- [ ] Restart HP → tanpa membuka aplikasi, notifikasi Guard muncul lagi dalam ±1 menit dan game tetap terblokir. Simulasi lewat adb:
  ```powershell
  adb shell am broadcast -a android.intent.action.BOOT_COMPLETED -p com.oktapratama.lazybreaker
  ```
- [ ] Swipe Lazy Breaker dari *recent* → Guard tetap berjalan (`dumpsys activity services`).
- [ ] Paksa berhenti (*Info aplikasi → Paksa berhenti*), buka lagi aplikasinya → Statistik menghitung waktu Guard mati; besok ada penalti Guard dimatikan.
- [ ] Cabut izin Akses Penggunaan → dalam ≤15 menit muncul notifikasi izin dicabut; ringkasan menampilkan **Izin Lazy Guard dicabut**; event `permission_revoked` tersinkron.
- [ ] Doze: layar mati, lalu
  ```powershell
  adb shell dumpsys deviceidle force-idle
  ```
  bangunkan HP (`adb shell dumpsys deviceidle unforce`), buka game → tetap terblokir.
- [ ] Ganti zona waktu di Pengaturan → Guard tetap berjalan, hari produktif mengikuti zona baru.

## H. Sinkron
- [ ] Setelah bermain, buka Lazy Breaker di web/Windows → **Lazy Guard** menampilkan pemakaian yang sama (menit, statistik per aplikasi).
- [ ] Mode pesawat saat bermain → online lagi → pemakaian menyusul tanpa dobel.

## I. Baterai
- [ ] Setelah 24 jam pemakaian normal dengan Guard menyala: *Pengaturan → Baterai → Penggunaan per aplikasi* — Lazy Breaker **< 3%**. Catat angkanya di sini: ____ %.
