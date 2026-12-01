# Fase 0B — Fondasi Monorepo · Rencana Implementasi

> **Untuk agen pelaksana:** WAJIB memakai sub-skill superpowers:executing-plans (atau superpowers:subagent-driven-development). Langkah memakai checkbox (`- [ x ]`).

**Tujuan:** Membuat kerangka monorepo Lazy Breaker yang bisa dijalankan di Web, Android (Capacitor) dan Windows (Tauri 2), lengkap dengan layout, navigasi, i18n, tema, port platform, lint lapisan, tes, dan CI. Fase ini belum berisi fitur apa pun.

**Arsitektur:** Workspace pnpm dengan satu aplikasi (`apps/app`) dan empat paket internal (`core`, `db`, `platform`, `ui`). Paket internal diekspor sebagai **source TypeScript** (`"exports": "./src/index.ts"`) tanpa langkah build. Vite dan Vitest membacanya langsung. Analoginya seperti package lokal di `composer.json` dengan `"type": "path"` di Laravel. Capacitor dan Tauri membungkus hasil build yang sama, yaitu `apps/app/dist`.

**Tech stack:** pnpm workspaces, Vite, React 19, TypeScript strict, React Router (SPA), Tailwind CSS 4 (`@tailwindcss/vite`), shadcn/ui (Radix), TanStack Query, Zustand, i18next + react-i18next, `@fontsource-variable/plus-jakarta-sans`, lucide-react, Vitest + React Testing Library + jsdom, ESLint 9 flat config + Prettier, Capacitor (Android), Tauri 2 (Rust), GitHub Actions. Semua versi memakai rilis stabil terbaru saat dipasang, lalu dicatat di `AllInThis/Tech.md`.

**Spesifikasi:**
- `PROMPTS.md` (Fase 0B)
- `docs/blueprint/01-arsitektur.md` §1–3, §8
- `docs/blueprint/09-ui-ux.md` §2, §3, §7, §9, §10
- `docs/blueprint/10-testing-rilis.md` §2–3
- `CLAUDE.md` §4–7

## Batasan Global
- ID aplikasi: `com.oktapratama.lazybreaker` (Android `applicationId` dan Tauri `identifier`). Nama tampilan: `Lazy Breaker`.
- TypeScript `strict`, tanpa `any`. Identifier dalam bahasa Inggris. **Semua teks UI lewat i18n**, dengan `id.json` sebagai bahasa utama dan `en.json` lengkap.
- Penamaan file: `kebab-case.ts`, komponen `PascalCase.tsx`, hook `useXxx.ts`. Struktur fitur: `features/<modul>/{components,hooks,routes,lib,index.ts}`.
- Aturan lapisan (ESLint):
  - `packages/core` tidak boleh mengimpor React, Dexie, Supabase, Capacitor, atau Tauri, dan tidak boleh memanggil `Date.now()` / `new Date()` tanpa argumen.
  - `features/*` tidak boleh mengimpor `@capacitor/*` atau `@tauri-apps/*`.
  - Satu fitur hanya boleh mengimpor `features/<x>/index.ts` milik fitur lain.
- Token visual:
  - Aksen Breaker Orange `#F97316`, warna dasar netral slate.
  - Radius 12px untuk kartu dan 8px untuk input. Jarak memakai skala 4/8.
  - Gerak 150–250 ms ease-out, dengan menghormati `prefers-reduced-motion`.
  - Ikon lucide dengan `strokeWidth` 1.75. Target sentuh ≥ 44px.
- Breakpoint:
  - `< 640px`: bottom nav dengan 5 item.
  - `640–1024px`: sidebar ciut (hanya ikon).
  - `> 1024px`: sidebar penuh yang bisa diciutkan.
  - Tidak boleh ada scroll horizontal pada lebar 360–1440px.
- `.gitignore` wajib mencakup `.env*` (kecuali `.env.example`), `*.jks`, `*.keystore`, `src-tauri/target`, `android/app/build`, dan `android/.gradle`.
- Commit memakai Conventional Commits, satu tugas satu commit atau lebih. **Tanpa baris `Co-Authored-By`** (permintaan pemilik). Commit memakai identitas git pemilik. **Tidak ada push** tanpa diminta.
- Setiap commit diikuti pembaruan `AllInThis/History.md` (entri terbaru di atas, berisi hash dari `git log --oneline`).

## Fokus Review (kasus yang tidak tertulis di spesifikasi tapi paling mungkin menggigit)
1. **Refresh atau deep link** di `/schedule/123` pada Vercel atau Tauri harus tetap membuka aplikasi, bukan 404 server. Penanganannya: `vercel.json` rewrite (Tugas 5), dan rute `*` menampilkan halaman "Halaman tidak ditemukan" dengan tombol ke Hari Ini (tes di Tugas 6).
2. **Batas hari lokal** di zona +7/+8/+9 dan zona ber-DST: `toLocalDay` harus memberi tanggal lokal yang benar di sekitar tengah malam UTC dan saat pergantian DST (tes di Tugas 2).
3. **`localStorage` tidak tersedia atau melempar error** (mode privat, kuota penuh): tema dan SecureStorage web tidak boleh membuat aplikasi crash. Perilakunya jatuh ke default di memori (tes di Tugas 3 dan 5).
4. **Kilatan tema terang saat aplikasi dibuka dalam mode gelap**: skrip inline kecil di `index.html` memasang kelas `dark` sebelum React dirender (diperiksa manual di Tugas 5).
5. **Rute layar penuh** (`/workspace/:id`, `/books/:id/read`) tidak boleh menampilkan bottom nav maupun sidebar (tes di Tugas 6).

---

### Task 0: Prasyarat tool

- [ ] Pasang pnpm untuk user saat ini (tidak perlu admin): `npm i -g pnpm`. Cek dengan `pnpm -v`.
- [ ] **Bagian pemilik, dibutuhkan sebelum Tugas 8:** pasang JDK 21 dan Android Studio, lalu set `ANDROID_HOME` dan `JAVA_HOME`. Perintahnya ada di laporan Fase 0A. Tugas 1–7 dan 9 bisa jalan tanpa keduanya.
- [ ] Docker dan Supabase CLI belum dibutuhkan (baru di Fase 1).

### Task 1: Root workspace

**File:**
- Buat: `package.json`, `pnpm-workspace.yaml`, `.editorconfig`, `.nvmrc` (`24`), `.npmrc`, `tsconfig.base.json`, `.prettierrc.json`, `.prettierignore`
- Ubah: `.gitignore` (tambah `*.jks`, `*.keystore`, `**/src-tauri/target/`, `**/android/app/build/`, `**/android/.gradle/`, `**/android/local.properties`, `*.tsbuildinfo`, `playwright-report/`, `test-results/`)

**Antarmuka:**
- Menghasilkan `package.json` root dengan `"private": true`, `"packageManager": "pnpm@<versi terpasang>"`, `"engines": { "node": ">=22" }`.
- Skrip root (sesuai 10 §2):
  - `lint`, `typecheck` (`pnpm -r typecheck`), `test` (`pnpm -r test`), `build` (`pnpm --filter @lazy-breaker/app build`)
  - `dev`, `format`, `verify` (`pnpm lint && pnpm typecheck && pnpm test && pnpm build`)
  - `android:sync`, `android:open`, `desktop:dev`, `desktop:build`
  - Placeholder yang mencetak pesan jelas lalu keluar dengan kode 1: `test:e2e` ("Playwright ditambahkan di Fase 2"), `db:start`, `db:reset`, `db:test`, `db:types` ("Supabase ditambahkan di Fase 1").
- `tsconfig.base.json`:
  - `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes: false`
  - `moduleResolution: "bundler"`, `module: "ESNext"`, `target: "ES2022"`
  - `verbatimModuleSyntax`, `noEmit`
- Nama paket: `@lazy-breaker/app`, `@lazy-breaker/core`, `@lazy-breaker/db`, `@lazy-breaker/platform`, `@lazy-breaker/ui`.

- [ ] Buat file-file di atas, lalu buat `packages/db` sebagai paket kosong (`src/index.ts` berisi `export {}` dan komentar "diisi di Fase 1").
- [ ] Jalankan `pnpm install`. Harus sukses tanpa error.
- [ ] Commit: `chore: workspace pnpm, editorconfig, tsconfig dasar`

### Task 2: `packages/core`, Vitest dan util hari lokal (TDD)

**File:**
- Buat: `packages/core/{package.json,tsconfig.json,vitest.config.ts}`, `src/index.ts`, `src/time/local-day.ts`, `src/time/local-day.test.ts`, `src/time/index.ts`
- Buat folder kosong dengan `README.md` satu baris: `schedule/`, `guard/`, `productivity/`, `wakeup/`, `ids/`, `schemas/`

**Antarmuka:**
- Menghasilkan:
  - `type LocalDay = string` (format `YYYY-MM-DD`)
  - `toLocalDay(instant: Date | string, timeZone: string): LocalDay`
  - `isValidTimeZone(timeZone: string): boolean`
- Implementasi memakai `Intl.DateTimeFormat('en-CA', { timeZone, year:'numeric', month:'2-digit', day:'2-digit' })`, tanpa dependensi luar. String ISO yang tidak valid → `RangeError('Invalid instant')`. Zona tidak valid → `RangeError` (bawaan Intl).

- [ ] **Tulis tes yang gagal** di `local-day.test.ts`:
  - `toLocalDay('2026-12-01T16:59:59Z','Asia/Jakarta') === '2026-12-01'`
  - `toLocalDay('2026-12-01T17:00:00Z','Asia/Jakarta') === '2026-12-02'`
  - `toLocalDay('2026-12-01T15:30:00Z','Asia/Makassar') === '2026-12-01'` dan `toLocalDay('2026-12-01T16:00:00Z','Asia/Makassar') === '2026-12-02'`
  - `toLocalDay('2026-12-01T15:00:00Z','Asia/Jayapura') === '2026-12-02'`
  - DST: `toLocalDay('2026-03-08T04:59:00Z','America/New_York') === '2026-03-07'` dan `toLocalDay('2026-03-08T05:00:00Z','America/New_York') === '2026-03-08'`
  - Objek `Date` sama hasilnya dengan string ISO-nya
  - `toLocalDay('bukan-tanggal','UTC')` melempar `RangeError`
  - `toLocalDay('2026-12-01T00:00:00Z','Mars/Base')` melempar `RangeError`
  - `isValidTimeZone('Asia/Jakarta') === true` dan `isValidTimeZone('Mars/Base') === false`
- [ ] Jalankan `pnpm --filter @lazy-breaker/core test`. Diharapkan GAGAL ("toLocalDay is not a function" atau modul tidak ditemukan).
- [ ] Implementasikan `local-day.ts`.
- [ ] Jalankan tes lagi. Diharapkan LULUS. Coverage `src/time` 100% (`vitest --coverage`).
- [ ] Commit: `test(core): util hari lokal` lalu `feat(core): toLocalDay dan isValidTimeZone`

### Task 3: `packages/platform`, port dan adapter

**File:**
- Buat: `packages/platform/{package.json,tsconfig.json,vitest.config.ts}`
- Buat: `src/index.ts`, `src/detect.ts`, `src/capabilities.ts`, `src/create-platform.ts`
- Buat: `src/ports/{notifications,guard,wake-alarm,idle,secure-storage,index}.ts`
- Buat: `src/adapters/web/*.ts`, `src/adapters/android/index.ts`, `src/adapters/desktop/index.ts`
- Tes: `src/detect.test.ts`, `src/capabilities.test.ts`, `src/adapters/web/web.test.ts`

**Antarmuka:**
- Mengonsumsi: `@capacitor/core` (`Capacitor.isNativePlatform`) dan `@tauri-apps/api/core` (`isTauri`). Hanya paket ini yang boleh mengimpornya.
- Menghasilkan:
  - `type PlatformKind = 'web' | 'android' | 'desktop'`
  - `detectPlatform(env?: { isCapacitorNative(): boolean; isTauri(): boolean }): PlatformKind`
  - `interface Capabilities` (5 boolean persis seperti 01 §3)
  - `capabilitiesFor(kind: PlatformKind): Capabilities`
  - Port `NotificationsPort`, `GuardPort`, `WakeAlarmPort`, `IdlePort`, `SecureStoragePort` dengan signature persis dari 01 §3
  - Tipe pendukung (`PlannedNotification`, `GuardPermissions`, `GuardNativeConfig`, `UsageRecord`, `ResolvedAlarm`, dan lainnya) sebagai bentuk minimal plus komentar `// diperjelas di Fase N`
  - `interface Platform { kind; capabilities; notifications; guard; wakeAlarm; idle; secureStorage }`
  - `createPlatform(kind?: PlatformKind): Platform`
- Adapter web:
  - Guard dan WakeAlarm: stub dengan `isSupported() === false`. Method lain melempar `PlatformUnsupportedError`.
  - Notifications: Notification API + `setTimeout`.
  - Idle: `document.visibilityState`.
  - SecureStorage: `localStorage` dengan fallback `Map` di memori jika `localStorage` melempar error.
- Adapter android dan desktop untuk sementara memakai ulang adapter web, dengan komentar `// TODO Fase 6/7/8`.

- [ ] Tulis tes yang gagal:
  - `detectPlatform({isCapacitorNative:()=>true,isTauri:()=>false})==='android'`
  - `detectPlatform({isCapacitorNative:()=>false,isTauri:()=>true})==='desktop'`
  - Keduanya `false` → `'web'`
  - `capabilitiesFor('web')` semuanya `false`
  - `capabilitiesFor('android')` → `{backgroundNotifications:true, appGuard:true, wakeUp:true, idleDetection:false, fileSystem:true}`
  - `capabilitiesFor('desktop')` → `{true, true, false, true, true}`
  - SecureStorage web: `set`, lalu `get` mengembalikan nilai, lalu `remove`, lalu `get` mengembalikan `null`
  - Jika `localStorage.setItem` melempar error, `set`/`get` tetap bekerja (fallback memori)
  - `createPlatform('web').guard.isSupported() === false`
- [ ] Jalankan tes. Diharapkan GAGAL. Implementasikan. Jalankan lagi. Diharapkan LULUS.
- [ ] Commit: `feat(platform): deteksi platform, capabilities, port dan adapter web`

### Task 4: `packages/ui`, design system dasar

**File:**
- Buat: `packages/ui/{package.json,tsconfig.json,components.json,vitest.config.ts}`
- Buat: `src/index.ts`, `src/lib/cn.ts`, `src/styles/theme.css`
- Buat komponen di `src/components/`:
  - shadcn: `button.tsx`, `card.tsx`, `sheet.tsx`, `tooltip.tsx`, `skeleton.tsx`, `badge.tsx`, `separator.tsx`
  - Buatan sendiri: `empty-state.tsx`
- Tes: `src/components/empty-state.test.tsx`

**Antarmuka:**
- Menghasilkan:
  - `cn(...inputs: ClassValue[]): string`
  - Komponen shadcn standar (`Button` dengan varian `default|secondary|ghost|outline|destructive` dan ukuran `sm|default|lg|icon`, ukuran `default` dan `icon` minimal 44px)
  - `EmptyState({ icon?: LucideIcon; title: string; description?: string; action?: { label: string; onClick?: () => void; href?: string } })`
- `theme.css` berisi:
  - Variabel CSS shadcn untuk `:root` dan `.dark` (primary = Breaker Orange `#F97316`, base slate, `--radius: 12px`)
  - `@import "@fontsource-variable/plus-jakarta-sans"`
  - `font-family` dasar dan utilitas `.tabular-nums`
  - Blok `@media (prefers-reduced-motion: reduce)`
- Komponen tidak berisi teks hardcode. Semua label datang dari props.

- [ ] Tulis tes yang gagal:
  - `EmptyState` merender `title`, `description`, dan tombol berlabel `action.label`
  - Klik tombol memanggil `onClick`
  - Tanpa `action`, tidak ada tombol
- [ ] Jalankan tes. Diharapkan GAGAL. Implementasikan. Jalankan lagi. Diharapkan LULUS.
- [ ] Commit: `feat(ui): token tema, font Plus Jakarta Sans, komponen dasar shadcn dan EmptyState`

### Task 5: `apps/app`, kerangka aplikasi

**File:**
- Buat: `apps/app/{package.json,tsconfig.json,vite.config.ts,vitest.config.ts,index.html,vercel.json,.env.example}`
- Buat di `src/`: `main.tsx`, `index.css`
- Buat di `src/app/`: `providers.tsx`, `query-client.ts`, `error-boundary.tsx`, `stores/ui-store.ts`, `theme/use-theme.ts`
- Buat di `src/i18n/`: `index.ts`, `id.json`, `en.json`, `i18n.test.ts`
- Buat: `src/test/setup.ts`

**Antarmuka:**
- Mengonsumsi: `@lazy-breaker/ui` (`theme.css`, komponen), `@lazy-breaker/platform` (`createPlatform`)
- Menghasilkan:
  - `useUiStore` (Zustand + `persist`, kunci `lb-ui`) berisi `theme: 'system'|'light'|'dark'`, `sidebarCollapsed: boolean`, `setTheme`, `toggleSidebar`
  - `useTheme()` yang memasang atau melepas kelas `dark` di `<html>` sesuai pilihan dan `prefers-color-scheme`
  - `PlatformContext` + `usePlatform(): Platform`
  - `queryClient` (`staleTime` 30 detik, `retry` 1)
  - Konfigurasi i18n dengan `lng: 'id'` dan `fallbackLng: 'id'`
- `index.css`:
  - `@import "tailwindcss"`
  - `@import "@lazy-breaker/ui/theme.css"`
  - `@source "../../../packages/ui/src"` supaya Tailwind 4 memindai kelas di paket ui
- `index.html`: skrip inline yang membaca `lb-ui` dari `localStorage` (dalam `try/catch`) dan memasang `dark` sebelum render.
- `vercel.json`: `{"rewrites":[{"source":"/(.*)","destination":"/"}]}`.
- `.env.example`: `VITE_SUPABASE_URL=` dan `VITE_SUPABASE_ANON_KEY=` dengan komentar "isi di .env.local, jangan commit".

- [ ] Tulis tes i18n yang gagal: himpunan kunci (diratakan) `en.json` sama persis dengan `id.json`, dan tidak ada nilai string kosong.
- [ ] Implementasikan, lalu jalankan `pnpm --filter @lazy-breaker/app test`. Diharapkan LULUS.
- [ ] Jalankan `pnpm --filter @lazy-breaker/app build`. Diharapkan sukses dan menghasilkan `apps/app/dist/index.html`.
- [ ] Commit: `feat(app): kerangka Vite React, Tailwind, i18n, tema, TanStack Query, Zustand`

### Task 6: Layout responsif dan semua rute placeholder

**File:**
- Buat di `src/app/`:
  - `router.tsx`
  - `layout/{app-shell,sidebar,bottom-nav,more-sheet,nav-items}.tsx`
  - `routes/not-found.tsx`
  - `app-shell.test.tsx`
- Buat: `src/features/{today,schedule,productivity,workspace,books,guard,wakeup,coach,settings,onboarding,auth}/{routes/*.tsx,index.ts}`
- Catatan: tidak ada folder `features/stats`. Item nav "Statistik" menunjuk ke `/focus/stats` milik `productivity`.

**Antarmuka:**
- `navItems` (sumber tunggal) berisi `{ key, path, icon, labelKey, mobile: 'primary'|'more', requires?: keyof Capabilities }`.
  - Urutan sidebar: Hari Ini, Jadwal, Produktif, Workspace, Buku, Lazy Guard, Wake Up, Statistik, Coach, Pengaturan.
  - Bottom nav: 4 item `primary` (Hari Ini, Jadwal, Produktif, Buku) + tombol **Lainnya** yang membuka `Sheet` berisi item `more`.
- Rute persis seperti di 09 §3, ditambah `*` → NotFound. Halaman `/workspace/:id` dan `/books/:id/read` memakai `handle: { fullscreen: true }`. `AppShell` menyembunyikan navigasi jika rute aktif `fullscreen`.
- Setiap halaman placeholder memakai `EmptyState` dengan teks i18n yang tegas, misalnya "Belum ada jadwal. Buat jadwal pertama", dan tombol nonaktif bertooltip "Hadir di Fase N".
- Item dengan `requires` (Guard → `appGuard`, Wake Up → `wakeUp`) yang tidak didukung platform tetap tampil, diberi badge "Aplikasi". Halamannya menampilkan keadaan "Tidak didukung di platform ini" (09 §7).
- Halaman rute dimuat malas dengan `React.lazy`.
- Sidebar responsif: kelas Tailwind `hidden sm:flex`, ciut di `sm`–`lg`, penuh di `lg+`, dan tombol ciutkan memakai `useUiStore.sidebarCollapsed`. Bottom nav memakai `sm:hidden`.
- Aksesibilitas: setiap tombol ikon memakai `aria-label` dan tooltip, nav memakai `aria-current="page"`, dan fokus terlihat (`focus-visible:ring`).
- Halaman Pengaturan > Tampilan sudah berfungsi untuk mengganti tema (sistem/terang/gelap) dan bahasa (id/en). Ini dipakai untuk membuktikan bahwa tema dan i18n bekerja.

- [ ] Tulis tes yang gagal di `app-shell.test.tsx` (memakai `createMemoryRouter` dan platform `web`):
  - Di `/`, heading "Hari Ini" tampil, dan link "Jadwal" punya `href="/schedule"`
  - Di `/books/abc/read`, elemen `nav` dengan nama "Navigasi utama" tidak ada
  - Di `/tidak-ada`, tampil "Halaman tidak ditemukan" dengan link ke `/`
  - Di `/guard` (web), tampil teks tidak-didukung dan badge "Aplikasi"
  - Mengganti bahasa ke `en` mengubah label nav menjadi "Today"
- [ ] Jalankan tes. Diharapkan GAGAL. Implementasikan. Jalankan lagi. Diharapkan LULUS.
- [ ] Periksa manual lewat `pnpm dev` di browser pane pada lebar 375, 768, dan 1280:
  - Tidak ada scroll horizontal
  - Bottom nav tampil di 375, sidebar ciut di 768, sidebar penuh di 1280
  - Mode gelap tidak berkedip saat reload
- [ ] Commit: `feat(app): layout responsif, navigasi, dan rute placeholder`

### Task 7: ESLint (aturan lapisan), Prettier, `pnpm verify`

**File:**
- Buat: `eslint.config.js` (root, flat config)
- Ubah: skrip `lint` dan `typecheck` di setiap `package.json`

**Antarmuka:**
- Konfigurasi dasar: `typescript-eslint` (strict-type-checked untuk `src`), `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-config-prettier`.
- `no-restricted-imports` per glob:
  - `packages/core/**`: larang `react*`, `dexie*`, `@supabase/*`, `@capacitor/*`, `@tauri-apps/*`
  - `apps/app/src/features/**` dan `packages/ui/**`: larang `@capacitor/*` dan `@tauri-apps/*`
  - `apps/app/src/features/*/**`: larang pola `@/features/*/!(index)` dan impor relatif lintas fitur `../../<fitur-lain>/*`
- `no-restricted-syntax` di `packages/core/**`: larang `Date.now()` dan `new Date()` tanpa argumen.
- `@typescript-eslint/no-explicit-any: error`.

- [ ] Buktikan aturannya bekerja dengan file sementara:
  - `apps/app/src/features/today/bad.ts` berisi `import '@capacitor/core'`
  - `packages/core/src/bad.ts` berisi `Date.now()`
  - `pnpm lint` harus GAGAL dengan dua pesan `no-restricted-*`. Hapus kedua file sesudahnya.
- [ ] Jalankan `pnpm verify`. Diharapkan hijau: lint, typecheck, tes, dan build web semuanya sukses.
- [ ] Commit: `build: eslint aturan lapisan, prettier, skrip verify`

### Task 8: Capacitor Android

**File:**
- Buat: `apps/app/capacitor.config.ts`, folder hasil generate `apps/app/android/`
- Ubah: skrip `android:sync` dan `android:open`

**Antarmuka:**
- `capacitor.config.ts`: `appId: 'com.oktapratama.lazybreaker'`, `appName: 'Lazy Breaker'`, `webDir: 'dist'`.
- Skrip:
  - `android:sync`: `pnpm --filter @lazy-breaker/app build && pnpm --filter @lazy-breaker/app exec cap sync android`
  - `android:open`: `cap open android`
- `compileSdk`/`targetSdk` mengikuti default template Capacitor. Penyesuaian ke android-37 dan flavor `play`/`sideload` dilakukan di Fase 6. Capacitor membuat `MainActivity.java`. Konversi ke Kotlin juga ditunda ke Fase 6, saat plugin Kotlin pertama dibuat, dan dicatat di Log Keputusan.

- [ ] Jalankan `npx cap add android`. Pastikan `android/app/build.gradle` berisi `applicationId "com.oktapratama.lazybreaker"`.
- [ ] Jalankan `pnpm android:sync`. Diharapkan sukses.
- [ ] Jika JDK 21 sudah terpasang: jalankan `./gradlew assembleDebug` di `apps/app/android`. Diharapkan BUILD SUCCESSFUL. Jika belum terpasang, tandai sebagai menunggu pemilik.
- [ ] Langkah pemilik: `pnpm android:open` → Android Studio → Run di emulator. Aplikasi harus menampilkan layout dengan bottom nav.
- [ ] Commit: `build(android): tambah platform Android Capacitor`

### Task 9: Tauri 2 Windows

**File:**
- Buat: `apps/app/src-tauri/{Cargo.toml,build.rs,tauri.conf.json}`
- Buat: `src/{main.rs,lib.rs,tray.rs}`, `capabilities/default.json`
- Buat: `icons/*` (hasil generate dari `apps/app/src-tauri/icon-source.svg`)

**Antarmuka:**
- `tauri.conf.json`:
  - `identifier: "com.oktapratama.lazybreaker"`, `productName: "Lazy Breaker"`
  - `build.frontendDist: "../dist"`, `build.devUrl: "http://localhost:5173"`
  - `beforeDevCommand: "pnpm dev"` (dijalankan dari `apps/app`, yaitu `vite`), `beforeBuildCommand: "pnpm build"`
  - `bundle.targets: ["nsis","msi"]`
  - Satu jendela `main` berukuran 1280×800, minimal 360×600
- `tray.rs` berisi `pub fn setup_tray(app: &tauri::AppHandle) -> tauri::Result<()>`:
  - Ikon tray dengan tooltip "Lazy Breaker" dan menu "Buka Lazy Breaker" / "Keluar"
  - Klik kiri ikon menampilkan dan memfokuskan jendela utama
  - Tanpa `unwrap()` (error dipropagasi dengan `?`)
- `lib.rs`: `run()` memanggil `setup_tray` di `.setup()`.
- Ikon: SVG sederhana (kotak oranye membulat dengan huruf "LB"), lalu `pnpm tauri icon icon-source.svg`.

- [ ] Jalankan `cargo clippy -- -D warnings` dan `cargo test` di `src-tauri`. Diharapkan bersih dan lulus.
- [ ] Jalankan `pnpm desktop:dev`. Jendela "Lazy Breaker" harus terbuka dengan sidebar, dan ikon tray muncul. Konfirmasi lewat screenshot atau daftar proses, lalu tutup.
- [ ] Commit: `build(desktop): tambah Tauri 2 dengan jendela utama dan ikon tray`

### Task 10: CI, README, AllInThis, verifikasi akhir

**File:**
- Buat: `.github/workflows/ci.yml`
- Ubah: `README.md`, `AllInThis/{History,About,Tech,Condition}.md`

**Antarmuka:**
- `ci.yml`:
  - Dipicu oleh `push` dan `pull_request` ke `main`
  - Berjalan di `ubuntu-latest`
  - Langkah: `pnpm/action-setup` → `actions/setup-node` (Node 24, cache pnpm) → `pnpm install --frozen-lockfile` → `pnpm lint` → `pnpm typecheck` → `pnpm test` → `pnpm build`
- README memakai 10 bagian dengan urutan tetap dari CLAUDE.md §4. Semua fitur ditandai 🚧. Bagian Prasyarat dan Instalasi hanya memuat perintah yang **sudah benar-benar dijalankan**.

- [ ] Jalankan `pnpm verify` sekali lagi. Diharapkan hijau. Salin ringkasan outputnya ke laporan.
- [ ] Perbarui keempat file AllInThis:
  - Tech.md: versi terpasang dan pohon folder
  - Condition.md: checklist DoD Fase 0B
  - About.md: keputusan "paket internal sebagai source TS", "MainActivity Kotlin ditunda", dan "Lainnya sebagai sheet"
  - History.md: entri dengan semua hash commit
- [ ] Commit: `ci: workflow lint, typecheck, test, build` lalu `docs: README dan AllInThis Fase 0B`

---

## Definition of Done (dari PROMPTS.md)
- [ ] `pnpm verify` hijau
- [ ] `pnpm dev` menampilkan layout dan navigasi
- [ ] `pnpm android:open` membuka Android Studio dan aplikasi jalan di emulator (**diuji pemilik**, butuh JDK 21 + Android Studio)
- [ ] `pnpm desktop:dev` membuka jendela Tauri
- [ ] AllInThis (4 file) dan README diperbarui, commit memakai Conventional Commits

## Risiko
- **Rilis terbaru belum dikenal:** Vite, Tailwind, Capacitor, atau Tauri mungkin punya rilis mayor yang lebih baru dari yang saya kenal. Jika API berbeda, saya ikuti dokumentasi versi terpasang dan mencatatnya.
- **Build Android butuh JDK 21:** build Gradle gagal dengan JDK 8. Tugas 8 bisa setengah selesai sampai pemilik memasang JDK 21 dan Android Studio.
- **Kompilasi Tauri pertama lambat:** bisa 5–10 menit dan menghabiskan beberapa GB di `target/`.
- **Huruf besar-kecil folder:** `legacy/Insbook` vs `legacy/insbook` tidak disentuh di fase ini. ESLint dan TypeScript mengecualikan folder `legacy/`.
