# 03 — Fitur Jadwal (`schedule`)

> Bagian dari [blueprint.md](../../blueprint.md) · Tabel: `events`, `event_exceptions`, `checkins` · Logika: `packages/core/src/schedule/`

## 1. Tujuan
Menjadi **pengingat, pengatur waktu, dan manajer waktu**: tahu apa yang harus dilakukan sekarang, apa berikutnya, apakah ada jadwal **bentrok**, dan apakah jam tidur cukup untuk kondisi yang benar-benar fit.

## 2. Jenis Jadwal (sesuai permintaan pemilik)

| Permintaan pemilik | Implementasi | Contoh |
|---|---|---|
| Jadwal rutinan: sholat, kuliah, kerja, **tidur** | `routine` (kuliah/kerja), **sholat otomatis** (virtual, dihitung harian), `sleep` | Kuliah Senin–Rabu 08:00; Tidur 22:30–05:30 |
| Event rutinan berkala | `recurring` dengan `INTERVAL` | Olahraga tiap 3 minggu; rapat organisasi tiap Jumat ke-2 dan ke-4 |
| Jadwal sederhana (mandi, sarapan, berangkat) | `step` di dalam **Rangkaian Rutinitas** | Mandi → Sarapan → Berangkat, dihitung mundur dari Kuliah |
| Event sesekali | `once` | Seminar 10 Des 13:00 |

## 3. Layar & Alur

### 3.1 Tampilan
Susunan sejak About #163 (gaya di [gaya-desain.md](../gaya-desain.md)):
- **Hari Ini** (di Beranda): kegiatan yang berjalan dengan sisa waktunya di atas pemandangan langit, lalu **Berikutnya** dengan waktu sholat sebaris dan yang sudah lewat dilipat (09 §4, About #262). Menandai kegiatan yang berjalan lewat menu "…"; yang sudah lewat lewat lingkarannya.
- **Hari** (HP dan layar < 1024 px): satu hari, digeser per hari, digambar sebagai jalan setapak dengan bendera di kegiatan sekarang (About #273). **Pekan** (PC): 7 kolom. Keduanya pilihan yang sama di alamat (`/focus?show=week`).
- **Agenda:** 7 hari ke depan, dikelompokkan per hari, dengan tombol "Muat 7 hari lagi".
- **Bulan:** satu titik per kegiatan, gelap = wajib hadir dan pudar = biasa, dengan keterangan di bawahnya. Sholat dan tidur tidak diberi titik. Ketuk tanggal untuk melihat isinya.
- Tampilan dan tanggalnya tersimpan di alamat (`show`, `day`, `days`), jadi panah kembali dan muat ulang pulang ke hari yang tadi dilihat (About #206).
- Arti ikon (alarm, kunci, senyap) ditulis di bawah daftar, hanya untuk ikon yang sedang tampil.
- Judul tampil utuh (sampai tiga baris). Sholat dan tidur cukup satu baris tipis. Langkah rangkaian digabung jadi satu baris **Persiapan** di Pekan.
- **Bentrok** di bawah kalender, hanya bila ada: 7 hari terdekat dengan tombol "Ubah jadwal", sisanya dilipat.

### 3.2 Membuat jadwal (satu formulir, About #205)
Sejak uji pemakaian 2026-12-26 tidak ada lagi langkah "Jadwal apa?". Semua jenis di §2 kecuali tidur dan persiapan dibuat dari formulir yang sama; bedanya hanya di pilihan **Berulang**.
1. Nama, tanggal, kategori, jam mulai dan jam selesai. Tanggalnya hari yang sedang dilihat, jamnya waktu terdekat yang belum lewat.
2. **Berulang:** Tidak berulang · Setiap hari · Setiap minggu (pilih harinya) · Setiap bulan · Atur sendiri ("Setiap 3 minggu"), lalu dikonversi ke RRULE. Yang tidak berulang disimpan `once`, "Setiap minggu" `routine`, selebihnya `recurring`.
3. **Opsi lainnya** (dilipat, ringkasannya berupa kalimat): seberapa penting (Wajib 3, Penting 2, Fleksibel 1), kunci aplikasi (Tidak dikunci, Game dan sosmed, Hampir semua; bawaannya dari kategori), suara HP, pengingat (bawaan 10 menit sebelumnya), dan lokasi.
4. **Pemeriksaan bentrok otomatis** sebelum disimpan (lihat §5). Dua jadwal wajib yang bertabrakan perlu dicentang "Tetap simpan walaupun bentrok" dulu.
5. Setelah disimpan pulang ke halaman asal, tepat di hari jadwal itu, dengan Urungkan. Rapat tim yang baru tetap membuka halaman rapatnya.

**Jam tidur** punya formulir sendiri yang hanya berisi dua jam. Kalau sudah ada, yang dibuka adalah jadwal tidur yang itu, bukan jadwal tidur kedua. Sholat dan batas tidur diatur di Pengaturan › Sholat & tidur. Pengguna yang belum punya jadwal melihat tiga contoh yang tinggal diketuk.

### 3.3 Persiapan sebelum jadwal (dulu Rangkaian Rutinitas)
```
Sebelum Kuliah Algoritma, 08.00

  Mandi         [ 15] mnt   Mulai 06.55, 1 jam 5 mnt sebelumnya
  Sarapan       [ 20] mnt   Mulai 07.10, 50 mnt sebelumnya   ← dihitung mundur otomatis
  Berangkat     [ 30] mnt   Mulai 07.30, 30 mnt sebelumnya
  ───────────── 08.00 Kuliah Algoritma mulai ─────────────
  [+ Tambah langkah]
```
- Dibuka dari rincian jadwalnya, atau dari tautan di bawah formulir jadwal baru. Tiga langkah pertama sudah terisi sebagai contoh.
- Setiap langkah disimpan sebagai `events.kind = 'step'`, dengan `anchor_offset_minutes` dihitung dari total durasi langkah sesudahnya (negatif).
- Jika event utama punya jam berbeda per hari, langkah ikut menyesuaikan di setiap kejadian.
- Alarmnya dipasang dari rincian jadwal ("Pasang alarm pukul 06.45"), yang membuka alarm baru dengan jam yang sudah terisi.
- Notifikasi berurutan: "Waktunya Mandi (15 menit) → berikutnya Sarapan".

### 3.4 Mengubah jadwal berulang
Pilihan: **Hanya kejadian ini** (`event_exceptions`, `reschedule`/`skip`) · **Ini dan berikutnya** (event lama diberi `until_date`, lalu dibuat event baru) · **Semua kejadian**.

### 3.5 Check-in
Bisa dari notifikasi (§6) dan dari daftar jadwal. Di Hari Ini dan di Jadwal lingkarannya sama: satu ketukan berarti selesai, dan bisa diurungkan (About #201, #206). **Telat** dan **Lewati** ada di rincian jadwalnya. Hari Ini juga punya "Tandai semua selesai". Event wajib (prioritas 3) yang tidak di-check-in sampai 2 jam setelah selesai ditanyakan sekali di layar Hari Ini (kotak "Sudah selesai?", jawabannya Selesai atau Tidak). **Tidak** otomatis dianggap bolos. Menandai sholat bersifat opsional (Pengaturan › Sholat & tidur › "Tandai selesai untuk sholat").

## 4. Sholat
- Dihitung dengan library `adhan` dari koordinat `profiles.latitude/longitude` dan zona waktu.
- **Default parameter Kemenag RI:** sudut Subuh 20°, Isya 18°, Ashar mazhab Syafi'i, ihtiyat +2 menit. **Wajib diverifikasi** terhadap jadwal resmi Kemenag untuk 3 kota (mis. Jakarta, Surabaya, Probolinggo) dalam tes. Toleransi ±2 menit.
- Tiap waktu sholat bisa digeser beberapa menit atau tidak ditampilkan, dipilih dari daftar (About #234). Waktu sholat bisa dimatikan seluruhnya.
- **Pengingat** dipilih di Pengaturan › Pengingat: tanpa pengingat, saat adzan, 5, 10, atau 15 menit sebelumnya dan saat adzan, atau hanya 10 menit sebelumnya. Bawaannya 10 menit sebelumnya dan saat adzan (About #235).
- **Model "jendela":** setiap sholat punya `window = [waktu sholat, waktu sholat berikutnya)` dan `duration` (default 15 menit). Sholat **tidak dianggap bentrok** hanya karena bertumpuk dengan kuliah. Sholat bentrok hanya jika **tidak ada celah ≥ durasi** di dalam jendelanya. Jika ada celah, pengingat dijadwalkan di awal celah pertama.
- Lokasi diminta saat onboarding (izin GPS, atau ketik nama kota → koordinat). Jika berpindah kota lebih dari 50 km, tawarkan pembaruan lokasi.

## 5. Deteksi Bentrok (`packages/core/src/schedule/conflicts.ts`)

```ts
export interface Occurrence {
  key: string;               // `${eventId}:${yyyy-mm-dd}` atau `prayer:dzuhur:${date}`
  eventId?: string; prayer?: PrayerName;
  kind: EventKind | 'prayer';
  title: string;
  start: Date; end: Date;    // instan UTC (sudah memperhitungkan zona waktu)
  priority: 1 | 2 | 3;
  window?: { start: Date; end: Date }; // khusus sholat
}

export function expandOccurrences(events: EventRow[], exceptions: ExceptionRow[], range: Range, tz: string): Occurrence[];
export function computePrayerOccurrences(range: Range, loc: GeoPoint, settings: PrayerSettings, tz: string): Occurrence[];
export function detectConflicts(occ: Occurrence[], opts?: { ignoreKinds?: EventKind[] }): Conflict[];
export function findPrayerGaps(prayer: Occurrence, busy: Occurrence[]): { start: Date; end: Date }[];
```

**Algoritma:**
1. Ekspansi semua event aktif dalam rentang (default 90 hari ke depan) memakai `rrule` + `event_exceptions`. `step` diekspansi dari kejadian anchor-nya.
2. Urutkan berdasarkan `start`, lalu sweep-line: setiap pasangan dengan `a.end > b.start` adalah tumpang-tindih. Event yang hanya bersentuhan (`a.end == b.start`) bukan bentrok.
3. **Tingkat keparahan:**
   - Wajib × Wajib = **Bentrok berat** (merah). Simpan hanya dengan konfirmasi eksplisit.
   - Wajib × lainnya = **Peringatan** (kuning).
   - Fleksibel × Fleksibel = **Info** (abu-abu).
   - Apa pun × Tidur = **"Mengurangi tidur X menit"** (ungu).
   - Sholat = cek celah dalam jendela (§4).
4. Kelompokkan per pasangan event: *"Olahraga (tiap 3 minggu, Sab 07:00) bentrok dengan Rapat Organisasi pada 3 tanggal: 12 Des, 2 Jan, 23 Jan."*
5. Saran perbaikan sederhana: geser ke slot kosong terdekat dengan durasi sama di hari yang sama.

**Tidur sehat:** jika durasi `sleep` di bawah `minHealthyMinutes` (default 7 jam), tampilkan peringatan lembut. Rekomendasi umum orang dewasa 7–9 jam, batasnya dipilih di Pengaturan › Sholat & tidur ("Beri tahu kalau tidur kurang dari", termasuk "Tidak perlu"). `targetMinutes` tetap ada di data tetapi tidak dipakai dan tidak ditampilkan (About #234). Tampilkan "utang tidur" mingguan dari check-in tidur.

## 6. Pengingat (Notifikasi)
- `planNotifications(occurrences, settings, horizonDays=14)` di core menghasilkan daftar `PlannedNotification` **deterministik**: `id` = hash 31-bit dari `occurrenceKey + offset`, agar penjadwalan ulang idempoten.
- Dikirim ke `NotificationsPort.replacePlan()` saat: aplikasi dibuka, setelah sync, setelah jadwal atau pengaturan berubah, dan setiap hari pertama aplikasi dibuka.
- **Android:** channel terpisah: `jadwal` (default), `sholat` (suara adzan, bisa dimatikan), `rangkaian` (prioritas tinggi), `uang`, `tugas`. Aksi notifikasi: Selesai · Tunda 5 menit · Lewati; tugas: Tandai selesai; tagihan: Catat sudah dibayar (About #269). Hari ke-12 tanpa aplikasi dibuka: notifikasi "Buka Lazy Breaker agar pengingat tetap aktif". Batas alarm sistem dijaga dengan horizon 14 hari.
- **Windows:** `scheduler.rs` menyimpan rencana dan menembakkan notifikasi Windows (toast) walaupun jendela tersembunyi di tray.
- **Web:** hanya saat tab terbuka (Notification API). Tampilkan banner "Pasang aplikasi Android/Windows untuk pengingat andal".
- **Tulisannya diawali jenisnya** (About #264): "Jadwal: Kuliah", "Uang: bayar kos besok", "Tugas: Revisi bab 2", "Tim: Rina menugaskanmu". Semuanya juga terkumpul di **Pemberitahuan** (09 §4), walau izin notifikasi ditolak.

## 7. Integrasi
- **Guard:** `GuardNativeConfig.lockWindows` berisi semua kejadian 48 jam ke depan dengan `guard_mode ≠ none` + jendela sholat (jika `prayer.guardMode ≠ none`) + jendela tidur. Native mengunci sesuai jendela ini walaupun offline.
- **Wake Up:** `resolveAlarmTimes()` memakai occurrence dari modul ini (sleep end, langkah pertama rangkaian, Subuh).
- **Skor:** check-in event wajib, sholat, dan tidur dipakai skor harian (05).

- **Suara HP (About #169):** tiap jadwal bisa Ikut kategori, Biasa, Getar, atau Senyap, mengalahkan pilihan kategorinya di Alarm & Kunci. Disimpan di `user_settings.guard.autoSilence.events`. Jadwal menampilkan tanda kecil bila mengunci aplikasi, menyenyapkan HP, atau punya alarm.

- **Letak (About #172):** Jadwal adalah tab pertama di Produktif. Di Ruang Pribadi isinya kalender pribadi; di ruang tim isinya tenggat tugas tim itu, dan jadwal pribadi tidak pernah tampil di sana.

## 8. Kasus Tepi (wajib dites)
- Event melewati tengah malam (tidur 22:30–05:30), termasuk di batas hari lokal 04:00.
- `INTERVAL=3` minggu dengan `start_date` di masa lalu: ekspansi harus mulai dari kejadian yang benar.
- Pengecualian `skip` dan `reschedule` pada jadwal berulang.
- Pengguna pindah zona waktu (WIB → WITA): Hari Ini bertanya sekali, "Ganti ke WITA" atau "Tetap WIB" (About #237). Sesudah diganti, jadwal lama tetap mengikuti `events.timezone` dan ditampilkan di zona baru dengan label kecil jam asalnya.
- Rangkaian Rutinitas yang anchor-nya di-skip, sehingga langkahnya juga ikut tidak muncul.
- Sholat dengan seluruh jendela tertutup event wajib, sehingga muncul peringatan "tidak ada celah".
- Tahun kabisat dan tanggal 31 untuk aturan bulanan (`BYMONTHDAY=31`).

## 9. Definition of Done (Fase 3)
- [x] CRUD 5 jenis jadwal + editor Rangkaian Rutinitas + pengaturan sholat & tidur
- [x] Tampilan Hari Ini, Minggu (kini Hari/Pekan), Agenda, Bulan
- [x] Deteksi bentrok + pesan per pasangan + saran slot
- [x] Pengingat di Android (bertahan setelah reboot), Windows (tray), Web (tab terbuka): kode & build selesai; uji di HP/PC sungguhan menunggu pemilik (`docs/manual-tests/fase-3-jadwal.md`)
- [x] Check-in dari notifikasi & linimasa
- [x] Unit test core ≥ 90% cakupan, termasuk semua kasus tepi §8 dan verifikasi sholat 3 kota (core 96,7% statement / 99,4% baris; angka sholat dari sumber sekunder, lihat About #68)
