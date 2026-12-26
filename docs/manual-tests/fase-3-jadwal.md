# Uji Manual Fase 3: Jadwal & Pengingat

Hal di bawah ini **tidak bisa diuji otomatis**: butuh HP fisik, reboot, Doze, atau Windows sungguhan.
Centang setelah dicoba. Kalau ada yang gagal, catat merek/versi Android dan langkah terakhir.

## Persiapan
1. Build APK: `pnpm android:sync`, lalu di `apps/app/android`: `./gradlew assembleDebug`
   (butuh `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`). APK: `apps/app/android/app/build/outputs/apk/debug/app-debug.apk`.
2. Pasang ke HP (salin APK atau `adb install -r app-debug.apk`), masuk dengan akunmu.
3. Pengaturan › Jadwal & Sholat › **Perbarui lokasi** agar waktu sholat muncul.

## Android
- [ ] **Layar penjelasan izin**: buat satu jadwal, buka Hari Ini → kartu "Pengingat" menjelaskan alasannya **sebelum** dialog izin Android muncul. Tekan "Izinkan notifikasi" → dialog sistem → Izinkan.
- [ ] **Alarm tepat waktu** (Android 12+): kartu meminta "Alarm & pengingat" → "Buka pengaturan" → aktifkan → kembali ke app, kartu hilang.
- [ ] **Pengingat biasa**: buat jadwal yang tidak berulang, mulai 12 menit lagi, pengingat 10 menit → notifikasi muncul ±2 menit lagi, kategori **Jadwal**, teks "Mulai 10 menit lagi · HH.MM".
- [ ] **Tombol Selesai**: tekan Selesai di notifikasi → app terbuka sebentar → di Hari Ini jadwal itu berlabel **Selesai**.
- [ ] **Tombol Tunda 5 mnt**: notifikasi muncul lagi ±5 menit kemudian.
- [ ] **Tombol Lewati**: jadwal berlabel **Dilewati**; pengingat lain untuk kejadian itu tidak muncul lagi.
- [ ] **Persiapan**: buka satu jadwal → **Buat persiapan** (Mandi 15 → Sarapan 20 → Berangkat 30) → notifikasi langkah berkategori **Persiapan** dengan teks "15 menit · berikutnya Sarapan".
- [ ] **Sholat**: notifikasi "Waktunya sholat …" muncul pada waktunya (kategori **Sholat**).
- [ ] **Aplikasi ditutup**: geser aplikasi dari daftar Recent, tunggu pengingat berikutnya → tetap muncul.
- [ ] **Reboot**: jadwalkan pengingat 10 menit lagi, matikan lalu nyalakan HP **tanpa membuka app** → pengingat tetap muncul.
- [ ] **Doze**: layar mati, HP diam ±1 jam (atau `adb shell dumpsys deviceidle force-idle`) → pengingat tetap muncul (boleh telat ≤ beberapa menit bila izin alarm tepat waktu ditolak).
- [ ] **Hemat baterai merek HP** (Xiaomi/Oppo/Vivo/Samsung): jika pengingat hilang setelah app ditutup, set baterai Lazy Breaker ke "Tanpa batasan", lalu ulangi.
- [ ] **Pengaturan kategori**: Pengaturan Android › Aplikasi › Lazy Breaker › Notifikasi → ada kategori Jadwal, Sholat, dan Persiapan.
- [ ] **Keluar akun** → tidak ada pengingat lagi.
- [ ] **Tampilan**: Hari Ini, Jadwal (Hari geser per hari, Agenda, Bulan), formulir jadwal, dan persiapan nyaman di layar HP. Saat mengetik, tombol **Simpan** tetap terlihat di atas papan ketik; tidak tertutup status bar/bar navigasi.

## Windows (Tauri)
- [ ] `pnpm desktop:dev` (atau `pnpm desktop:build`), masuk, buat jadwal yang tidak berulang 3 menit lagi dengan pengingat 0/1 menit.
- [ ] Toast Windows muncul pada waktunya.
- [ ] Minimalkan jendela → toast tetap muncul. (Saat ini tombol tutup ✕ menutup aplikasi; "tutup = sembunyi ke tray" datang di Fase 7 bersama autostart.)
- [ ] Keluar penuh dari tray → tidak ada toast (diharapkan; autostart di Fase 7).
- [ ] Buka lagi setelah PC tidur > 10 menit melewati pengingat → tidak ada tumpukan toast basi.

## Web
- [ ] Chrome desktop: kartu "Pengingat" → Izinkan → banner "Di browser, pengingat hanya berbunyi selama tab ini terbuka…" → tombol Mengerti menyembunyikannya di Hari Ini.
- [ ] Notifikasi muncul selama tab terbuka; klik notifikasi membuka Hari Ini.

## Jadwal (umum)
- [ ] Waktu sholat kotamu cocok dengan https://bimasislam.kemenag.go.id/jadwalshalat (selisih ≤ 2 menit).
- [ ] Jadwal yang sudah ada dari HP muncul di Windows/web setelah sync, dan check-in di satu perangkat terlihat di perangkat lain.
