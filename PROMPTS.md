# PROMPTS.md — Prompt Siap Tempel untuk Claude Code

> **Cara pakai**
> 1. Pastikan seluruh paket blueprint ada di root repo (`CLAUDE.md`, `blueprint.md`, `docs/blueprint/…`, `AllInThis/…`).
> 2. Salin source Insbook ke `legacy/insbook/`.
> 3. Jalankan `claude` di root repo, lalu tempel **satu prompt per fase**, berurutan.
> 4. Setelah Claude selesai: coba aplikasinya, baca ringkasannya, lalu tempel prompt berikutnya.
> 5. Kalau sesi terputus atau konteks penuh, pakai **Prompt Lanjutkan Sesi** (paling bawah).
>
> Semua prompt sengaja meminta Claude **membuat rencana dulu dan menunggu persetujuanmu**. Balas "lanjut" kalau rencananya sudah oke, atau beri koreksi.

---

## 🟦 Prompt Fase 0A — Kenalan & Audit Insbook

```
Kamu akan membantu saya membangun Lazy Breaker dari nol sampai rilis.

1. Baca berurutan: CLAUDE.md, blueprint.md, lalu semua file di docs/blueprint/ (01 sampai 10) dan AllInThis/.
2. Ringkas pemahamanmu dalam maksimal 15 poin: tujuan aplikasi, 6 fitur, sinergi antar fitur, stack, dan urutan fase. Sebutkan juga hal di blueprint yang menurutmu berisiko atau perlu saya putuskan.
3. Audit source Insbook di legacy/insbook/ sesuai docs/blueprint/07-fitur-buku-insbook.md §2 (teknologi, fitur, sumber buku, penyimpanan data, UI/UX, kualitas). Jangan mengubah apa pun di legacy/insbook/.
4. Tulis hasil audit ke AllInThis/Condition.md bagian "Audit Insbook" dan tambahkan sejarah singkatnya di AllInThis/About.md. Sertakan rekomendasi: bagian mana yang di-port dan mana yang ditulis ulang, beserta alasannya, plus checklist paritas fitur Insbook.
5. Cek tool yang terpasang di komputer saya (node, pnpm, git, docker, supabase CLI, java/JDK, Android SDK, rustc/cargo) dan laporkan yang belum ada beserta cara memasangnya di Windows.

Berhenti setelah langkah 5 dan tunggu persetujuan saya. Jangan membuat kode aplikasi dulu.
```

---

## 🟦 Prompt Fase 0B — Fondasi Monorepo

```
Lanjut Fase 0B: fondasi. Ikuti CLAUDE.md dan docs/blueprint/01-arsitektur.md §1–3.

Buat rencana dulu (daftar tugas + file), tunggu persetujuan saya, lalu kerjakan:
1. git init (jika belum), .gitignore lengkap, .editorconfig, pnpm workspace: apps/app, packages/core, packages/db, packages/platform, packages/ui.
2. apps/app: Vite + React + TypeScript strict, React Router (SPA), Tailwind + shadcn/ui dasar, font Plus Jakarta Sans self-host, tema terang/gelap, i18n (id.json utama, en.json), TanStack Query, Zustand.
3. Layout responsif: bottom nav (mobile) dan sidebar (≥640px) sesuai docs/blueprint/09-ui-ux.md §3. Semua rute dari §3 sudah ada sebagai halaman placeholder dengan empty state.
4. packages/platform: detectPlatform(), Capabilities, dan antarmuka semua port (01 §3) dengan adapter web (stub yang aman). Adapter android/desktop masih stub.
5. packages/core: kerangka folder + Vitest + 1 contoh util waktu "hari lokal" (TDD).
6. Capacitor: tambahkan Android dengan applicationId com.oktapratama.lazybreaker; pastikan `pnpm android:open` membuka proyek di Android Studio.
7. Tauri 2 di apps/app/src-tauri: identifier com.oktapratama.lazybreaker, bundle target NSIS + MSI, jendela utama + ikon tray sederhana.
8. ESLint (termasuk aturan lapisan §2 di 01-arsitektur), Prettier, skrip root sesuai docs/blueprint/10-testing-rilis.md §2 (yang belum relevan beri placeholder yang jelas).
9. GitHub Actions ci.yml (lint, typecheck, test, build web).
10. .env.example di apps/app.

Definition of Done: `pnpm verify` hijau, `pnpm dev` menampilkan layout + navigasi, `pnpm android:open` membuka Android Studio dan aplikasi jalan di emulator, `pnpm desktop:dev` membuka jendela Tauri. Perbarui AllInThis/ (keempat file) dan README (prasyarat, instalasi, cara menjalankan). Commit dengan Conventional Commits. Akhiri dengan ringkasan + langkah yang harus saya coba sendiri.
```

---

## 🟩 Prompt Fase 1 — Supabase, Auth, Sinkronisasi

```
Lanjut Fase 1. Baca docs/blueprint/02-database.md dan 01-arsitektur.md §4–5.

Rencana dulu, tunggu persetujuan, lalu:
1. Inisialisasi supabase/ (config.toml). Pecah SQL di 02-database.md §6 menjadi migration berurutan. Jalankan `pnpm db:reset` sampai bersih.
2. Ubah skenario docs/blueprint/sql/behavior-test.sql menjadi tes pgTAP di supabase/tests/ (minimal 13 skenario di 02 §7) dan pastikan `pnpm db:test` hijau.
3. `pnpm db:types` → packages/db/src/database.types.ts.
4. packages/core/schemas: skema Zod untuk semua tabel + bentuk JSON user_settings (02 §5), lengkap dengan nilai default.
5. packages/db: Supabase client (sesi lewat SecureStoragePort), Dexie (semua tabel + outbox + sync_cursors + kv), sync engine (push outbox, pull per tabel, merge LWW, penanganan konflik 01 §4.4), UUID v7 & v5 deterministik, repository generik + hook live query. Tes unit memakai fake-indexeddb, termasuk konflik sesi ganda.
6. Auth: daftar, masuk, lupa sandi, keluar (bersihkan data lokal). Registrasi baris `devices`.
7. Onboarding langkah 1–5 dari docs/blueprint/09-ui-ux.md §5 (akun, zona waktu & lokasi, jadwal dasar boleh berupa placeholder yang disimpan ke settings, target harian).
8. Pengaturan → Sinkronisasi: status, waktu sync terakhir, antrean gagal + coba lagi.

Saya perlu membuat project Supabase: beri tahu persis apa yang harus saya buat dan nilai apa yang harus saya isi di .env.local. Jangan meminta saya menempelkan service role key ke chat.

DoD: tes RLS & sync hijau; data yang dibuat di satu browser muncul di browser lain; mode offline lalu online tidak kehilangan data (jelaskan cara saya mengujinya). Perbarui AllInThis/ + README (Struktur Tabel). Commit.
```

---

## 🟨 Prompt Fase 2 — Buku (Port Insbook)

```
Lanjut Fase 2: modul Buku. Baca docs/blueprint/07-fitur-buku-insbook.md dan hasil audit Insbook di AllInThis/Condition.md.

Rencana dulu (port vs tulis ulang per bagian, sesuai audit yang sudah saya setujui), tunggu persetujuan, lalu:
1. Perpustakaan, upload EPUB/PDF + ekstraksi metadata & sampul ke Storage, rak & pencarian.
2. Reader EPUB & PDF (pakai library yang sama dengan Insbook jika cocok), pengaturan baca, daftar isi, cari, bookmark, highlight, catatan.
3. Progres sinkron lintas perangkat + tawaran "lanjutkan dari…", cache offline.
4. Sesi Membaca otomatis (07 §4) yang tersimpan ke activity_sessions.
5. Checklist paritas Insbook: semua tercentang. Jika Insbook punya data lama, buat skrip impor + jelaskan cara menjalankannya.

DoD sesuai 07 §7. Tes: unit untuk aturan sesi & progres, E2E web untuk upload → baca → progres. Perbarui AllInThis/ + README. Commit.
```

---

## 🟨 Prompt Fase 3 — Jadwal

```
Lanjut Fase 3: Jadwal. Baca docs/blueprint/03-fitur-jadwal.md seluruhnya.

Rencana dulu, tunggu persetujuan, lalu kerjakan dengan TDD untuk packages/core/src/schedule:
1. expandOccurrences (rrule + exceptions + step dari anchor), computePrayerOccurrences (adhan, parameter Kemenag, jendela sholat), findPrayerGaps, detectConflicts (tingkat keparahan, pengelompokan per pasangan, saran slot), planNotifications (ID deterministik).
2. Semua kasus tepi di 03 §8 menjadi tes. Verifikasi waktu sholat 3 kota terhadap jadwal resmi Kemenag (toleransi ±2 menit). Cantumkan sumber angka acuannya di komentar tes.
3. UI: Hari Ini (linimasa), Minggu, Agenda, Bulan, wizard 5 jenis jadwal, editor Rangkaian Rutinitas, ubah jadwal berulang (ini saja / ini & berikutnya / semua), pengaturan sholat & tidur, daftar bentrok, check-in.
4. Pengingat: adapter android (@capacitor/local-notifications, channel jadwal/sholat/rangkaian, aksi Selesai/Tunda/Lewati, bertahan setelah reboot), adapter desktop (scheduler.rs + toast), adapter web (saat tab terbuka).

DoD sesuai 03 §9. Cakupan tes core ≥ 90%. Tulis langkah uji manual pengingat di Android untuk saya. Perbarui AllInThis/ + README. Commit.
```

---

## 🟨 Prompt Fase 4 — Produktif (Board, Timer, Statistik)

```
Lanjut Fase 4: Produktif. Baca docs/blueprint/05-fitur-produktivitas.md.

Rencana dulu, tunggu persetujuan, lalu:
1. Board ala Trello dengan @dnd-kit (sentuh, mouse, keyboard), posisi double + normalisasi, kartu lengkap, WIP, filter, kartu bertenggat masuk perencana notifikasi.
2. Timer global (bar melayang), jeda/lanjut, pomodoro, pengaman 4 jam, dialog selesai sesi, catat manual, satu sesi aktif (termasuk konflik dua perangkat dari sync engine).
3. Jenis aktivitas & target (harian/mingguan).
4. packages/core/src/productivity/score.ts (TDD, normalisasi komponen tanpa data) + statistik: hari, minggu, heatmap 12 minggu, streak, jam paling produktif, ekspor CSV.
5. Windows: idle detection lewat IdlePort → auto-jeda + dialog "tetap hitung/buang".
0. (Kerjakan PERTAMA) Fondasi ruang dari docs/blueprint/11-fitur-tim.md §7 dan 02 §9.1: migration baru spaces + space_members + space_id, RLS keanggotaan + pgTAP, Ruang Pribadi otomatis. Board & sesi Fase 4 memakai space_id.

DoD sesuai 05 §9. Perbarui AllInThis/ + README. Commit.
```

---

## 🟨 Prompt Fase 5 — Workspace (Excalidraw)

```
Lanjut Fase 5: Workspace. Baca docs/blueprint/06-fitur-workspace.md.

Rencana dulu, tunggu persetujuan, lalu:
1. Rute lazy-loaded, aset & font Excalidraw di-host sendiri (EXCALIDRAW_ASSET_PATH), uji offline.
2. Daftar whiteboard + 6 template.
3. Tool Tabel (buat + ubah ukuran) dengan customData.lbTable.
4. Autosave Dexie + save_whiteboard RPC + penanganan WHITEBOARD_VERSION_CONFLICT (salinan konflik, jangan menimpa). Buat tes untuk skenario konflik.
5. Gambar ke Storage (kompres, batas ukuran), cache offline, thumbnail.
6. Ekspor PNG/SVG/.excalidraw, impor .excalidraw. Tautan kartu ↔ whiteboard. Opsi sesi workspace.

DoD sesuai 06 §10. Perbarui AllInThis/ + README. Commit.
```

---

## 🟨 Prompt Fase 5B — Ruang Tim

```
Lanjut Fase 5B: Ruang Tim. Baca docs/blueprint/11-fitur-tim.md (§1–§4, §6, §7) dan 02 §9.2.

Rencana dulu, tunggu persetujuan, lalu:
1. Migration space_invites, card_comments, space_activity (trigger), cards.assignee_id, kunci sunting whiteboard, RPC accept_space_invite & acquire_whiteboard_lock, save_whiteboard cek peran + kunci. pgTAP skenario 02 §9.4.
2. UI ruang: pemilih ruang di Produktif, /spaces, /spaces/:id (anggota, peran), undang email + tautan, /invite/:token + layar persetujuan.
3. Assignee, komentar + sebutan, riwayat aktivitas, notifikasi lokal.
4. Whiteboard tim: kunci sunting + heartbeat, hanya-baca saat offline, path Storage ruang.
5. Sync: pullSpace saat masuk ruang, hapus data lokal saat keluar.

Butuh keputusan pemilik: penyedia email undangan. DoD sesuai 11 §9 "Fase 5B". Perbarui AllInThis/ + README. Commit.
```

---

## 🟨 Prompt Fase 5C — Tracking Tim

```
Lanjut Fase 5C: Tracking Tim. Baca docs/blueprint/11-fitur-tim.md §5–§6.

Rencana dulu, tunggu persetujuan, lalu:
1. packages/core/src/teamtrack (TDD): agregasi laporan, perhitungan idle (idle_seconds, idle_kept_seconds), CSV.
2. Timer ruang tim wajib kartu; menit tetap masuk produktif pribadi.
3. Realtime: Presence per ruang + postgres_changes tabel ruang tim, cadangan sync 30 detik.
4. IdlePort + adapter web (aktivitas tab, visibilitychange, Idle Detection API bila diizinkan) + dialog kembali dari idle.
5. /spaces/:id/tracking: Sedang apa + Laporan (per anggota, per kartu, per hari) + ekspor CSV; RLS laporan teruji pgTAP.

DoD sesuai 11 §9 "Fase 5C". Perbarui AllInThis/ + README. Commit.
```

---

## 🟨 Prompt Fase 5D — Keuangan

```
Lanjut Fase 5D: Keuangan. Baca docs/blueprint/12-fitur-keuangan.md.

Rencana dulu, tunggu persetujuan, lalu:
1. Migration 5 tabel finance_* + user_settings.finance + RLS + pgTAP; pnpm db:types.
2. packages/core/src/finance (TDD): allocate (fixed → percent, sisa terbesar, total selalu sama), jatah harian, penutupan periode (UUID v5 deterministik).
3. Layar: Keuangan, Catat pengeluaran, Atur aturan, Pemasukan, Target, Laporan + CSV.
4. Kartu Hari Ini, pengingat gajian/tagihan/malam.
5. Navigasi bawah baru (09 §3): Keuangan menggantikan Buku, Buku pindah ke Lainnya.

DoD sesuai 12 §11. Perbarui AllInThis/ + README. Commit.
```

---

## 🟥 Prompt Fase 6 — Lazy Guard Android

```
Lanjut Fase 6: Lazy Guard di Android. Baca docs/blueprint/04-fitur-lazy-guard.md seluruhnya dan 01-arsitektur.md §3 & §7.

PENTING: sebelum menulis kode Android, cek dokumentasi resmi developer.android.com untuk targetSdk yang kita pakai, khususnya: foreground service tipe specialUse, peluncuran activity/FGS dari latar belakang dengan izin overlay, UsageStatsManager, dan aturan BOOT_COMPLETED. Tulis ringkasan temuannya di AllInThis/Condition.md.

Rencana dulu, tunggu persetujuan, lalu:
1. TDD packages/core/src/guard: computeDailyLedger (semua aturan §2.1–2.5, idempoten dengan UUID v5), decideBlock (§2.6), Lazy Lock, buildGuardNativeConfig. Buat fixture bersama guard-decisions.json (≥ 40 kasus).
2. Product flavors Android: play (default) dan sideload (04 §4.1).
3. Kotlin: GuardPlugin, GuardService (polling hanya saat layar menyala), BlockActivity (pesan per alasan), UsageRepository (Room), ConfigStore, BootReceiver, GuardHealth. Logika keputusan dalam kelas Kotlin murni dan dites JUnit memakai fixture yang sama.
4. UI: onboarding izin dengan layar penjelasan, panduan per merek HP, pemilih aplikasi (saran kategori), ringkasan Guard, "Kenapa kuotaku segini?", statistik, pengaturan.
5. Integrasi: sesi produktif → kuota & kunci fokus, jadwal → lockWindows, sholat & tidur → kunci, pull usage/events → sync.

Jelaskan kode Kotlin penting dengan bahasa sederhana (saya web developer). DoD sesuai 04 §8. Berikan checklist uji manual dari docs/blueprint/10-testing-rilis.md §4 untuk saya jalankan di HP saya, plus cara melihat log (adb logcat) jika ada masalah. Perbarui AllInThis/ + README. Commit.
```

---

## 🟥 Prompt Fase 7 — Lazy Guard Windows

```
Lanjut Fase 7: Lazy Guard di Windows. Baca docs/blueprint/04-fitur-lazy-guard.md §5.

Rencana dulu, tunggu persetujuan, lalu:
1. guard.rs: loop jendela aktif, akumulator, decideBlock versi Rust yang lulus fixture guard-decisions.json (cargo test).
2. Jendela blokir always-on-top, minimize target, mode Ketat (hitung mundur → TerminateProcess), toast peringatan 5/1 menit.
3. Daftar aplikasi (proses berjendela + Start Menu + tambah .exe manual + preset), tray (sisa waktu, jeda Guard tercatat), autostart, single-instance.
4. Adapter desktop GuardPort & IdlePort lengkap, terhubung ke UI yang sudah ada.

Jelaskan kode Rust penting dengan bahasa sederhana. DoD sesuai 04 §8 (Fase 7) + checklist Windows di 10 §4. Perbarui AllInThis/ + README. Commit.
```

---

## 🟥 Prompt Fase 8 — Wake Up

```
Lanjut Fase 8: Wake Up. Baca docs/blueprint/08-fitur-wake-up.md seluruhnya.

PENTING: verifikasi dulu di developer.android.com untuk targetSdk kita: SCHEDULE_EXACT_ALARM vs USE_EXACT_ALARM, full-screen intent (canUseFullScreenIntent), dan tipe foreground service yang benar untuk memutar alarm. Catat di AllInThis/Condition.md.

Rencana dulu, tunggu persetujuan, lalu:
1. TDD packages/core/src/wakeup/resolveAlarmTimes (fixed, linked_event, linked_prayer, 7 hari, zona waktu).
2. Kotlin: WakeAlarmPlugin, AlarmScheduler (setAlarmClock + penjadwalan ulang saat boot/ganti jam/zona/update), AlarmRingService (volume, ramp, batas headset, audio focus), WakeUpActivity (layar terkunci).
3. Tantangan: Face (ML Kit + cek hidup kedip/menoleh), Object (MediaPipe EfficientDet-Lite0 COCO), Pose (ML Kit: hands_up, squat, jumping jack, T-pose), Dance (urutan pose), Math. Logika penghitung repetisi dipisah & dites dengan data landmark rekaman.
4. SEMUA fallback di 08 §6 + Mode Sakit.
5. UI: daftar & editor alarm, pemilih tantangan, uji tantangan, layar pagi, riwayat. Integrasi: check-in wake, bonus_wake, skor.

DoD sesuai 08 §10. Berikan checklist uji manual untuk HP saya. Perbarui AllInThis/ + README. Commit.
```

---

## 🟪 Prompt Fase 9 — AI Coach

```
Lanjut Fase 9: AI Coach. Baca docs/blueprint/04-fitur-lazy-guard.md §7.

Rencana dulu, tunggu persetujuan, lalu:
1. Fungsi agregasi metrik mingguan (di packages/core agar bisa dipakai Edge Function) + tes.
2. Edge Function supabase/functions/coach-weekly: ambil metrik (hanya agregat, hormati shareAppNames), panggil Claude API (model dari env AI_MODEL), validasi output dengan Zod, clamp saran kuota ±20% dan [min,max], fallback laporan template deterministik, simpan ke coach_reports. Maksimal 1 laporan per pengguna per minggu.
3. Penjadwalan mingguan (pg_cron) + tombol "Buat laporan minggu ini".
4. UI: halaman Coach, kartu laporan (ringkasan deterministik + teks AI), Terapkan/Abaikan, riwayat, opt-in di Pengaturan dengan penjelasan data apa yang dikirim.

Beri tahu saya cara menyimpan ANTHROPIC_API_KEY sebagai Supabase secret (jangan minta saya menempelkannya di chat). DoD sesuai 04 §8 (Fase 9). Perbarui AllInThis/ + README. Commit.
```

---

## 🟫 Prompt Fase 10 — Polish & Rilis

```
Lanjut Fase 10: polish & rilis. Baca docs/blueprint/09-ui-ux.md dan 10-testing-rilis.md.

Rencana dulu, tunggu persetujuan, lalu:
1. Audit UX semua layar terhadap 09-ui-ux.md (keadaan kosong/memuat/error/offline, microcopy, aksesibilitas, responsif 360–1440px). Perbaiki temuan.
2. Performa: ukuran bundle, lazy-load, start dingin, query Dexie. Laporkan angka sebelum & sesudah.
3. Realtime opsional untuk activity_sessions, cards, reading_progress (01 §4.5). Login Google jika belum ada.
4. Build rilis: Web ke Vercel (PWA), Android signed AAB/APK (pandu saya membuat keystore, jangan disimpan di repo), Windows installer NSIS + updater. Workflow android.yml & desktop.yml.
5. README final: screenshot asli di docs/screenshots/ (beri tahu saya layar apa saja yang perlu di-screenshot jika kamu tidak bisa mengambilnya), GIF demo, semua perintah teruji.
6. AllInThis/ final: About.md menceritakan perjalanan dari Insbook sampai rilis, Condition.md berisi status rilis + rencana v2.
7. Redirect insbook.vercel.app ke /books (tanyakan dulu sebelum mengubah deploy Insbook).

Commit + tag v1.0.0 (tanyakan sebelum push).
```

---

## 🔁 Prompt Lanjutkan Sesi (setelah sesi terputus atau konteks penuh)

```
Kita melanjutkan pengerjaan Lazy Breaker. Baca CLAUDE.md, lalu AllInThis/Condition.md dan 3 entri teratas AllInThis/History.md, serta spesifikasi fase yang sedang aktif di docs/blueprint/. Jalankan `git status` dan `git log --oneline -10`.
Ringkas dalam 5 poin: fase aktif, apa yang sudah selesai, apa yang sedang dikerjakan, ada perubahan yang belum di-commit atau tidak, dan langkah berikutnya. Tunggu konfirmasi saya sebelum melanjutkan.
```

## 🐞 Prompt Perbaiki Bug

```
Ada bug: [jelaskan apa yang terjadi, di platform apa, langkah untuk memunculkannya, dan apa yang seharusnya terjadi].
Cari akar masalahnya dulu (jangan langsung menambal gejala): reproduksi, buat tes yang gagal, perbaiki, pastikan tes lulus dan `pnpm verify` hijau. Catat bug & perbaikannya di AllInThis/History.md, perbarui Condition.md jika ada keterbatasan baru. Commit dengan tipe fix.
```

## 🔍 Prompt Review Akhir Fase

```
Sebelum saya menyetujui fase ini, lakukan review menyeluruh: cocokkan hasil dengan Definition of Done di spesifikasi fase, cek aturan CLAUDE.md (lapisan, i18n, Zod, RLS, rahasia, tes), cari bug dan kasus tepi yang terlewat, lalu jalankan semua verifikasi. Laporkan temuan berdasarkan tingkat keparahan dan perbaiki yang penting. Pastikan AllInThis/ dan README sudah mutakhir.
```

## ➕ Prompt Tambah Fitur Baru (di luar blueprint)

```
Saya ingin menambah fitur: [deskripsi]. Sebelum coding: jelaskan dampaknya ke fitur lain (sinergi di blueprint.md §8), ke database, dan ke platform mana saja. Usulkan di fase mana sebaiknya dikerjakan. Setelah saya setuju, perbarui blueprint.md + spesifikasi di docs/blueprint/ terlebih dahulu, catat keputusan di AllInThis/About.md, baru implementasikan.
```
