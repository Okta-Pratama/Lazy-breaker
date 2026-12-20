# 08 — Fitur Wake Up: Alarm Anti-Malas (`wakeup`)

> Bagian dari [blueprint.md](../../blueprint.md) · Tabel: `wake_alarms`, `wake_logs` · Native: `apps/app/android/.../wakeup/` · **Khusus Android**

## 1. Tujuan
Bangun itu berat. Wake Up memutar **alarm sangat keras** yang **hanya bisa dimatikan dengan bergerak**: menunjukkan wajah dengan mata terbuka, mencari benda (sendok, garpu, gelas, sikat gigi), berpose, atau "dance". Tujuannya supaya badan dan otak benar-benar segar.

**Aturan keselamatan nomor 1:** alarm **selalu bisa dimatikan**. Kamera rusak, ruangan gelap, atau izin ditolak berarti fallback tersedia (lihat §6). Alarm yang tidak bisa dimatikan termasuk Anti-Goal.

## 2. Membuat Alarm
| Mode waktu (`time_mode`) | Contoh |
|---|---|
| `fixed` | 05:00 setiap Senin–Jumat (`repeat_days = {1..5}`) atau sekali (`once_date`) |
| `linked_event` | Jam selesai event Tidur (`linked_anchor = 'end'`), atau mulai event utama ditambah offset langkah pertama Rangkaian Rutinitas |
| `linked_prayer` | Subuh −10 menit (`linked_prayer = 'subuh'`, `offset_minutes = -10`) |

Pengaturan per alarm: label, suara (bawaan "keras" ×5 atau file sendiri), volume (default 100%), naik bertahap (`ramp_seconds`), getar, **daftar tantangan** + mode (`sequence` = semua berurutan, `random_one` = satu acak), snooze (default **0** = tidak ada), batas lama bunyi (`max_ring_minutes`, default 15).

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
Kamera: **CameraX** `ImageAnalysis` 640×480, `STRATEGY_KEEP_ONLY_LATEST`. Kamera depan untuk wajah/pose/dance, kamera belakang untuk benda (bisa ditukar).

| Tantangan | Teknologi | Syarat lulus (default, bisa diatur) |
|---|---|---|
| **Wajah** (`face`) | ML Kit Face Detection (mode klasifikasi) | Wajah ≥ 15% lebar frame, peluang kedua mata terbuka > 0,7 selama **3 detik**, plus **cek hidup acak**: kedip sekali atau menoleh (sudut kepala Y > 20°), agar tidak bisa diakali dengan foto |
| **Cari benda** (`object`) | **MediaPipe Object Detector** + model EfficientDet-Lite0 (dataset COCO, sudah mengenal *spoon, fork, knife, cup, bowl, bottle, toothbrush*) | Benda target acak dari daftar pengguna, skor ≥ 0,5 di **5 frame berturut-turut**. Saran: sikat gigi = harus ke kamar mandi 😄 |
| **Pose** (`pose`) | ML Kit Pose Detection (mode stream) | Default: angkat kedua tangan ×10 (pergelangan di atas hidung, lalu turun = 1 repetisi). Opsi: squat ×10 (sudut lutut < 100° lalu > 160°), jumping jack ×10, T-pose tahan 3 detik |
| **Dance** (`dance`) | ML Kit Pose Detection | Urutan 4 pose acak dari pustaka (tangan kiri naik, tangan kanan naik, T-pose, tangan di pinggang, kedua tangan naik, squat) yang tampil sebagai kartu siluet dengan musik. Tahan tiap pose 2 detik dalam batas 8 detik, gagal = ulangi langkah itu |
| **Matematika** (`math`) | — | 3 soal (penjumlahan/perkalian dua digit). Salah = soal baru. **Selalu tersedia sebagai fallback** |

UI tantangan: instruksi besar, pratinjau kamera, bilah progres, penghitung repetisi, dan tombol kecil "Ganti tantangan" yang muncul setelah fallback tersedia.

## 6. Fallback & Pengaman (WAJIB)
| Kondisi | Perilaku |
|---|---|
| Izin kamera tidak ada / kamera error | Langsung ke matematika (`dismissed_by = 'fallback'`) |
| Tidak ada kemajuan 90 detik di satu langkah | Tombol "Ganti tantangan" muncul (matematika) |
| Terlalu gelap (rata-rata luma rendah) | Kecerahan layar maksimum + layar putih untuk kamera depan / senter untuk kamera belakang; 60 detik kemudian fallback tersedia |
| Baterai < 5% | Lewati tantangan kamera, pakai matematika |
| Lewat `max_ring_minutes` | Bunyi berhenti (`dismissed_by = 'timeout'`), notifikasi "Kamu melewatkan alarm", tanpa bonus |
| Snooze (jika diaktifkan) | Hanya bisa setelah lulus tantangan **wajah**. Memakai snooze menghilangkan bonus bangun |

## 7. Setelah Bangun: Layar Pagi
Sapaan, sholat berikutnya (mis. "Subuh sampai 05:40"), 3 jadwal pertama hari ini, langkah pertama Rangkaian Rutinitas, dan tombol "Mulai hari". Check-in `wake` dibuat otomatis (`done` jika ≤ 5 menit tanpa snooze, selain itu `late`).

## 8. Data & Integrasi
- `wake_logs`: `scheduled_for`, `rang_at`, `dismissed_at`, `dismissed_by`, `snooze_count`, `challenge_results` (`[{ type, passed, seconds, attempts }]`). Ditarik JS lewat `pullLogs`, lalu disinkronkan.
- Guard: bangun tepat waktu = `bonus_wake` (+5). Skor: komponen "Bangun tepat waktu".
- Statistik: rasio tepat waktu, rata-rata detik sampai bangun, tantangan tersulit.

## 9. Platform Lain
Windows dan Web: menu Wake Up menampilkan daftar alarm (bisa diedit, sinkron ke Android) dan keterangan *"Alarm berbunyi di HP Android kamu"*. Tidak ada alarm desktop di v1.

## 10. Definition of Done (Fase 8)
- [x] CRUD alarm (3 mode waktu) + onboarding izin + uji bunyi
- [x] `setAlarmClock` + penjadwalan ulang (boot, ganti jam/zona, update aplikasi)
- [x] Ring service + full-screen activity di layar terkunci
- [x] 5 tantangan + semua fallback §6 teruji _(logika keputusan teruji JUnit; kamera & model sungguhan masuk checklist HP fisik di bawah)_
- [x] Layar pagi + check-in + `wake_logs` tersinkron + bonus Guard
- [ ] Checklist manual (10-testing-rilis.md §4) lulus di HP fisik: Doze (`adb shell dumpsys deviceidle force-idle`), layar terkunci, mode senyap/DND, reboot, ruangan gelap, izin kamera ditolak, headset tersambung _(menunggu pemilik: `docs/manual-tests/fase-8-wake-up.md`)_
