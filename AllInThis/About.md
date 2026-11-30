# 📖 About — Semua Tentang Lazy Breaker

> Catatan hidup dari awal pembuatan sampai akhir. **Tambahkan, jangan hapus sejarah** (lihat `CLAUDE.md` §3.2).

## 1. Visi
> "Bikin malas jadi lebih repot daripada produktif."

Lazy Breaker membantu satu orang (awalnya pemiliknya sendiri) hidup lebih teratur. Jadwal, kontrol diri terhadap game dan sosmed, pencatatan produktivitas, ruang berpikir, membaca, dan bangun pagi dirangkai dalam **satu sistem yang saling terhubung**, di Android, Windows, dan Web.

## 2. Asal-usul
- **Insbook** (`insbook.vercel.app`) adalah aplikasi baca buku buatan Okta Pratama sebelumnya.
- Lazy Breaker adalah **kelanjutan** Insbook: Insbook menjadi modul **Buku** di dalamnya.
- Ide besar: daripada membuat aplikasi terpisah untuk jadwal, pemblokir, to-do, catatan, buku, dan alarm, semuanya disatukan agar bisa saling memengaruhi. Contohnya, membaca menambah waktu main, dan jadwal tidur mengunci sosmed.
- _(Hasil audit Insbook ditambahkan di sini pada Fase 0A: teknologi, fitur, dan apa yang dibawa ke Lazy Breaker.)_

## 3. Fitur & Perkembangannya
| Fitur | Diminta pemilik | Status |
|---|---|---|
| Jadwal (rutin, berkala, sederhana, sekali, sholat, tidur, cek bentrok) | 2026-12-01 | Direncanakan (Fase 3) |
| Pembatas aplikasi + AI adaptif → **Lazy Guard** + **AI Coach** | 2026-12-01 | Direncanakan (Fase 6, 7, 9) |
| Produktivitas ala Trello + pelacak aktivitas | 2026-12-01 | Direncanakan (Fase 4) |
| Workspace ala Excalidraw | 2026-12-01 | Direncanakan (Fase 5) |
| Baca buku (lanjutan Insbook) | 2026-12-01 | Direncanakan (Fase 2) |
| Wake Up (alarm keras + tantangan wajah/benda/pose/dance) | 2026-12-01 | Direncanakan (Fase 8) |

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

## 5. Pelajaran yang Didapat
- _(Diisi sepanjang pengembangan.)_
