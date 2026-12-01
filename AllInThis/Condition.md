# 🚦 Condition — Kondisi Saat Ini

> Selalu ditulis ulang agar mencerminkan **kondisi terkini** (lihat `CLAUDE.md` §3.4).
> **Terakhir diperbarui:** 2026-12-01 (Fase 0B)

## 1. Fase Aktif
**Fase 0B (Fondasi Monorepo): selesai di branch `feat/fase-0b-fondasi`, menunggu uji pemilik dan persetujuan.** Berikutnya: **Fase 1 (Supabase, Auth, Sinkronisasi)**.

| Fase | Status |
|---|---|
| 0A Audit Insbook | ✅ Selesai |
| 0B Fondasi | ✅ Selesai (Android menunggu uji pemilik) |
| 1 Supabase, Auth, Sync | ⏳ |
| 2 Buku | ⏳ |
| 3 Jadwal | ⏳ |
| 4 Produktif | ⏳ |
| 5 Workspace | ⏳ |
| 6 Guard Android | ⏳ |
| 7 Guard Windows | ⏳ |
| 8 Wake Up | ⏳ |
| 9 AI Coach | ⏳ |
| 10 Polish & Rilis | ⏳ |

### Definition of Done Fase 0B
- [x] `pnpm verify` hijau (lint + Prettier, typecheck, 63 tes Vitest + 3 tes Rust, build web)
- [x] `pnpm dev` menampilkan layout + navigasi (dicek di 375, 768, 1280 px)
- [ ] `pnpm android:open` membuka Android Studio dan aplikasi jalan di emulator: **menunggu pemilik** (butuh JDK 21 + Android Studio). `pnpm android:sync` sudah berhasil.
- [x] `pnpm desktop:dev` membuka jendela Tauri (lihat §2)
- [x] AllInThis (4 file) + README diperbarui, commit Conventional Commits

## 2. Yang Sudah Berjalan
- Monorepo pnpm: `apps/app`, `packages/{core,db,platform,ui}`.
- **Web:** layout responsif (bottom nav 5 item + sheet "Lainnya" di <640 px; sidebar ikon di 640–1024 px; sidebar penuh yang bisa diciutkan di >1024 px), semua rute 09 §3 sebagai placeholder dengan keadaan kosong, halaman 404, rute layar penuh (Reader, editor Workspace) tanpa navigasi, Error Boundary per fitur.
- **Pengaturan > Tampilan:** tema (sistem/terang/gelap) dan bahasa (Indonesia/English), tersimpan di perangkat. Mode gelap tidak berkedip saat dimuat.
- **Platform:** `detectPlatform()`, `Capabilities`, `platformsWith()`, kelima port. Di web Lazy Guard diberi badge "Aplikasi"; Wake Up diberi badge "Android" (di web dan Windows) dengan pesan "Hanya tersedia di Android".
- **Core:** `toLocalDay()` dan `isValidTimeZone()` (TDD, cakupan 100%).
- **Aturan lapisan** dijaga ESLint (core murni termasuk `globalThis.Date.now()`, seluruh app tidak memanggil Capacitor/Tauri termasuk `import()` dinamis, fitur lain hanya lewat `index.ts`) dan diuji otomatis di `apps/app/src/test/eslint-layers.test.ts`.
- **Kontras warna** WCAG AA dijaga tes `packages/ui/src/styles/contrast.test.ts` (tema terang memakai oranye lebih gelap `#C2410C` untuk tombol).
- Error di rute layar penuh tetap menampilkan tombol "Kembali ke Hari Ini".
- **Android:** proyek Capacitor 9 di `apps/app/android` (`com.oktapratama.lazybreaker`, compileSdk/targetSdk 37, minSdk 26).
- **Windows:** Tauri 2 di `apps/app/src-tauri` (jendela utama 1280×800, ikon tray Buka/Keluar, target NSIS + MSI).
- **CI:** `.github/workflows/ci.yml` (lint, typecheck, test, build web).

## 3. Yang Belum Ada
- Supabase, auth, Dexie, sync (Fase 1). Semua fitur (Fase 2–9).
- `pnpm test:e2e`, `pnpm db:*` masih placeholder yang mencetak pesan fase.
- Build Android (`assembleDebug`) belum pernah dijalankan karena JDK 21 belum terpasang.
- `pnpm desktop:build` (installer) belum dicoba; baru `desktop:dev`.

## 4. Bug & Keterbatasan yang Diketahui
- Notifikasi web hanya berbunyi selama tab terbuka (sesuai 01 §3).
- Adapter Android dan Windows masih memakai adapter web (stub) sampai Fase 3/6/7/8.
- Content Security Policy Tauri masih `null`; diatur saat Supabase masuk (Fase 1) agar domainnya bisa diizinkan.
- Chunk JS utama ±546 KB (±175 KB gzip), hampir seluruhnya react-dom + react-router. Pemecahan vendor chunk bisa dilakukan di Fase 10.
- Badge "Aplikasi"/"Android" disembunyikan secara visual saat sidebar dalam mode ikon (640–1024 px), tetap terbaca screen reader.
- **Inset layar Android (edge-to-edge, targetSdk 37) belum diuji di perangkat.** Padding `safe-area-inset` sudah ditambahkan; jika WebView melaporkan inset 0, judul halaman bisa tertutup status bar. Uji di emulator API 35+ dengan navigasi gestur dan 3 tombol.
- Temuan minor dari review akhir (ditunda):
  - `.npmrc` `engine-strict` tidak berlaku di pnpm 12 (pindahkan ke `engineStrict` di `pnpm-workspace.yaml`).
  - `apps/app/android/gradlew` ter-commit tanpa izin eksekusi; perlu `chmod +x` sebelum workflow `android.yml` (Fase 6).
  - `toLocalDay` bergantung pada pola locale `en-CA`, dan string ISO tanpa offset dibaca di zona waktu mesin. Tes zona negatif/setengah jam/DST mundur perlu ditambah.
  - `vercel.json` hanya berlaku bila Root Directory Vercel = `apps/app`; rewrite sebaiknya mengecualikan `/assets/`.
  - Nama file hook `use-*.ts` belum mengikuti CLAUDE.md §7 (`useXxx.ts`).
  - Notifikasi web: `new Notification()` melempar error di Chrome Android (butuh service worker); id ganda membuat timer yatim (diperbaiki di Fase 3).
  - Di Windows, `guard.isSupported()` masih `false` walau `capabilities.appGuard` `true` (adapter asli di Fase 6/7).

## 5. ⚠️ Hal yang Perlu Diperhatikan
- **pnpm tidak ada di PATH terminal baru.** Terpasang di `%APPDATA%\npm`, tetapi folder itu belum masuk PATH user. Tambahkan ke PATH, atau jalankan `corepack enable pnpm` di PowerShell admin.
- **Capacitor 9.0.0 sangat baru:** pnpm otomatis mengecualikannya dari batas umur rilis minimum (`minimumReleaseAgeExclude` di `pnpm-workspace.yaml`). Hapus pengecualian itu setelah versinya cukup umur.
- **TypeScript dikunci 6.0.x** karena typescript-eslint belum mendukung TypeScript 7.
- **Nama folder legacy:** blueprint menulis `legacy/insbook/`, folder sebenarnya `legacy/Insbook/`. Belum diputuskan (lihat §7).
- **`legacy/Insbook/.env` berisi kunci Supabase Insbook yang masih hidup.** Dikecualikan `.gitignore`. Jangan pernah di-commit.
- **Kebijakan Android berubah tiap versi.** Sebelum Fase 6 dan 8, verifikasi ulang aturan foreground service (`specialUse`), overlay, exact alarm, dan full-screen intent untuk targetSdk 37.
- **Google Play:** AccessibilityService untuk aplikasi non-aksesibilitas butuh deklarasi + pengungkapan. Build `play` tidak memakainya.
- **Merek HP di Indonesia** agresif mematikan layanan latar. Uji Guard & Wake Up di HP fisik.
- **Waktu sholat:** parameter Kemenag harus diverifikasi terhadap jadwal resmi.
- **Rahasia:** jangan pernah commit `.env*`, service role key, API key Claude, keystore (`*.jks`, `*.keystore` sudah di `.gitignore`).

## 6. Langkah Berikutnya
1. Pemilik mencoba Fase 0B (langkah di ringkasan akhir fase) dan memasang JDK 21 + Android Studio untuk uji emulator.
2. Pemilik memutuskan merge branch `feat/fase-0b-fondasi` ke `main` dan push.
3. Pemilik menjawab pertanyaan di §7 (terutama Supabase project).
4. Jalankan **Prompt Fase 1**.

## 7. Info yang Ditunggu dari Pemilik
- [x] Source code Insbook → `legacy/Insbook/`
- [x] Rekomendasi port vs tulis ulang (§8.7) disetujui saat memulai Fase 0B
- [ ] **Supabase:** project baru untuk Lazy Breaker (direkomendasikan) atau memakai project Insbook? Dibutuhkan di Fase 1.
- [ ] **Data Insbook di produksi:** perlu dimigrasi (catatan, highlight, bookmark, progres) atau cukup katalog bukunya?
- [ ] **Hak atas PDF katalog Insbook:** milik sendiri/domain publik, atau tautan ke file pihak lain?
- [ ] **Nama folder:** ganti `legacy/Insbook/` → `legacy/insbook/` (direkomendasikan), atau blueprint yang disesuaikan?
- [ ] Merek & versi Android HP yang dipakai untuk uji
- [ ] Kota utama untuk verifikasi waktu sholat (mis. Probolinggo)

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
- [ ] Masuk, daftar, lupa sandi, ganti sandi dari tautan email
- [ ] Rute terlindungi (belum login → halaman masuk)
- [ ] Perpustakaan: grid buku dengan sampul, judul, penulis
- [ ] Kartu "Lanjutkan Membaca" dari progres terakhir
- [ ] Tab lintas buku: semua catatan, semua highlight, semua bookmark (dikelompokkan per buku, ketuk → lompat ke halaman)
- [ ] Katalog bersama: admin tambah/ubah/hapus buku (judul, penulis, URL PDF)
- [ ] Reader PDF gulir kontinu + nomor halaman otomatis + lompat ke halaman
- [ ] Zoom masuk/keluar, layar penuh
- [ ] Toolbar hilang saat idle, Mode Zen (kunci navigasi), menu mobile
- [ ] Progres tersimpan otomatis dan dibuka kembali di halaman terakhir; `?page=` untuk lompat langsung
- [ ] Bookmark satu per buku, bisa dihapus, maju otomatis ke halaman terjauh
- [ ] Highlight dari seleksi teks dengan 4 warna, tampil/sembunyi, hapus
- [ ] Label per warna highlight (sekarang tersinkron)
- [ ] Catatan per halaman + catatan umum seluruh buku, hapus catatan

## 9. Tool di Komputer Pemilik (dicek ulang 2026-12-01, Fase 0B)
| Tool | Status | Catatan |
|---|---|---|
| Node.js | ✅ v24.13.0 | npm 11.6.2, corepack 0.34.5 |
| pnpm | ✅ 12.25.1 (Fase 0B) | Dipasang `npm i -g pnpm` ke `%APPDATA%\npm`; folder itu **belum ada di PATH** terminal baru (tambahkan ke PATH atau `corepack enable pnpm` sebagai admin) |
| Git | ✅ 2.53.0 | |
| Docker Desktop | ❌ Belum ada | Dibutuhkan Supabase lokal (Fase 1). `winget install Docker.DockerDesktop`, aktifkan WSL 2 |
| Supabase CLI | ❌ Belum ada | Cukup sebagai devDependency proyek (`pnpm add -D supabase`), dipasang di Fase 1 |
| JDK | ⚠️ Hanya JDK/JRE 8 | Android Gradle Plugin terbaru butuh **JDK 21**. Pakai JDK bawaan Android Studio (JBR) atau `winget install Microsoft.OpenJDK.21` |
| Android Studio | ❌ Tidak terdeteksi | SDK ada di `%LOCALAPPDATA%\Android\Sdk` (platform android-37, build-tools 36, platform-tools, emulator, NDK), tetapi aplikasi Android Studio tidak ditemukan. `winget install Google.AndroidStudio` |
| ANDROID_HOME | ⚠️ Belum diset | Set ke `%LOCALAPPDATA%\Android\Sdk` |
| Rust | ✅ rustc/cargo 1.98.1, rustup 1.29.1 | Target `x86_64-pc-windows-msvc` |
| VS Build Tools (C++) | ✅ 2019 & 2022 | Untuk Tauri |
| WebView2 | ✅ 158.0 | Untuk Tauri |
| GitHub CLI (`gh`) | ➖ Opsional | `winget install GitHub.cli` |
