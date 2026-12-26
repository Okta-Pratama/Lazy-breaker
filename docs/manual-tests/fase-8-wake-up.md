# Uji Manual: Fase 8 — Wake Up (Android)

Tes otomatis sudah mencakup bagian-bagian berikut:

- **Logika jadwal di core (Vitest):** jam tetap, tertaut jadwal, tertaut sholat, horizon 7 hari, dan ringkasan statistik.
- **Konfigurasi native:** sinkron `wake_logs` dan check-in (done/late/missed).
- **Layar React:** daftar, form, izin, layar pagi, dan langkah 7 onboarding.
- **JUnit Kotlin:**
  - parser konfigurasi dan perencana waktu bunyi;
  - kebijakan volume, headset, dan timeout;
  - matematika;
  - liveness wajah (tahan mata terbuka lalu kedip/menoleh);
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
3. Masuk ke Lazybreaker, lalu buka **Alarm**. (Di layar tidak ada lagi nama "Wake Up": menunya **Alarm**, di PC **Alarm & Kunci**.)
4. Siapkan headset (kabel atau Bluetooth).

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
- [ ] Akun baru → onboarding sampai **Selesai** → tombol untuk mengatur alarm membuka *Izin alarm*.
- [ ] *Alarm tepat waktu*:
  - penjelasan tampil **sebelum** layar pengaturan Android;
  - setelah izin diberikan dan kembali ke aplikasi, langkahnya maju sendiri dan tertulis "Alarm tepat waktu sudah diizinkan."
- [ ] *Tampil penuh saat terkunci* (Android 14+): membuka pengaturan full-screen intent. Di Android ≤ 13 langsung berstatus diberikan.
- [ ] *Notifikasi* (Android 13+) dan *Kamera*: dialog izin sistem muncul setelah layar penjelasan.
- [ ] Cabut izin alarm tepat di pengaturan → kembali ke **Alarm** → "Izin belum lengkap…" muncul di atas daftar alarm.

## B. Membuat alarm & uji bunyi
- [ ] Alarm → tombol pengaturan → **Uji bunyi** → alarm berbunyi ±5 detik dengan volume penuh, lalu berhenti sendiri. Volume HP kembali seperti semula.
- [ ] Buat alarm **Jam tetap** 2 menit lagi, cara mematikan **Soal hitungan saja**, lalu tunggu:
  - layar alarm muncul;
  - setelah 3 soal benar, bunyi berhenti dan **Layar pagi** terbuka;
  - layar pagi berisi kegiatan pertama dengan tombol "Mulai hari", lalu daftar "Setelah itu".
- [ ] Tutup tanpa mematikan: buka **Hari Ini**. Ada check-in Wake Up **done**, dan **Alarm → Waktu Santai → Jatah hari ini** memuat *Bangun tepat waktu* +5 mnt.
- [ ] Alarm **Ikut jadwal**: pilih jadwal Tidur, lalu "10 mnt sebelum bangun". Kalimat "Berbunyi …" di atas Simpan sesuai.
- [ ] Alarm **Ikut sholat** (Subuh): jamnya cocok dengan jadwal sholat di **Jadwal**.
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
- [ ] Volume naik bertahap sesuai pengaturan *Volume di awal*, dan HP bergetar bila *Getar* aktif.
- [ ] **Headset tersambung** → volume dibatasi, tidak penuh.
- [ ] **Telepon masuk** saat alarm berbunyi → bunyi alarm berhenti selama panggilan, lalu lanjut setelah panggilan selesai.
- [ ] **Timeout.** Set *Berhenti sendiri setelah* 1 menit dan biarkan. Hasilnya:
  - bunyi berhenti;
  - notifikasi "Kamu melewatkan alarm" muncul;
  - check-in tercatat **missed**, tanpa bonus.

## E. Tantangan wajah (08 §5) — frame tidak disimpan atau dikirim
- [ ] **Wajah.** Hadap kamera depan dengan mata terbuka → muncul "tahan" → lalu "kedipkan mata atau tolehkan kepala" → kedip → lulus.
- [ ] **Wajah dengan foto.** Arahkan kamera ke foto wajah di HP lain:
  - tantangan **tidak** lulus (berhenti di langkah kedip);
  - setelah 90 detik, tombol "Ganti dengan soal hitungan" muncul.
- [ ] **Urutan.** "Wajah, lalu soal hitungan" → teks "Tantangan x dari y" benar. "Salah satunya, berganti tiap pagi" → hanya satu tantangan.
- [ ] **Snooze.** Pilih "Boleh 1 kali, 5 menit" dengan "Wajah, lalu soal hitungan":
  - setelah wajah lulus, tombol "Tunda 5 menit" muncul;
  - tekan → alarm berbunyi lagi 5 menit kemudian;
  - check-in **late**, tanpa bonus.
- [ ] **Privasi.** Selama tantangan, mode pesawat tidak mengganggu karena deteksi wajah berjalan di HP. Tidak ada file gambar baru di galeri atau di penyimpanan aplikasi.

## F. Fallback (08 §6)
- [ ] **Izin kamera ditolak** (cabut di pengaturan aplikasi) → layar alarm menampilkan pemberitahuan cadangan, dan tantangan wajah diganti soal hitungan.
- [ ] **Ruangan gelap.** Matikan lampu saat tantangan wajah:
  - layar menjadi putih dan kecerahan penuh;
  - setelah ±60 detik gelap, tombol "Ganti dengan soal hitungan" muncul.
- [ ] **90 detik tanpa kemajuan** (tutup kamera dengan jari, atau hadapkan ke foto wajah) → "Ganti dengan soal hitungan" → bunyi mati. Di statistik tercatat sebagai *fallback*.
- [ ] **Baterai < 5%** (tunggu baterai hampir habis, atau gunakan `adb shell dumpsys battery set level 4`) → tantangan wajah langsung diganti soal hitungan. Kembalikan dengan `adb shell dumpsys battery reset`.
- [ ] **Mode Sakit** di pengaturan Alarm & Kunci → alarm berikutnya hanya soal hitungan, dengan teks Mode Sakit di layar alarm.

## G. Statistik & sinkron
- [ ] Alarm → **30 hari terakhir** menampilkan berapa kali tepat waktu, rata-rata sampai alarmnya mati, dan tantangan yang paling lama, setelah beberapa alarm.
- [ ] Login akun yang sama di web → riwayat `wake_logs` dan check-in Wake Up muncul.

## Hasil
| Tanggal | HP / Android | Bagian | Hasil | Catatan |
|---|---|---|---|---|
| | | | | |
