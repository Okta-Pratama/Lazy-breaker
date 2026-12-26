# 01 — Arsitektur Teknis

> Bagian dari [blueprint.md](../../blueprint.md). Dokumen ini menjelaskan **bagaimana** aplikasi disusun: monorepo, lapisan, port platform, sinkronisasi, auth, dan perilaku latar belakang per platform.

---

## 1. Struktur Monorepo

```
lazy-breaker/
├── AllInThis/                      # Dokumentasi hidup (History, About, Tech, Condition)
├── apps/
│   └── app/                        # SATU frontend React untuk web, Android, dan Windows
│       ├── android/                # Proyek Android (dibuat Capacitor) → dibuka di Android Studio
│       │   └── app/src/main/java/com/oktapratama/lazybreaker/
│       │       ├── MainActivity.kt
│       │       ├── guard/          # GuardPlugin, GuardService, BlockActivity, UsageTracker
│       │       └── wakeup/         # WakeAlarmPlugin, AlarmScheduler, AlarmRingService,
│       │                           # WakeUpActivity, challenges (Face, Math)
│       ├── src-tauri/              # Proyek Tauri 2 (Windows)
│       │   ├── src/
│       │   │   ├── main.rs / lib.rs
│       │   │   ├── guard.rs        # pemantau proses & jendela aktif
│       │   │   ├── scheduler.rs    # penjadwal notifikasi
│       │   │   ├── idle.rs         # deteksi idle (GetLastInputInfo)
│       │   │   └── commands.rs     # perintah yang dipanggil dari JS
│       │   ├── capabilities/
│       │   └── tauri.conf.json
│       ├── public/
│       │   └── excalidraw-assets/  # font & aset Excalidraw yang di-host sendiri (offline)
│       ├── src/
│       │   ├── app/                # bootstrap, router, providers, layout, error boundary
│       │   ├── features/
│       │   │   ├── today/          # beranda "Hari Ini"
│       │   │   ├── schedule/
│       │   │   ├── productivity/
│       │   │   ├── workspace/
│       │   │   ├── books/
│       │   │   ├── guard/
│       │   │   ├── wakeup/
│       │   │   ├── coach/
│       │   │   ├── auth/
│       │   │   └── settings/
│       │   ├── i18n/               # id.json (utama), en.json
│       │   └── main.tsx
│       ├── capacitor.config.ts
│       ├── index.html
│       └── vite.config.ts
├── packages/
│   ├── core/                       # Logika murni TypeScript (TANPA React/IO) + tes
│   │   └── src/
│   │       ├── time/               # hari lokal, zona waktu
│   │       ├── schedule/           # expandOccurrences, detectConflicts, routineChain, prayer
│   │       ├── guard/              # quotaEngine, lazyLock, ledger
│   │       ├── productivity/       # scoring, aggregation
│   │       ├── wakeup/             # resolveAlarmTimes
│   │       ├── ids/                # uuid v7 & v5 deterministik
│   │       └── schemas/            # Zod schema (dipakai UI, sync, Edge Function)
│   ├── db/                         # Supabase client, tipe hasil generate, Dexie, sync engine, repository
│   ├── platform/                   # Port + adapter (web / android / desktop)
│   └── ui/                         # Komponen design system (berbasis shadcn/ui)
├── supabase/
│   ├── config.toml
│   ├── migrations/                 # SQL migration berurutan
│   ├── functions/
│   │   ├── _shared/coach-core.js   # bundle logika Coach dari packages/core (pnpm coach:bundle, jangan diedit)
│   │   └── coach-weekly/           # Edge Function AI Coach (adaptor Deno tipis)
│   ├── tests/                      # pgTAP (RLS & constraint)
│   └── seed.sql                    # data contoh untuk dev lokal
├── legacy/insbook/                 # Source Insbook (referensi, dihapus setelah port)
├── docs/
│   ├── blueprint/                  # Dokumen ini dan saudaranya
│   └── screenshots/
├── .github/workflows/              # ci.yml, android.yml, desktop.yml
├── CLAUDE.md
├── PROMPTS.md
├── blueprint.md
├── README.md
├── package.json                    # script root
└── pnpm-workspace.yaml
```

**Kenapa Capacitor dan Tauri ada di dalam `apps/app`?** Keduanya membungkus hasil build yang sama (`apps/app/dist`), dan plugin JS-nya (`@capacitor/*`, `@tauri-apps/*`) diimpor oleh kode yang sama. Menaruhnya di satu paket adalah susunan paling sederhana dan paling umum, jadi lebih sedikit konfigurasi yang bisa rusak.

**Identitas aplikasi:** `com.oktapratama.lazybreaker` (dipakai Android `applicationId` dan Tauri `identifier`).

---

## 2. Lapisan & Aturan Dependensi

```
features/*  ──►  packages/ui
    │
    ├──────►  packages/core      (murni, boleh dipakai di mana saja)
    ├──────►  packages/db        (data: Dexie + sync + Supabase)
    └──────►  packages/platform  (kemampuan perangkat)
```

Aturan (dijaga dengan ESLint `no-restricted-imports`):
1. `packages/core` **tidak boleh** mengimpor React, Dexie, Supabase, Capacitor, atau Tauri.
2. `features/*` **tidak boleh** mengimpor `@capacitor/*` atau `@tauri-apps/*` langsung. Semua lewat `packages/platform`.
3. Satu fitur tidak mengimpor isi internal fitur lain. Gunakan `features/<x>/index.ts` sebagai pintu publik.
4. Semua teks UI lewat i18n (`t('schedule.conflict.title')`). Bahasa utama Indonesia.

---

## 3. Port Platform (`packages/platform`)

Deteksi platform saat runtime:

```ts
export type PlatformKind = 'web' | 'android' | 'desktop';
export function detectPlatform(): PlatformKind; // Capacitor.isNativePlatform() / isTauri()
export interface Capabilities {
  backgroundNotifications: boolean; // android, desktop
  appGuard: boolean;                // android, desktop
  wakeUp: boolean;                  // android
  idleDetection: boolean;           // desktop
  fileSystem: boolean;              // android, desktop
}
```

### Port utama (antarmuka TypeScript)

```ts
// Notifikasi terjadwal (pengingat jadwal & sholat)
export interface NotificationsPort {
  requestPermission(): Promise<PermissionState>;
  /** Mengganti SELURUH rencana notifikasi untuk horizon tertentu (idempoten). */
  replacePlan(items: PlannedNotification[]): Promise<void>;
  cancelAll(): Promise<void>;
  onAction(cb: (e: NotificationActionEvent) => void): Unsubscribe; // Selesai / Tunda / Lewati
}

// Lazy Guard
export interface GuardPort {
  isSupported(): boolean;
  getPermissionStatus(): Promise<GuardPermissions>; // usageAccess, overlay, notifications, battery
  openPermissionSettings(p: keyof GuardPermissions): Promise<void>;
  listInstalledApps(): Promise<InstalledApp[]>;     // Android: aplikasi launcher; Windows: proses/shortcut
  /** Kirim konfigurasi lengkap ke native (aturan, kuota, jadwal kunci). Idempoten. */
  applyConfig(config: GuardNativeConfig): Promise<void>;
  start(): Promise<void>;
  stop(): Promise<void>;
  /** Tarik log pemakaian & event dari native sejak cursor. */
  pullUsage(sinceIso: string): Promise<{ usage: UsageRecord[]; events: GuardEventRecord[] }>;
  onEvent(cb: (e: GuardLiveEvent) => void): Unsubscribe; // blocked, warning, emergency, dll.
}

// Wake Up (Android saja)
export interface WakeAlarmPort {
  isSupported(): boolean;
  getPermissionStatus(): Promise<WakePermissions>; // exactAlarm, fullScreenIntent, camera, notifications
  openPermissionSettings(p: keyof WakePermissions): Promise<void>;
  /** Jadwalkan ulang SEMUA alarm untuk N hari ke depan (hasil resolveAlarmTimes di core). */
  replaceSchedule(items: ResolvedAlarm[]): Promise<void>;
  testRing(alarmId: string): Promise<void>;
  pullLogs(sinceIso: string): Promise<WakeLogRecord[]>;
}

// Idle (desktop)
export interface IdlePort { getIdleSeconds(): Promise<number>; }

// Penyimpanan aman sesi auth
export interface SecureStoragePort { get(k: string): Promise<string | null>; set(k: string, v: string): Promise<void>; remove(k: string): Promise<void>; }
```

### Adapter

| Port | web | android | desktop |
|---|---|---|---|
| Notifications | Notification API + `setTimeout` (hanya saat tab terbuka) | `@capacitor/local-notifications` | Perintah Tauri → `scheduler.rs` → plugin notification |
| Guard | stub (`isSupported=false`) | Plugin Kotlin `GuardPlugin` | Perintah Tauri → `guard.rs` |
| WakeAlarm | stub | Plugin Kotlin `WakeAlarmPlugin` | stub |
| Idle | `document.visibilityState` (perkiraan) | — | `idle.rs` |
| SecureStorage | localStorage | `@capacitor/preferences` | tauri-plugin-store |

**Prinsip "native menyimpan salinan konfigurasi":** layanan native (GuardService, AlarmScheduler, scheduler Rust) harus berjalan walaupun UI/WebView mati. Karena itu JS selalu mengirim konfigurasi **lengkap dan idempoten** (`applyConfig`, `replaceSchedule`, `replacePlan`), lalu native menyimpannya di penyimpanan lokal (Android: Room/DataStore; Rust: file JSON/SQLite di app data dir). Kapan dikirim ulang: saat aplikasi dibuka, setelah sync, dan setelah pengguna mengubah pengaturan terkait.

---

## 4. Data Lokal & Sync Engine (`packages/db`)

### 4.1 Dexie (IndexedDB)
- Satu tabel Dexie untuk setiap tabel Supabase yang disinkronkan (nama sama).
- Tabel tambahan: `outbox`, `sync_cursors`, `kv` (pengaturan lokal, sesi aktif).
- Panggil `navigator.storage.persist()` saat startup.

### 4.2 Aturan baris yang bisa disinkronkan
Setiap tabel yang disinkronkan punya: `id uuid`, `user_id`, `created_at`, `updated_at`, dan `deleted_at` (kecuali tabel log yang hanya ditambah, lihat 02-database).
- **ID dibuat di client** dengan UUID v7 (urut waktu).
- **Baris buatan mesin** (mis. `quota_ledger` alasan `base` untuk tanggal X) memakai **UUID v5 deterministik**: `uuidv5(namespace, `${userId}:${reason}:${date}:${refId}`)`. Dua perangkat menghasilkan id yang sama, jadi upsert tidak menggandakan data.
- **Hapus = soft delete** (`deleted_at = now()`). Pembersihan permanen dilakukan oleh job terjadwal (lebih dari 30 hari).

### 4.3 Alur
```mermaid
sequenceDiagram
  participant UI
  participant Repo as Repository (packages/db)
  participant Dexie
  participant Outbox
  participant SB as Supabase
  UI->>Repo: create/update/delete
  Repo->>Dexie: tulis baris (optimistik)
  Repo->>Outbox: catat operasi
  Note over Repo,SB: Kirim: 2 detik setelah perubahan, atau saat app ditinggalkan. Sync penuh: saat online, tiap 30 detik saat aktif, saat app kembali ke depan
  Repo->>SB: PUSH outbox (upsert batch per tabel, urut created_at)
  SB-->>Repo: OK / error per baris
  Repo->>SB: PULL tiap tabel: updated_at > cursor (batch 500)
  SB-->>Repo: baris berubah
  Repo->>Dexie: merge (LWW: updated_at server menang)
  Repo-->>UI: live query (Dexie liveQuery → TanStack Query)
```

**Perangkat baru (About #199):** layar utama menunggu unduhan pertama selesai (`hasPulledOnce`), supaya tidak ada angka yang dihitung dari data sebagian. Unduhan pertama mengambil 6 tabel sekaligus dan menulis per batch.

### 4.4 Konflik
| Kasus | Aturan |
|---|---|
| Baris biasa diubah di 2 perangkat | Last-write-wins berdasarkan `updated_at` server |
| Whiteboard | RPC `save_whiteboard(id, scene, base_version)`. Jika versi tidak cocok, simpan sebagai whiteboard baru "(salinan konflik)" dan beri tahu pengguna |
| Dua sesi timer berjalan bersamaan (offline di 2 perangkat) | Index unik "satu sesi berjalan per pengguna" menolak yang kedua. Sync engine menghentikan sesi yang lebih lama pada waktu sesi baru dimulai, lalu push ulang |
| Unique constraint (mis. `event_exceptions(event_id, occurrence_date)`) | Upsert berdasarkan kunci alami (`onConflict`), tidak insert ulang |
| Error permanen (RLS, validasi) | Pindahkan ke `outbox_dead`, tampilkan di Pengaturan → Sinkronisasi |

### 4.5 Realtime (Fase 5C untuk ruang tim; sisanya opsional Fase 10)
Langganan `postgres_changes` untuk tabel yang sering dibuka di 2 perangkat (`activity_sessions`, `cards`, `reading_progress`) supaya pembaruan muncul instan. Hanya mempercepat; sync tetap jalan tanpa Realtime.

**Sejak blueprint 1.1:** ruang tim memakai Realtime lebih awal (Fase 5C): **Presence** per ruang untuk status "sedang apa" anggota, dan `postgres_changes` untuk kartu, komentar, sesi, dan whiteboard di ruang tim. Cadangannya tetap sync 30 detik. Detail di [11-fitur-tim.md](11-fitur-tim.md) §5.2.

**Fase 10 (About #153):** Ruang Pribadi ikut memakai `postgres_changes` sebagai "bel pintu" (event → `engine.syncNow()` dengan jeda 1 detik). Kanal `own:{user}` memantau tabel pribadi dengan filter `user_id` (profiles: `id`) dan disaring RLS: jadwal, check-in, board/kartu/sesi, jenis aktivitas, target, buku/progres/catatan, whiteboard, keuangan, pengaturan, alarm, ledger jatah, laporan Coach, profil. **Tidak** dipantau: `devices` (diperbarui setiap sync, bisa membuat loop bel antarperangkat) dan log yang sering ditulis (`app_usage_daily`, `guard_events`, `wake_logs`). Tidak berlangganan saat offline.

---

## 5. Autentikasi

- **Supabase Auth**: email + password (Fase 1). Login Google ditambahkan di Fase 1 jika sempat, paling lambat Fase 10.
- **Penyimpanan sesi:** adapter `SecureStoragePort` (Capacitor Preferences / tauri-plugin-store / localStorage).
- **OAuth di aplikasi native:** redirect ke deep link `com.oktapratama.lazybreaker://auth-callback` (Capacitor `App.addListener('appUrlOpen')`, Tauri `deep-link` plugin).
- **Saat logout:** hapus Dexie, batalkan semua notifikasi dan alarm, hentikan Guard (setelah konfirmasi).
- **Saat akun lain masuk tanpa logout sebelumnya** (sesi berakhir karena akun dihapus, token dicabut, atau kedaluwarsa): pembersihan yang sama dijalankan **sebelum** layar mana pun tampil. Pemilik data lokal dicatat di Dexie `kv` (`local-data-owner`). Akun yang sama masuk lagi tetap memakai datanya, termasuk antrean yang belum terkirim.
- **Registrasi perangkat:** setelah login, buat atau perbarui baris `devices` (platform, nama, versi app, kemampuan).

---

## 6. Perilaku Latar Belakang per Platform

| Hal | Android | Windows | Web |
|---|---|---|---|
| Pengingat jadwal | Rencana notifikasi 14 hari dikirim ke native; dijadwalkan ulang saat app dibuka & setelah reboot. Hari ke-12 tanpa membuka app → notifikasi "Buka Lazy Breaker agar pengingat tetap aktif" | `scheduler.rs` di proses Tauri (tray, autostart) | Hanya saat tab terbuka |
| Guard | Foreground service `GuardService` (tipe `specialUse`) + UsageStatsManager; polling hanya saat layar menyala | Thread Rust polling jendela aktif setiap 1 detik | — |
| Alarm | `AlarmManager.setAlarmClock` → receiver → ring service + full-screen activity | — | — |
| Timer produktif | Disimpan sebagai `started_at`; durasi dihitung, tidak ada timer yang harus terus berjalan. Notifikasi berjalan (ongoing) opsional | Sama + deteksi idle (auto-jeda setelah 5 menit idle, bisa diatur) | Sama |
| Sync | Saat app aktif/kembali ke depan | Saat app aktif + setiap 5 menit di tray | Saat tab aktif |

---

## 7. Plugin Native — Kontrak

### Android: `GuardPlugin` (Kotlin, Capacitor)
| Method | Keterangan |
|---|---|
| `getPermissionStatus()` | `{ usageAccess, overlay, notifications, ignoringBatteryOptimizations }` |
| `openPermissionSettings({ type })` | Membuka halaman pengaturan sistem yang sesuai |
| `listInstalledApps()` | Aplikasi launcher (`<queries>` intent MAIN/LAUNCHER, **tanpa** `QUERY_ALL_PACKAGES`), termasuk ikon base64 kecil |
| `applyConfig(config)` | Disimpan di Room/DataStore; service membaca ulang |
| `start()` / `stop()` | Menyalakan/mematikan `GuardService` |
| `pullUsage({ since })` | Agregat harian + event |
| Event `guardEvent` | `blocked`, `warning`, `emergency_unlock`, `quota_exhausted`, `lazy_lock`, `permission_revoked`, `service_stopped` (disimpan ke `guard_events`) + `session_interrupted` (hanya event langsung ke JS, tidak disimpan) |

### Android: `WakeAlarmPlugin`
| Method | Keterangan |
|---|---|
| `getPermissionStatus()` | `{ exactAlarm, fullScreenIntent, camera, notifications }` |
| `openPermissionSettings({ type })` | `ACTION_REQUEST_SCHEDULE_EXACT_ALARM`, `ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT`, dll. |
| `replaceSchedule({ items })` | Membatalkan semua alarm lama lalu menjadwalkan yang baru |
| `testRing({ alarmId })` | Uji bunyi + tantangan sekarang |
| `pullLogs({ since })` | Riwayat bangun |

### Windows: perintah Tauri (`commands.rs`)
`guard_apply_config`, `guard_start`, `guard_stop`, `guard_pull_usage`, `guard_list_apps`, `scheduler_replace_plan`, `idle_seconds`, `app_set_autostart`. Event ke JS: `guard://event`, `notification://action`.

Semua payload divalidasi dengan **Zod di sisi JS** dan dengan `serde` (tipe kuat) di sisi Rust/Kotlin. Skema payload didefinisikan sekali di `packages/core/schemas` dan didokumentasikan di `AllInThis/Tech.md`.

---

## 8. Keamanan & Konfigurasi

| Variabel | Di mana | Keterangan |
|---|---|---|
| `VITE_SUPABASE_URL` | `apps/app/.env.local` | URL project |
| `VITE_SUPABASE_ANON_KEY` | `apps/app/.env.local` | anon/publishable key (aman di client karena RLS) |
| `ANTHROPIC_API_KEY` | Supabase secrets (Edge Function) | **Jangan** di frontend |
| `AI_MODEL` | Supabase secrets | Model Claude untuk Coach, mis. `claude-haiku-5-5` (bisa diganti) |
| `COACH_CRON_SECRET` | Supabase secrets + Vault (`coach_cron_secret`) | Rahasia pemicu cron Coach; nilainya sama di kedua tempat |
| `coach_function_url` | Supabase Vault | URL `.../functions/v1/coach-weekly` untuk pg_cron |
| `TAURI_SIGNING_PRIVATE_KEY` | Secret CI | Untuk updater desktop |
| Keystore Android | Lokal/secret CI | **Jangan** di repo |

Sediakan `.env.example` di setiap tempat yang butuh env, dan pastikan `.gitignore` mencakup `.env*` (kecuali `.env.example`), `*.jks`, `*.keystore`, `src-tauri/target`, `android/app/build`.

---

## 9. Kualitas & Performa

- **Target performa:** start dingin < 2 detik di HP kelas menengah; layar "Hari Ini" interaktif < 1 detik dari cache Dexie.
- **Code splitting:** rute Workspace (Excalidraw) dan Reader dimuat malas (lazy-load).
- **Baterai:** Guard polling 1 detik hanya saat layar menyala dan aplikasi terbatas baru saja aktif; selain itu 3 detik.
- **Log & error:** `logger` kecil di `packages/core` (level, konteks). Error UI ditangkap Error Boundary per fitur. Sentry opsional (Fase 10) dan tanpa data pribadi.
- **Aksesibilitas:** target sentuh ≥ 44px, fokus keyboard terlihat di desktop, `prefers-reduced-motion` dihormati.
