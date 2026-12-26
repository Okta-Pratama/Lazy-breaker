# 08 — Fitur Wake Up: Alarm Anti-Malas (`wakeup`)

> Bagian dari [blueprint.md](../../blueprint.md) · Tabel: `wake_alarms`, `wake_logs` · Native: `apps/app/android/.../wakeup/` · **Khusus Android**

## 1. Tujuan
Bangun itu berat. Wake Up memutar **alarm sangat keras** yang **hanya bisa dimatikan setelah benar-benar bangun**: menunjukkan wajah dengan mata terbuka (plus kedip/menoleh) dan/atau menjawab soal matematika. Tujuannya supaya otak benar-benar sadar.

> **Revisi 2026-12-21 (About #132):** tantangan **cari benda, pose, dan dance dihapus** atas keputusan pemilik. Tiga mesin AI membuat APK membengkak (release 108 MB → 25 MB setelah dihapus), rapuh di HP murah/ruangan gelap, dan tidak cocok untuk alarm Subuh. Data lama yang masih memuatnya tetap terbaca: entrinya dibuang dan diganti matematika.

**Aturan keselamatan nomor 1:** alarm **selalu bisa dimatikan**. Kamera rusak, ruangan gelap, atau izin ditolak berarti fallback tersedia (lihat §6). Alarm yang tidak bisa dimatikan termasuk Anti-Goal.

## 2. Membuat Alarm
| Mode waktu (`time_mode`) | Contoh |
|---|---|
| `fixed` | 05:00 setiap Senin–Jumat (`repeat_days = {1..5}`) atau sekali (`once_date`) |
| `linked_event` | Jam selesai event Tidur (`linked_anchor = 'end'`), atau mulai event utama ditambah offset langkah pertama Rangkaian Rutinitas |
| `linked_prayer` | Subuh −10 menit (`linked_prayer = 'subuh'`, `offset_minutes = -10`) |

**Formulirnya (About #219):** Waktu bunyi (Jam tetap, Ikut jadwal, Ikut sholat), lalu satu pilihan "Berbunyi" seperti "30 mnt sebelum mulai". "Sebelum bangun" dan "sebelum tidur" hanya ditawarkan untuk jadwal Tidur, jadwal lain mulai dari "10 mnt sebelum mulai". Nama boleh kosong. Cara mematikannya satu pilihan dari empat. Suara, volume, dan tunda dilipat, dan suaranya bisa didengarkan. Di atas tombol Simpan selalu tertulis kapan alarmnya berbunyi.

**Alarm sekali** mati sendiri sesudah lewat. Dinyalakan lagi berarti berbunyi saat jam itu tiba berikutnya. Menyimpan alarm yang mati ikut menyalakannya, dan itu ditulis sebelum disimpan.

Pengaturan per alarm: nama, suara (bawaan "keras" ×5 atau file sendiri), volume (default 100%), naik bertahap (`ramp_seconds`), getar, **daftar tantangan** + mode (`sequence` = semua berurutan, `random_one` = satu acak), snooze (default **0** = tidak ada), batas lama bunyi (`max_ring_minutes`, default 15).

Alarm dibuat dari aplikasi Android, atau dari Web/Windows lalu disinkronkan. Perubahan dari perangkat lain baru berlaku setelah aplikasi Android sync (tampilkan keterangan ini di UI).

## 3. Penjadwalan (Android)
- `packages/core/src/wakeup/resolveAlarmTimes.ts` menghitung instan nyata untuk 7 hari ke depan: alarm `fixed`, alarm yang tertaut ke jadwal (memakai occurrence modul Jadwal), dan alarm yang tertaut ke sholat (memakai `adhan`).
- `WakeAlarmPlugin.replaceSchedule(items)` → `AlarmScheduler` memakai **`AlarmManager.setAlarmClock()`**, yang tepat waktu, tetap jalan di mode Doze, dan menampilkan ikon alarm di status bar.
- Native menyimpan: (a) aturan `fixed` agar bisa terus menghitung sendiri, dan (b) instan alarm tertaut untuk 7 hari. Lewat 7 hari tanpa membuka aplikasi, alarm tertaut memakai jam terakhir yang diketahui.
- Jadwalkan ulang saat: `BOOT_COMPLETED`, `TIME_SET`, `TIMEZONE_CHANGED`, `MY_PACKAGE_REPLACED`, dan setelah sync.

### Izin (dijelaskan dulu di layar onboarding Wake Up)
| Izin | Catatan |
|---|---|
| Alarm tepat waktu | Sejak Android 14, `SCHEDULE_EXACT_ALARM` **tidak lagi otomatis diberikan** untuk aplikasi baru. Cek `AlarmManager.canScheduleExactAlarms()`, dan jika belum ada, buka `ACTION_REQUEST_SCHEDULE_EXACT_ALARM`. Aplikasi jam alarm atau kalender boleh memakai `USE_EXACT_ALARM` (otomatis diberikan saat instal), tetapi penggunaannya dibatasi kebijakan Google Play. **Rekomendasi:** flavor `play` memakai `SCHEDULE_EXACT_ALARM` + layar penjelasan; flavor `sideload` boleh `USE_EXACT_ALARM`. |
| Full-screen intent | Di Android 14+ cek `NotificationManager.canUseFullScreenIntent()`. Jika belum diizinkan, arahkan ke `Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT`. |
| Notifikasi | `POST_NOTIFICATIONS` (Android 13+) |
| Kamera | Diminta saat membuat alarm bertantangan kamera **dan** diuji saat itu juga |

> Claude Code wajib memverifikasi ulang aturan di atas terhadap dokumentasi resmi `developer.android.com` untuk `targetSdk` yang dipakai, termasuk tipe foreground service yang tepat untuk memutar alarm, lalu mencatatnya di `AllInThis/Condition.md`.

## 4. Saat Alarm Berbunyi
```
AlarmReceiver
  → AlarmRingService (foreground service: putar suara + getar + wake lock)
  → notifikasi kategori ALARM dengan full-screen intent
  → WakeUpActivity (setShowWhenLocked + setTurnScreenOn)
```
- **Audio:** `AudioAttributes.USAGE_ALARM` (tetap berbunyi di mode senyap dan Jangan Ganggu bila alarm diizinkan sistem), volume stream alarm = `volume_percent` dari maksimum. Bila pengguna menurunkan volume saat tantangan belum selesai, naikkan lagi. **Pengecualian:** headset/earphone tersambung → batasi ke `headphoneVolumeCapPercent` (default 40%) demi pendengaran.
- **Tombol power** mematikan layar tetapi tidak mematikan bunyi. Saat layar dinyalakan, `WakeUpActivity` muncul lagi.
- **Panggilan masuk:** jeda bunyi selama panggilan (audio focus), lanjut setelahnya.
- **Mode Sakit:** toggle 24 jam di layar Hari Ini yang mengubah semua tantangan kamera menjadi matematika. Kesehatan lebih penting.

## 5. Tantangan (semua diproses **di perangkat**, frame tidak disimpan atau dikirim)
Kamera: **CameraX** `ImageAnalysis`, `STRATEGY_KEEP_ONLY_LATEST`, kamera depan.

| Tantangan | Teknologi | Syarat lulus (default, bisa diatur) |
|---|---|---|
| **Wajah** (`face`) | ML Kit Face Detection (mode klasifikasi) | Wajah ≥ 15% lebar frame, peluang kedua mata terbuka > 0,7 selama **3 detik**, plus **cek hidup acak**: kedip sekali atau menoleh (sudut kepala Y > 20°), agar tidak bisa diakali dengan foto |
| ~~Cari benda / Pose / Dance~~ | — | **Dihapus 2026-12-21** (About #132) |
| **Matematika** (`math`) | — | 3 soal (penjumlahan/perkalian dua digit). Salah = soal baru. **Selalu tersedia sebagai fallback** |

UI tantangan: instruksi besar, pratinjau kamera, bilah progres, penghitung repetisi, dan tombol kecil "Ganti tantangan" yang muncul setelah fallback tersedia.

## 6. Fallback & Pengaman (WAJIB)
| Kondisi | Perilaku |
|---|---|
| Izin kamera tidak ada / kamera error | Langsung ke matematika (`dismissed_by = 'fallback'`) |
| Tidak ada kemajuan 90 detik di satu langkah | Tombol "Ganti tantangan" muncul (matematika) |
| Terlalu gelap (rata-rata luma rendah) | Kecerahan layar maksimum + layar putih (kamera depan); 60 detik kemudian fallback tersedia |
| Baterai < 5% | Lewati tantangan kamera, pakai matematika |
| Lewat `max_ring_minutes` | Bunyi berhenti (`dismissed_by = 'timeout'`), notifikasi "Kamu melewatkan alarm", tanpa bonus |
| Snooze (jika diaktifkan) | Hanya bisa setelah lulus tantangan **wajah**. Memakai snooze menghilangkan bonus bangun |

### 6.1 Darurat dan tempat tenang (About #169)
- **Sebelum berbunyi:** "Jangan bunyikan alarm" untuk semua alarm: 8 jam, sampai besok 12.00, atau sampai dinyalakan lagi; getar saja atau diam total. Pemberitahuan tetap muncul, dan keadaannya terlihat di Alarm & Kunci dan Hari Ini.
- **Saat berbunyi:** tombol "Darurat" ditahan 3 detik, selalu terlihat juga di atas keyboard. Berhenti tanpa tantangan, tanpa bonus, tercatat `emergency`, lalu aplikasi menawarkan membungkam alarm lain. Tidak ada batas pemakaian.

## 7. Setelah Bangun: Layar Pagi
Satu panel berisi kegiatan pertama hari itu dan tombol "Mulai hari", lalu daftar "Setelah itu" (sholat dan jadwal berikutnya). Kalau bangunnya tepat waktu, tambahan Waktu Santainya disebut. Check-in `wake` dibuat otomatis (`done` jika ≤ 5 menit tanpa snooze, selain itu `late`).

## 8. Data & Integrasi
- `wake_logs`: `scheduled_for`, `rang_at`, `dismissed_at`, `dismissed_by`, `snooze_count`, `challenge_results` (`[{ type, passed, seconds, attempts }]`). Ditarik JS lewat `pullLogs`, lalu disinkronkan.
- Guard: bangun tepat waktu = `bonus_wake` (+5). Skor: komponen "Bangun tepat waktu".
- Statistik: rasio tepat waktu, rata-rata detik sampai bangun, tantangan tersulit.

### Alarm rapat tim (About #180)
Alarm yang dipilih anggota untuk sebuah rapat ikut di konfigurasi native dengan id `meeting:<uuid>` dan `dismiss: 'button'`: berhenti dengan satu tombol, tanpa tantangan, snooze, layar pagi, bonus, maupun `wake_logs`. "Jangan bunyikan alarm" tetap berlaku.

## 9. Platform Lain
Windows dan Web: menu Alarm & Kunci menampilkan daftar alarm (bisa diedit, sinkron ke Android) dan keterangan bahwa bunyinya di HP Android. Tidak ada alarm desktop di v1.

## 10. Definition of Done (Fase 8)
- [x] CRUD alarm (3 mode waktu) + onboarding izin + uji bunyi
- [x] `setAlarmClock` + penjadwalan ulang (boot, ganti jam/zona, update aplikasi)
- [x] Ring service + full-screen activity di layar terkunci
- [x] Tantangan wajah + matematika + semua fallback §6 teruji _(5 tantangan direvisi jadi 2, About #132; logika keputusan teruji JUnit; kamera sungguhan masuk checklist HP fisik di bawah)_
- [x] Layar pagi + check-in + `wake_logs` tersinkron + bonus Guard
- [ ] Checklist manual (10-testing-rilis.md §4) lulus di HP fisik: Doze (`adb shell dumpsys deviceidle force-idle`), layar terkunci, mode senyap/DND, reboot, ruangan gelap, izin kamera ditolak, headset tersambung _(menunggu pemilik: `docs/manual-tests/fase-8-wake-up.md`)_
