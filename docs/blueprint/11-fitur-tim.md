# 11 — Fitur Ruang Tim & Tracking Tim (`spaces`, `teamtrack`)

> Bagian dari [blueprint.md](../../blueprint.md) · Fase **5B** (Ruang Tim) dan **5C** (Tracking Tim) · Fondasi "ruang" dipasang di **Fase 4**
> Tabel baru: `spaces`, `space_members`, `space_invites`, `card_comments`, `space_activity` · Tabel yang berubah: `boards`, `board_columns`, `cards`, `whiteboards`, `whiteboard_files`, `activity_sessions`
> Demo tampilan (disetujui pemilik 2026-12-06): <https://claude.ai/artifact/T2LzyiBk99gPMToYPdjw7g>, layar 2–5.
> Keputusan: `AllInThis/About.md` Log Keputusan #37–#41.

## 1. Tujuan
- Workspace (Board ala Trello + whiteboard Excalidraw) bisa dipakai **bersama tim**: orang lain diundang masuk ke ruang kita.
- Semua pekerjaan tim **tercatat**: siapa mengerjakan apa, berapa lama, dan sedang apa sekarang. Ada deteksi idle supaya waktunya jujur.
- Fitur pribadi Lazy Breaker tetap pribadi. Tim hanya melihat isi ruang tim.

## 2. Cakupan
| Tahap | Isi | Kapan |
|---|---|---|
| **0. Fondasi ruang** | Board dan whiteboard selalu berada di dalam **ruang**. Setiap pengguna otomatis punya **Ruang Pribadi**. Belum ada UI tim | Fase 4 (migration pertama Fase 4) |
| **1. Ruang Tim** | Buat ruang tim, undang anggota (email/tautan), peran, assignee kartu, komentar kartu, riwayat aktivitas, whiteboard tim dengan gabung per elemen | **Fase 5B** |
| **2. Tracking Tim** | Timer per kartu di ruang tim, status langsung (Realtime Presence), idle web, dialog idle, laporan jam, ekspor CSV | **Fase 5C** |
| Idle Android & Windows | Layar mati/terkunci (Android); keyboard/mouse sistem (Windows) | Fase 6 & 7 (lewat `IdlePort`) |
| **v2** | Menggambar bersama secara live di satu kanvas (kursor anggota terlihat), Yjs/CRDT | Setelah rilis |

## 3. Konsep Ruang (Space)
- **Ruang** = wadah untuk board dan whiteboard. Mirip *team/workspace* di Trello atau Slack.
- `kind = 'personal'`: dibuat otomatis saat mendaftar (trigger `handle_new_user`), **tidak bisa** punya anggota lain, tidak bisa dihapus.
- `kind = 'team'`: dibuat pengguna, punya nama, warna, dan inisial. Pembuatnya menjadi Owner.
- Pengguna bisa menjadi anggota banyak ruang tim. Tiap tim punya halaman sendiri, terdaftar di sidebar dan Lainnya (About #244).

### 3.1 Peran
| Kemampuan | Owner | Admin | Editor | Viewer |
|---|:-:|:-:|:-:|:-:|
| Melihat board, whiteboard, komentar | ✅ | ✅ | ✅ | ✅ |
| Membuat/mengubah kartu, kolom, whiteboard | ✅ | ✅ | ✅ | ❌ |
| Berkomentar | ✅ | ✅ | ✅ | ✅ |
| Memakai timer ruang (tracking) | ✅ | ✅ | ✅ | ❌ |
| Melihat status langsung anggota | ✅ | ✅ | ✅ | ✅ |
| Melihat **laporan waktu semua anggota** | ✅ | ✅ | ❌ (hanya miliknya) | ❌ |
| Mengundang & mengubah peran (≤ perannya sendiri) | ✅ | ✅ | ❌ | ❌ |
| Mengubah pengaturan ruang (batas idle, nama) | ✅ | ✅ | ❌ | ❌ |
| Menghapus ruang / memindahkan kepemilikan | ✅ | ❌ | ❌ | ❌ |

- Setiap ruang tim **selalu punya tepat satu Owner**. Owner keluar = wajib memindahkan kepemilikan dulu.
- Anggota boleh keluar sendiri kapan saja.

### 3.2 Undangan
- **Lewat email:** Owner/Admin memasukkan email + peran. Baris `space_invites` dibuat. **Tidak ada email yang dikirim** (diputuskan Fase 5B, About #94): penerima melihatnya di "Undangan untukmu" (`my_space_invites`) setelah masuk dengan email itu, atau pengundang membagikan tautannya sendiri. Pengiriman email bisa ditambah nanti lewat Edge Function.
- **Lewat tautan:** tautan berisi token acak; database hanya menyimpan **hash** token. Berlaku 7 hari, bisa dibatalkan. Setelah dibuat, formulirnya berganti menjadi tautan siap kirim (Salin tautan, Bagikan). Daftarnya hanya memuat undangan yang masih bisa dipakai (About #210).
- Penerima membuka tautan → masuk/daftar → layar persetujuan (§6) → RPC `accept_space_invite(token)` (security definer) membuat baris `space_members`.
- Undangan email hanya bisa diterima akun dengan email yang sama. Undangan tautan bisa dipakai siapa pun yang memegangnya (batas pemakaian opsional).

## 4. Board & Whiteboard di Ruang Tim
- **Assignee kartu:** `cards.assignee_id` (anggota ruang). Kartu yang ditugaskan ke saya muncul di Hari Ini, di daftar "Tugas", juga bila tanpa tenggat (About #200).
- **Komentar kartu:** tabel `card_comments`, teks biasa + sebut anggota (`@nama`). Bisa diubah/dihapus oleh penulisnya.
- **Lampiran tugas (About #249):** tabel `card_attachments`, berkas sampai 10 MB atau tautan; berlaku juga di papan pribadi. Editor ke atas menambah dan menghapus, pembaca hanya membuka.
- **Timer di halaman tim (About #249):** panel timer yang sama dengan halaman pribadi berada di atas papan. Satu sesi satu baris, dibaca laporan tim dan Perkembangan.
- **Keuangan tim (About #251):** uang masuk dan keluar per project atau Umum, anggaran project opsional, nota (foto/PDF sampai 10 MB), kaitan ke tugas, unduh CSV. Pemilik/Admin mencatat semuanya dan mengatur project; Editor mencatat, mengubah, dan menghapus setorannya sendiri; Pembaca melihat. Hanya catatan, tidak memindahkan uang. Terpisah dari keuangan pribadi.
- **Riwayat aktivitas:** tabel `space_activity` (hanya ditambah): kartu dibuat/dipindah/selesai, anggota masuk/keluar, sesi dimulai/selesai, idle dibuang/dihitung. Ditulis oleh trigger database, bukan client, agar tidak bisa dipalsukan.
- **Notifikasi:** ditugaskan ke kartu, disebut di komentar, kartu saya dipindah ke Selesai. v1: notifikasi lokal saat sync menemukan kejadian baru. Kabar 14 hari terakhir juga terkumpul di Pemberitahuan (About #264). Push notification ditunda ke Fase 10.
- **Whiteboard tim (diputuskan Fase 5B, About #94):** tidak memakai kunci sunting. Penyimpan `.blb` Fase 5 sudah menggabungkan perubahan **per elemen** dari beberapa penyunting (06 §5), dan "salinan konflik" tetap pengaman terakhir. Jadi whiteboard tim bisa disunting siapa pun yang berperan Editor ke atas, termasuk offline; Pembaca hanya melihat. _(Sampai 2026-12-25 ini tidak benar-benar berjalan: berkas papan dan penyimpanannya hanya terbuka untuk pembuatnya. Diperbaiki, About #176.)_ Kolom `lock_user_id`/`lock_expires_at` dibiarkan untuk v2 (menggambar bersama secara live).
- **Pembaca:** tidak melihat tombol buat/ubah (board, kolom, kartu, whiteboard) dan diberi keterangan; penjaga sebenarnya tetap RLS.

## 5. Tracking Tim (Fase 5C)
### 5.1 Timer per kartu
- Memakai **sesi aktivitas yang sama** dengan 05 §3 (`activity_sessions`), ditambah `space_id`. Tidak ada timer kedua.
- Di ruang tim, timer **wajib terhubung ke kartu** (`card_id` tidak boleh kosong bila ruangnya tim) agar laporan bisa dihitung per tugas.
- Menit dari timer tim tetap dihitung sebagai menit produktif pribadi anggota itu (Waktu Santai, skor), sesuai sinergi blueprint §8.
- "Satu sesi berjalan per pengguna" tetap berlaku di semua ruang.

### 5.2 Status langsung ("sedang apa")
- Memakai **Supabase Realtime Presence** per ruang (kanal `space:{space_id}`). Setiap klien mengirim `{ user_id, status: working|idle|online, card_id, started_at, platform }`.
- Tampil di baris tiap anggota di tab **Tim** (About #210): titik biru untuk yang sedang bekerja atau online, abu untuk yang lain. Baris sendiri tidak pernah "Offline", dan orang lain tertulis "Status belum diketahui" sampai Realtime tersambung.
- Presence bersifat sementara (tidak disimpan). Saat Realtime tidak tersambung, status dihitung dari `activity_sessions` yang berjalan (sync 30 detik), sehingga tetap ada walau terlambat.
- Jam anggota dihitung di klien dari `started_at` (bukan angka yang dikirim tiap detik), jadi semua orang melihat angka yang sama.
- Perubahan kartu dan sesi di ruang tim memakai Realtime `postgres_changes` agar muncul instan. Ini memajukan 01 §4.5 (Realtime) dari Fase 10 ke Fase 5C, khusus tabel ruang tim.
- **Diputuskan Fase 5C (About #101):** event `postgres_changes` hanya menjadi "bel pintu" yang menjalankan sync saat itu juga; datanya tetap masuk lewat sync engine, sehingga tidak ada jalur tulis kedua ke database lokal. Kanal `space:{id}` bersifat **privat**: policy `realtime.messages` hanya mengizinkan anggota ruang mendengar dan mengirim status (`is_space_topic_member`).

### 5.3 Deteksi idle
| Platform | Sumber | Akurasi | Fase |
|---|---|---|---|
| Windows | Waktu input terakhir seluruh sistem (`GetLastInputInfo`) | Tinggi | 7 |
| Web | Aktivitas keyboard/mouse/scroll/sentuh di tab + `visibilitychange`. Idle Detection API Chrome **tidak dipakai** (izin peramban tambahan, hanya Chrome; About #100) | Sedang | 5C |
| Android | Layar mati/terkunci (broadcast `SCREEN_OFF`/`USER_PRESENT`) + pertanyaan berkala "Masih mengerjakan X?" (default tiap 25 menit) | Terbatas | 6 |

- Android **tidak mengizinkan** membaca sentuhan di aplikasi lain. Jangan pakai AccessibilityService untuk ini (kebijakan Google Play, Log Keputusan #4).
- Batas idle = `spaces.settings.idleMinutes` (default **5 menit**, 1–30). Ruang pribadi mengikuti `user_settings.productivity.idleAutoPauseMinutes`.
- Saat idle terdeteksi, sesi berhenti menghitung sejak input terakhir dan status menjadi 🟡 idle.
- Saat kembali, dialog (demo layar 5): **Buang, lanjut kerja** · **Tetap hitung** · **Buang dan hentikan timer**. Tanpa jawaban sampai sesi ditutup = dibuang.
- Disimpan di sesi: `idle_seconds` (total idle terdeteksi) dan `idle_kept_seconds` (yang dipilih tetap dihitung). `active_seconds = durasi − jeda − idle_seconds + idle_kept_seconds`. Laporan menampilkan keduanya agar transparan.

### 5.4 Laporan
- Rentang: hari ini, minggu ini, bulan ini, kustom. Dikelompokkan per anggota, per kartu/label, per hari.
- Ditampilkan sebagai baris yang bisa dibaca di HP: nama, lamanya, batang pembanding, lalu "2 catatan, 12 mnt jeda tidak dihitung" (About #210).
- **Unduh laporan** = CSV (UTF-8, pemisah koma, jam dalam desimal dan `jj:mm`) berisi waktu aktif, jeda yang tidak dihitung, jeda yang dihitung, dan jumlah catatan.
- Owner/Admin melihat semua anggota. Editor melihat laporannya sendiri, Pembaca hanya riwayat ruang. Dijaga RLS (§7.3), bukan hanya UI.

## 6. Privasi & Persetujuan (tidak bisa ditawar)
- Tracking anggota termasuk pemrosesan data pribadi (UU 27/2022 tentang Pelindungan Data Pribadi). Karena itu:
  1. **Layar persetujuan saat bergabung** menyebut dengan jelas: yang dicatat (waktu kerja pada kartu ruang ini, status langsung saat timer jalan, idle), siapa yang melihat (sesuai peran), dan cara berhenti. Persetujuan disimpan (`space_members.consented_at`).
  2. Tracking **hanya berjalan saat anggota menyalakan timer**. Tidak ada pelacakan diam-diam di latar belakang.
  3. Anggota selalu bisa melihat seluruh data dirinya, menjeda, dan keluar dari ruang. Keluar menghentikan tracking; riwayat sesi lama tetap di laporan ruang (dibutuhkan untuk penagihan), kecuali anggota meminta penghapusan ke Owner.
  4. **Tidak ada** screenshot layar, perekaman keyboard, daftar aplikasi yang dibuka, atau lokasi.
- **Tidak pernah dibagikan ke ruang tim:** jadwal, sholat, tidur, Lazy Guard, Wake Up, AI Coach, Keuangan, buku, sesi di Ruang Pribadi.
- Laporan AI Coach pribadi boleh memakai menit kerja tim milik pengguna itu sendiri (agregat), tidak pernah data anggota lain.

## 7. Data (draf: SQL final ditulis di rencana Fase 4 / 5B / 5C dan diuji pgTAP)
### 7.1 Tabel baru
| Tabel | Kolom penting | Catatan |
|---|---|---|
| `spaces` | `id`, `kind` (`personal`/`team`), `name`, `color`, `owner_id`, `settings jsonb` (`idleMinutes`, `requireCardForTimer`), timestamps, `deleted_at` | Satu `personal` per pengguna (index unik parsial) |
| `space_members` | `space_id`, `user_id`, `role` (`owner`/`admin`/`editor`/`viewer`), `consented_at`, `joined_at`, timestamps, `deleted_at` | PK `(space_id, user_id)`; trigger: ruang `personal` hanya boleh 1 anggota; tepat satu owner |
| `space_invites` | `id`, `space_id`, `email` (nullable), `role`, `token_hash`, `expires_at`, `max_uses`, `used_count`, `created_by`, `revoked_at` | Tidak pernah menyimpan token mentah |
| `card_comments` | `id`, `space_id`, `card_id`, `user_id` (penulis), `body`, `mentions uuid[]`, timestamps, `deleted_at` | FK `(card_id, space_id)` |
| `card_attachments` | `id`, `space_id`, `card_id`, `user_id`, `name`, `url` atau `file_path`, `mime_type`, `size_bytes`, timestamps, `deleted_at` | FK `(card_id, space_id)` |
| `space_projects` | `id`, `space_id`, `user_id`, `name`, `budget` (rupiah, null), timestamps, `deleted_at` | unik `(id, space_id)` |
| `space_money` | `id`, `space_id`, `user_id` (pencatat), `project_id` (null = Umum), `card_id`, `kind` (in/out), `amount`, `entry_date`, `note`, `receipt_path/name/type`, timestamps, `deleted_at` | FK `(project_id, space_id)` dan `(card_id, space_id)`, set null |
| `space_activity` | `id`, `space_id`, `actor_id`, `kind`, `ref_table`, `ref_id`, `payload jsonb`, `created_at` | Hanya ditambah, ditulis trigger; tanpa `updated_at`/`deleted_at` |

### 7.2 Perubahan tabel lama
- `boards`, `board_columns`, `cards`, `whiteboards`, `whiteboard_files`: tambah **`space_id not null`**. FK komposit anak berganti dari `(…, user_id)` menjadi **`(…, space_id)`**, dan induk punya `unique (id, space_id)`. `user_id` tetap ada sebagai **pembuat** baris.
- `cards`: tambah `assignee_id` (FK ke `space_members(space_id, user_id)`).
- `whiteboards`: tambah `lock_user_id`, `lock_expires_at`.
- `activity_sessions`: tambah `space_id not null` (sesi buku/manual masuk Ruang Pribadi), `idle_seconds`, `idle_kept_seconds`; FK `card_id` berganti ke `(card_id, space_id)`; check: ruang tim → `card_id` wajib.
- Data awal pendaftaran (`handle_new_user`) membuat Ruang Pribadi lebih dulu, lalu "Papan Utama" di dalamnya.
- Karena tabel-tabel ini belum berisi data sungguhan (Fase 4–5 belum dibangun dan migration belum di-push ke cloud saat keputusan diambil), perubahan dilakukan lewat **migration baru** di awal Fase 4, bukan mengedit migration lama (CLAUDE.md §8).

### 7.3 RLS
- Fungsi pembantu `security definer stable`: `space_role(space_id) returns text` dan `is_space_member(space_id, min_role)`. Analogi Laravel: Gate/Policy `can('update', $board)` yang memeriksa keanggotaan tim.
- Tabel isi ruang: SELECT = anggota; INSERT/UPDATE/DELETE = `editor` ke atas.
- `activity_sessions`: SELECT = `user_id = auth.uid()` **atau** peran `owner`/`admin` di ruang sesi itu. INSERT/UPDATE hanya milik sendiri.
- `space_members`: anggota melihat sesama anggota; ubah peran hanya `owner`/`admin`, tidak bisa menaikkan melebihi perannya.
- Tabel pribadi lain (jadwal, guard, wakeup, keuangan, buku, coach) **tidak berubah**: tetap `user_id = auth.uid()`.
- Tes pgTAP wajib: non-anggota tidak melihat apa pun; viewer tidak bisa mengubah; editor tidak melihat sesi anggota lain; ruang pribadi menolak anggota kedua; RPC undangan menolak token kedaluwarsa/dicabut/email lain.

### 7.4 Sinkronisasi
- Sync engine tetap per tabel (`updated_at > cursor`), dan RLS otomatis menyaring baris semua ruang yang diikuti.
- **Masuk ruang baru:** baris lama ruang itu punya `updated_at` di belakang cursor, jadi harus ditarik penuh sekali: `pullSpace(space_id)` untuk tabel isi ruang, lalu kembali ke pull biasa.
- **Dikeluarkan atau keluar dari ruang:** data lokal ruang itu dihapus dari Dexie dan antrean outbox-nya dibuang (dengan pemberitahuan).
- Baris yang ditolak RLS karena peran berubah masuk antrean gagal yang sudah ada (Pengaturan › Sinkronisasi).
- Konflik kartu tetap *last-write-wins* per baris. Whiteboard digabung per elemen (§4).
- Baris ruang buatan anggota lain dikirim sebagai **update (PATCH)**, bukan upsert, karena `INSERT … ON CONFLICT` tetap diperiksa policy INSERT (`user_id = auth.uid()`).

## 8. Tampilan & Navigasi
- Halaman tim selebar layar: **Tugas · Rapat · Buku** dipilih di bawah nama tim di sidebar (PC, tablet) atau lewat baris tab (HP). Foto anggota di kanan atas membuka satu panel: anggota dan peran, undang, waktu fokus, riwayat, dan pengaturan (About #248; dulu tab Anggota dan halaman pengaturan, #244). Tiap tim punya tepat satu papan yang dibuat otomatis (About #246), langsung terbuka; tiap kartu menampilkan foto yang mengerjakan, milikku bertepi tegas, dan **Saring** memilih satu atau beberapa orang, termasuk Belum ada yang ambil.
- Produktif menampilkan tugas tim yang ditugaskan kepadaku dan rapat dari semua tim, dengan nama timnya. Tugasnya baris data yang sama, bukan salinan.
- Rute: `/spaces` (timku, buat, gabung), `/spaces/:id` (halaman tim), `/spaces/:id?panel=people` (anggota & pengaturan; `/spaces/:id/settings` dialihkan ke sini), `/spaces/:id/tracking` (status langsung + laporan + riwayat), `/invite/:token` (terima undangan).
- Hari Ini: bagian "Timmu sekarang" menyebut nama anggota lain yang sedang online, per ruang; hilang bila sepi (About #202).
- Detail desain di demo dan 09 §3, §6.

### Rapat tim (About #180)
Tab Rapat di halaman tim menampilkan rapat 14 hari ke depan bersama tenggat tugas. Pemilik, Admin, dan Penyunting membuat rapat; semua anggota menjawab Datang, Mungkin, atau Tidak. Rapat tampil di jadwal setiap anggota kecuali yang menjawab Tidak. Alarm bersifat pribadi. Batas: rapat baru sampai saat anggota membuka aplikasi dengan internet.

## 9. Definition of Done
### Fase 4 (tambahan fondasi ruang)
- [x] Migration `spaces` + `space_members` + `space_id` di tabel board/whiteboard/sesi, RLS berbasis keanggotaan, pgTAP hijau
- [x] Ruang Pribadi dibuat otomatis saat daftar; board & sesi Fase 4 memakai `space_id`

### Fase 5B — Ruang Tim
- [x] Buat/ubah/hapus ruang tim, pemilih ruang, daftar anggota + peran
- [x] Undangan email (di aplikasi, tanpa kirim email) + tautan (hash token, kedaluwarsa, cabut), layar persetujuan, `accept_space_invite`
- [x] Assignee, komentar + sebutan, riwayat aktivitas (trigger), notifikasi lokal
- [x] ~~Kunci sunting whiteboard tim~~ diganti gabung per elemen (About #94); Pembaca hanya-baca
- [x] `pullSpace` saat masuk ruang, pembersihan data lokal saat keluar
- [x] pgTAP semua skenario §7.3 (211/211); tes E2E: A mengundang B → B menerima → B memindah kartu → A melihatnya

### Fase 5C — Tracking Tim
- [x] Timer ruang tim wajib kartu (trigger `TEAM_SESSION_CARD_REQUIRED`); menit tetap masuk produktif pribadi (statistik membaca semua sesi milik pengguna)
- [x] Realtime Presence + `postgres_changes` untuk ruang tim (kanal privat, About #101), dengan cadangan sync 30 detik; E2E: status muncul < 3 detik
- [x] Idle web + dialog idle + `idle_seconds`/`idle_kept_seconds`; `IdlePort` (`lastInputAt`, `onActivity`) siap dipakai adapter Android (Fase 6) dan Windows (Fase 7)
- [x] Laporan (per anggota, per kartu, per hari) + ekspor CSV; RLS laporan teruji (pgTAP 232/232, E2E laporan = sesi mentah)
- [x] Unit test `packages/core/teamtrack` (agregasi, idle, status, CSV) dengan TDD
