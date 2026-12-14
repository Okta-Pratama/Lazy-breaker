# Fase 6 — Lazy Guard Android · Rencana Implementasi

> **Untuk agen pelaksana:** WAJIB memakai superpowers:executing-plans. Langkah memakai checkbox (`- [ ]`).

**Tujuan:** Waktu Santai adaptif di Android. Aplikasi terbatas diblokir karena kuota habis, jadwal (focus/strict), Lazy Lock, sesi fokus, atau batas per aplikasi. Ada peringatan 5/1 menit dan Akses Darurat. Pemakaian dan event tersinkron. Logika keputusan **identik** di TypeScript dan Kotlin lewat fixture bersama.

**Arsitektur:**
- `packages/core/guard` (TS, murni, TDD) adalah sumber kebenaran:
  - mesin kuota (`computeDailyLedger`)
  - `decideBlock`
  - Lazy Lock
  - `buildGuardNativeConfig`
- Kotlin menerima **konfigurasi lengkap** lalu bekerja mandiri walaupun WebView mati (01 §3 "native menyimpan salinan konfigurasi").
- `decideBlock` di Kotlin adalah kelas murni yang dites JUnit memakai **fixture JSON yang sama** dengan Vitest.
- Analogi Laravel: TS = *service* yang menghitung aturan. Kotlin = *queue worker* yang berjalan terus di latar belakang dan hanya membaca "file konfigurasi" yang dikirim TS.

**Spesifikasi:** `PROMPTS.md` (Fase 6), `docs/blueprint/04-fitur-lazy-guard.md` (seluruhnya), `01-arsitektur.md` §3 & §7, `10-testing-rilis.md` §4, `02-database.md` (guard_apps, app_usage_daily, quota_ledger, guard_events), `CLAUDE.md` §7 & §9.

## Temuan dokumentasi resmi Android (targetSdk 37, dicek 2026-12-14)
Ringkasan ini ditulis ke `AllInThis/Condition.md` di Task 0. Sumber: developer.android.com (FGS service types, FGS background-start restrictions, background activity starts, FGS timeout, UsageStatsManager, behavior changes 15/16/17).
1. **FGS `specialUse`** butuh `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_SPECIAL_USE` dan `<property PROPERTY_SPECIAL_USE_FGS_SUBTYPE>`. Penjelasan ini **direview Google Play**. **Tidak ada batas waktu** (batas 6 jam hanya untuk `dataSync`/`mediaProcessing`).
2. **Menyalakan FGS dari latar belakang** (Android 15+) dengan izin overlay hanya boleh jika **jendela overlay sedang terlihat**. Pengecualian lain: transisi dari layar aplikasi, `BOOT_COMPLETED`, ganti zona waktu/jam, aksi pengguna pada notifikasi, dan pengguna mematikan optimasi baterai.
   → **Desain:** service dinyalakan saat aplikasi di depan (onboarding, buka app), saat `BOOT_COMPLETED`, dan saat `TIMEZONE_CHANGED`/`TIME_SET`. Tidak pernah "diam-diam" dari latar belakang.
3. **`BOOT_COMPLETED`** (Android 15+) dilarang untuk `dataSync/camera/mediaPlayback/phoneCall/mediaProjection/microphone`. `specialUse` tidak ada di daftar itu, jadi **boleh**, tetapi wajib diuji di HP (`adb shell am broadcast -a android.intent.action.BOOT_COMPLETED`).
4. **Membuka layar blokir dari service:** pemegang izin overlay masih dikecualikan dari batasan peluncuran activity latar belakang (15/16/17). Android 17 meminta mode `ALLOW_IF_VISIBLE` untuk jalur `PendingIntent`.
   → **Desain:** `BlockActivity` dibuka langsung dengan `startActivity` dari service (bukan PendingIntent). **Cadangan:** jika peluncuran ditolak (dideteksi lewat `onResume` yang tidak datang dalam 1 detik), tampilkan **jendela overlay** berisi layar blokir yang sama. Usulan tambahan ke blueprint 04 §4.4, dicatat di Log Keputusan.
5. **Predictive back** (targetSdk 36+): `onBackPressed` tidak dipanggil lagi → `BlockActivity` memakai `OnBackPressedCallback` yang mengarahkan ke beranda HP, bukan kembali ke game.
6. **UsageStatsManager:** pakai `ACTIVITY_RESUMED`/`ACTIVITY_PAUSED` (konstanta `MOVE_TO_*` sudah usang). `queryEvents(UsageEventsQuery)` untuk API 35+ dan `queryEvents(begin, end)` untuk API lama. Hasilnya `null` saat perangkat terkunci, jadi ditangani. Izin `PACKAGE_USAGE_STATS` diberikan pengguna lewat `ACTION_USAGE_ACCESS_SETTINGS`.

## Batasan Global
- Branch `feat/fase-6-guard-android` dari `feat/fase-5c-tracking-tim`, karena `main` belum memuat 5B/5C sampai PR digabung.
- **Guard tidak pernah memblokir** telepon, SMS, maps, aplikasi bank pilihan pengguna, dan Lazy Breaker sendiri (CLAUDE.md §9). Daftar bawaan `alwaysAllowed` diisi dari intent `DIAL`/`SENDTO sms`/`geo:` yang terpasang + package Lazy Breaker. Pengguna tidak bisa menghapus keempat jenis itu.
- Setiap izin Android didahului layar penjelasan (CLAUDE.md §9).
- **Tanpa** `QUERY_ALL_PACKAGES`, `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, atau AccessibilityService di flavor `play`.
- Kotlin idiomatik dan coroutine. Logika keputusan **tidak** bergantung pada kelas Android, supaya bisa dites JUnit.
- Commit Conventional Commits tanpa `Co-Authored-By`. Tidak push sebelum diminta.

## Fokus Review
1. **Ganti hari lokal** (`dayStartTime` 04:00) saat HP sedang menyala, dan app belum dibuka setelah ganti hari → native memakai `nextDayBaseEstimate`, bukan kuota kemarin.
2. **Dua perangkat:** `usedMinutesOtherDevices` dihitung di sisa kuota. Pemakaian tidak terhitung ganda saat sync berulang (upsert `app_usage_daily` dengan id deterministik).
3. **Kejadian berulang:** penalti/bonus dihitung ulang berkali-kali tanpa menggandakan baris (UUID v5 harian). Total penalti ≤ base, dan sisa tidak pernah negatif.
4. **Izin dicabut di tengah jalan atau service dibunuh OEM** → tercatat `permission_revoked`/`service_stopped` dengan durasi celah. Tidak crash, dan pengguna diberi notifikasi yang jelas.
5. **Akses Darurat di jendela `strict`** tidak tersedia, dan maksimal 2× per hari tetap berlaku walau aplikasi ditutup-buka atau HP di-reboot.

---

## Milestone A · Logika murni (`packages/core/guard`, TDD)

### Task 0: Ringkasan dokumentasi Android ke Condition.md
- Salin bagian "Temuan dokumentasi resmi Android" di atas, dengan sumbernya, ke `AllInThis/Condition.md` (§5 Hal yang Perlu Diperhatikan).

### Task 1: Mesin kuota `computeDailyLedger` (04 §2.1–2.5)
- `computeBase(lastWeek: {weightedMinutes, targetMinutes} | null, settings)` → tabel pengali 0,50/0,75/1,00/1,25/1,50 + clamp + catatan "minggu lalu 112% target, ×1,25". Minggu pertama memakai ×1,00.
- `computeDailyLedger(input)` → baris `base`, `earned_productive` (30→+10, maks 60, menit manual maks 120), `bonus_wake`, `bonus_sleep`, `bonus_streak` (≥3 hari → +10% base), `rollover` (opsional, maks 30).
- Penalti dari kejadian **kemarin**: `penalty_sleep_violation` (×2), `penalty_overuse` (darurat ×2 + kelebihan), `penalty_missed_event` (−10 per event wajib `missed`), `penalty_guard_off` (−30 jika lebih dari 30 menit). Batas: total penalti ≤ base.
- Setiap baris memakai id `deterministicId(['quota_ledger', user, reason, date])`, sesuai kunci alami Fase 1.
- Tes: semua batas tabel pengali (0,39/0,40/0,70/1,00/1,30), maks earned, batas manual, batas penalti, dan idempoten (dua kali hitung menghasilkan id & delta sama).

### Task 2: `decideBlock` + Lazy Lock + Darurat + fixture bersama (04 §2.4–2.6)
- `decideBlock(appId, nowIso, state) → { action: 'allow'|'block'|'warn', reason?, emergencyAllowed, cta? }`, mengikuti 10 langkah §2.6 **berurutan**.
- `lazyLockActive(state, now)` dan `emergencyAvailable(state, now)` (maks/hari, bukan `strict`).
- `packages/core/fixtures/guard-decisions.json` **≥ 40 kasus**:
  - setiap langkah 1–10
  - urutan prioritas (strict mengalahkan darurat, focus mengalahkan sesi, dll.)
  - batas tepat 0/1/5 menit
  - `alwaysAllowed`
  - jendela melewati tengah malam
  - zona waktu non-WIB
  - darurat kedaluwarsa
- Tes Vitest membaca fixture yang sama.

### Task 3: `buildGuardNativeConfig` (04 §3)
- Dari jadwal (ekspansi 48 jam, `core/schedule`), sholat (jendela `prayer.guardMode`), tidur (`strict`), sesi aktif, ledger hari ini, pemakaian perangkat lain, dan pengaturan → `GuardNativeConfig` lengkap. `nextDayBaseEstimate` diambil dari base hari berikutnya.
- Zod schema `guardNativeConfigSchema` menjadi kontrak TS ↔ Kotlin. Versinya naik setiap bentuknya berubah.
- Tes: lockWindows dari event focus/strict/none, sholat on/off, tidur melewati tengah malam, dan `alwaysAllowed` wajib selalu ada.

## Milestone B · Proyek Android

### Task 4: Kotlin, flavor, dan JUnit memakai fixture
- Aktifkan Kotlin (plugin `org.jetbrains.kotlin.android`) dan ubah `MainActivity` ke Kotlin (Log Keputusan #15).
- Product flavors (dimension `store`):
  - **`play`**: default
  - **`sideload`**: hanya kerangka. AccessibilityService **tidak** dibuat di fase ini, karena opsional di 04 §4.1. Disiapkan sumber flavor dan layar pengungkapan placeholder.
- Skrip: `android:sync` tetap, plus `./gradlew testPlayDebugUnitTest assemblePlayDebug` (10 §3).
- Gradle task menyalin `packages/core/fixtures/*.json` ke resource tes JUnit sebelum `test`.
- `GuardDecisionTest` (JUnit) menjalankan semua fixture terhadap `DecisionEngine.kt`. Ditulis dulu, lalu dibuat RED → GREEN.

## Milestone C · Native Kotlin (`.../lazybreaker/guard/`)

### Task 5: `DecisionEngine` + model config (murni Kotlin)
- Port 1:1 dari `decideBlock`, dengan data class `GuardConfig` (kotlinx.serialization). Tes = fixture dari Task 4.

### Task 6: `ConfigStore` (DataStore) + `UsageRepository` (Room)
- ConfigStore: simpan/baca JSON config terakhir.
- Room: `usage_daily (day, appId, seconds, launches, blocked)` dan `guard_event (id, kind, appId, at, details, synced)`. Disimpan setiap 15 detik dan saat layar mati.
- Tes JUnit/Robolectric: akumulasi detik lintas ganti hari lokal dan penyimpanan event.

### Task 7: `GuardService` (FGS specialUse) + `UsageTracker`
- Loop coroutine: 1 detik saat layar menyala; 3 detik jika tidak ada aplikasi terbatas dalam 1 menit terakhir; **berhenti total saat layar mati** (receiver `SCREEN_ON/OFF`).
- `UsageTracker`: `queryEvents` → `ACTIVITY_RESUMED` terakhir → paket di depan → tambah detik → `DecisionEngine`.
- Notifikasi tetap: "Waktu Santai tersisa 35 menit".
- Peringatan 5/1 menit lewat notifikasi, satu kali per ambang per hari.
- Tes: `UsageTracker` dengan daftar event palsu (urutan resume/pause, layar terkunci → null).

### Task 8: `BlockActivity` + cadangan overlay
- Layar blokir sesuai 04 §4.4, pesan per alasan (i18n Android `strings.xml` id/en):
  - tombol "Mulai fokus 25 menit" membuka app ke `/focus?start=25`
  - tombol "Kembali ke beranda"
  - "Akses darurat": jeda 30 detik + kalimat komitmen, tidak ada di `strict`
- `excludeFromRecents`, `singleTask`, `OnBackPressedCallback` → beranda HP.
- Cadangan: jika activity tidak tampil dalam 1 detik, tampilkan jendela `TYPE_APPLICATION_OVERLAY` dengan isi sama (Temuan #4).

### Task 9: `BootReceiver`, `GuardHealth`, `GuardPlugin`
- `BootReceiver` (`BOOT_COMPLETED`, `TIMEZONE_CHANGED`, `TIME_SET`) → nyalakan service jika Guard aktif.
- `GuardHealth`: cek izin setiap 15 menit (WorkManager) dan saat service mulai. Izin dicabut → event + notifikasi. Celah service lebih dari 60 detik → `service_stopped` dengan durasi.
- `GuardPlugin` (Capacitor), kontrak 01 §7: `getPermissionStatus`, `openPermissionSettings`, `listInstalledApps` (`<queries>` LAUNCHER + kategori + ikon base64 kecil), `applyConfig`, `start`, `stop`, `pullUsage`, event `guardEvent` & `session_interrupted`.
- Pemeriksaan: `./gradlew testPlayDebugUnitTest assemblePlayDebug` lulus.

## Milestone D · Aplikasi (TS)

### Task 10: Adapter Android `GuardPort` + tipe final
- `packages/platform`: tipe `GuardNativeConfig` final (dari Zod core), adapter Android memanggil `registerPlugin('Guard')`, dan stub web tetap `isSupported=false`.

### Task 11: Integrasi data
- `GuardController` di app:
  - hitung ledger (Task 1) → upsert `quota_ledger` lewat repository
  - bangun config (Task 3) → `applyConfig`
  - dipicu saat app dibuka, setelah sync, saat sesi selesai, pengaturan/jadwal berubah, dan tiap 15 menit saat terbuka
- `pullUsage` → upsert `app_usage_daily` (id deterministik per perangkat+hari+app, sudah ada) dan `guard_events`.
- `session_interrupted` → akhiri sesi produktif di detik itu dan tawarkan "Lanjutkan sesi?" (04 §2.7).
- Tes komponen/unit dengan GuardPort palsu: config terkirim ulang saat jadwal berubah; pull tidak menggandakan pemakaian.

### Task 12: Tampilan
- **Onboarding izin** (04 §4.5): penjelasan → Usage Access → Overlay → Notifikasi → **panduan merek HP** (`Build.MANUFACTURER`, tautan dontkillmyapp.com) → pilih aplikasi (saran GAME/SOCIAL/VIDEO) → kuota dasar → **uji coba blokir 10 detik**.
- **Ringkasan Guard:** cincin sisa Waktu Santai, "Kenapa kuotaku segini?" (baris ledger), status Lazy Lock, kunci berikutnya.
- **Aplikasi dibatasi:** per perangkat, kategori, batas per aplikasi.
- **Statistik:** pemakaian per hari/kategori/aplikasi, blokir, darurat, **uptime Guard %**.
- **Pengaturan Guard:** semua angka `user_settings.guard` dengan penjelasannya.
- **Web/Windows:** ringkasan & statistik saja + ajakan pasang aplikasi Android (Windows di Fase 7).
- Tes komponen untuk alur onboarding (izin palsu), "Kenapa", dan validasi pengaturan.

## Milestone E · Penutup

### Task 13: Verifikasi, dokumentasi, uji manual
- `pnpm verify`, `pnpm db:test` (tanpa perubahan skema, kecuali dibutuhkan; jika ya, lewat migration + pgTAP), dan `./gradlew testPlayDebugUnitTest assemblePlayDebug`.
- `docs/manual-tests/fase-6-guard-android.md`:
  - checklist 10 §4 (Guard)
  - langkah memasang APK ke HP (`adb install`)
  - cara melihat log: `adb logcat -s LazyGuard:*`, `adb shell dumpsys activity services com.oktapratama.lazybreaker`, `adb shell dumpsys usagestats`
  - simulasi boot & Doze
  - cara mengukur baterai
- Penjelasan Kotlin penting dengan bahasa sederhana (analogi Laravel) di README bagian Android + AllInThis/Tech.md.
- README, AllInThis (4 file), dan review akhir oleh reviewer terpisah.

## Definition of Done (04 §8, Fase 6)
- [ ] Mesin kuota + `decideBlock` + ≥ 40 fixture lulus di Vitest **dan** JUnit
- [ ] Onboarding izin + panduan OEM + uji coba blokir
- [ ] Blokir: kuota, jadwal focus/strict, Lazy Lock, sesi fokus, batas per aplikasi; peringatan 5/1 menit; Akses Darurat
- [ ] Pemakaian tersinkron ke `app_usage_daily`, event ke `guard_events`
- [ ] Checklist manual 10 §4 di HP fisik; baterai Guard < 3%/hari (**uji pemilik**)

## Risiko
- **Tidak bisa diuji di HP fisik oleh saya.** Build dan JUnit bisa; perilaku blokir, OEM, reboot, dan baterai hanya bisa dipastikan lewat uji Anda.
- **Emulator** tidak ada di komputer ini (Android Studio belum terpasang menurut catatan terakhir). Pemeriksaan UI native terbatas pada build.
- **Review Google Play untuk `specialUse`** bisa meminta penjelasan tambahan. Teks penjelasannya disiapkan di manifest.
- **Merek HP agresif** (Xiaomi, Oppo, Vivo) tetap bisa mematikan service. Itu dideteksi dan dicatat, bukan dicegah.
