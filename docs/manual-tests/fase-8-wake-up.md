# Uji Manual: Fase 8 — Wake Up (Android)

Tes otomatis sudah mencakup bagian-bagian berikut:

- **Logika jadwal di core (Vitest):** jam tetap, tertaut jadwal, tertaut sholat, horizon 7 hari, dan ringkasan statistik.
- **Konfigurasi native:** sinkron `wake_logs` dan check-in (done/late/missed).
- **Layar React:** daftar, form, izin, layar pagi, dan langkah 7 onboarding.
- **JUnit Kotlin:**
  - parser konfigurasi dan perencana waktu bunyi;
  - kebijakan volume, headset, dan timeout;
  - matematika;
  - liveness wajah, cari benda, hitungan pose, dan dance;
  - pengaman macet 90 detik dan gelap.

Yang di bawah ini hanya bisa dibuktikan di **HP fisik**:

- bunyi saat Doze, layar terkunci, mode senyap, dan Jangan Ganggu (DND);
- reboot;
- kamera dan model AI sungguhan;
- ruangan gelap dan headset.

Centang setelah dicoba. Kalau gagal, catat:

- merek/tipe HP dan versi Android;
- langkah terakhir yang dilakukan;
- potongan `adb logcat` (lihat *Membaca log*).

## Persiapan

1. Siapkan HP Android 8+ dengan **Opsi pengembang → Debugging USB** menyala, lalu sambungkan lewat kabel.
   - Tantangan **cari benda** butuh Android 9+. Di Android 8 tantangan ini otomatis diganti matematika.
2. Build dan pasang aplikasi. Jalankan dari akar repo:
   ```bash
   pnpm android:sync
   ```
   ```bash
   cd apps/app/android && ./gradlew assemblePlayDebug
   ```
   ```bash
   adb install -r apps/app/android/app/build/outputs/apk/play/debug/app-play-debug.apk
   ```
   Varian `sideload` (`assembleSideloadDebug`) juga memakai izin `USE_EXACT_ALARM`, jadi tidak perlu meminta izin alarm tepat.
3. Masuk ke Lazy Breaker, lalu buka **Wake Up**.
4. Siapkan benda untuk tantangan kamera: gelas, botol, atau sikat gigi.
5. Siapkan juga headset (kabel atau Bluetooth).

## Membaca log

```bash
adb logcat -s LazyWake:*
```

Untuk melihat alarm yang terdaftar di sistem, jalankan perintah ini. Harus ada entri `RTC_WAKEUP` dengan `AlarmClock` dari `com.oktapratama.lazybreaker`:

```bash
adb shell dumpsys alarm | grep -A3 lazybreaker
```

Selama alarm berbunyi, perintah ini harus menampilkan `RingService` dengan `isForeground=true` dan tipe `mediaPlayback`:

```bash
adb shell dumpsys activity services com.oktapratama.lazybreaker | grep -A5 RingService
```

## A. Izin & onboarding (08 §2, CLAUDE.md §9)
- [ ] Akun baru → onboarding sampai **Selesai** → tombol **Atur alarm Wake Up sekarang** membuka *Izin Wake Up*.
- [ ] *Alarm tepat waktu*:
  - penjelasan tampil **sebelum** layar pengaturan Android;
  - setelah izin diberikan dan kembali ke aplikasi, muncul "Izin sudah diberikan".
- [ ] *Tampil penuh saat terkunci* (Android 14+): membuka pengaturan full-screen intent. Di Android ≤ 13 langsung berstatus diberikan.
- [ ] *Notifikasi* (Android 13+) dan *Kamera*: dialog izin sistem muncul setelah layar penjelasan.
- [ ] Cabut izin alarm tepat di pengaturan → kembali ke **Wake Up** → banner "Izin belum lengkap…" muncul.

## B. Membuat alarm & uji bunyi
- [ ] **Uji bunyi** → alarm berbunyi ±5 detik dengan volume penuh, lalu berhenti sendiri. Volume HP kembali seperti semula.
- [ ] Buat alarm **Jam tetap** 2 menit lagi, tantangan **Matematika**, lalu tunggu:
  - layar alarm muncul;
  - setelah 3 soal benar, bunyi berhenti dan **Layar pagi** terbuka;
  - layar pagi berisi sapaan, sholat berikutnya, 3 jadwal, dan tombol "Mulai hari".
- [ ] Tutup tanpa mematikan: buka **Hari Ini**. Ada check-in Wake Up **done**, dan Lazy Guard menampilkan *Bonus bangun +5*.
- [ ] Alarm **Ikut jadwal**: tautkan ke jadwal tidur dengan patokan "Saat selesai" dan geser −10 menit. Teks "Berbunyi …" sesuai.
- [ ] Alarm **Ikut waktu sholat** (Subuh): jamnya cocok dengan jadwal sholat di **Jadwal**.
- [ ] Ubah alarm dari **web** (laptop) → buka aplikasi di HP → jam bunyi di `dumpsys alarm` ikut berubah.

## C. Penjadwalan tahan banting (08 §3)
- [ ] **Doze.** Pasang alarm 5 menit lagi, matikan layar, lalu jalankan:
  ```bash
  adb shell dumpsys deviceidle force-idle
  ```
  Alarm tetap berbunyi tepat waktu (selisih kurang dari 1 menit). Setelah selesai, kembalikan dengan `adb shell dumpsys deviceidle unforce`.
- [ ] **Layar terkunci** (pola/PIN): layar alarm tampil **di atas** layar kunci, dan layar ikut menyala.
- [ ] **Mode senyap** dan **Jangan Ganggu**: alarm tetap berbunyi. Alarm memakai aliran suara alarm, bukan nada dering.
- [ ] **Reboot.** Pasang alarm 5 menit lagi, reboot HP, dan **jangan buka** Lazy Breaker. Alarm tetap berbunyi.
- [ ] **Ganti zona waktu.** Ubah zona di Pengaturan → Tanggal & waktu, lalu cek `dumpsys alarm`. Alarm jam tetap tetap di jam lokal yang sama.
- [ ] **Update aplikasi.** Jalankan `adb install -r …` dengan APK baru. Alarm tetap terdaftar tanpa membuka aplikasi.
- [ ] Swipe aplikasi dari daftar recent → alarm tetap berbunyi.

## D. Saat berbunyi (08 §4)
- [ ] Tombol kembali/gesture **tidak** menutup layar alarm.
- [ ] Volume naik bertahap sesuai pengaturan *Naik bertahap*, dan HP bergetar bila *Getar* aktif.
- [ ] **Headset tersambung** → volume dibatasi, tidak penuh.
- [ ] **Telepon masuk** saat alarm berbunyi → bunyi alarm berhenti selama panggilan, lalu lanjut setelah panggilan selesai.
- [ ] **Timeout.** Set *Berhenti sendiri setelah* 1 menit dan biarkan. Hasilnya:
  - bunyi berhenti;
  - notifikasi "Kamu melewatkan alarm" muncul;
  - check-in tercatat **missed**, tanpa bonus.

## E. Tantangan kamera (08 §5) — frame tidak disimpan atau dikirim
- [ ] **Wajah.** Hadap kamera depan dengan mata terbuka → muncul "tahan" → lalu "kedipkan mata atau tolehkan kepala" → kedip → lulus.
- [ ] **Wajah dengan foto.** Arahkan kamera ke foto wajah di HP lain:
  - tantangan **tidak** lulus (berhenti di langkah kedip);
  - setelah 90 detik, tombol "Ganti tantangan" muncul.
- [ ] **Cari benda** (Android 9+): kamera belakang terbuka dan diminta satu benda acak dari pilihan → tunjukkan benda itu ±1 detik → lulus. Benda lain tidak membuat lulus.
- [ ] **Pose** (angkat tangan ×10 dan squat ×10):
  - bila badan terlalu dekat, muncul "Mundur sampai kepala dan kedua tangan terlihat";
  - hitungan naik per gerakan.
- [ ] **Dance.** Musik ketukan dance menggantikan suara alarm. Tiru 4 pose, masing-masing ditahan 2 detik → lulus, lalu suara alarm kembali.
- [ ] **Urutan.** Alarm dengan beberapa tantangan dan mode "Semua berurutan" → teks "Langkah x dari y" benar.
- [ ] **Snooze.** Aktifkan tunda 1× · 5 menit dengan tantangan wajah + matematika:
  - setelah wajah lulus, tombol "Tunda 5 menit" muncul;
  - tekan → alarm berbunyi lagi 5 menit kemudian;
  - check-in **late**, tanpa bonus.
- [ ] **Privasi.** Selama tantangan, mode pesawat tidak mengganggu karena semua model berjalan di HP. Tidak ada file gambar baru di galeri atau di penyimpanan aplikasi.

## F. Fallback (08 §6)
- [ ] **Izin kamera ditolak** (cabut di pengaturan aplikasi) → layar alarm menampilkan pemberitahuan cadangan, dan tantangan kamera diganti matematika.
- [ ] **Ruangan gelap.** Matikan lampu saat tantangan wajah/pose:
  - layar menjadi putih dan kecerahan penuh;
  - setelah ±60 detik gelap, tombol "Ganti tantangan" muncul.
- [ ] **Gelap saat cari benda** → senter menyala, lalu padam saat tantangan selesai.
- [ ] **90 detik tanpa kemajuan** (diam saja di tantangan pose) → "Ganti tantangan" → matematika → bunyi mati. Di statistik tercatat sebagai *fallback*.
- [ ] **Baterai < 5%** (tunggu baterai hampir habis, atau gunakan `adb shell dumpsys battery set level 4`) → tantangan kamera langsung diganti matematika. Kembalikan dengan `adb shell dumpsys battery reset`.
- [ ] **Mode Sakit** di Wake Up → alarm berikutnya hanya matematika, dengan teks Mode Sakit di layar alarm.

## G. Statistik & sinkron
- [ ] Kartu statistik Wake Up menampilkan rasio tepat waktu, rata-rata waktu sampai bangun, dan tantangan tersulit setelah beberapa alarm.
- [ ] Login akun yang sama di web → riwayat `wake_logs` dan check-in Wake Up muncul.

## Hasil
| Tanggal | HP / Android | Bagian | Hasil | Catatan |
|---|---|---|---|---|
| | | | | |
