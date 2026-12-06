# 📖 About — Semua Tentang Lazy Breaker

> Catatan hidup dari awal pembuatan sampai akhir. **Tambahkan, jangan hapus sejarah** (lihat `CLAUDE.md` §3.2).

## 1. Visi
> "Bikin malas jadi lebih repot daripada produktif."

Lazy Breaker membantu satu orang (awalnya pemiliknya sendiri) hidup lebih teratur. Sejak blueprint 1.1 (2026-12-06), board dan whiteboard juga bisa dipakai bersama tim dengan pencatatan waktu kerja, dan ada modul keuangan pribadi. Jadwal, kontrol diri terhadap game dan sosmed, pencatatan produktivitas, ruang berpikir, membaca, dan bangun pagi dirangkai dalam **satu sistem yang saling terhubung**, di Android, Windows, dan Web.

## 2. Asal-usul
- **Insbook** (`insbook.vercel.app`) adalah aplikasi baca buku buatan Okta Pratama sebelumnya.
- Lazy Breaker adalah **kelanjutan** Insbook: Insbook menjadi modul **Buku** di dalamnya.
- Ide besar: daripada membuat aplikasi terpisah untuk jadwal, pemblokir, to-do, catatan, buku, dan alarm, semuanya disatukan agar bisa saling memengaruhi. Contohnya, membaca menambah waktu main, dan jadwal tidur mengunci sosmed.

### 2.1 Sejarah singkat Insbook (dari audit Fase 0A, 2026-12-01)
- Insbook adalah **e-reader PDF berbasis web** (nama paket `ereader-web`) yang dibuat dengan React 19, TypeScript, Vite, Tailwind CSS 4, dan Supabase, lalu di-deploy ke Vercel.
- Riwayat commit repo `Okta-Pratama/InsBook` (7 commit): *First Commit* → *initiate* ×2 → *new update* → *ready project* → *adding vercel json url* → *new design auth* (`ffe4230`, desain ulang halaman masuk).
- Cara kerjanya: admin mengisi **katalog buku bersama** (judul, penulis, URL PDF). Pengguna yang login bisa membaca PDF di browser, lalu menyimpan progres, satu bookmark per buku, highlight 4 warna dengan label, dan catatan (per halaman atau untuk seluruh buku).
- Kekuatan yang dibawa ke Lazy Breaker: reader PDF (`react-pdf`) dengan Mode Zen dan toolbar yang hilang saat idle, cara menyimpan highlight sebagai koordinat ternormalisasi, panel catatan, dan warna oranye yang kini menjadi "Breaker Orange".
- Yang ditinggalkan: pemanggilan Supabase langsung dari komponen, admin berbasis email hardcode, sampul dari render PDF, dan teks UI yang campur Inggris–Indonesia.
- Rincian lengkap: `AllInThis/Condition.md` §8 (Audit Insbook), termasuk rekomendasi port vs tulis ulang dan checklist paritas fitur.

## 3. Fitur & Perkembangannya
| Fitur | Diminta pemilik | Status |
|---|---|---|
| Jadwal (rutin, berkala, sederhana, sekali, sholat, tidur, cek bentrok) | 2026-12-01 | Direncanakan (Fase 3) |
| Pembatas aplikasi + AI adaptif → **Lazy Guard** + **AI Coach** | 2026-12-01 | Direncanakan (Fase 6, 7, 9) |
| Produktivitas ala Trello + pelacak aktivitas | 2026-12-01 | Direncanakan (Fase 4) |
| Workspace ala Excalidraw | 2026-12-01 | Direncanakan (Fase 5) |
| Baca buku (lanjutan Insbook) | 2026-12-01 | Direncanakan (Fase 2) |
| Wake Up (alarm keras + tantangan wajah/benda/pose/dance) | 2026-12-01 | Direncanakan (Fase 8) |
| Workspace untuk manajemen tim (orang lain bisa masuk ruang kita, gabungan Trello + Excalidraw) → **Ruang Tim** | 2026-12-06 (sudah disetujui client) | Direncanakan (fondasi Fase 4, fitur Fase 5B) |
| Tracking tim: siapa mengerjakan apa, waktu pengerjaan, sedang apa, deteksi idle, realtime → **Tracking Tim** | 2026-12-06 | Direncanakan (Fase 5C; idle Android Fase 6, Windows Fase 7) |
| Keuangan pribadi: gaji dibagi otomatis per persen ke pos, sisa uang, pengurangan per pos → **Keuangan** | 2026-12-06 | Direncanakan (Fase 5D) |

## 4. Log Keputusan
| # | Tanggal | Keputusan | Alasan | Alternatif yang ditolak |
|---|---|---|---|---|
| 1 | 2026-12-01 | **React + TypeScript** sebagai satu kode UI, dibungkus **Capacitor** (Android) dan **Tauri 2** (Windows), plus Web | Pemilik web developer; Excalidraw adalah komponen React; kode Insbook (web) bisa dipakai ulang; Capacitor menghasilkan proyek Android Studio; Tauri ringan untuk aplikasi tray | Flutter (Dart baru, tanpa Excalidraw), React Native + Electron (dua lapisan UI, berat), native penuh (3 basis kode) |
| 2 | 2026-12-01 | **Supabase (PostgreSQL)** + RLS di semua tabel | Permintaan pemilik; sudah dikuasai; Auth/Storage/Edge Functions lengkap | — |
| 3 | 2026-12-01 | **Offline-first** (Dexie + sync engine buatan sendiri, LWW, soft delete) | Alarm, pengingat, dan Guard wajib jalan tanpa internet | Online-only; layanan sync berbayar (bisa dipertimbangkan nanti) |
| 4 | 2026-12-01 | Guard Android memakai **UsageStats + overlay**, bukan AccessibilityService (di build Play) | Kebijakan Google Play ketat untuk AccessibilityService non-aksesibilitas; API yang lebih sempit lebih aman bagi privasi | AccessibilityService (hanya untuk flavor `sideload`) |
| 5 | 2026-12-01 | "AI" kuota = **mesin aturan deterministik** + **AI Coach mingguan** yang hanya memberi saran | Kuota harus bisa dijelaskan, jalan offline, dan adil; AI tidak boleh menghukum tanpa penjelasan | Membiarkan AI menentukan kuota langsung |
| 6 | 2026-12-01 | Sholat dihitung di client (`adhan`, parameter Kemenag), bukan disimpan sebagai baris | Waktunya berubah setiap hari; tetap berfungsi offline | Menyimpan jadwal sholat harian di database |
| 7 | 2026-12-01 | Tantangan Wake Up diproses **di perangkat** (ML Kit, MediaPipe), selalu dengan fallback matematika | Privasi kamera; alarm tidak boleh gagal dimatikan | ML di cloud; tantangan tanpa fallback |
| 8 | 2026-12-01 | Tool **Tabel** di Workspace dibuat sendiri (grup persegi + teks) | Excalidraw tidak punya elemen tabel bawaan | Mengganti Excalidraw dengan library lain |
| 9 | 2026-12-01 | Selama timer produktif berjalan, aplikasi terbatas dikunci (bisa dimatikan) | Mencegah "curang" (timer jalan sambil main) dan mengurangi godaan | Hanya mencatat lalu mengakhiri sesi |
| 10 | 2026-12-01 | Repo git dibuat sebelum Fase 0B (commit awal `9be358e`) dengan `.gitignore` root yang mengecualikan `.env*` | Pemilik meminta commit + push awal; `legacy/Insbook/.env` berisi kunci Supabase Insbook yang masih hidup | Menunggu commit pertama di Fase 0B (rencana awal di History.md) |
| 12 | 2026-12-01 | Paket internal (`core`, `db`, `platform`, `ui`) diekspor sebagai **source TypeScript** tanpa langkah build | Vite dan Vitest membacanya langsung, jadi tidak ada build berantai atau file `dist` paket yang bisa basi. Mirip package lokal `"type": "path"` di Composer | Build tiap paket dengan tsup/tsc (lebih lambat, lebih banyak konfigurasi) |
| 13 | 2026-12-01 | TypeScript **dikunci di 6.0.x** | TypeScript 7.0 (port native) sudah rilis, tetapi typescript-eslint 8.74 baru mendukung di bawah 6.1 | TypeScript 7 tanpa lint bertipe |
| 14 | 2026-12-01 | Menu "Lainnya" di HP berupa **sheet dari bawah**, bukan rute baru | 09 §3 tidak mendefinisikan rute "Lainnya"; sheet lebih cepat dan tidak memecah riwayat navigasi | Halaman `/more` |
| 15 | 2026-12-01 | `MainActivity` tetap **Java bawaan Capacitor**; konversi ke Kotlin di Fase 6 | Belum ada kode native; konversi paling masuk akal saat plugin Kotlin pertama (GuardPlugin) dibuat | Konversi sekarang tanpa kebutuhan |
| 16 | 2026-12-01 | File komponen di `apps/app` memakai **PascalCase.tsx** (CLAUDE.md §7); `packages/ui` tetap kebab-case | Mengikuti aturan proyek; `packages/ui` mengikuti konvensi shadcn agar CLI shadcn tetap bisa menambah komponen | Kebab-case di semua tempat |
| 17 | 2026-12-01 | Rute dimuat malas lewat `lazy` milik React Router (modul mengekspor `Component`), bukan `React.lazy` | Code splitting bawaan router, tanpa boilerplate Suspense | `React.lazy` + `<Suspense>` di setiap rute |
| 18 | 2026-12-01 | Placeholder fitur menampilkan tombol nonaktif + badge **"Hadir di Fase N"** yang terlihat, bukan tooltip | Tooltip tidak muncul di layar sentuh dan pada tombol nonaktif | Tooltip "Hadir di Fase N" |
| 19 | 2026-12-01 | `pnpm lint` = ESLint **+ Prettier --check** | Format kode ikut dijaga di CI, bukan hanya di editor | Prettier hanya lokal |
| 20 | 2026-12-01 | Warna `primary` tema terang memakai **orange-700 `#C2410C`** dengan teks putih; tema gelap tetap Breaker Orange `#F97316` dengan teks gelap. `#F97316` tetap dipakai untuk ring fokus, favicon, dan aksen | Teks putih di atas `#F97316` hanya 2,8:1, gagal WCAG AA (09 §9 mewajibkan AA). Dijaga oleh tes `contrast.test.ts` | Tombol oranye terang dengan teks putih (tidak terbaca bagi sebagian pengguna) |
| 21 | 2026-12-01 | Pesan "tidak didukung" dan badge nav ditentukan **per kemampuan** (`platformsWith`), bukan per platform | Wake Up hanya ada di Android; pesan "Android atau Windows" membuat pengguna memasang aplikasi yang salah | Satu pesan umum "butuh aplikasi" |
| 22 | 2026-12-01 | Lazy Breaker memakai **project Supabase baru** (bukan project Insbook) | Pemilik membuat project baru dan mengisi `.env.local`; skema baru tidak bentrok dengan tabel Insbook | Menumpang project Insbook |
| 23 | 2026-12-01 | Rute auth baru: `/auth/sign-in`, `/auth/sign-up`, `/auth/forgot`, `/auth/reset`; onboarding: `/onboarding` (selamat datang) + `/onboarding/{timezone,schedule,target,done}` | 09 §3 belum mendefinisikan rute auth; langkah onboarding perlu alamat sendiri supaya bisa dilanjutkan setelah aplikasi ditutup | Satu halaman wizard tanpa rute |
| 24 | 2026-12-01 | Sync engine hanya mengenal antarmuka `RemoteGateway`; diuji dengan `FakeGateway` di memori, Supabase lewat `SupabaseGateway` | Logika konflik bisa diuji cepat tanpa Docker (mirip Repository pattern Laravel) | Tes yang selalu butuh Supabase berjalan |
| 25 | 2026-12-01 | Cursor pull = pasangan `(updated_at, pk)`; pull **melewati** baris yang masih punya antrean outbox; push tabel induk lebih dulu | Baris ber-`updated_at` kembar tidak terlewat; edit offline tidak tertimpa server sebelum terkirim; FK komposit tidak menolak anak | Cursor `updated_at` saja |
| 26 | 2026-12-01 | `profiles` & `coach_reports` di-push sebagai **UPDATE** (bukan upsert) | Keduanya tidak punya policy INSERT (dibuat trigger pendaftaran / Edge Function) | Menambah policy INSERT |
| 27 | 2026-12-01 | Penyelesaian onboarding memakai kolom `profiles.onboarding_completed` yang sudah ada; draf jam tidur/bangun di `user_settings.ui.onboardingDraft` | Kolom sudah tersedia di skema; event `sleep` sungguhan baru dibuat di Fase 3 | Field baru `ui.onboardingCompletedAt` |
| 28 | 2026-12-01 | Id perangkat disimpan di SecureStorage (bukan Dexie) | Data Dexie dihapus saat keluar; tanpa ini setiap login membuat baris `devices` baru | Id perangkat di Dexie `kv` |
| 29 | 2026-12-01 | Keluar = coba sync terakhir → keluar Supabase (scope lokal) → hapus Dexie → batalkan notifikasi → hentikan Guard; konfirmasi bernama jika masih ada perubahan belum terkirim | Perangkat bisa dipakai bersama; perubahan yang belum terkirim tidak hilang diam-diam | Keluar tanpa menghapus data lokal |
| 30 | 2026-12-01 | Aplikasi **menolak** service_role / secret key di `VITE_SUPABASE_ANON_KEY` | Kunci rahasia di frontend = siapa pun bisa melewati semua RLS | Hanya mengandalkan dokumentasi |
| 31 | 2026-12-01 | Tes pgTAP berbagi helper lewat `000_setup.test.sql` yang COMMIT schema `tests` (hanya di DB lokal/CI) | Menghindari 60 baris fixture yang diulang di 13 file | Fixture di setiap file |
| 32 | 2026-12-01 | Batas heap ESLint dinaikkan ke 6 GB di skrip `lint` | Lint bertipe atas inferensi Zod 4 untuk 24 skema kehabisan memori di batas bawaan Node | Mematikan lint bertipe untuk packages/core |
| 33 | 2026-12-01 | **Mengganti #28:** id baris `devices` = UUID v5 dari (id instalasi, id pengguna). Id instalasi tetap di SecureStorage | Review akhir: id per instalasi membuat akun kedua di perangkat bersama ditolak RLS dan FK komposit `(device_id, user_id)` | Id per instalasi saja (#28) |
| 34 | 2026-12-01 | `updated_at` diisi **server** juga saat INSERT (migration 000014) | Tanpa ini baris yang dibuat offline menyimpan jam perangkat dan tidak pernah ditarik perangkat lain (cursor sudah lewat) | Mengandalkan jam perangkat |
| 35 | 2026-12-01 | Pull mulai 30 detik sebelum cursor (jendela tumpang-tindih), dengan id UUID nol | Transaksi yang commit terlambat bisa muncul dengan updated_at di belakang cursor; id kosong ditolak kolom uuid | Cursor tanpa tumpang-tindih |
| 36 | 2026-12-01 | Tabel ber-kunci alami (reading_progress, event_exceptions, whiteboard_files, guard_apps, app_usage_daily, checkins, quota_ledger harian/ber-ref) mendapat id UUID v5 dari kuncinya, dihitung di repository | Dua perangkat offline membuat baris yang sama → id sama → upsert menggabungkan, bukan ditolak 23505 | Upsert `onConflict` kunci alami (butuh tahu id server) |
| 37 | 2026-12-06 | **Ruang Tim masuk v1** (Fase 5B, fondasi ruang di Fase 4). Menggambar live di satu kanvas tetap **v2**. Membatalkan sebagian Non-Goal "Kolaborasi realtime di Workspace (v2)" | Client sudah setuju fitur tim; Board + Excalidraw sudah direncanakan, tinggal ditambah ruang bersama; menggambar live butuh CRDT yang bertabrakan dengan offline-first | Semua fitur tim di v2; menggambar live di v1 |
| 38 | 2026-12-06 | Board, kolom, kartu, whiteboard, dan sesi aktivitas berada di dalam **ruang** (`space_id`); setiap pengguna punya **Ruang Pribadi** otomatis; FK komposit isi ruang berganti ke `(…, space_id)`; RLS berbasis keanggotaan (`space_role()`) | Satu jalur kode untuk pribadi dan tim; dipasang sebelum Fase 4 dibangun dan sebelum ada data board di cloud, jadi murah | Tabel terpisah untuk tim (duplikasi); `space_id` nullable (FK komposit tidak diperiksa saat NULL) |
| 39 | 2026-12-06 | Whiteboard tim v1 memakai **kunci sunting** (satu penyunting, lainnya membaca); menyunting whiteboard tim butuh online | Mencegah konflik tanpa CRDT; salinan konflik tetap jadi pengaman | Banyak penyunting dengan salinan konflik saja (membingungkan); CRDT di v1 |
| 40 | 2026-12-06 | **Tracking Tim** memakai `activity_sessions` yang sama (+ `space_id`, `idle_seconds`, `idle_kept_seconds`), status langsung lewat **Realtime Presence**; Realtime dimajukan dari Fase 10 ke 5C khusus ruang tim | Tidak ada timer kedua; menit kerja tim tetap jadi menit produktif pribadi; Presence tidak perlu disimpan | Tabel tracking terpisah; status disimpan sebagai baris yang diperbarui tiap detik |
| 41 | 2026-12-06 | Default tracking: idle **5 menit** (diatur Owner), laporan semua anggota hanya **Owner/Admin**, timer tim **wajib kartu**, persetujuan anggota saat bergabung, tanpa screenshot/keylogger/lokasi; idle Android dari layar mati/terkunci (bukan AccessibilityService) | Transparan dan sesuai UU PDP; Android tidak mengizinkan membaca sentuhan di aplikasi lain; kebijakan Google Play (#4) | Laporan terlihat semua anggota; pelacakan latar tanpa timer; screenshot berkala |
| 42 | 2026-12-06 | **Keuangan pribadi masuk v1** sebagai Fase 5D, modul berdiri sendiri; navigasi bawah menjadi Hari Ini · Jadwal · Produktif · **Keuangan** · Lainnya (Buku pindah ke Lainnya) | Disetujui pemilik lewat demo; tidak butuh kode native; bisa digeser ke v1.1 tanpa mengubah fase lain bila client belum setuju | Keuangan di v1.1; Keuangan di menu Lainnya |
| 43 | 2026-12-06 | Uang disimpan sebagai **bigint rupiah**, persen sebagai **basis poin**; alokasi = `fixed` dulu lalu `percent` dari sisa, pembulatan **sisa terbesar**; hasil alokasi disimpan di `finance_incomes.allocation`; tanpa koneksi bank di v1 | Tidak ada selisih pembulatan, total selalu sama dengan pemasukan; mengubah aturan tidak mengubah sejarah; koneksi bank berisiko keamanan | Desimal/float; menghitung ulang alokasi lama dari aturan terbaru |
| 11 | 2026-12-01 | **Usulan, menunggu persetujuan:** katalog Insbook dipindah ke tabel baru `book_catalog`, bukan ke `books` pribadi; reader PDF di-port (`react-pdf`), auth/perpustakaan/lapisan data ditulis ulang | Hasil audit Fase 0A (Condition.md §8.7); sesuai 02-database §8 | Memaksakan katalog ke `books`; menulis ulang reader dari nol |

## 5. Pelajaran yang Didapat
- _(Diisi sepanjang pengembangan.)_
