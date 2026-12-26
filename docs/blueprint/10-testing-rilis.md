# 10 — Testing, CI, Build & Rilis

> Bagian dari [blueprint.md](../../blueprint.md).

## 1. Piramida Tes
| Level | Alat | Cakupan wajib | Target |
|---|---|---|---|
| Unit (logika murni) | **Vitest** | `packages/core`: pengulangan, bentrok, rangkaian, sholat, notifikasi, kuota, `decideBlock`, skor, `resolveAlarmTimes`, ID deterministik, skema Zod, agregasi tracking & idle tim, alokasi keuangan & akhir periode | Cakupan ≥ 90% |
| Unit (data) | Vitest + `fake-indexeddb` | `packages/db`: outbox, merge LWW, cursor, konflik sesi ganda, konflik whiteboard | Semua jalur konflik |
| Komponen | Vitest + React Testing Library | Formulir (wizard jadwal, editor alarm, catat manual), dialog Selesai Sesi, kartu Hari Ini | Alur utama |
| Database | **pgTAP** (`supabase test db`) | RLS semua tabel, constraint, trigger, view, RPC (lihat 02 §7) | 100% tabel |
| E2E Web | **Playwright** | Daftar → onboarding → buat jadwal + bentrok → kartu → timer → statistik; whiteboard simpan/muat; reader progres | Alur emas |
| Android | JUnit + Robolectric | `decideBlock` (fixture bersama), akumulator pemakaian, `AlarmScheduler`, logika tantangan (penghitung repetisi dari data landmark rekaman) | Logika native |
| Windows | `cargo test` | `decideBlock` (fixture bersama), akumulator, scheduler | Logika native |
| Manual | Checklist §4 | Hal yang tidak bisa diotomatisasi (Doze, OEM, kamera, layar terkunci) | Setiap rilis |

**Fixture bersama:** `packages/core/fixtures/*.json` (keputusan blokir, kasus kuota, kasus alarm) dibaca oleh tes TypeScript, Kotlin, dan Rust, supaya ketiga implementasi dijamin sama.

**TDD untuk `packages/core`:** tulis tes dulu, lalu implementasinya.

## 2. Perintah (dibuat di Fase 0, dicatat di README)
```bash
pnpm lint            # ESLint semua paket
pnpm typecheck       # tsc --noEmit semua paket
pnpm test            # Vitest semua paket
pnpm test:e2e        # Playwright (web)
pnpm db:start        # supabase start (Docker)
pnpm db:reset        # terapkan ulang migration + seed
pnpm db:test         # supabase test db (pgTAP)
pnpm db:types        # generate tipe TS dari skema
pnpm dev             # web dev server
pnpm android:sync    # build web + npx cap sync android
pnpm android:open    # npx cap open android (Android Studio)
pnpm desktop:dev     # tauri dev
pnpm desktop:build   # tauri build → installer .exe (NSIS) + .msi
pnpm verify          # lint + typecheck + test + build web (dipakai sebelum commit/akhir fase)
```

## 3. CI (GitHub Actions)
| Workflow | Pemicu | Isi |
|---|---|---|
| `ci.yml` | push/PR | pnpm install (cache) → lint → typecheck → test → build web |
| `db.yml` | perubahan `supabase/**` | Supabase CLI → `db start` → `db reset` → `test db` |
| `android.yml` | perubahan `apps/app/android/**` atau tag | JDK + Android SDK → build web → `cap sync` → `./gradlew testPlayDebugUnitTest assemblePlayDebug` → artefak APK |
| `desktop.yml` | tag `v*` atau manual | `windows-latest` → Rust + pnpm → `tauri build` → artefak `.exe`/`.msi` (+ tanda tangan updater dari secret) |

## 4. Checklist Uji Manual (HP fisik + Windows)
**Lazy Guard — Android**
- [ ] Onboarding izin lengkap; panduan sesuai merek HP yang dipakai
- [ ] Game terblokir saat kuota habis; peringatan 5 dan 1 menit muncul
- [ ] Terkunci saat event `focus`; Akses Darurat bekerja dan biayanya tercatat besok
- [ ] Terkunci total saat tidur (`strict`), tanpa Akses Darurat
- [ ] Kunci malam (Lazy Lock) aktif jam 20:00 saat progres rendah dan terbuka setelah sesi 25 menit
- [ ] Membuka game saat timer berjalan → terkunci (atau sesi berakhir jika kunci fokus dimatikan)
- [ ] Telepon, SMS, maps, aplikasi bank, dan Lazy Breaker **tidak pernah** terblokir
- [ ] Bertahan setelah reboot; mencabut Usage Access → notifikasi + `permission_revoked`
- [ ] Konsumsi baterai Guard < 3%/hari (Pengaturan → Baterai, setelah 24 jam pemakaian normal)

**Wake Up — Android**
- [ ] Alarm berbunyi tepat di mode Doze (`adb shell dumpsys deviceidle force-idle`), saat layar terkunci, mode senyap, dan Jangan Ganggu
- [ ] Bertahan setelah reboot dan ganti zona waktu
- [ ] Tantangan wajah & matematika lulus di kondisi normal; wajah tidak lulus dengan foto
- [ ] Fallback: izin kamera ditolak, ruangan gelap, 90 detik tanpa kemajuan, baterai < 5%, timeout
- [ ] Headset tersambung → volume dibatasi

**Jadwal & Notifikasi**
- [ ] Pengingat Android tetap muncul setelah aplikasi di-swipe dari recent dan setelah reboot
- [ ] Waktu sholat cocok dengan jadwal resmi Kemenag kota sendiri (±2 menit)
- [ ] Windows: toast muncul saat jendela tersembunyi di tray

**Windows**
- [ ] Game `.exe` terblokir; mode Ketat menutup proses setelah hitung mundur
- [ ] Autostart setelah login Windows; hanya satu instance
- [ ] Deteksi idle menjeda timer setelah 5 menit

**Ruang Tim & Tracking (2 akun, 2 perangkat)**
- [ ] A mengundang B lewat email dan tautan; B melihat layar persetujuan sebelum bergabung
- [ ] B (Editor) memindah kartu → A melihatnya < 3 detik (Realtime) atau ≤ 30 detik (tanpa Realtime)
- [ ] B menyalakan timer kartu → A melihat "B sedang mengerjakan X" dengan jam yang sama
- [ ] B diam 5 menit di web → status idle; saat kembali muncul dialog; pilihan tercatat di laporan
- [ ] Android: layar B dimatikan → idle; ditanya "Masih mengerjakan?" setelah 25 menit
- [ ] B (Editor) tidak bisa membuka laporan A; A (Owner) melihat laporan semua anggota
- [ ] Whiteboard tim: saat A menyunting, B melihat "Sedang disunting A" dan hanya bisa membaca
- [ ] B keluar dari ruang → data ruang hilang dari perangkat B; jadwal/keuangan A tidak pernah terlihat oleh B

**Keuangan**
- [ ] Gaji dicatat → pembagian pos sesuai aturan dan totalnya sama persis
- [ ] Catat uang keluar offline → online → muncul di perangkat lain
- [ ] Ganti periode di dua perangkat → tidak ada bawaan (rollover) ganda

**Sinkronisasi**
- [ ] Mode pesawat → ubah data di HP → online → muncul di Windows/Web
- [ ] Ubah kartu yang sama di dua perangkat → yang terakhir menang, tanpa crash
- [ ] Whiteboard diubah offline di dua perangkat → muncul "salinan konflik", tidak ada coretan hilang

## 5. Build & Rilis
### Web (fitur minim)
- Deploy `apps/app` (mode `web`) ke **Vercel**, dengan env `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
- PWA (`vite-plugin-pwa`): bisa dipasang di layar utama dan cache aset untuk offline baca.
- Setelah modul Buku setara: arahkan `insbook.vercel.app` ke `/books`.

### Android
- `pnpm android:sync`, lalu buka di Android Studio → *Build → Generate Signed App Bundle/APK*.
- **Product flavors:** `play` (UsageStats + overlay + `SCHEDULE_EXACT_ALARM`, tanpa Accessibility) dan `sideload` (boleh Accessibility untuk mode ketat + `USE_EXACT_ALARM`).
- Keystore **tidak** di repo. Simpan cadangannya di dua tempat aman. Kehilangan keystore = tidak bisa update aplikasi di Play Store.
- Sebelum ke Play Store: isi deklarasi izin di Play Console (Usage Access, foreground service `specialUse`, exact alarm, full-screen intent), lalu siapkan kebijakan privasi.

### Windows
- `pnpm desktop:build` → installer **NSIS `.exe`** (+ `.msi`) di `apps/app/src-tauri/target/release/bundle/`.
- **Updater Tauri** dengan pasangan kunci tanda tangan (private key sebagai secret CI).
- Tanpa sertifikat code signing, Windows SmartScreen akan menampilkan peringatan. Dokumentasikan cara "Run anyway" untuk rilis pribadi; beli sertifikat saat rilis publik.

### Versi
- **SemVer** satu versi untuk semua platform (`package.json`, `tauri.conf.json`, `versionName/versionCode` Android), diperbarui serentak oleh skrip `scripts/bump-version.ts`.
- Tag git `vX.Y.Z` + catatan rilis di `AllInThis/History.md`.
