# 04 — Fitur Lazy Guard (Pembatas Aplikasi) + AI Coach (`guard`, `coach`)

> Bagian dari [blueprint.md](../../blueprint.md) · Tabel: `guard_apps`, `app_usage_daily`, `quota_ledger`, `guard_events`, `coach_reports` · Logika: `packages/core/src/guard/`

## 1. Tujuan
Membatasi game, sosmed, dan video dengan **Waktu Santai** yang **adaptif**:
- Minggu produktif → kuota naik. Tidak dipakai sama sekali juga tidak masalah.
- Terlalu malas → kuota turun sampai nol, dan aplikasi **tidak bisa dibuka** (Lazy Lock).
- Saat kuliah, kerja, sholat, atau tidur → aplikasi terkunci otomatis.

**Prinsip kejujuran:** Lazy Guard adalah alat disiplin diri, bukan penjara. Pengguna *bisa* mencabut izin atau meng-uninstall, dan itu tidak dicegah dengan cara-cara agresif. Yang dilakukan: **dideteksi, dicatat, diberi konsekuensi, dan ditampilkan jujur di statistik**. Selalu ada **Akses Darurat** yang mahal (kecuali Mode Ketat), karena pemblokir tanpa jalan keluar justru membuat penggunanya menyerah dan meng-uninstall.

## 2. Mesin Kuota (`packages/core/src/guard/quotaEngine.ts`)

Kuota per hari lokal = **jumlah baris `quota_ledger` hari itu**. Setiap baris punya alasan, sehingga layar "Kenapa kuotaku segini?" selalu bisa menjelaskan.

```ts
export function computeDailyLedger(input: QuotaInput): LedgerEntry[]; // murni & deterministik
export function decideBlock(appId: string, now: Date, state: GuardRuntimeState): BlockDecision; // referensi untuk Kotlin & Rust
```

### 2.1 Kuota dasar (adaptif mingguan)
Dihitung ulang setiap **Senin** dari rasio `r = Σ menit produktif berbobot ÷ Σ target` minggu lalu:

| r minggu lalu | Pengali | Contoh (dasar 60 menit) |
|---|---|---|
| < 0,40 | ×0,50 | 30 menit |
| 0,40 – 0,70 | ×0,75 | 45 menit |
| 0,70 – 1,00 | ×1,00 | 60 menit |
| 1,00 – 1,30 | ×1,25 | 75 menit |
| ≥ 1,30 | ×1,50 | 90 menit |

`base = clamp(round(baseDailyMinutes × pengali), minDailyMinutes, maxDailyMinutes)`. Minggu pertama (belum ada data) memakai ×1,00. Satu baris `base` per hari dengan catatan "minggu lalu 112% target, ×1,25".

### 2.2 Penambahan (hari yang sama)
| Alasan | Aturan default | Bentuk baris |
|---|---|---|
| `earned_productive` | Setiap 30 menit produktif berbobot = +10 menit, maks +60 per hari. Menit dari sesi `manual` dihitung maksimal 120 menit per hari | **Satu baris per hari**, id deterministik, `delta` dihitung ulang (upsert) setiap ada sesi selesai |
| `bonus_wake` | Alarm dimatikan lewat tantangan ≤ 5 menit setelah bunyi, tanpa snooze: +5 | Satu baris per hari |
| `bonus_sleep` | Semalam tidak memakai aplikasi terbatas di jendela tidur + check-in tidur: +10 | Satu baris per hari |
| `bonus_streak` | ≥ 3 hari berturut-turut mencapai target harian: +10% dari base | Satu baris per hari |
| `rollover` (opsional, default mati) | Sisa kemarin, maks 30 menit | Satu baris per hari |
| `emergency_unlock` | +5 menit saat Akses Darurat dipakai | Satu baris per kejadian (`ref_id` = `guard_events.id`) |
| `coach_adjust` | Hadiah satu kali dari saran Coach yang disetujui | `ref_id` = `coach_reports.id` |

### 2.3 Pengurangan (diterapkan **besok**, dari kejadian hari ini)
| Alasan | Aturan default |
|---|---|
| `penalty_sleep_violation` | Menit pemakaian aplikasi terbatas di jendela tidur × 2 |
| `penalty_overuse` | (Menit darurat × 2) + pemakaian melebihi kuota (mis. selisih sinkron antar perangkat) |
| `penalty_missed_event` | −10 untuk setiap event **wajib** yang di-check-in "missed" oleh pengguna (tidak pernah otomatis) |
| `penalty_guard_off` | −30 jika kemarin Guard mati atau izinnya dicabut lebih dari 30 menit |

**Batas pengaman:** total penalti dalam satu hari ≤ nilai `base` hari itu, dan penalti tidak menumpuk ke lusa. Sisa kuota tidak pernah negatif (view `v_daily_quota` memakai `greatest(0, …)`).

### 2.4 Lazy Lock (di layar: Kunci malam)
Pada `checkTime` (default 20:00), jika `menit produktif hari ini < 30% × target harian`, semua aplikasi terbatas **terkunci walaupun kuota masih ada**. Kunci terbuka setelah pengguna menyelesaikan **satu sesi fokus 25 menit**. Pesan: *"Hari ini kamu baru fokus 40 dari 54 menit. Selesaikan fokus 25 menit untuk membukanya."*

### 2.5 Akses Darurat (di layar: Buka darurat)
- Default +5 menit, maks 2× per hari, dengan jeda tunggu 30 detik dan wajib mengetik kalimat komitmen singkat.
- Biaya ×2 dari kuota besok (`penalty_overuse`).
- **Tidak tersedia** di event `strict` (default: tidur).

### 2.6 Keputusan blokir (`decideBlock`), diimplementasikan 3 kali dan HARUS identik
```
1. appId ada di alwaysAllowed ATAU bukan aplikasi terbatas      → ALLOW
2. Sekarang di lockWindow mode 'strict'                          → BLOCK(schedule_strict, darurat=tidak)
3. Sekarang di lockWindow mode 'focus'                           → BLOCK(schedule_focus, darurat=ya)
4. Lazy Lock aktif & belum dibuka                                → BLOCK(lazy_lock, aksi=mulai sesi)
5. Sesi produktif berjalan & focusLockDuringSession = true       → BLOCK(session_focus, aksi=akhiri sesi, darurat=ya)
6. Akses Darurat masih berlaku                                   → ALLOW(emergency)
7. sisa = granted − dipakai perangkat ini − dipakai perangkat lain ≤ 0 → BLOCK(quota_exhausted, darurat=ya)
8. Batas per-aplikasi (daily_cap_minutes) tercapai               → BLOCK(app_cap, darurat=ya)
9. sisa ≤ salah satu warnBeforeMinutes (5, 1)                    → ALLOW + WARN
10. selain itu                                                   → ALLOW
```
**Satu set fixture JSON** (`packages/core/fixtures/guard-decisions.json`, minimal 40 kasus) dipakai oleh **Vitest (TS), JUnit (Kotlin), dan `cargo test` (Rust)**, supaya ketiga implementasi dijamin sama.

### 2.7 Anti-curang dengan Produktif
- Default (`user_settings.productivity.focusLockDuringSession = true`): selama timer produktif berjalan, aplikasi terbatas **terkunci** dengan pesan *"Kamu sedang sesi Ngoding. Akhiri sesi dulu kalau mau main."* (langkah 5 di atas).
- Jika kunci itu dimatikan, atau aplikasi terbatas tetap terbuka lewat Akses Darurat, native mengirim event langsung `session_interrupted` (tidak disimpan di `guard_events`). JS lalu **mengakhiri sesi pada detik itu** dan menawarkan "Lanjutkan sesi?" saat pengguna kembali. Waktu main tidak pernah ikut terhitung produktif.

## 3. Konfigurasi yang Dikirim ke Native
```ts
export interface GuardNativeConfig {
  version: number; generatedAt: string; deviceId: string;
  timezone: string; dayStartTime: string;                 // '04:00'
  limitedApps: { appId: string; name: string; category: string; dailyCapMinutes?: number }[];
  alwaysAllowed: string[];                                // telepon, SMS, maps, bank, Lazy Breaker
  quota: { date: string; grantedMinutes: number; usedMinutesOtherDevices: number };
  nextDayBaseEstimate: number;                            // dipakai jika app belum dibuka setelah ganti hari
  lockWindows: { start: string; end: string; mode: 'focus' | 'strict'; title: string; reason: 'event' | 'prayer' | 'sleep' }[]; // 48 jam
  lazyLock: { enabled: boolean; checkTime: string; requiredMinutes: number; productiveMinutesSoFar: number; unlockSessionMinutes: number; clearedAt?: string };
  emergency: { enabled: boolean; grantMinutes: number; maxPerDay: number; waitSeconds: number; usedToday: number };
  warnBeforeMinutes: number[];
  activeSession?: { activityName: string; startedAt: string; focusLock: boolean };
}
```
Dikirim ulang saat aplikasi dibuka, setelah sync, setelah sesi produktif selesai, dan setelah pengaturan berubah.

## 4. Implementasi Android (Kotlin, `apps/app/android/.../guard/`)

### 4.1 Pendekatan
Build **`play`** (default) memakai API yang paling sempit dan tidak membaca isi layar:
- **UsageStatsManager** untuk mengetahui aplikasi di depan dan durasinya (izin khusus *Usage Access*).
- **Overlay** (`SYSTEM_ALERT_WINDOW`) agar `BlockActivity` bisa tampil di atas aplikasi lain dari latar belakang.
- **Foreground service** `GuardService` tipe `specialUse` (deklarasikan `PROPERTY_SPECIAL_USE_FGS_SUBTYPE`) dengan notifikasi tetap: *"Waktu Santai tersisa 35 menit"*.

Build **`sideload`** (opsional, product flavor terpisah) boleh menambah `GuardAccessibilityService` untuk deteksi instan. Wajib ada layar pengungkapan yang jelas dan **tidak** ikut ke Play Store, karena Google Play mewajibkan deklarasi khusus untuk pemakaian AccessibilityService di luar fungsi aksesibilitas.

### 4.2 Komponen
| Komponen | Tugas |
|---|---|
| `GuardPlugin` | Jembatan Capacitor (lihat kontrak di 01 §7) |
| `GuardService` | Loop deteksi: setiap 1 detik **hanya saat layar menyala** (3 detik jika tidak ada aplikasi terbatas yang aktif dalam 1 menit terakhir). `queryEvents(now−2s, now)` → event `ACTIVITY_RESUMED` terakhir → paket di depan → akumulasi detik → `decideBlock` |
| `BlockActivity` | Layar blokir full-screen (`excludeFromRecents`, `singleTask`) |
| `UsageRepository` (Room) | `usage_daily` lokal, `guard_event` lokal, simpan setiap 15 detik dan saat layar mati |
| `ConfigStore` (DataStore) | Salinan `GuardNativeConfig` terakhir |
| `BootReceiver` | Menyalakan `GuardService` setelah reboot |
| `GuardHealth` | Cek izin setiap 15 menit dan saat service mulai. Izin dicabut → event `permission_revoked` + notifikasi. Service berhenti tidak wajar → `service_stopped` (dengan durasi celah) |

### 4.3 Manifest (ringkas)
`PACKAGE_USAGE_STATS` (tools:ignore="ProtectedPermissions"), `SYSTEM_ALERT_WINDOW`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, dan `<queries>` untuk intent `MAIN/LAUNCHER`. **Jangan** memakai `QUERY_ALL_PACKAGES` atau `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`; arahkan pengguna ke halaman pengaturan baterai.

> ⚠️ Aturan foreground service dan peluncuran dari latar belakang berubah di setiap versi Android (14, 15, 16). Contohnya, di Android 15 aplikasi dengan izin overlay hanya boleh memulai foreground service dari latar belakang saat jendela overlay-nya sedang terlihat. Claude Code **wajib** mengecek dokumentasi resmi `developer.android.com` untuk `targetSdk` yang dipakai dan mencatat hasilnya di `AllInThis/Condition.md`.

### 4.4 Layar Blokir
```
┌──────────────────────────────────┐
│            ⏳                     │
│   Waktu Santai habis untuk hari  │
│   ini.                           │
│                                  │
│   Mobile Legends · 45 menit hari │
│   ini                            │
│                                  │
│  [ ▶ Mulai fokus 25 menit (+10) ]│  ← membuka Lazy Breaker
│  [   Kembali ke beranda         ]│
│  Akses darurat (5 mnt, biaya 10) │  ← teks kecil, jeda 30 detik
└──────────────────────────────────┘
```
Pesan berbeda per alasan: `schedule_focus` ("Sedang Kuliah Algoritma sampai 10:30"), `schedule_strict` ("Waktunya tidur 💤 Besok bonus +10 kalau kamu tidur sekarang"), `lazy_lock`, `session_focus`, `app_cap`.

### 4.5 Onboarding Izin (layar penjelasan muncul SEBELUM dialog sistem)
1. Penjelasan: apa yang dicatat (durasi pemakaian per aplikasi), untuk apa, di mana disimpan (perangkat, lalu agregat harian disinkronkan), dan bagaimana mematikannya.
2. Usage Access → 3. Overlay → 4. Notifikasi.
5. **Panduan per merek HP** (deteksi dari `Build.MANUFACTURER`): Xiaomi/Redmi/POCO (Autostart + Battery saver "No restrictions"), Oppo/Realme (Allow background activity + Auto launch), Vivo/iQOO (High background power consumption), Samsung (Never sleeping apps), Infinix/Tecno/itel (Auto-start + whitelist Phone Master). Sertakan tautan dontkillmyapp.com.
6. Pilih aplikasi yang dibatasi. Saran otomatis dari `ApplicationInfo.category` (GAME, SOCIAL, VIDEO).
7. Atur kuota dasar.
8. **Uji coba:** "Buka salah satu game sekarang" → layar blokir mode uji 10 detik.

## 5. Implementasi Windows (Rust, `apps/app/src-tauri/src/guard.rs`)
- Loop 1 detik: `GetForegroundWindow` → `GetWindowThreadProcessId` → `QueryFullProcessImageNameW` → nama exe (huruf kecil). Waktu hanya dihitung jika jendela tidak di-minimize dan sesi Windows tidak terkunci.
- **Blokir:** jendela Tauri `block` (always-on-top, layar penuh, tanpa dekorasi, tidak muncul di taskbar) + minimize jendela target (`ShowWindow SW_MINIMIZE`). Mode Ketat, atau dibuka ulang 3× dalam 5 menit → hitung mundur 10 detik lalu `TerminateProcess`. Peringatan toast pada sisa 5 dan 1 menit.
- **Daftar aplikasi:** proses dengan jendela terlihat + shortcut Start Menu + tambah `.exe` manual. Preset launcher game populer (Steam, Epic, Riot, Roblox, Minecraft) sebagai saran.
- **Tray:** sisa Waktu Santai, buka aplikasi, "Jeda Guard 15 menit" (konfirmasi + tercatat sebagai `service_stopped`).
- **Autostart** (tauri-plugin-autostart), **single-instance**.
- Situs web di browser (YouTube/TikTok web) **tidak** diblokir di v1 (Non-Goal). Rencana v2: ekstensi browser.

## 6. Layar di Aplikasi (diperbarui 2026-12-31, About #218–#225 dan #265)
Di layar dipakai kata sehari-hari: **Kunci malam** (Lazy Lock), **Buka darurat** (Akses Darurat), **Jatah harian** (kuota dasar), dan **fokus** (sesi produktif). Nama di kode dan di dokumen ini tetap.

### 6.1 Halaman Alarm & Kunci (`/guard`, satu halaman tanpa tab)
| Bagian | Isi |
|---|---|
| **Kartu utama** | Alarm berikutnya: jamnya, namanya, harinya, berapa lama lagi, tombol Jangan bunyikan, dan gambar jam beker yang menunjuk jam itu. Bila ada jadwal tidur: jam tidur, lamanya, dan jam bangun. Saat dimatikan sementara: sampai kapan, kapan berbunyi lagi, dan Bunyikan lagi |
| **Alarm** | Satu daftar menurut waktu bunyinya, termasuk alarm rapat tim, dengan sakelar dan Tambah alarm. Baris terakhirnya berapa kali bangun tepat waktu 30 hari terakhir (08 §8) |
| **Waktu Santai** | Sisa hari ini dengan bilah, Kunci malam bila sedang aktif, dan lama tiap aplikasi yang dibatasi dipakai hari ini. Sebelum dipasang hanya penjelasan dan "Atur kunci aplikasi" |
| **Senyap saat ada jadwal** | Satu sakelar, ketuk kartunya untuk memilih jadwalnya (§6.2) |

Izin yang hilang, kunci yang dimatikan, dan kunci yang dihentikan HP ditulis di bagiannya masing-masing, dengan satu tombol untuk membereskannya. Kalau semuanya beres, tidak ada tulisan apa pun.

| Layar lain | Isi |
|---|---|
| **Waktu Santai** (`/guard/stats`) | Sisa hari ini, batang tujuh hari pada satu skala dengan bacaan per hari, rata-rata, hari yang lewat dari jatah, berapa kali ditutup, dibuka darurat, **berapa persen kuncinya menyala**, asal jatah hari ini (baris ledger), dan aplikasi yang paling lama |
| **Aplikasi yang dibatasi** (`/guard/apps`) | Per perangkat. Sakelar untuk membatasi, ketuk namanya untuk memilih "Paling lama sehari" |
| **Atur kunci aplikasi** (`/guard/setup`) | Cara kerja, izin, aplikasi, jatah, lalu mencoba layar kuncinya. Yang ditanyakan hanya izin yang belum ada, langkahnya maju sendiri sesudah diizinkan, dan panah kembali mundur satu langkah |
| **Pengaturan Alarm & Kunci** (`/settings/guard`) | Mode Sakit, uji bunyi, nyala atau mati di perangkat ini, jatah dan penyesuaiannya, Kunci malam, Buka darurat, dan Selalu boleh dibuka. Aturannya ditulis sebagai kalimat, angkanya dipilih dari daftar di "Ubah aturannya" |

Web: semuanya bisa dilihat dan diatur kecuali yang butuh perangkatnya (memasang kunci, mematikan, mencoba), dan disebutkan bahwa alarm dan kuncinya bekerja di aplikasi.

### 6.2 Senyap otomatis (Android)
- Mati sampai dinyalakan pengguna; layar penjelasan tampil sebelum izin Jangan Ganggu.
- Kategori hanya tampil bila punya jadwal yang masih berlaku, lengkap dengan jumlahnya; Sholat hanya bila waktu sholat dinyalakan (About #172). Pilihan lama tetap disimpan bila jadwalnya dihapus.
- Kategori yang tampil, Sholat, dan jadwal tertentu dipilih bebas, masing-masing getar atau senyap. Jadwal bertumpuk: yang paling senyap menang.
- Suara kembali seperti semula saat jadwal selesai. Perubahan suara oleh pengguna di tengah jadwal dihormati. Alarm tetap berbunyi.
- Telepon dari kontak berbintang dan yang menelepon dua kali boleh masuk bila diizinkan.

## 7. AI Coach (`supabase/functions/coach-weekly`)
> Di layar namanya **Saran mingguan** (About #229). "AI Coach" tinggal nama modul, tabel, dan fungsinya. Asisten fitur terpisah dengan aturannya sendiri (13).

- **Opt-in** (`user_settings.coach.enabled`). Dijalankan mingguan (pg_cron → Edge Function) atau lewat tombol "Buat sekarang". Maksimal 1 laporan per minggu.
- **Minggu yang dibaca (About #230):** laporan yang dibuat hari Senin sampai Rabu membaca minggu sebelumnya, lengkap. Kamis sampai Minggu membaca minggu yang sedang berjalan. "Buat sekarang" hanya tampil bila minggu itu belum punya laporan, dan bertanya dulu bila minggunya belum selesai.
- **Input = agregat saja:** menit produktif per jenis per hari, target, kuota diberikan/dipakai, pemakaian per **kategori** (nama aplikasi hanya jika `shareAppNames`), rasio tidur/bangun/check-in, streak, jumlah Lazy Lock & darurat, rata-rata rating fokus. **Tidak ada** judul kartu, catatan, atau isi buku.
- **Model:** Claude API, model dari env `AI_MODEL` (mis. kelas Haiku untuk hemat biaya). Kunci API hanya di Supabase secrets.
- **Output wajib JSON** dan divalidasi Zod:
  ```json
  { "summary": "≤120 kata, Bahasa Indonesia, suportif, tidak mempermalukan",
    "wins": ["..."], "patterns": ["Paling sering malas jam 14–16"],
    "suggestions": [{ "title": "...", "detail": "...", "action": { "type": "set_goal|adjust_base_quota|add_event|bonus_once", "payload": {} } }],
    "suggestedBaseQuotaMinutes": 70 }
  ```
- **Pengaman:** `suggestedBaseQuotaMinutes` di-clamp ke ±20% dari base saat ini dan dalam `[min, max]`. JSON tidak valid → laporan **template deterministik** (fitur tetap jalan tanpa AI). AI **tidak pernah** mengubah apa pun tanpa tombol "Terapkan" dari pengguna. Menerapkan saran kuota mengubah `user_settings.guard.baseDailyMinutes`; hadiah satu kali menjadi baris `coach_adjust`.
- Sertakan **ringkasan deterministik** di samping teks AI (angka tidak pernah dikarang AI; angka diambil dari `metrics`).
- **Implementasi (Fase 9, About #133–#137):**
  - Logika (metrik, prompt, validasi, clamp, template, orkestrasi) di `packages/core/src/coach/`, dibundel `pnpm coach:bundle` ke `supabase/functions/_shared/coach-core.js`; `coach-weekly/index.ts` hanya adaptor Deno.
  - Claude dipanggil dengan *structured outputs* (`output_config.format` JSON Schema, effort `low`), lalu tetap divalidasi Zod. Penolakan, `max_tokens`, error API, atau JSON rusak → template.
  - Batas tambahan: `set_goal` ±20% dari target sekarang (min 15 menit), `bonus_once` 1–15 menit dan sekali per laporan, maksimal 3 saran. `add_event` tidak menyimpan apa pun: tombolnya membuka formulir jadwal yang sudah terisi, dan sarannya baru tertulis "Diterapkan" setelah jadwalnya disimpan.
  - Tiap saran menulis perubahan persisnya ("jadi 50 mnt, sekarang 1 jam"), menerapkan dan mengabaikan bisa diurungkan, dan hanya laporan terbaru yang bisa dijawab. `suggestedBaseQuotaMinutes` tampil sebagai saran biasa. Tidak ada lagi "Abaikan laporan ini" (About #231).
  - `wins`/`patterns` disimpan di kolom sendiri. Laporan template menyimpan `key` + `params` (teks dibuat i18n), jadi ikut bahasa aplikasi.
  - Cron: pg_cron menit ke-5 tiap jam → `coach_weekly_tick()` → `pg_net` POST ke fungsi dengan `x-cron-secret` (URL & rahasia di Vault). Fungsi memilih pengguna yang hari/jamnya sudah lewat di zona waktunya; maksimal 25 laporan per putaran.
  - Keuangan hanya bila `coach.includeFinance` (12 §7): persen terpakai per pos, tanpa nominal.

## 8. Definition of Done
**Fase 6 (Android):**
- [x] Mesin kuota + `decideBlock` + 40 fixture lulus di Vitest dan JUnit
- [x] Onboarding izin + panduan OEM + uji coba blokir
- [x] Blokir karena kuota, jadwal (focus/strict), Lazy Lock, sesi fokus, batas per aplikasi; peringatan 5/1 menit; Akses Darurat
- [x] Pemakaian tersinkron ke `app_usage_daily`, event ke `guard_events`
- [ ] Checklist manual (10-testing-rilis.md §4) lulus di HP fisik; konsumsi baterai Guard < 3% per hari _(menunggu pemilik: `docs/manual-tests/fase-6-guard-android.md`)_

**Fase 7 (Windows):**
- [x] Mesin keputusan Rust (`src-tauri/src/guard/decision.rs`, dipecah per modul, bukan satu `guard.rs`) + 48 fixture lulus di `cargo test` (juga di CI `windows-latest`)
- [x] Blokir `.exe` (minimalkan + layar blokir, tutup paksa dengan hitung mundur untuk strict/dibuka 3×); peringatan 5/1 menit; Akses Darurat
- [x] Tray (sisa Waktu Santai, Jeda 15 menit tercatat `service_stopped`), autostart mengikuti Guard, single-instance, ✕ ke tray
- [x] Idle seluruh Windows untuk Produktif/Tracking Tim (`GetLastInputInfo`)
- [x] CSP Tauri + capabilities untuk jendela `main` dan `block`
- [ ] Checklist manual di laptop Windows lulus _(menunggu pemilik: `docs/manual-tests/fase-7-guard-windows.md`)_

**Fase 9 (Coach):**
- [x] Edge Function + validasi + clamp + fallback template; layar laporan; tombol Terapkan/Abaikan _(logika di `packages/core/src/coach/` dibundel ke Edge Function; diuji Vitest + pgTAP + uji ujung-ke-ujung lokal dengan Claude palsu)_
- [ ] Laporan pertama dari Claude sungguhan di project cloud _(menunggu pemilik memasang secret & Vault: `docs/manual-tests/fase-9-ai-coach.md`)_
