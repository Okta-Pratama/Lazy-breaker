# 🚦 Condition — Kondisi Saat Ini

> Selalu ditulis ulang agar mencerminkan **kondisi terkini** (lihat `CLAUDE.md` §3.4).
> **Terakhir diperbarui:** 2026-12-21 (**Fase 9 AI Coach selesai dikodekan** di branch `feat/fase-9-ai-coach`, About #133–#137; menunggu deploy ke cloud, uji dengan Claude sungguhan, dan push). Riwayat lengkap tiap fase ada di `History.md`; rincian progres fase lama dipadatkan menjadi tabel di §1.

## 1. Fase Aktif
**Fase 9 (AI Coach): semua langkah kode selesai** di branch lokal `feat/fase-9-ai-coach` (dari `main` setelah merge Fase 8 / PR #4, **belum di-push**). Lolos `pnpm verify` (core 672, ui 24, platform 53, db 79, app 285, build web) dan `pnpm db:reset && pnpm db:test` (261/261). Uji ujung-ke-ujung lokal dengan Claude palsu lulus. DoD 04 §8 tercentang kecuali "laporan pertama dari Claude sungguhan di project cloud". Model: **Claude Haiku 5.5** (`AI_MODEL=claude-haiku-5-5`, keputusan pemilik).

**Checklist Fase 9 (rencana disetujui 2026-12-21, 04 §7–8):**
- [x] 1. Logika core TDD: metrik agregat, periode mingguan & jadwal, clamp, template, prompt + JSON Schema, validasi balasan, job (opt-in, 1 laporan/minggu, cron)
- [x] 2. Edge Function `coach-weekly` (adaptor Deno + bundle core, `pnpm coach:bundle`, tes kesegaran bundle)
- [x] 3. Migration `20261221000001_coach_cron.sql` (wins/patterns, pg_cron + pg_net + Vault) + pgTAP
- [x] 4. Terapkan/Abaikan: jatah dasar, target, bonus sekali (ledger `coach_adjust`), jadwal lewat form terisi
- [x] 5. UI `/coach` (opt-in, laporan, angka, riwayat) + `/settings/coach` + tombol "Buat laporan minggu ini"
- [x] 6. Docs: `docs/manual-tests/fase-9-ai-coach.md`, DoD 04 §8, README, AllInThis

**Sejak 2026-12-18 pengembangan pindah dari laptop Windows ke MacBook** (Apple Silicon, macOS 26.6, RAM 16 GB). Tool yang sudah/belum ada di Mac: §9.

| Fase | Status | Uji manual pemilik (`docs/manual-tests/`) |
|---|---|---|
| 0A Audit Insbook | ✅ Selesai | — |
| 0B Fondasi | ✅ Selesai | Android & Windows shell |
| 1 Supabase, Auth, Sync | ✅ Selesai, skema di cloud | — |
| 2 Buku | ✅ Selesai, skema di cloud | checklist paritas §8.8 (item _uji manual_) |
| 3 Jadwal | ✅ Selesai | `fase-3-jadwal.md` (HP & Windows) |
| Perapian UI/UX | ✅ Selesai | `perapian-ui.md` |
| 4 Produktif + fondasi ruang | ✅ Selesai, skema di cloud | `fase-4-produktif.md` |
| 5 Workspace | ✅ Selesai, skema di cloud | `fase-5-workspace-d.md` |
| 5B Ruang Tim | ✅ Selesai, skema di cloud | `fase-5b-ruang-tim.md` (dua akun) |
| 5C Tracking Tim | ✅ Selesai, skema di cloud | `fase-5c-tracking-tim.md` (dua akun) |
| 5D Keuangan | ✅ Selesai, skema di cloud | `fase-5d-keuangan.md` (offline → online) |
| 6 Guard Android | ✅ Selesai | `fase-6-guard-android.md` (HP fisik + baterai 24 jam) |
| 7 Guard Windows | ✅ Selesai (PR #3), CI Windows hijau | `fase-7-guard-windows.md` (laptop Windows) |
| 8 Wake Up | ✅ Selesai (PR #4) | `fase-8-wake-up.md` (HP fisik: Doze, terkunci, kamera, gelap) |
| 9 AI Coach | ✅ Kode selesai (branch lokal, belum di-push); migration & fungsi **belum di cloud** | `fase-9-ai-coach.md` (cloud + kunci Claude) |
| 10 Polish & Rilis | ⏳ | — |

Belum ada satu pun uji manual di atas yang dilaporkan selesai oleh pemilik.

## 2. Yang Sudah Berjalan
- **Database:** 21 migration, semuanya sudah diterapkan ke project cloud `Lazy-breaker` (terakhir `20261214000001_finance.sql`, 2026-12-14). RLS di semua tabel, 4 bucket Storage privat, trigger data awal saat mendaftar. Ringkasan skema: `Tech.md` §3.
- **Tes database:** `supabase/tests/` (pgTAP, 22 file, 252 tes, terakhir lulus 2026-12-14 di Windows). CI `db.yml` menjalankan migration + pgTAP + cek tipe + E2E.
- **Aplikasi (web, Android, Windows dari satu kode React):** auth + onboarding + sync offline-first; Buku (pustaka = katalog admin, reader PDF & EPUB); Jadwal (sholat, bentrok, Rangkaian Rutinitas, pengingat Android/Windows/web); Produktif (catatan waktu, board, timer, pomodoro, statistik & skor); Workspace (Excalidraw, `.blb` di Storage, gabung per elemen, ekspor/impor); Ruang Tim (undangan, peran, komentar, riwayat, notifikasi); Tracking Tim (status langsung Realtime, idle web, laporan + CSV); Keuangan (pos & pembagian gaji, pengeluaran, jatah harian, penutupan periode, target, laporan); Lazy Guard Android (kuota adaptif, layar blokir, Lazy Lock, darurat, statistik); landing page `/welcome`.
- **Di Mac (2026-12-18/19):** `pnpm verify` hijau (core 613, platform 39, db 78, ui 24, app 241, build web); `cargo test` 7/7 + `cargo clippy -D warnings` bersih di `src-tauri` (bagian yang bisa dikompilasi di macOS); Android `pnpm android:sync` + `./gradlew testPlayDebugUnitTest assemblePlayDebug` berhasil (JUnit 12/12, APK `app-play-debug.apk` 13 MB). `apps/app/.env.local` berisi URL cloud + publishable key (diuji: Auth 200, RLS menolak baca tanpa login). Supabase CLI login + `link` ke `Lazy-breaker`, `migration list` 21/21 cocok. **Supabase lokal (2026-12-20):** `pnpm db:start` jalan (21 migration + seed), `pnpm db:test` **252/252** (22 file), `pnpm test:int` 7/7, `pnpm test:e2e` **7/7** (setelah browser Playwright diunduh dan tes Workspace diperbaiki agar memakai `ControlOrMeta+a`); `apps/app/.env.localdb.local` sudah dibuat. **Semua verifikasi CLAUDE.md §6 sudah hijau di Mac.**
- **Fase 9 (2026-12-21, branch `feat/fase-9-ai-coach`):** `pnpm verify` hijau; pgTAP 261/261 (23 file). `supabase functions serve` lokal + server Claude palsu (`ANTHROPIC_BASE_URL`): 403 sebelum opt-in, 201 → 409, 401 JWT palsu/rahasia cron salah, cron 200, clamp tersimpan, balasan rusak → template; request ke Claude berisi `json_schema` + effort `low` dan tanpa catatan pengguna. Layar `/coach` dicek di browser (desktop & HP) terhadap Supabase lokal, tanpa error konsol.
- **Fase 7 (2026-12-20, branch `feat/fase-7-guard-windows`):** `pnpm verify` hijau (core 613, platform 51, db 78, ui 24, app 253, build web); `cargo test` **58/58**; `cargo clippy --all-targets -D warnings` bersih untuk macOS **dan** target Windows (`--target x86_64-pc-windows-msvc`, cek kompilasi saja). `pnpm test:e2e:csp` 6/7 (satu-satunya yang gagal = race lama Buku, §4, gagal juga tanpa CSP).

## 3. Yang Belum Ada
- APK Android sudah pernah terbangun (di Windows) tetapi **belum pernah dipasang di HP fisik**.
- Job CI & E2E baru terpicu oleh pull request/push ke `main`; status CI GitHub setelah merge 2026-12-14 belum dicek.
- Project cloud: **belum ada akun dan admin katalog**, pengaturan Auth (Site URL & Redirect URLs) belum dipastikan (§6).
- Hosting web Vercel belum disiapkan pemilik (`apps/app/vercel.json` sudah ada).
- Login Google (opsional) belum. Wake Up belum pernah berbunyi di HP fisik.
- Deep link `com.oktapratama.lazybreaker://auth-callback` (konfirmasi/reset email di Android & Windows) belum dipasang; di web sudah jalan.
- Idle Android (layar mati) untuk Tracking Tim belum dibuat; `IdlePort` Android masih adapter web.
- Guard Windows belum pernah dijalankan di Windows sungguhan; installer belum ditandatangani (Fase 10).
- Pengaturan baca (huruf, spasi, tema) hanya untuk EPUB; PDF hanya zoom.

## 4. Bug & Keterbatasan yang Diketahui
- **AI Coach (Fase 9):**
  - Belum pernah memanggil Claude sungguhan; migration `20261221000001_coach_cron.sql` dan fungsi `coach-weekly` **belum di cloud**, jadi tombol "Buat laporan" di mode cloud saat ini gagal ("Coach sedang bermasalah").
  - Bundle `supabase/functions/_shared/coach-core.js` harus dibuat ulang (`pnpm coach:bundle`) setiap kali `packages/core` berubah; tes `coach-bundle` mengingatkan.
  - Laporan cron hanya dibuat paling cepat pada menit ke-5 setelah jam pilihan; maksimal 25 laporan per putaran (sisanya jam berikutnya).
  - Laporan baru tampil setelah sinkron (tombol memicu `syncNow`; laporan cron muncul saat aplikasi sinkron berikutnya). Belum ada notifikasi "laporan siap".
  - Deno tidak terpasang di Mac; `index.ts` fungsi tidak ikut typecheck/lint (dites lewat `supabase functions serve`).
- **Lazy Guard (Fase 6):**
  - Belum diuji di HP fisik: izin sistem, layar blokir di atas aplikasi lain, reboot, Doze, OEM agresif, dan baterai hanya bisa dibuktikan di HP (`docs/manual-tests/fase-6-guard-android.md`). Tampilannya juga belum dilihat di browser (diuji lewat tes komponen).
  - Penalti pelanggaran tidur kemarin selalu 0 sampai ada data tidur aktual (Wake Up, Fase 8).
  - Di web halaman Guard hanya menampilkan kuota & statistik.
- **Lazy Guard Windows (Fase 7):**
  - Belum diuji di Windows: layar blokir di atas game, tray, autostart, kunci layar, idle sistem (`docs/manual-tests/fase-7-guard-windows.md`).
  - Game yang berjalan sebagai Administrator tidak bisa diminimalkan/ditutup; layar blokir tetap menutupinya. Game layar penuh eksklusif bisa menutupi layar blokir sampai Alt+Tab.
  - SmartScreen/antivirus bisa memperingatkan installer (belum ditandatangani, Fase 10).
  - Pemakaian Windows dihitung tiap 1 detik dari jendela depan; jendela kecil di monitor kedua tidak dihitung bila tidak di depan.
  - Paket Play: penjelasan `specialUse` di manifest akan direview Google; bila ditolak, varian `sideload` tetap bisa dipasang langsung.
- **Tes yang kadang gagal saat mesin sibuk:** `auth.test.tsx` (tombol Keluar, dan "sudah masuk tetapi belum onboarding") pernah gagal sekali di Windows, lulus saat diulang. Bila muncul lagi, ukur dulu waktunya sebelum menaikkan batas (cara di History, Fase 6).
- **Tes pgTAP katalog** (`15_book_catalog`, `16_catalog_files`) menghitung semua baris katalog, jadi gagal bila DB lokal berisi buku katalog hasil uji manual. Jalankan `pnpm db:reset && pnpm db:test` atau perbaiki tesnya agar menghitung relatif.
- **Buku (Fase 2):**
  - File di Storage **tidak ikut terhapus** saat buku dihapus (soft delete). Pembersihan file yatim menunggu tugas server (About #49).
  - Buku katalog tidak bisa diganti filenya; hapus lalu unggah ulang.
  - Pustaka hanya diselaraskan dengan katalog saat **online**.
  - Buku yang dihapus admin ikut hilang dari pustaka pembaca (progres & catatan tetap di database).
  - Konfirmasi password admin disimpan di memori; muat ulang halaman = diminta lagi.
  - Sampul memakai URL bertanda tangan 1 jam; offline sampul diganti warna + judul.
  - Highlight hanya dalam satu halaman. PDF hasil scan (tanpa teks) tidak bisa dicari atau di-highlight.
  - Sesi Membaca berakhir jika tab/aplikasi tersembunyi lebih dari 60 detik (07 §4).
  - Reader belum diuji di WebView Android/Windows sungguhan.
  - **EPUB:** CSP tingkat aplikasi ada di Windows (Fase 7) tetapi belum di web/Android (konten buku dijaga 3 lapis, About #55); di mode gulir, gulir pertama setelah foliate menata ulang bab tidak memperbarui posisi (upstream); panel pengaturan menyusul ±1 detik bila diklik cepat; buku tata letak tetap hanya bisa ganti tema.
  - **Sisa review akhir Fase 2 (minor, ditunda):** file katalog yatim jika baris ditolak RLS; file katalog yang di-soft-delete masih bisa diunduh pengguna login; dua perangkat offline bisa menambah buku katalog yang sama dua kali; `deleted_at` katalog memakai jam perangkat; setiap konfirmasi password admin membuat sesi login baru; membuka EPUB sudah dihitung "mulai dibaca"; satuan KB/MB, persen zoom, koma desimal belum lewat i18n; label highlight dari perangkat lain baru tampil setelah panel dibuka ulang; dua highlight di CFI yang sama tampil satu; sampul tetap placeholder setelah URL kedaluwarsa.
- **Temuan minor review akhir Fase 1 (ditunda):** keluar bisa bentrok dengan sync terjadwal dan bisa menggantung tanpa timeout jaringan; langkah onboarding tanpa profil lokal melempar error; RequireAuth kosong saat sync pertama lambat; baris anak masuk antrean gagal jika induknya gagal sementara (23503); PGRST205 dianggap error permanen; peringatan keluar tidak menghitung antrean gagal; halaman daftar membocorkan email terdaftar (keputusan pemilik); placeholder email & nama perangkat belum i18n; coach_reports mengirim seluruh baris; schema `tests` memberi akses ke anon (**jangan** jalankan `supabase test db --linked`).
- **Realtime hanya untuk ruang tim:** data Ruang Pribadi lewat sync ±30 detik / "Sinkronkan sekarang" / aplikasi kembali ke depan (Realtime penuh di Fase 10). Status langsung belum pernah diuji terhadap Realtime **cloud**.
- **Idle:** di web hanya dari input di jendela aplikasi; di Windows dari seluruh sistem (Fase 7, belum diuji di Windows).
- Keluar saat offline menghapus perubahan yang belum terkirim (ada konfirmasi yang menyebut jumlahnya).
- Profil gagal tersinkron saat pertama masuk di perangkat baru (offline) → "Butuh internet sekali untuk memulai".
- **Pengingat:** web hanya selama tab terbuka; toast Windows tanpa tombol aksi dan hanya saat aplikasi berjalan (pengingat terlewat > 10 menit dibuang); channel `sholat` memakai suara bawaan (adzan belum ada); tombol aksi Android membuka aplikasi sebentar.
- **Windows:** CSP Tauri sudah ada (Fase 7); cadangan font Excalidraw dari esm.sh diblokir CSP (font lokal tetap dipakai).
- **Buku: progres terakhir bisa hilang** bila pembaca keluar dari reader lalu halaman langsung dimuat ulang/ditutup dalam ±1 detik: simpan saat keluar berjalan async dan belum selesai (terlihat di `pnpm test:e2e:csp`, build produksi; lulus bila diberi jeda). Bug lama Fase 2, belum diperbaiki.
- Adapter Windows untuk penyimpanan sesi (localStorage) dan cache file buku (IndexedDB) masih adapter web.
- Chunk JS utama ±1 MB (312 KB gzip); pemecahan vendor chunk di Fase 10.
- **Inset layar Android (edge-to-edge, targetSdk 37) belum diuji di perangkat.**
- Temuan minor review Fase 0B (ditunda): `engine-strict` tidak berlaku di pnpm 12; `toLocalDay` bergantung pola `en-CA`; `vercel.json` butuh Root Directory `apps/app`; nama file hook `use-*.ts`; `new Notification()` di Chrome Android; adapter desktop `guard.isSupported()` false.

## 5. ⚠️ Hal yang Perlu Diperhatikan
- **Fase 7 (Guard Windows) dan Mac.** Logika Guard dites `cargo test` di Mac. Kode Win32 bisa dicek kompilasinya dari Mac: `rustup target add x86_64-pc-windows-msvc`, lalu `cargo clippy --target x86_64-pc-windows-msvc --all-targets -- -D warnings` di `apps/app/src-tauri`. Butuh `llvm-rc` di PATH; untuk cek saja cukup skrip palsu yang menulis `.res` kosong (tidak ada di repo). Menjalankan dan menguji hanya bisa di Windows (CI `windows.yml` + laptop).
- **CI Windows** butuh variabel repo `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` (Settings → Variables, bukan Secrets) agar installer artifact terhubung ke cloud; tanpanya installer menampilkan "Server belum dikonfigurasi".
- **CSP Tauri:** bila menambah domain luar (mis. Edge Function di domain lain, gambar dari CDN), tambahkan ke `app.security.csp` di `tauri.conf.json`, lalu jalankan `pnpm --dir apps/app test:e2e:csp`.
- **Aturan Android untuk Lazy Guard (targetSdk 37),** dicek di developer.android.com 2026-12-14:
  1. **FGS `specialUse`:** butuh `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_SPECIAL_USE` dan `<property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE">` berisi penjelasan yang **direview Google Play**. Tanpa batas waktu (batas 6 jam hanya `dataSync`/`mediaProcessing`).
  2. **Menyalakan FGS dari latar belakang (Android 15+):** izin overlay hanya berlaku jika jendela overlay sedang terlihat. GuardService dinyalakan saat app di depan, saat boot, dan saat ganti zona/jam.
  3. **`BOOT_COMPLETED` (Android 15+):** dilarang untuk `dataSync`, `camera`, `mediaPlayback`, `phoneCall`, `mediaProjection`, `microphone`; `specialUse` boleh, wajib diuji di HP (`adb shell am broadcast -a android.intent.action.BOOT_COMPLETED`).
  4. **Layar blokir dari latar belakang:** pemegang izin overlay masih dikecualikan; BlockActivity dibuka langsung dengan `startActivity`, cadangan jendela overlay.
  5. **Predictive back (targetSdk 36+):** pakai `OnBackPressedCallback`.
  6. **UsageStatsManager:** pakai `ACTIVITY_RESUMED`/`ACTIVITY_PAUSED`; hasil `null` saat terkunci; izin lewat `Settings.ACTION_USAGE_ACCESS_SETTINGS`.
- **Aturan Android untuk Wake Up (targetSdk 37),** dicek di developer.android.com 2026-12-21 (About #129):
  1. **Ring service = FGS `mediaPlayback`** (`FOREGROUND_SERVICE_MEDIA_PLAYBACK`, tanpa syarat runtime). `systemExempted` sebenarnya diizinkan untuk pemegang `SCHEDULE_EXACT_ALARM`/`USE_EXACT_ALARM`, tetapi "reserved for system applications", jadi tidak dipakai agar review Play aman. `mediaPlayback` dilarang dimulai dari `BOOT_COMPLETED` (15+); Wake Up saat boot **hanya menjadwalkan ulang**, tidak membunyikan.
  2. **Mulai FGS dari latar:** dikecualikan bila dipicu alarm tepat waktu ("exact alarms aren't affected by foreground service launch restrictions").
  3. **`SCHEDULE_EXACT_ALARM` tidak otomatis diberikan** untuk instalasi baru (target 13+): cek `canScheduleExactAlarms()`, minta lewat `ACTION_REQUEST_SCHEDULE_EXACT_ALARM` setelah layar penjelasan, dengarkan `ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED` lalu jadwalkan ulang. Bila dicabut, semua alarm tepat dibatalkan OS. `setAlarmClock` termasuk alarm tepat (tanpa izin → `SecurityException`); fallback kita: `setAndAllowWhileIdle` (bisa telat). Flavor `sideload` memakai `USE_EXACT_ALARM` (otomatis, dibatasi kebijakan Play, jadi tidak di flavor `play`).
  4. **Full-screen intent (14+):** hanya untuk aplikasi telepon & alarm, bisa dimatikan pengguna; cek `canUseFullScreenIntent()`, arahkan ke `ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT`. Dokumen tidak tegas soal pemberian otomatis untuk instalasi baru → **wajib dicek di HP** (langkah izin di `/wakeup/setup`).
  5. Buka layar alarm dari service di latar bisa diblokir OS (BAL); jalur resmi = notifikasi kategori alarm dengan full-screen intent.
- **AI Coach & rahasia:** `ANTHROPIC_API_KEY`, `AI_MODEL`, `COACH_CRON_SECRET` hanya di **Supabase → Edge Functions → Secrets**, dan URL + rahasia cron di **Vault** (`coach_function_url`, `coach_cron_secret`). Jangan di `.env` frontend atau repo. Pemilik yang memasang sendiri. Urutan deploy: migration → `functions deploy coach-weekly` → secrets → Vault (langkah di `docs/manual-tests/fase-9-ai-coach.md`). Migration ini memasang extension `pg_cron` & `pg_net` di project cloud.
- **Migration:** kirim migration ke cloud **sebelum** push kode yang memakainya (tabel/kolom yang belum ada di cloud membuat sinkron berhenti di tabel itu). Perintah: `pnpm exec supabase db push --remote --dry-run` dulu (**`--remote` wajib**, tanpa itu CLI menyasar lokal), lalu tanpa `--dry-run`. Jangan edit migration yang sudah di cloud.
- **Admin katalog** dibuat lewat SQL Editor cloud: `insert into public.app_admins (user_id) values ('<uuid akun>');` (uuid dari Authentication → Users). Akun admin harus punya **password** karena perubahan katalog meminta password.
- **Batas file buku 50 MB** (Supabase Free, About #63). **Hak buku katalog:** unggah hanya buku milik sendiri, domain publik, atau yang punya izin dibagikan.
- **Uji terhadap Supabase lokal:** `apps/app/.env.localdb.local` (diabaikan git) berisi URL + publishable key **lokal**; jalankan `pnpm --dir apps/app exec vite --mode localdb --port 5181` agar `.env.local` (cloud) tidak terpakai. File ini sudah dibuat di Mac (2026-12-20); bila key lokal berubah, salin lagi dari `pnpm db:start`/`pnpm exec supabase status`. `.env.local` (cloud) sudah diisi di Mac 2026-12-19. **Pakai publishable key (`sb_publishable_…`), bukan secret key (`sb_secret_…`)**: secret key menembus RLS dan ditolak aplikasi.
- **Pintasan keyboard di tes E2E:** pakai `ControlOrMeta+…`, bukan `Control+…`. Di macOS, Excalidraw memakai Cmd, sehingga `Control+a` tidak memilih apa pun (About #117).
- **`supabase link` mencatat versi layanan cloud** di `supabase/.temp/*-version` (diabaikan git). PostgREST cloud melapor `v17.1`, tetapi image dengan tag itu tidak ada di registry mana pun, jadi `pnpm db:start` gagal (`ImagePrepullError`). Solusi: hapus `supabase/.temp/rest-version` agar CLI memakai versi bawaannya (v16.6). **Ulangi setiap kali selesai `supabase link`** (About #116).
- **Kong Supabase lokal (port 54321) kadang memutus koneksi:** `docker restart supabase_kong_lazy-breaker`. Bila `postgresql.conf` kontainer rusak (pernah terjadi di Windows), pulihkan file-nya, **jangan** `db:reset` bila ada data lokal yang ingin disimpan.
- **Jangan pernah** mengisi `VITE_SUPABASE_ANON_KEY` dengan service_role/secret key (aplikasi menolaknya). **Rahasia:** jangan commit `.env*`, service role key, API key Claude, keystore.
- **Lint memakai heap 6 GB.** Mac 16 GB cukup, tetapi bila RAM bebas tipis `pnpm lint` dan worker Vitest bisa crash. Sementara: lint per paket dan `pnpm exec vitest run --maxWorkers=2` di `apps/app`.
- **JDK untuk Android:** proyek dikompilasi untuk Java 21 (`JAVA_HOME` = Zulu 21 di `~/.zshrc`), tetapi **daemon Gradle 9.8 butuh JDK 25** (`gradle/gradle-daemon-jvm.properties`). Unduhan otomatis dari foojay bisa timeout, jadi di Mac `~/.gradle/gradle.properties` diisi `org.gradle.java.installations.paths=/Applications/Android Studio.app/Contents/jbr/Contents/Home` (JBR 25 bawaan Android Studio). Build pertama ±25 menit (mengunduh dependensi); berikutnya memakai cache.
- **Capacitor 9.0.0** dikecualikan dari batas umur rilis pnpm (`minimumReleaseAgeExclude`); hapus setelah cukup umur. **TypeScript dikunci 6.0.x** (typescript-eslint belum mendukung TS 7).
- **Jangan menjalankan `prettier --write src` dari `apps/app`** (file vendor ikut diformat). Jalankan dari root.
- **Tanpa merek pihak lain di UI (About #93):** saat memperbarui `@excalidraw/excalidraw`, ulangi audit editor (selektor di `editor-chrome.css`).
- **Tracking tim & UU PDP:** layar persetujuan anggota wajib sebelum tracking berjalan (11 §6).
- **Keuangan hanya alat catat & anggaran**, bukan saran keuangan; teks penafian ada di layar Keuangan.
- **Navigasi bawah:** Hari Ini · Jadwal · Produktif · Keuangan · Lainnya; Buku ada di Lainnya.
- **Kunci Supabase Insbook** masih aktif di project Insbook; nonaktifkan dari dashboard bila Insbook tidak dipakai lagi.
- Waktu sholat dites terhadap angka **sekunder** (api.myquran.com) untuk Jakarta, Surabaya, Kota Probolinggo (6 Des 2026). Cocokkan langsung di https://bimasislam.kemenag.go.id/jadwalshalat.

## 6. Langkah Berikutnya
1. **Fase 9 (pemilik):** push branch `feat/fase-9-ai-coach` → PR → merge. Lalu ke cloud: `pnpm exec supabase db push --remote --dry-run` → tanpa `--dry-run` → `pnpm exec supabase functions deploy coach-weekly` → pasang secrets → isi Vault → uji dengan `fase-9-ai-coach.md`.
2. **Uji manual** (tabel §1). Paling penting: Wake Up & Guard di HP fisik (`adb logcat -s LazyWake:*`, `LazyGuard:*`) + catat baterai 24 jam, Guard Windows di laptop, Keuangan offline → online.
3. **Cloud:** daftar akun di aplikasi (mode cloud), jadikan admin lewat SQL Editor (§5), lalu Authentication → URL Configuration (Site URL + Redirect URLs di README).
4. **Hosting web (Vercel, About #89):** impor repo di vercel.com (Root Directory `apps/app`, env `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `ENABLE_EXPERIMENTAL_COREPACK=1`), tambah domain Vercel ke Redirect URLs Supabase.
5. **Rapikan branch remote** yang sudah ter-merge bila tidak dipakai lagi (pemilik yang memutuskan).
6. Perbaiki race progres Buku (§4) bila pemilik setuju.
7. Branch lokal `fix/ci-e2e-realtime` (CI E2E Tracking Tim butuh Realtime, About #123) belum di-push; menunggu keputusan pemilik.
8. Setelah Fase 9 diterima: **Fase 10 Polish & Rilis** (jangan dimulai sebelum pemilik bilang lanjut).

## 7. Info yang Ditunggu dari Pemilik
- [ ] **Fase 9:** pasang `ANTHROPIC_API_KEY` sendiri di Supabase secrets, lalu laporkan hasil `fase-9-ai-coach.md`
- [ ] **Fase 8:** hasil uji alarm di HP Android fisik (Doze, layar terkunci, kamera)
- [ ] **Fase 7:** hasil uji manual di laptop Windows
- [ ] Keputusan push `fix/ci-e2e-realtime`
- [ ] **Keuangan:** konfirmasi client setuju Keuangan masuk v1 (bisa digeser ke v1.1 tanpa mengubah fase lain)
- [ ] **Tautan unduhan landing page:** APK Android & installer Windows (`VITE_DOWNLOAD_ANDROID_URL` / `VITE_DOWNLOAD_WINDOWS_URL`)
- [ ] Merek & versi Android HP untuk uji
- [ ] Kota utama untuk verifikasi waktu sholat (mis. Probolinggo)
- [ ] **Default tracking tim** (idle 5 menit, laporan semua anggota hanya Owner/Admin, timer tim wajib kartu): beri tahu jika ingin diubah
- Sudah dijawab sebelumnya: model AI Coach = Haiku (About #133), cara uji Fase 7 dari Mac (About #118), source & audit Insbook, port vs tulis ulang, project Supabase, foliate-js, data Insbook tidak diimpor, batas 50 MB, sumber buku hanya admin, undangan tim tanpa email (About #54, #60–#63, #94).

## 8. Audit Insbook

> Diaudit 2026-12-01 dari `legacy/Insbook/` (23 file sumber, ±1.600 baris komponen). Tidak ada file di `legacy/` yang diubah.

### 8.1 Teknologi
| Bagian | Yang dipakai | Versi (`package.json`) | Cocok dengan stack Lazy Breaker? |
|---|---|---|---|
| Framework | React + TypeScript | react ^19.2.7, typescript ~6.0.2 | ✅ Sama |
| Build | Vite + `@vitejs/plugin-react` | vite ^8.1.1 | ✅ Sama |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`), `clsx`, `tailwind-merge` | tailwindcss ^4.3.3 | ✅ Sama |
| Ikon | lucide-react | ^1.28.0 | ✅ Sama |
| Routing | react-router-dom (BrowserRouter) | ^7.18.2 | ✅ Sama (mode SPA) |
| PDF | **react-pdf** (pembungkus `pdfjs-dist`) | ^10.4.1 | ✅ Bisa dipakai lagi |
| EPUB | — (tidak ada) | — | ➕ Fitur baru |
| Backend | `@supabase/supabase-js` (dipanggil langsung dari komponen) | ^2.111.0 | ⚠️ Lazy Breaker lewat Dexie + sync engine |
| Lain | `pg` | ^8.22.0 | ❌ Tidak dipakai di kode, jangan dibawa |
| Lint | oxlint | ^1.71.0 | ➖ Diganti ESLint (aturan lapisan) |
| Deploy | Vercel (`vercel.json`: semua rute → `/`) | — | ✅ Pola sama |
| Tes | — (tidak ada) | — | ❌ |
| i18n / state / validasi | — (string hardcode campuran Inggris–Indonesia, `useState` saja, tanpa Zod) | — | ❌ |

Kondisi kode: `tsc -b` lolos, oxlint 0 error dan 5 warning (dependensi `useEffect` tidak lengkap ×3, variabel `err` tak terpakai, fast-refresh di `AuthContext`).

### 8.2 Fitur yang terlihat pengguna
| Area | Fitur |
|---|---|
| Auth | Masuk, daftar (nama lengkap), lupa sandi (email reset → `/auth`), ganti sandi dari tautan recovery, tampilkan/sembunyikan sandi, rute terlindungi |
| Perpustakaan | Grid buku dengan **sampul = render halaman 1 PDF**, kartu "Lanjutkan Membaca" (progres terakhir), tab Notes / Highlights / Bookmarks lintas buku (dikelompokkan per buku, lompat ke halaman) |
| Admin | Tab "Add Book" hanya untuk satu email yang di-hardcode: tambah, ubah, hapus buku (judul, penulis, URL PDF) |
| Reader (PDF) | Gulir kontinu semua halaman, zoom, nomor halaman otomatis (IntersectionObserver), lompat ke halaman, layar penuh, toolbar hilang saat idle 3 detik, **Mode Zen** (kunci navigasi), menu mobile |
| Bookmark | Satu bookmark per buku per pengguna, **otomatis maju** ke halaman terjauh yang dibaca |
| Highlight | Pilih teks → 4 warna (`#fde047` kuning, `#86efac` hijau, `#f9a8d4` pink, `#fdba74` oranye) disimpan sebagai kotak-kotak koordinat per halaman; tampilkan/sembunyikan highlight; **label per warna** (mis. kuning = "Penting") |
| Catatan | Catatan per halaman atau **catatan umum** (ringkasan/ulasan seluruh buku), hapus catatan |
| Progres | Halaman terakhir disimpan otomatis (debounce 1 detik) dan dibuka lagi; `?page=` untuk lompat langsung |

### 8.3 Sumber buku
- **Katalog bersama yang dikelola admin.** Tabel `books` (id, title, author, pdfurl) **tidak punya `user_id`**: semua pengguna melihat buku yang sama.
- File PDF berupa **URL eksternal** (`pdfurl`), tidak ada upload dan tidak memakai Supabase Storage.
- Format: **PDF saja**. Tidak ada EPUB, kategori, pencarian, atau pengurutan.

### 8.4 Penyimpanan data
- **Supabase** (Auth email+password + PostgreSQL). Tidak ada data lokal kecuali **label warna highlight di `localStorage`** (tidak tersinkron antar perangkat).
- Tabel yang dipakai kode: `books`, `reading_progress` (unik `user_id, book_id`, `page_number`), `bookmarks`, `notes` (`page_number`, `content`, `is_general`), `highlights` (`page_number`, `text_content`, `rects` JSON, `color`, `label`).
- **Tidak ada file migration/SQL di repo**: skema dan RLS dibuat lewat dashboard Supabase, jadi policy yang sebenarnya belum bisa diaudit dari kode.
- Tidak ada mode offline.

**Pemetaan ke skema Lazy Breaker (02-database):**
| Insbook | Lazy Breaker | Catatan |
|---|---|---|
| `books` (katalog bersama) | **`book_catalog` baru** (dibaca semua pengguna login, ditulis admin) lewat migration baru, sesuai 02 §8 | Jangan dipaksakan ke `books` yang pribadi. Saat pengguna membuka buku katalog, dibuat baris `books` miliknya dengan `source = 'insbook'` + `external_url` |
| `reading_progress.page_number` | `reading_progress.location = "page:N"`, `percent = N ÷ total halaman` | |
| `bookmarks` | `book_annotations` `kind = 'bookmark'`, `location = "page:N"` | Perilaku "maju otomatis" dipertahankan sebagai opsi |
| `highlights` | `book_annotations` `kind = 'highlight'`, `excerpt = text_content`, `color`, `location` = JSON `{page, rects}` | Koordinat sudah dinormalisasi terhadap zoom, jadi bisa dipakai ulang |
| `notes` (halaman) | `book_annotations` `kind = 'note'`, `location = "page:N"` | |
| `notes` (`is_general`) | `book_annotations` `kind = 'note'`, `location = "book"` | Perlu konvensi lokasi khusus "seluruh buku" |
| label warna (`localStorage`) | `user_settings.ui.highlightLabels` | Jadi tersinkron |

Skrip impor (`supabase/scripts/import-insbook.ts`) dibuat di Fase 2 **jika** pemilik memutuskan data lama perlu dipindah (lihat §7).

### 8.5 UI/UX
- **Layak dipertahankan:** warna aksen oranye `#f97316` (sudah sama dengan "Breaker Orange" di blueprint), kartu "Lanjutkan Membaca", panel catatan di samping reader, palet 4 warna highlight + label, toolbar yang hilang saat idle, Mode Zen, halaman auth dua kolom.
- **Diganti/disesuaikan:** font Inter → Plus Jakarta Sans (self-host), `alert()`/`confirm()` → dialog & toast, teks Inggris–Indonesia campur → i18n Bahasa Indonesia, belum ada tema gelap, belum ada keadaan kosong/error sesuai 09-ui-ux §7.

### 8.6 Kualitas (rapuh / bug / tidak perlu dibawa)
| # | Temuan | Dampak |
|---|---|---|
| 1 | **Sampul = render halaman 1 PDF di setiap kartu** | Membuka perpustakaan mengunduh semua PDF. Berat dan lambat; di Lazy Breaker sampul diekstrak sekali lalu disimpan di `book-covers` |
| 2 | **Reader merender semua halaman sekaligus** (tanpa virtualisasi) | PDF ratusan halaman boros memori, terutama di HP |
| 3 | Admin ditentukan dari **email yang di-hardcode** di frontend | Hanya menyembunyikan menu; keamanan bergantung pada RLS yang tidak terlihat di repo |
| 4 | `deleteNote/Highlight/Bookmark` tidak memfilter `user_id`; hapus buku menghapus relasi satu per satu dari klien | Bergantung penuh pada RLS; tidak atomik. Lazy Breaker: FK `on delete cascade` + soft delete |
| 5 | Label highlight hanya di `localStorage` | Tidak tersinkron |
| 6 | Catatan umum disimpan dengan `page_number = 0` | Nilai ajaib, diganti `location = "book"` |
| 7 | Komponen memanggil Supabase langsung, tanpa lapisan data/validasi | Tidak bisa offline, sulit dites |
| 8 | Error ditangkap lalu hanya `console.error` → UI menampilkan daftar kosong | Pengguna tidak tahu ada kegagalan |
| 9 | README masih template Vite, belum ada tes | — |
| 10 | Dependensi `pg` tidak terpakai | — |

### 8.7 Rekomendasi: Port vs Tulis Ulang
| Bagian Insbook | Keputusan | Alasan |
|---|---|---|
| Reader PDF (`react-pdf`, pengaturan worker, zoom, deteksi halaman via IntersectionObserver, layar penuh, idle toolbar, Mode Zen) | **Port + perbaiki** | Teknologi sama dan sudah teruji pemilik. Tambah virtualisasi halaman, ganti panggilan Supabase dengan repository `packages/db` |
| Penangkapan highlight (seleksi teks → rects ternormalisasi) + overlay highlight | **Port** | Logika kecil dan benar; pindahkan perhitungan rects ke fungsi murni yang bisa dites |
| Panel catatan & highlight (`NotesPanel`) | **Port UI, tulis ulang data** | Tata letak bagus; data pindah ke `book_annotations` + label ke `user_settings` |
| Dashboard perpustakaan | **Tulis ulang** (desain kartu sebagai acuan) | Butuh rak, pencarian, upload, sampul dari Storage, EPUB; logika lama terikat katalog admin |
| Admin tambah/ubah buku | **Tulis ulang** sebagai pengelolaan `book_catalog` (peran admin dari database, bukan email hardcode) | Keamanan |
| Auth (`AuthPage`, `AuthContext`, `ProtectedRoute`) | **Tulis ulang** (desain dua kolom sebagai acuan) | Fase 1 memakai `SecureStoragePort`, onboarding, registrasi perangkat, i18n |
| `services/supabase.ts` | **Tidak dibawa** | Diganti Dexie + sync engine + Zod |
| EPUB | **Baru** (`foliate-js` atau `epub.js`, diputuskan di Fase 2) | Insbook tidak punya EPUB |

### 8.8 Checklist Paritas Fitur Insbook (wajib tercentang di Fase 2)
> Status 2026-12-06: semua item **sudah dibuat**. Diuji = tes otomatis (unit, pgTAP, integrasi, **E2E Playwright**) dan/atau uji browser ke Supabase lokal (History entri Fase 2). Item bertanda _(uji manual)_ belum dicoba langsung.
- [x] Masuk, daftar, lupa sandi, ganti sandi dari tautan email (Fase 1)
- [x] Rute terlindungi (belum login → halaman masuk) (Fase 1)
- [x] Perpustakaan: grid buku dengan sampul, judul, penulis
- [x] Kartu "Lanjutkan Membaca" dari progres terakhir
- [x] Tab lintas buku: semua catatan, semua highlight, semua bookmark (dikelompokkan per buku, ketuk → lompat ke halaman)
- [x] Katalog bersama: admin unggah/ubah/hapus buku di "Kelola katalog" dengan password admin; buku langsung tampil di pustaka pembaca (mengganti URL PDF Insbook, About #62/#64/#66). Diuji E2E + uji browser (ubah & hapus)
- [x] Reader PDF gulir kontinu + nomor halaman otomatis + lompat ke halaman
- [x] Zoom masuk/keluar, layar penuh _(uji manual: layar penuh)_
- [x] Toolbar hilang saat idle, Mode Zen (kunci navigasi), menu mobile _(uji manual: Mode Zen)_
- [x] Progres tersimpan otomatis dan dibuka kembali di halaman terakhir; `?page=` untuk lompat langsung (diuji E2E sampai ke server)
- [x] Bookmark satu per buku, bisa dihapus, maju otomatis ke halaman terjauh _(uji manual: hapus)_
- [x] Highlight dari seleksi teks dengan 4 warna, tampil/sembunyi, hapus _(uji manual: seleksi dengan jari di HP, tampil/sembunyi, hapus)_
- [x] Label per warna highlight (sekarang tersinkron) _(uji manual)_
- [x] Catatan per halaman + catatan umum seluruh buku, hapus catatan _(uji manual: catatan umum, hapus)_


## 9. Tool di Komputer Pemilik (MacBook, dicek 2026-12-18)
> Sebelum 2026-12-18 pengembangan memakai laptop Windows (Docker Desktop + WSL 2, JDK 21, Android SDK, Rust MSVC, VS Build Tools, WebView2). Laptop itu masih dibutuhkan untuk menguji Windows (Fase 7).

MacBook Apple Silicon (arm64), macOS 26.6.2, RAM 16 GB.

| Tool | Status | Catatan |
|---|---|---|
| Node.js | ✅ v24.24.0 | npm 11.21.3; sudah memenuhi syarat jsdom 31 (24.15+) |
| pnpm | ✅ 12.25.1 | ada di PATH |
| Git | ✅ 2.39.5 (Apple) | dari Command Line Tools |
| Supabase CLI | ✅ 3.4.0 | devDependency proyek (`pnpm exec supabase`) |
| Homebrew | ✅ 7.0.21 | `/opt/homebrew`, terdaftar di `~/.zprofile` |
| Docker Desktop | ✅ 4.103 (Engine 29.10.2) | Lewat `brew install --cask docker-desktop`. Image Supabase baru sebagian terunduh (§3) |
| JDK 21 | ✅ Zulu 21.0.13 | `brew install --cask zulu@21`; `JAVA_HOME` di `~/.zshrc`. Daemon Gradle memakai JBR 25 Android Studio (§5) |
| Android Studio + SDK | ✅ 2026.2.3, SDK Platform 37, Build-Tools 36.0.0, Platform-Tools (`adb` 1.0.41), Emulator | `ANDROID_HOME=$HOME/Library/Android/sdk` + `platform-tools` di PATH (`~/.zshrc`). Command-line Tools (`sdkmanager`) belum dipasang (opsional) |
| Rust (rustup) | ✅ rustc/cargo 1.100.1 (`aarch64-apple-darwin`) | `~/.cargo/env` dimuat dari `~/.zshenv`. Kompilasi ke Windows tetap butuh Windows/CI (§5) |
| Xcode | ➖ Hanya Command Line Tools | Cukup untuk Git & Rust; Xcode penuh hanya perlu bila nanti ada build macOS/iOS |
| GitHub CLI (`gh`) | ➖ Opsional | `brew install gh` |
