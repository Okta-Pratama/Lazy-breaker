# 🧠 Lazy Breaker — Blueprint Utama

> **Pemilik:** Okta Pratama · **Versi blueprint:** 1.1 · **Tanggal:** 2026-12-01 (1.1: 2026-12-06, tambahan Ruang Tim, Tracking Tim, Keuangan)
> **Status:** Rancangan disetujui untuk mulai dibangun (belum ada kode)
>
> Dokumen ini adalah **sumber kebenaran (source of truth)** untuk membangun Lazy Breaker.
> Detail teknis per bagian ada di `docs/blueprint/`. Aturan kerja untuk Claude Code ada di `CLAUDE.md`.
> Prompt siap-tempel per fase ada di `PROMPTS.md`.

---

## Daftar Isi

1. [Ringkasan](#1-ringkasan)
2. [Visi, Tujuan, Non-Goal, Anti-Goal](#2-visi-tujuan-non-goal-anti-goal)
3. [Pengguna & Skenario Harian](#3-pengguna--skenario-harian)
4. [Matriks Platform](#4-matriks-platform)
5. [Keputusan Teknologi (dan alternatif yang ditolak)](#5-keputusan-teknologi)
6. [Arsitektur Singkat](#6-arsitektur-singkat)
7. [Modul & Fitur](#7-modul--fitur)
8. [Sinergi Antar Fitur — inti "Lazy Breaker"](#8-sinergi-antar-fitur)
9. [Data, Database & Sinkronisasi](#9-data-database--sinkronisasi)
10. [Keamanan & Privasi](#10-keamanan--privasi)
11. [Roadmap Fase & Definition of Done](#11-roadmap-fase--definition-of-done)
12. [Risiko & Mitigasi](#12-risiko--mitigasi)
13. [Aturan Pengembangan & Dokumentasi](#13-aturan-pengembangan--dokumentasi)
14. [Glosarium](#14-glosarium)
15. [Yang Perlu Disiapkan Pemilik Project](#15-yang-perlu-disiapkan-pemilik-project)
16. [Cara Memakai Paket Blueprint Ini dengan Claude Code](#16-cara-memakai-paket-blueprint-ini-dengan-claude-code)

---

## 1. Ringkasan

**Lazy Breaker** adalah aplikasi "pemecah rasa malas" yang menggabungkan **jadwal, pembatas aplikasi, pelacak produktivitas, workspace corat-coret, pembaca buku, alarm anti-malas, dan keuangan pribadi** dalam satu ekosistem. Board dan whiteboard juga bisa dipakai **bersama tim**, lengkap dengan pencatatan waktu kerja tiap anggota. Aplikasi berjalan di **Android** (dibuka dan di-build lewat Android Studio), **Windows** (file installer `.exe`), dan **Web** (fitur lebih sedikit).

Lazy Breaker adalah **kelanjutan dari Insbook** (`insbook.vercel.app`). Insbook menjadi sub-project/modul **Buku** di dalam Lazy Breaker.

Pembedanya dengan aplikasi to-do atau pemblokir aplikasi biasa: **semua fitur saling terhubung.** Jam produktif menghasilkan "Waktu Santai" untuk game dan sosmed. Jadwal kuliah, kerja, sholat, dan tidur otomatis mengunci aplikasi pengganggu. Membaca buku otomatis tercatat sebagai aktivitas produktif. Alarm bangun hanya bisa dimatikan dengan bergerak.

---

## 2. Visi, Tujuan, Non-Goal, Anti-Goal

### Visi
> "Bikin malas jadi lebih repot daripada produktif."

### Tujuan (Goals)
1. **Manajemen waktu yang efisien.** Pengguna tahu apa yang harus dilakukan sekarang, apa berikutnya, dan apakah ada jadwal bentrok.
2. **Kontrol diri yang adil dan adaptif.** Waktu untuk game dan sosmed bertambah kalau produktif, berkurang (bahkan nol) kalau terlalu malas. Setiap perubahan bisa dijelaskan.
3. **Satu tempat untuk semua aktivitas produktif.** Membaca, ngoding, belajar, bekerja, olahraga, dan lainnya tercatat dan terukur.
4. **Ruang berpikir.** Workspace bebas untuk mencatat, menggambar diagram, membuat tabel, dan berdiskusi.
5. **Bangun pagi yang benar-benar bangun.** Alarm keras yang hanya mati setelah tantangan fisik.
6. **Offline-first.** Alarm, pengingat, dan pembatas aplikasi tetap bekerja tanpa internet.
7. **Kerja tim yang tercatat jujur.** Board dan whiteboard bisa dibagikan ke tim. Siapa mengerjakan apa, berapa lama, dan sedang apa terlihat, dengan deteksi idle dan persetujuan anggota (Fase 5B–5C).
8. **Uang tidak bocor diam-diam.** Gaji langsung dibagi otomatis ke pos sesuai aturan, sisa jatah selalu terlihat, dan mencatat uang keluar cukup nominal, pos, Simpan (Fase 5D).

### Non-Goal (tidak dikerjakan di v1)
- iOS, macOS, dan Linux. Arsitekturnya memungkinkan nanti, tetapi tidak dikerjakan sekarang.
- Memblokir **situs web** di dalam browser (YouTube/TikTok versi web). Rencana v2 lewat ekstensi browser.
- Kontrol orang tua (mengatur perangkat orang lain). Lazy Breaker adalah alat **disiplin diri**.
- Fitur sosial seperti leaderboard dan teman.
- Menggambar bersama secara live di satu whiteboard dengan kursor anggota (v2). *Ruang tim, undangan, assignee, komentar, dan tracking tim **masuk v1** sejak blueprint 1.1 (Fase 5B–5C, lihat 11).*
- Koneksi ke rekening bank/e-wallet, investasi, dan keuangan bersama pasangan (lihat 12 §10). Catatan uang tim per project ada sejak About #251 (11 §4).
- Distribusi buku berhak cipta. Modul Buku hanya untuk file milik pengguna, domain publik, atau katalog Insbook yang memang sudah ada.

### Anti-Goal (dianggap GAGAL walaupun secara teknis berfungsi)
- ❌ Guard begitu kaku atau penuh bug sehingga pengguna **meng-uninstall** aplikasinya. Harus ada jalan darurat yang "mahal" tetapi tersedia.
- ❌ Guard memblokir aplikasi penting: telepon, SMS, maps, perbankan, atau Lazy Breaker sendiri.
- ❌ Alarm **tidak bisa dimatikan** saat kamera rusak, ruangan gelap, atau izin ditolak. Fallback wajib ada.
- ❌ Data pengguna (catatan, whiteboard, progres baca) **hilang** karena sinkronisasi.
- ❌ Boros baterai secara nyata. Target konsumsi Guard di bawah ±3% per hari.
- ❌ Bahasa yang mempermalukan, atau AI yang menghukum tanpa penjelasan.
- ❌ Frame kamera atau detail pemakaian aplikasi dikirim ke server/AI tanpa persetujuan.
- ❌ Data pribadi (jadwal, Guard, Wake Up, Keuangan, Ruang Pribadi) **terlihat oleh anggota tim**, atau tracking tim berjalan tanpa timer dinyalakan dan tanpa persetujuan anggota.

### Kriteria Sukses (30 hari setelah rilis pribadi)
- Pemilik memakai aplikasinya setiap hari selama 30 hari tanpa mematikan Guard.
- Rasio "bangun tepat waktu" ≥ 80%.
- Jam produktif mingguan naik dibanding minggu pertama.
- Tidak ada kasus data hilang dan tidak ada alarm yang gagal berbunyi.

---

## 3. Pengguna & Skenario Harian

**Persona utama:** mahasiswa yang juga bekerja, Muslim, suka main game dan scroll sosmed, ingin hidup lebih teratur. Contoh nyatanya pemilik project sendiri.

**Contoh satu hari dengan Lazy Breaker:**

| Waktu | Yang terjadi |
|---|---|
| 04:20 | **Wake Up** berbunyi keras (terhubung ke waktu Subuh − 10 menit). Pengguna harus menunjukkan wajah dengan mata terbuka lalu berkedip, kemudian menjawab 3 soal matematika. Alarm mati, lalu tampil layar pagi: jadwal hari ini dan pengingat Subuh. |
| 06:55 | **Rangkaian Rutinitas** berjalan: Mandi 06:55 (15 menit) → Sarapan 07:10 (20 menit) → Berangkat 07:30 (30 menit), dihitung mundur dari Kuliah 08:00. |
| 08:00–12:00 | Kuliah. Event ini memakai `guard_mode = focus`, jadi game dan sosmed terkunci otomatis. |
| 12:05 | Notifikasi Dzuhur. Sistem tahu ada celah 15 menit sebelum kuliah berikutnya. |
| 19:00 | Ngoding 1 jam 30 menit (timer dari kartu Board) dan mendapat +30 menit **Waktu Santai**. |
| 20:00 | Pengecekan **Lazy Lock** (di layar: Kunci malam): progres hari ini 85%, aman. |
| 21:00 | Main game 45 menit dari jatah 90 menit. Peringatan muncul 5 menit dan 1 menit sebelum habis. |
| 22:30 | Mode tidur aktif. Aplikasi hiburan terkunci, membaca buku di modul **Buku** tetap boleh (tercatat sebagai Membaca). |
| Minggu malam | **AI Coach** mengirim laporan mingguan dan menyarankan kuota minggu depan naik 10% karena target tercapai. |

---

## 4. Matriks Platform

| Fitur | Android (Capacitor) | Windows `.exe` (Tauri) | Web (fitur minim) |
|---|---|---|---|
| Jadwal: CRUD, pengulangan, deteksi bentrok, sholat, tidur | ✅ | ✅ | ✅ |
| Pengingat jadwal | ✅ Notifikasi terjadwal, jalan offline, bertahan setelah reboot | ✅ Selama aplikasi jalan di tray (autostart) | ⚠️ Hanya saat tab terbuka |
| Lazy Guard (pembatas aplikasi) | ✅ UsageStats + layar blokir | ✅ Pemantau proses `.exe` | ❌ Hanya lihat kuota & statistik |
| Produktivitas (Board + Timer + Statistik) | ✅ | ✅ + deteksi idle | ✅ |
| Workspace (Excalidraw) | ✅ (layar kecil) | ✅ | ✅ |
| Buku (Insbook) | ✅ + offline | ✅ + offline | ✅ |
| Wake Up (alarm + tantangan kamera) | ✅ | ❌ | ❌ |
| AI Coach | ✅ | ✅ | ✅ |
| Ruang Tim (undangan, peran, assignee, komentar) | ✅ | ✅ | ✅ |
| Tracking Tim (status langsung, laporan) | ✅ + idle dari layar mati/terkunci | ✅ + idle keyboard/mouse (akurat) | ✅ + idle aktivitas tab |
| Keuangan pribadi | ✅ | ✅ | ✅ |

Di web, fitur yang tidak tersedia tetap tampil di menu dengan label *"Tersedia di aplikasi Android/Windows"* beserta tautan unduhan, bukan disembunyikan.

---

## 5. Keputusan Teknologi

### Pilihan: **React + TypeScript (satu kode UI) → Capacitor (Android) + Tauri 2 (Windows) + Web (Vercel) + Supabase**

Alasan pemilihan:
1. **Pemilik adalah web developer.** HTML/CSS/JS, Tailwind, Node.js, Supabase/PostgreSQL sudah dikuasai, dan React + TypeScript sedang dipelajari. Hampir seluruh aplikasi ditulis dengan keahlian itu.
2. **Excalidraw adalah komponen React** (`@excalidraw/excalidraw`), jadi fitur Workspace bisa dipasang langsung. Di Flutter atau React Native, Excalidraw harus dibungkus WebView.
3. **Insbook berbasis web**, sehingga kodenya bisa dipindahkan (port), tidak perlu ditulis ulang dari nol. Ini akan dipastikan di audit Fase 0.
4. **Capacitor** menghasilkan proyek Android asli yang dibuka di **Android Studio**. Fitur yang butuh akses sistem (Guard, Alarm, Kamera + ML) ditulis sebagai **plugin Kotlin** kecil.
5. **Tauri 2** menghasilkan installer `.exe` (NSIS) yang kecil dan ringan RAM. Ini penting karena Lazy Breaker berjalan sepanjang hari di system tray. Bagian native (pemantau proses, penjadwal notifikasi) ditulis dalam Rust, cukup beberapa ratus baris.
6. **Supabase** (PostgreSQL + Auth + Storage + Realtime + Edge Functions) sudah dikenal pemilik dan sesuai permintaan.

### Alternatif yang dipertimbangkan dan ditolak

| Alternatif | Kelebihan | Kenapa ditolak |
|---|---|---|
| **Flutter** | Satu kode untuk Android/Windows/Web, performa bagus | Harus belajar Dart dari nol, Excalidraw tidak ada (perlu WebView), kode Insbook tidak bisa dipakai ulang |
| **React Native/Expo + Electron** | Tetap JavaScript | Dua lapisan UI berbeda (RN bukan DOM, jadi Excalidraw dan reader butuh WebView), Electron berat untuk aplikasi tray yang jalan seharian |
| **Capacitor + Electron** | Semua JS, tanpa Rust | Installer besar dan RAM idle tinggi. Tetap jadi **cadangan**: berkat lapisan `packages/platform`, mengganti Tauri ke Electron tidak mengubah kode fitur |
| **Native penuh (Kotlin + C#/WinUI + Web)** | Performa dan kontrol maksimal | Tiga basis kode untuk satu developer, tidak realistis |

### Ringkasan stack

| Lapisan | Teknologi |
|---|---|
| Bahasa | TypeScript (strict), Kotlin (plugin Android), Rust (Tauri) |
| UI | React, Vite, React Router (mode SPA), Tailwind CSS, shadcn/ui (Radix), lucide-react |
| State & data | TanStack Query, Zustand, React Hook Form + Zod |
| Offline & sync | Dexie (IndexedDB) + sync engine buatan sendiri (outbox + pull by `updated_at`) |
| Backend | Supabase: PostgreSQL, Auth, Storage, Realtime, Edge Functions (Deno) |
| Waktu & jadwal | date-fns + @date-fns/tz, `rrule` (RFC 5545), `adhan` (waktu sholat) |
| Fitur khusus | `@excalidraw/excalidraw`, `@dnd-kit` (Board), grafik digambar sendiri dengan HTML/CSS _(Recharts tidak dipakai lagi, About #233)_, reader EPUB/PDF (diputuskan setelah audit Insbook) |
| Android native | Capacitor plugins, UsageStatsManager, AlarmManager, CameraX, ML Kit Face Detection _(Pose & MediaPipe dihapus 2026-12-21, About #132)_ |
| Windows native | Tauri 2 + plugins (notification, autostart, single-instance, updater), crate `windows` & `sysinfo` |
| AI | Edge Function → Claude API (model diatur lewat env `AI_MODEL`) |
| Testing | Vitest, React Testing Library, Playwright, pgTAP (`supabase test db`), JUnit/Robolectric, `cargo test` |
| Tooling | pnpm workspaces, ESLint + Prettier, GitHub Actions, Conventional Commits |

> Versi paket **tidak dikunci di blueprint**. Claude Code memakai versi stabil terbaru saat instalasi, lalu mencatatnya di `AllInThis/Tech.md`.

Detail lengkap ada di **[docs/blueprint/01-arsitektur.md](docs/blueprint/01-arsitektur.md)**.

---

## 6. Arsitektur Singkat

```mermaid
flowchart TB
  subgraph APP["apps/app — React + TypeScript (satu kode UI)"]
    UI["Fitur: Hari Ini · Jadwal · Produktif · Workspace · Ruang Tim · Keuangan · Buku · Guard · Wake Up · Coach"]
    CORE["packages/core<br/>logika murni: pengulangan, bentrok, sholat, kuota, skor"]
    DATA["packages/db<br/>Dexie offline + Sync Engine + Supabase client"]
    PORTS["packages/platform<br/>port: notifikasi · guard · alarm · penyimpanan"]
    UI --> CORE
    UI --> DATA
    UI --> PORTS
  end
  PORTS -->|"Capacitor bridge"| AND["Android (Kotlin)<br/>GuardService · WakeAlarm · ML Kit"]
  PORTS -->|"Tauri invoke"| WIN["Windows (Rust)<br/>pemantau proses · penjadwal notifikasi · idle"]
  PORTS -->|"Web API"| WEB["Browser<br/>Notification API saat tab terbuka"]
  DATA <-->|"HTTPS + Realtime"| SB[("Supabase<br/>Postgres + RLS · Auth · Storage")]
  SB --> FN["Edge Function coach-weekly → Claude API"]
```

**Prinsip arsitektur:**
1. **Satu frontend** (`apps/app`) di-build tiga kali: web, dibungkus Capacitor untuk Android, dan dibungkus Tauri untuk Windows.
2. **Logika bisnis murni** (pengulangan jadwal, deteksi bentrok, perhitungan kuota, skor) ada di `packages/core`, tanpa UI dan tanpa I/O, sehingga mudah dites dan bisa dipakai ulang di Edge Function.
3. **Fitur tidak pernah memanggil Capacitor/Tauri langsung.** Semua lewat *port* di `packages/platform`, yang punya adapter `web`, `android`, dan `desktop`.
4. **Offline-first.** UI membaca dari Dexie lokal, perubahan masuk ke outbox, lalu disinkronkan ke Supabase.
5. **Native layer hanya untuk yang wajib native:** layanan latar belakang, alarm, kamera + ML, pemantauan aplikasi. Konfigurasi dikirim dari JS ke native, sedangkan log dari native ditarik oleh JS.

---

## 7. Modul & Fitur

| # | Modul (kode) | Nama di UI | Ringkasan | Spesifikasi |
|---|---|---|---|---|
| 1 | `schedule` | **Jadwal** | Jadwal rutin (kuliah/kerja), event berkala ("tiap 3 minggu"), rangkaian rutinitas (mandi → sarapan → berangkat), event sekali, sholat otomatis, tidur; deteksi bentrok; pengingat | [03-fitur-jadwal.md](docs/blueprint/03-fitur-jadwal.md) |
| 2 | `guard` | **Lazy Guard** | Batasi game/sosmed dengan kuota "Waktu Santai" yang adaptif; kunci saat jadwal penting; Lazy Lock; AI Coach | [04-fitur-lazy-guard.md](docs/blueprint/04-fitur-lazy-guard.md) |
| 3 | `productivity` | **Produktif** | Board ala Trello + timer aktivitas + catatan manual + target + statistik & skor | [05-fitur-produktivitas.md](docs/blueprint/05-fitur-produktivitas.md) |
| 4 | `workspace` | **Workspace** | Kanvas Excalidraw: teks, kotak, panah, **tabel** (tool tambahan), template, ekspor | [06-fitur-workspace.md](docs/blueprint/06-fitur-workspace.md) |
| 5 | `books` | **Buku** (Insbook) | Perpustakaan, reader EPUB/PDF, progres, highlight, sesi baca otomatis tercatat | [07-fitur-buku-insbook.md](docs/blueprint/07-fitur-buku-insbook.md) |
| 6 | `wakeup` | **Wake Up** | Alarm keras yang dimatikan lewat tantangan: wajah (+ kedip/menoleh) dan matematika; fallback wajib | [08-fitur-wake-up.md](docs/blueprint/08-fitur-wake-up.md) |
| 7 | `spaces`, `teamtrack` | **Ruang Tim** + **Tracking** | Ruang pribadi & tim, undangan, peran, assignee, komentar, riwayat aktivitas, kunci sunting whiteboard; timer per kartu, status langsung, idle, laporan jam + CSV | [11-fitur-tim.md](docs/blueprint/11-fitur-tim.md) |
| 8 | `finance` | **Keuangan** | Gaji dibagi otomatis ke pos (nominal tetap/persen), sisa jatah per pos & per hari, catat pengeluaran cepat, akhir periode, target tabungan, laporan | [12-fitur-keuangan.md](docs/blueprint/12-fitur-keuangan.md) |
| — | `today` | **Hari Ini** | Beranda: jadwal berikutnya, sholat berikutnya, sisa Waktu Santai, timer aktif, progres target | [09-ui-ux.md](docs/blueprint/09-ui-ux.md) |
| — | `auth`, `settings`, `sync` | — | Login, onboarding, pengaturan, sinkronisasi | [01-arsitektur.md](docs/blueprint/01-arsitektur.md) |

---

## 8. Sinergi Antar Fitur

Bagian ini yang membuat Lazy Breaker lebih dari sekadar kumpulan fitur. **Setiap koneksi di bawah ini wajib diimplementasikan.**

```mermaid
flowchart LR
  J[Jadwal] -- "event focus/strict & jam tidur → kunci aplikasi" --> G[Lazy Guard]
  J -- "jam bangun dari tidur / rutinitas / Subuh" --> W[Wake Up]
  P[Produktif] -- "menit produktif → +Waktu Santai<br/>sesi 25 menit membuka Lazy Lock" --> G
  G -- "buka game saat timer jalan → sesi dijeda" --> P
  B[Buku] -- "sesi baca → aktivitas Membaca" --> P
  WS[Workspace] -- "waktu menyunting → Belajar (opsional)<br/>kartu ↔ whiteboard" --> P
  W -- "bangun tepat waktu → bonus" --> G
  J -- "check-in sholat/kuliah/tidur" --> S[Skor Harian]
  P --> S
  G --> S
  S --> C[AI Coach mingguan]
  C -- "saran kuota (dalam batas aman)" --> G
```

| Dari → Ke | Aturan |
|---|---|
| Jadwal → Guard | Event dengan `guard_mode = focus` mengunci aplikasi terbatas (masih ada darurat). `strict` mengunci total. Default: kuliah, kerja, dan sholat memakai `focus`, tidur memakai `strict` (bisa diubah). |
| Jadwal → Wake Up | Alarm bisa mengikuti: jam bangun dari event tidur, langkah pertama Rangkaian Rutinitas, atau waktu Subuh ± offset. |
| Produktif → Guard | Setiap blok produktif (default 30 menit, dikali bobot aktivitas) menambah Waktu Santai (default +10 menit, maks +60 per hari). |
| Guard → Produktif | Membuka aplikasi terbatas saat timer produktif berjalan otomatis **menjeda sesi** dan memberi peringatan. Ini mencegah curang. |
| Lazy Lock | Jika pada jam cek (default 20:00) progres produktif < 30% target, aplikasi terbatas terkunci sampai pengguna menyelesaikan satu sesi fokus 25 menit. |
| Buku → Produktif | Membaca di reader otomatis membuat sesi "Membaca". Sesi dijeda jika 3 menit tidak ada pergantian halaman. |
| Workspace → Produktif | Opsional: waktu aktif menyunting whiteboard dicatat sebagai "Belajar". Kartu Board bisa ditautkan ke whiteboard atau buku. |
| Wake Up → Guard/Skor | Alarm dimatikan dalam 5 menit tanpa snooze memberi bonus. Timeout atau fallback tidak memberi bonus. |
| Tidur → Guard | Memakai aplikasi terbatas di jam tidur memberi penalti ×2 menit untuk besok, dan layar blokir mode tidur muncul. |
| Tracking Tim → Produktif | Timer di ruang tim adalah sesi aktivitas biasa milik anggota itu, jadi menitnya tetap menambah Waktu Santai dan skor pribadinya. Tim tidak pernah melihat sesi Ruang Pribadi. |
| Keuangan → Hari Ini/Jadwal | Kartu sisa jatah harian di Hari Ini; pengingat gajian, tagihan, dan catat pengeluaran malam lewat perencana notifikasi. |
| Semua → AI Coach | Ringkasan mingguan dan saran. AI **tidak pernah** mengubah kuota langsung: saran harus disetujui pengguna dan dibatasi ±20%. |

---

## 9. Data, Database & Sinkronisasi

- **Database:** PostgreSQL di **Supabase**, dengan **Row Level Security di setiap tabel** (`user_id = auth.uid()`). Sejak blueprint 1.1, tabel isi ruang (board, kolom, kartu, whiteboard, sesi aktivitas) memakai RLS **berbasis keanggotaan ruang** (`space_id` + peran), lihat 11 §7.
- **24 tabel** dalam 7 kelompok: Inti, Jadwal, Produktivitas, Buku, Workspace, Guard, Wake Up, Coach. Ditambah 2 view ringkasan.
- **Tambahan blueprint 1.1 (draf):** 5 tabel Ruang Tim (`spaces`, `space_members`, `space_invites`, `card_comments`, `space_activity`) dan 5 tabel Keuangan (`finance_*`). Ditambahkan lewat migration baru di Fase 4, 5B, dan 5D (02 §9).
- **Storage buckets (privat):** `book-files`, `book-covers`, `whiteboard-files`, `avatars`. Path selalu diawali `{user_id}/`.
- **Sinkronisasi:** client membuat UUID sendiri (v7). Setiap tabel punya `updated_at` (diisi trigger server) dan `deleted_at` (soft delete). Push lewat outbox, pull per tabel berdasarkan `updated_at > cursor`. Konflik diselesaikan dengan *last-write-wins*, **kecuali whiteboard** yang memakai versi optimistik dan membuat "salinan konflik" agar tidak ada coretan yang hilang.
- **Baris yang dibuat mesin** (mis. kuota dasar harian) memakai **UUID v5 deterministik** sehingga dua perangkat tidak membuat duplikat.
- **Waktu:** jadwal disimpan sebagai *jam dinding lokal + zona waktu* (default `Asia/Jakarta`). Kejadian nyata (sesi, log) disimpan sebagai `timestamptz`. "Hari lokal" dimulai pada `day_start_time` (default 04:00) agar begadang jam 01:00 tetap terhitung hari sebelumnya.

Skema SQL lengkap, ERD, RLS, trigger, dan bucket ada di **[docs/blueprint/02-database.md](docs/blueprint/02-database.md)**.

---

## 10. Keamanan & Privasi

1. **RLS wajib** di semua tabel dan diuji dengan pgTAP: pengguna A tidak bisa membaca atau mengubah data pengguna B.
2. **Tidak ada rahasia di repo.** Hanya `SUPABASE_URL` dan *anon/publishable key* yang boleh ada di frontend. *Service role key* dan `ANTHROPIC_API_KEY` hanya ada di Edge Function (Supabase secrets).
3. **Kamera (Wake Up) diproses 100% di perangkat.** Frame tidak disimpan dan tidak diunggah. Yang dicatat hanya hasil tantangan (lulus/gagal, durasi).
4. **Data pemakaian aplikasi** hanya berupa agregat harian per aplikasi. AI Coach bersifat **opt-in** dan hanya menerima **agregat per kategori**, tanpa daftar nama aplikasi kecuali pengguna mengizinkan.
5. **Izin Android dijelaskan dulu** dengan layar penjelasan sebelum dialog sistem, sesuai kebijakan Google Play.
6. **Keystore Android, kunci updater Tauri, dan sertifikat code signing** tidak pernah masuk repo.
7. **Ruang tim hanya melihat isi ruang itu.** Tracking anggota butuh persetujuan saat bergabung, hanya berjalan saat timer dinyalakan, tanpa screenshot/keylogger/lokasi (11 §6, UU PDP). Token undangan hanya disimpan sebagai hash.
8. **Keuangan sepenuhnya pribadi** dan tidak dikirim ke AI Coach kecuali opt-in terpisah (12 §7).

---

## 11. Roadmap Fase & Definition of Done

Setiap fase diakhiri dengan aplikasi yang **bisa dijalankan**, tes hijau, dokumentasi `AllInThis/` diperbarui, dan commit. **Jangan memulai fase berikutnya sebelum pemilik menyetujui.**

| Fase | Nama | Hasil utama | Definition of Done (ringkas) |
|---|---|---|---|
| **0** (0A + 0B) | Audit & Fondasi | Audit Insbook, monorepo, tooling, kerangka app jalan di web + Android Studio + Tauri, CI dasar | `pnpm dev` jalan; `npx cap open android` membuka proyek; `tauri dev` membuka jendela; CI hijau; AllInThis terisi |
| **1** | Supabase, Auth, Sync | Semua migration + RLS + tes pgTAP, login/daftar, onboarding (zona waktu, lokasi sholat), Dexie + sync engine, pengaturan | Tes RLS lulus; data sinkron antara 2 browser; offline lalu online tanpa kehilangan data |
| **2** | Buku (port Insbook) | Perpustakaan, reader, progres, anotasi, sesi baca | Fitur Insbook lama setara atau lebih baik (paritas); progres sinkron antar perangkat |
| **3** | Jadwal | 5 jenis jadwal, sholat, tidur, rangkaian rutinitas, deteksi bentrok, tampilan Hari/Minggu/Agenda, pengingat di 3 platform | Unit test `core` ≥ 90% cakupan; pengingat Android tetap bunyi setelah reboot |
| **4** | Produktif | **Fondasi ruang** (`spaces`, Ruang Pribadi, `space_id`), Board + DnD, timer global, catatan manual, target, statistik, skor harian | Timer akurat walau aplikasi ditutup; statistik cocok dengan data mentah; RLS ruang lulus pgTAP |
| **5** | Workspace | Excalidraw, autosave + sync, file gambar, tool tabel, template, ekspor | Bisa dipakai offline; konflik membuat salinan, tidak menimpa |
| **5B** | Ruang Tim | Ruang tim, undangan email/tautan, peran, persetujuan, assignee, komentar, riwayat aktivitas, kunci sunting whiteboard | A mengundang B, B menerima dan memindah kartu, A melihatnya; pgTAP peran lulus |
| **5C** | Tracking Tim | Timer per kartu di ruang tim, Realtime Presence, idle web + dialog, laporan + CSV | Status langsung muncul < 3 detik; laporan cocok dengan sesi mentah; editor tidak bisa membaca sesi anggota lain |
| **5D** | Keuangan | Pos & aturan alokasi, pemasukan, pengeluaran cepat, akhir periode, target, laporan, navigasi bawah baru | Total alokasi selalu sama dengan pemasukan (tes); offline lalu online tanpa kehilangan data |
| **6** | Lazy Guard — Android | Plugin Kotlin, GuardService, layar blokir, mesin kuota, Lazy Lock, darurat, panduan OEM, idle tracking (layar mati/terkunci) | Checklist uji manual lulus di HP fisik; baterai Guard < 3% per hari |
| **7** | Lazy Guard — Windows | Modul Rust, tray, overlay blokir, autostart, idle detection | Game `.exe` terblokir saat kuota habis; jalan otomatis saat boot |
| **8** | Wake Up | Plugin alarm, ring service, 5 tantangan + fallback, log, layar pagi | Alarm bunyi di layar terkunci & mode Doze; semua fallback teruji |
| **9** | AI Coach | Edge Function mingguan, laporan, saran kuota dengan persetujuan | Output AI tervalidasi Zod dan dibatasi; opt-in berfungsi |
| **10** | Polish & Rilis | Audit UX, aksesibilitas, performa, rilis APK/AAB, installer `.exe`, deploy web, README lengkap + screenshot | Build rilis ketiga platform berhasil; README & AllInThis final |

Prompt untuk setiap fase ada di **[PROMPTS.md](PROMPTS.md)**.

---

## 12. Risiko & Mitigasi

| # | Risiko | Dampak | Mitigasi |
|---|---|---|---|
| 1 | HP merek tertentu (Xiaomi, Oppo, Vivo, Realme, Samsung) **mematikan layanan latar** | Guard & pengingat mati | Panduan per merek di onboarding (autostart, battery saver), *health check* + heartbeat, log `service_stopped` |
| 2 | **Kebijakan Google Play** (Accessibility, exact alarm, full-screen intent, foreground service `specialUse`, usage stats) | Ditolak Play Store | Build default memakai API yang paling sempit (UsageStats + overlay). Mode Accessibility hanya di *flavor* `sideload`. Semua izin didahului layar penjelasan. |
| 3 | Konflik sinkronisasi | Data hilang | Soft delete, LWW per baris, versi optimistik untuk whiteboard, tes sync |
| 4 | **Scope terlalu besar** (8 fitur besar sejak blueprint 1.1: tambah Ruang Tim, Tracking Tim, Keuangan) | Tidak pernah selesai / rilis mundur | Fase ketat, setiap fase bisa dirilis, Non-Goal dipegang teguh; menggambar live ditunda ke v2; Keuangan bisa digeser ke v1.1 tanpa mengubah fitur lain karena berdiri sendiri |
| 12 | Tracking tim dianggap memata-matai / melanggar UU PDP | Anggota menolak, risiko hukum | Persetujuan saat bergabung, tracking hanya saat timer jalan, anggota melihat datanya sendiri, tanpa screenshot/keylogger/lokasi (11 §6) |
| 13 | Idle di Android tidak akurat (Android tidak mengizinkan membaca sentuhan di aplikasi lain) | Laporan tim kurang presisi dari HP | Jujur di UI dan laporan (sumber idle per sesi), layar mati/terkunci + pertanyaan berkala; jangan memakai AccessibilityService |
| 5 | Guard bisa diakali (cabut izin, uninstall) | Disiplin bocor | Desain jujur: deteksi dan catat, beri penalti, tampilkan "kejujuran" di statistik. Ini alat disiplin diri, bukan penjara. |
| 6 | ML lambat di HP murah | Alarm sulit dimatikan | Model *lite*, resolusi analisis 480p, batas waktu per tantangan, fallback |
| 7 | Excalidraw berat dan butuh aset dari CDN | Lambat / tidak bisa offline | *Lazy-load* rute, aset dan font di-host sendiri (`EXCALIDRAW_ASSET_PATH`) |
| 8 | Akurasi waktu sholat | Pengingat meleset | Parameter Kemenag (verifikasi dengan jadwal resmi), koreksi ± menit per waktu sholat |
| 9 | Pemilik belum mahir Rust/Kotlin | Sulit merawat kode native | Kode native kecil dan terdokumentasi; logika bisnis tetap di TypeScript |
| 10 | Kode Insbook belum diketahui | Port lebih lama | Audit di Fase 0 sebelum memutuskan apa yang diport atau ditulis ulang |
| 11 | `.exe` tanpa tanda tangan memicu peringatan SmartScreen | Pengguna ragu memasang | Dokumentasikan; beli sertifikat code signing saat rilis publik |

---

## 13. Aturan Pengembangan & Dokumentasi

Aturan lengkap ada di **[CLAUDE.md](CLAUDE.md)** (dibaca otomatis oleh Claude Code). Ringkasannya:

1. **Folder `AllInThis/` wajib diperbarui setelah setiap tugas:**
   - `History.md`: apa yang dibuat atau diubah terakhir, plus riwayat commit (terbaru di atas)
   - `About.md`: semua tentang aplikasi dari awal pembuatan sampai akhir (visi, perjalanan, log keputusan)
   - `Tech.md`: teknologi + versi, struktur file, skema database
   - `Condition.md`: kondisi saat ini, bug yang diketahui, hal yang perlu diperhatikan, langkah berikutnya
2. **README.md** standar developer profesional: judul + deskripsi singkat, screenshot/demo, fitur utama, tech stack, prasyarat, instalasi, cara pakai, testing, struktur tabel, kontak.
3. Conventional Commits, TypeScript strict, setiap perubahan database lewat migration + RLS + tes.

---

## 14. Glosarium

| Istilah | Arti |
|---|---|
| **Waktu Santai** | Kuota menit harian untuk semua aplikasi terbatas (game, sosmed, video), dipakai bersama di semua perangkat |
| **Ledger Kuota** | Buku besar penambahan dan pengurangan Waktu Santai; setiap baris punya alasan, sehingga kuota selalu bisa dijelaskan |
| **Lazy Lock** | Di layar tertulis **Kunci malam**. Kunci otomatis saat progres produktif terlalu rendah pada jam tertentu; dibuka dengan menyelesaikan sesi fokus |
| **Mode Fokus / Ketat** | Penguncian aplikasi terbatas selama event jadwal; Fokus masih bisa dibuka darurat, Ketat tidak |
| **Akses Darurat** | Membuka aplikasi terbatas sebentar (default 5 menit) dengan "biaya" ×2 dari kuota besok |
| **Rangkaian Rutinitas** | Urutan jadwal sederhana (mandi, sarapan, berangkat) yang dihitung mundur dari event utama |
| **Sesi Aktivitas** | Catatan waktu produktif dari timer, input manual, reader, atau workspace |
| **Hari Lokal** | Hari yang dimulai pada `day_start_time` (default 04:00), bukan tengah malam |
| **Tantangan Bangun** | Syarat untuk mematikan alarm: wajah atau matematika (juga fallback) |
| **Ruang** | Wadah board dan whiteboard. Setiap pengguna punya Ruang Pribadi; Ruang Tim bisa diisi anggota dengan peran Owner/Admin/Editor/Viewer |
| **Kunci Sunting** | Penanda bahwa satu anggota sedang menyunting whiteboard tim; anggota lain hanya membaca sampai kunci dilepas atau habis |
| **Pos** | Amplop anggaran di Keuangan (mis. Kebutuhan 50%), bisa punya sub-pos |
| **Periode Keuangan** | Rentang dari tanggal gajian sampai sehari sebelum gajian berikutnya |
| **Port / Adapter** | Antarmuka TypeScript untuk kemampuan platform, dengan implementasi berbeda untuk web, Android, dan Windows |

---

## 15. Yang Perlu Disiapkan Pemilik Project

- [ ] **Source code Insbook** (path lokal atau URL repo GitHub), lalu salin ke `legacy/insbook/`
- [ ] Node.js LTS, **pnpm**, Git
- [ ] Akun **Supabase** + 1 project (dev). **Docker Desktop** + Supabase CLI untuk database lokal
- [ ] **Android Studio** (SDK + emulator) **dan HP Android fisik** (USB debugging aktif). Guard dan Wake Up wajib diuji di HP asli.
- [ ] **Rust** (rustup) + **Visual Studio Build Tools (C++)** untuk build Tauri di Windows (WebView2 sudah ada di Windows 10/11)
- [ ] Repo GitHub `lazy-breaker`
- [ ] (Opsional, Fase 9) **API key Claude** untuk AI Coach
- [ ] (Opsional) Google OAuth Client untuk login Google
- [ ] (Fase 10) Keystore rilis Android. **Simpan baik-baik, jangan sampai hilang.**

---

## 16. Cara Memakai Paket Blueprint Ini dengan Claude Code

1. Buat folder kosong `lazy-breaker`, lalu salin **seluruh isi paket ini** ke dalamnya (`CLAUDE.md` harus berada di root).
2. Salin source Insbook ke `lazy-breaker/legacy/insbook/`. Folder ini hanya referensi dan akan dihapus setelah port selesai.
3. Buka terminal di folder itu, jalankan `git init`, lalu `claude`.
4. Buka **`PROMPTS.md`**, salin **Prompt Fase 0A**, lalu tempel ke Claude Code. Setelah audit disetujui, lanjut ke **Prompt Fase 0B**.
5. Setelah fase selesai: jalankan dan coba aplikasinya, baca ringkasan dari Claude, cek `AllInThis/Condition.md`, lalu tempel prompt fase berikutnya.
6. Jika sesi Claude Code terputus atau konteks penuh, gunakan **Prompt "Lanjutkan Sesi"** di `PROMPTS.md`.

### Peta file paket ini

```
lazy-breaker/
├── blueprint.md                  ← dokumen ini (master)
├── CLAUDE.md                     ← aturan kerja Claude Code (dibaca otomatis)
├── PROMPTS.md                    ← prompt siap tempel per fase
├── README.md                     ← kerangka README profesional
├── AllInThis/
│   ├── History.md
│   ├── About.md
│   ├── Tech.md
│   └── Condition.md
└── docs/
    ├── blueprint/
    │   ├── 01-arsitektur.md
    │   ├── 02-database.md
    │   ├── 03-fitur-jadwal.md
    │   ├── 04-fitur-lazy-guard.md
    │   ├── 05-fitur-produktivitas.md
    │   ├── 06-fitur-workspace.md
    │   ├── 07-fitur-buku-insbook.md
    │   ├── 08-fitur-wake-up.md
    │   ├── 09-ui-ux.md
    │   ├── 10-testing-rilis.md
    │   ├── 11-fitur-tim.md       ← Ruang Tim & Tracking Tim (blueprint 1.1)
    │   ├── 12-fitur-keuangan.md  ← Keuangan pribadi (blueprint 1.1)
    │   └── sql/                  ← draf skema teruji + tiruan Supabase + uji perilaku
    └── screenshots/              ← diisi di Fase 10
```
