# 05 — Fitur Produktif: Board, Timer, Statistik (`productivity`)

> Bagian dari [blueprint.md](../../blueprint.md) · Tabel: `boards`, `board_columns`, `cards`, `activity_types`, `activity_sessions`, `goals`, view `v_daily_productivity` · Logika: `packages/core/src/productivity/`
> **Blueprint 1.1:** board dan sesi berada di dalam **ruang** (`space_id`). Fase 4 memasang fondasinya (Ruang Pribadi); fitur tim ada di [11-fitur-tim.md](11-fitur-tim.md).

## 1. Tujuan
- Mengelola pekerjaan ala **Trello** (board → kolom → kartu). Di layar kolom disebut **list** dan kartu disebut **tugas**.
- Melacak **berapa lama produktif dan aktif**, serta mencatat **semua aktivitas produktif**: membaca, ngoding, belajar, bekerja, olahraga, menulis, dan jenis buatan sendiri.
- Menjadi "mata uang" untuk Lazy Guard: menit produktif menghasilkan Waktu Santai.

## 2. Board (ala Trello)
- Banyak board. Board default "Papan Utama" dengan kolom *Akan Dikerjakan · Sedang Dikerjakan · Selesai* dibuat saat daftar, di dalam **Ruang Pribadi**.
- **Ruang:** setiap board milik satu ruang (`space_id`). Fase 4 hanya memakai Ruang Pribadi, tetapi kode dan query sudah menyertakan `space_id` agar Fase 5B tinggal menambah ruang tim. Papan tim ada di halaman timnya (About #244).
- **Drag & drop** kolom dan kartu dengan `@dnd-kit`, mendukung sentuh, mouse, dan keyboard.
  - `position` bertipe `double precision`: posisi baru = rata-rata dua tetangga. Normalisasi ulang (1, 2, 3, …) jika selisih < 1e-6.
- **Di layar namanya "tugas", bukan "kartu"** (About #208). Tab Tugas berisi pendakian gunung (satu titik per tugas hari ini: selesai, bertenggat, sedang dikerjakan, dan terlambat; timernya di tempat yang sama, About #273), satu baris tulis cepat, lalu papan pribadi; tugas tim yang ditugaskan kepadaku ada di kolom **Dari tim** (About #257, mengganti pilihan Daftar/Papan di #243). Tugas pertama membuat "Papan Utama" bila belum ada papan. Tugasnya berbentuk kotak; di papan tim memuat foto dan nama yang mengerjakan (About #274). Di HP kolomnya bersusun ke bawah.
- **Isi tugas:** judul, tenggat (jamnya boleh kosong, dianggap 23.59), prioritas, penanggung jawab, label, deskripsi (Markdown), lampiran (berkas atau tautan, About #249), beberapa checklist berjudul (About #250), dan di dalam lipatan: gambar rancangan dari whiteboard (tampil sebagai sampul, 06 §4.2), tautan ke buku, jenis aktivitas, dan perkiraan menit.
- **Rinciannya terbuka di tempat** (panel kanan di PC, selayar penuh di HP), dari Hari Ini, tab Tugas, atau papan. Ditutup dengan cara apa pun tetap tersimpan, hanya isian yang diubah, dan bisa diurungkan.
- Memindahkan kartu ke kolom `is_done_column` mengisi `completed_at`. Memindahkannya keluar mengosongkannya lagi. **Lingkaran** di tugas melakukan hal yang sama tanpa menggeser.
- **Batas tugas** per kolom (opsional, dulu "Batas WIP"): peringatan visual bila terlampaui.
- **Saring** (satu tombol): label, prioritas, tenggat (hari ini, minggu ini, terlambat). Halaman Hari Ini menampilkan tugasku: yang terlambat, bertenggat sampai pekan ini, dan yang ditugaskan ke saya; lingkarannya memindahkan kartu ke kolom selesai (About #200).
- Kartu bertenggat ikut dijadwalkan sebagai pengingat (1 jam sebelum) oleh perencana notifikasi Jadwal.
- Tombol **▶ Mulai** di kartu memulai sesi dengan `card_id` dan jenis aktivitas kartu, dan memindahkan kartunya ke kolom yang sedang dikerjakan (About #243). **Selesai** menanyakan apakah tugasnya juga beres.

```
┌ Papan Utama                                      [Saring] ┐
│ Akan Dikerjakan  4    │ Sedang Dikerjakan  2/3  │ Selesai ✓│
│ ┌───────────────────┐ │ ┌─────────────────────┐ │ ...     │
│ │ ○ Tugas Basis Data│ │ │ ○ Fitur login app   │ │         │
│ │   kuliah          │ │ │   Sedang dikerjakan │ │         │
│ │   Kamis, 20.00  ▶ │ │ └─────────────────────┘ │         │
│ └───────────────────┘ │ Tambah tugas            │         │
│ Tambah tugas          │                         │         │
└───────────────────────────────────────────────────────────┘
```

## 3. Timer & Sesi Aktivitas
- **Bar timer global** selalu terlihat saat sesi berjalan, memuat nama pekerjaannya: `Revisi bab 2 23.11  [Jeda] [Selesai]`. Di tab Tugas bar itu tidak tampil karena panelnya sendiri sudah ada di sana (About #207).
- **Hanya satu sesi berjalan** (dijaga index unik di database). Memulai sesi baru menawarkan "Akhiri sesi sebelumnya?".
- **Durasi tidak bergantung pada timer yang terus jalan.** Yang disimpan hanya `started_at`, jeda, dan `ended_at`, sehingga sesi tetap akurat walaupun aplikasi ditutup, HP restart, atau sesi dilanjutkan di perangkat lain.
- **Jeda/lanjut:** `paused_at` disimpan lokal, lalu akumulasi masuk ke `paused_seconds`.
- **Idle (Windows):** tidak ada input selama `idleAutoPauseMinutes` (default 5 menit) memicu jeda otomatis yang dihitung mundur sejak input terakhir. Saat kembali muncul pilihan: *"Kamu idle 12 menit. Tetap hitung atau buang?"*. Sejak blueprint 1.1, idle juga dideteksi di web (aktivitas tab) dan Android (layar mati/terkunci), dan hasilnya disimpan di `idle_seconds`/`idle_kept_seconds` (11 §5.3).
- **Pengaman lupa matikan:** sesi lebih dari `maxSessionHours` (default 4 jam) memunculkan konfirmasi "Masih jalan?". Tanpa jawaban sampai 1 jam berikutnya, sesi dihentikan pada waktu interaksi terakhir yang diketahui.
- **Selesai:** konfirmasi jenis aktivitas, catatan, dan rating fokus 1–5 (opsional). `active_seconds = durasi − jeda − idle`.
- **Ingatkan istirahat** (opsional, dulu "Pomodoro"): satu saklar di bawah isian. Bawaannya 25/5 dengan istirahat panjang 15 menit setiap 4 giliran; lima susunan bisa dipilih di Pengaturan › Fokus, dari 15/5 sampai 90/20 (About #234). Pengingatnya notifikasi sungguhan saat waktunya istirahat dan saat mulai lagi: lewat sistem di Android dan Windows, di web hanya selama tabnya terbuka. Istirahat **tidak** dihitung produktif, dan tidak dianggap diam.
- **Kunci fokus:** selama sesi berjalan, aplikasi terbatas dikunci (default aktif, sakelarnya di Pengaturan › Fokus, lihat 04 §2.7).
- **Sumber sesi:** `timer` · `pomodoro` · `manual` · `reader` (otomatis dari Buku) · `workspace` (opsional dari Workspace) · `auto` (cadangan untuk deteksi otomatis di masa depan).

### Catat Manual
Formulir "Tadi mengerjakan apa?": nama, jenis, tanggal, jam mulai dan jam selesai. Contoh: "Olahraga 45 menit tadi pagi". Untuk penghitungan kuota, menit manual dibatasi `manualCountCapMinutes` (default 120 per hari) agar tetap jujur. Statistik tetap menampilkan semuanya.

### Catatan Waktu (ala Clockify, About #86)
- Layar Produktif punya tab *Jadwal · Fokus · Tugas · Buku · Tim* (About #172; Tim hanya di ruang tim). Tab **Fokus** berisi catatan waktu; di atasnya satu isian *"Sedang mengerjakan apa?"* (disimpan di `note`), jenis, **Mulai**, dan saklar "Ingatkan istirahat". Saat timer berjalan, tempat itu menjadi panel "Sedang dikerjakan" dengan Selesai dan Jeda.
- Daftar sesi selesai dikelompokkan per **hari produktif** (batas hari pengguna) dengan total harian. Hari ini dan kemarin terbuka, hari lain satu baris yang bisa dibuka; tiap entri punya ▶ **lanjutkan** (mulai lagi dengan jenis, kartu, dan catatan yang sama).
- **Ubah sesi:** jenis, catatan, tanggal, jam mulai & selesai (`packages/core/src/productivity/time-log.ts`). Waktu aktif dihitung ulang = durasi − jeda − idle yang dibuang (jeda dipangkas bila lebih panjang dari durasi baru). Ditolak: selesai ≤ mulai, selesai di masa depan, lebih dari 24 jam. Sesi berjalan hanya bisa diubah jenis & catatannya. **Hapus** = soft delete dengan konfirmasi. Statistik & skor ikut menyesuaikan.
- **Waktu di kartu:** total waktu kerja per kartu (termasuk sesi berjalan), penanda "Timer sedang berjalan", total per kolom dan per board, serta riwayat waktu di detail kartu.

## 4. Jenis Aktivitas & Target
- Default: Membaca, Ngoding, Belajar, Bekerja, Olahraga, Menulis, Lainnya (bobot 0,8). Pengguna bisa menambah jenis sendiri (mis. Mengaji, Desain, Bahasa Inggris), ikon, warna, dan **seberapa besar dihitung untuk target**: penuh, setengah, dua kali lipat, atau tidak dihitung (di data tetap `weight` 0–2 dan `is_productive`; About #236). Semua jenis bisa dihapus kecuali Membaca, yang dipakai mencatat waktu membaca. Jenis yang dibuat lagi dengan nama yang sama mendapat `slug` baru, karena baris lamanya masih menyimpan yang lama.
- **Target harian total** (`dailyTargetMinutes`, default 180 menit, diatur saat onboarding).
- **Target per jenis**: harian atau mingguan (mis. Membaca 30 menit/hari, Olahraga 150 menit/minggu). Dibuat dan diubah di Perkembangan, dipilih dari daftar lama waktu, dan hanya satu untuk tiap jenis dan periode (About #232).
- **Jenis yang dihapus** tidak bisa dipilih lagi, tetapi waktu lamanya tetap dihitung dan tetap bernama (About #227).

## 5. Skor Harian (0–100) (`packages/core/src/productivity/score.ts`)

| Komponen | Poin maks | Nilai |
|---|---|---|
| Produktif vs target | 45 | `min(1, menit berbobot ÷ target)` |
| Hadir di event wajib | 15 | `(done + 0,5 × late) ÷ total event wajib` |
| Sholat tepat waktu *(jika check-in sholat aktif)* | 10 | `(done + 0,5 × late) ÷ 5` |
| Tidur tepat waktu | 10 | 1 jika tidak memakai aplikasi terbatas di jendela tidur dan sudah check-in tidur |
| Bangun tepat waktu | 10 | 1 jika alarm dimatikan lewat tantangan ≤ 5 menit tanpa snooze |
| Waktu Santai terkendali | 10 | 1 jika `dipakai ≤ diberikan`, selain itu `max(0, 1 − lebih ÷ diberikan)` |

**Normalisasi:** komponen tanpa data (mis. tidak memasang alarm, tidak ada event wajib) **dikeluarkan**, lalu `skor = 100 × Σ poin didapat ÷ Σ poin maks komponen yang berlaku`. Layar skor selalu menampilkan rinciannya, dengan bagian yang jumlahnya selalu sama dengan skornya.

**Di layar (About #228):** Waktu fokus, Jadwal wajib, Sholat, Bangun tepat waktu, Waktu Santai. Alarm dan kunci yang tidak dipakai hari itu tidak ikut dihitung. **Tidur belum dihitung:** pemakaian aplikasi disimpan per hari, bukan per jam tidurnya.

## 6. Statistik (halaman Perkembangan)
Disusun ulang sesudah uji pemakaian (About #226, `docs/uji-pemakaian.md` §5), lalu digambar ulang sebagai kebun fokus tanpa kartu (About #268). Urutannya di HP:
- **7 hari terakhir** atau **Minggu lalu** (tab): waktu fokus, berapa hari mencapai target, dan selisihnya dengan masa sebelumnya. Angka besar langsung di latar.
- **Tiap hari (kebun):** satu tanaman per hari. Tingginya menit yang dihitung, berbunga bila target tercapai, dan hari tanpa fokus hanya tanahnya. Garis putus-putusnya target. Di PC lamanya tertulis di bawah tanaman; di HP harinya diketuk untuk dibaca.
- **Untuk apa saja:** total per jenis dengan bilahnya, dan tautan ke Catatan waktu.
- **Target:** target harian dan target per jenis, diketuk untuk mengubah.
- **Skor hari ini:** angka, rata-rata tujuh hari sebelumnya, dan rinciannya (§5): satu baris per bagian, dengan tautan Tandai bila ada yang belum ditandai.
- **12 minggu terakhir** ala GitHub: kotaknya bisa diketuk, dengan jumlah hari yang mencapai target dan rekor berturut-turut (dipakai `bonus_streak`).
- **Paling fokus:** rata-rata sehari per jam selama 4 minggu, jeda (`1 − active_seconds ÷ durasi total`), dan nilai fokus.
- **Saran mingguan** (satu baris ke laporannya, 04 §7) dan **Unduh catatan waktu** (CSV).

Di PC target, skor, dan dua baris terakhir ada di kolom kanan. Angka waktunya selalu waktu sebenarnya; bila bobotnya bukan 1, tertulis berapa yang dihitung untuk target.

## 7. Integrasi
| Dengan | Perilaku |
|---|---|
| Lazy Guard | Sesi selesai → hitung ulang `earned_productive` → kirim konfigurasi baru ke native. Sesi berjalan → kunci fokus dan anti-curang |
| Buku | Reader membuat sesi `reader` + `book_id` otomatis |
| Workspace | Opsional: waktu aktif menyunting dicatat sebagai jenis pilihan pengguna (`workspaceCountsAs`); kartu bisa membuka whiteboard tertaut |
| Jadwal | Kartu bertenggat masuk perencana notifikasi; Hari Ini menampilkan kartu bertenggat |
| Skor & Coach | Data utama laporan mingguan |

## 8. Tahap Lanjut (opsional, Fase 10+)
Windows: deteksi aplikasi produktif (VS Code, IntelliJ, Word, Figma desktop) yang dipakai lebih dari 20 menit tanpa timer, lalu menawarkan "Catat sebagai Ngoding?". Disimpan sebagai `source = 'auto'` **hanya setelah pengguna setuju**.

## 9. Definition of Done (Fase 4)
- [x] Fondasi ruang (11 §9 "Fase 4"): migration `spaces`/`space_members`/`space_id`, RLS keanggotaan, Ruang Pribadi otomatis, pgTAP hijau
- [x] Board: CRUD board/kolom/kartu, DnD (sentuh + mouse + keyboard), checklist, label, filter _(sentuh di HP fisik: uji manual `docs/manual-tests/fase-4-produktif.md`)_
- [x] Timer global, jeda, pomodoro, pengaman 4 jam, catat manual, satu sesi aktif (termasuk penanganan konflik dua perangkat)
- [x] Jenis aktivitas & target bisa diatur
- [x] Skor harian dengan rincian + statistik (hari, minggu, heatmap, streak)
- [x] Unit test `score.ts`, agregasi, dan posisi DnD; tes E2E alur kartu → timer → statistik
