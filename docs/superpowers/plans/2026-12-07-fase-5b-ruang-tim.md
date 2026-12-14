# Rencana Fase 5B: Ruang Tim

> Spesifikasi: [`docs/blueprint/11-fitur-tim.md`](../../blueprint/11-fitur-tim.md) §3–§4, §6–§9 · Roadmap: blueprint §11 baris 5B
> DoD: A mengundang B → B menerima → B memindah kartu → A melihatnya; pgTAP peran lulus.
> Status: **disetujui pemilik 2026-12-07** ("Setuju, mulai"). Branch baru `feat/fase-5b-ruang-tim` dari `feat/fase-5-workspace`.

## Titik awal (sudah ada sejak Fase 4, About #72/#78)
- Tabel `spaces`, `space_members`; `space_id` di board/kolom/kartu/whiteboard/file/sesi; `cards.assignee_id`; `whiteboards.lock_*`; `activity_sessions.idle_*`.
- Fungsi `space_role`, `is_space_member`, trigger tepat-satu-owner & ruang pribadi satu anggota, RLS keanggotaan. **Sudah di lokal & cloud.**
- Dexie sudah menyinkronkan `spaces` & `space_members`. Belum ada UI ruang tim, undangan, komentar, riwayat.

## Keputusan yang diusulkan
1. **Undangan email tanpa layanan email pihak ketiga (v1).** Owner/Admin memasukkan email + peran → undangan tersimpan. Penerima melihatnya **di dalam aplikasi** ("Undangan untukmu") setelah masuk dengan email itu, dan Owner bisa menyalin tautan untuk dikirim sendiri (WA, email pribadi). Tidak butuh API key/akun email baru. Pengiriman email otomatis (Edge Function + penyedia email) bisa ditambah di Fase 10.
2. **Whiteboard tim tanpa kunci sunting.** Sesuai rencana Fase 5 yang sudah disetujui: perubahan digabung **per elemen**, salinan konflik hanya bila elemen yang sama berubah di dua tempat, jadi whiteboard tim tetap bisa disunting offline. Kolom `lock_*` dibiarkan (tidak dipakai). Blueprint 11 §4 & DoD diperbarui.
3. **Riwayat aktivitas ditulis trigger database** (tidak bisa dipalsukan klien), hanya ditambah.
4. **Notifikasi lokal** (ditugaskan, disebut di komentar, kartu saya selesai) muncul saat sync menemukan kejadian baru di `space_activity`. Push notification tetap Fase 10.

## Tugas (berurutan, commit per bagian, laporan singkat tiap bagian)

### A. Database (migration baru `…_team_spaces.sql` + pgTAP)
1. `space_invites` (hash token SHA-256, `email` opsional, peran, kedaluwarsa 7 hari, `max_uses`, `used_count`, `revoked_at`), RLS Owner/Admin.
2. RPC `create_space_invite` (mengembalikan token mentah sekali saja), `accept_space_invite(token)` (cek kedaluwarsa/dicabut/kuota/email, simpan `consented_at`), `my_space_invites()` (undangan untuk email saya), `leave_space`, `transfer_space_ownership`, ubah peran ≤ peran sendiri.
3. `card_comments` (+ `mentions uuid[]`, hanya penulis yang ubah/hapus) dan `space_activity` (trigger: kartu dibuat/dipindah/selesai/ditugaskan, komentar, anggota masuk/keluar).
4. Assignee harus anggota ruang (FK `space_members`), viewer tidak bisa menulis.
5. pgTAP semua skenario 11 §7.3: non-anggota tak melihat apa pun, viewer tak bisa mengubah, editor tak melihat sesi anggota lain, ruang pribadi menolak anggota kedua, undangan kedaluwarsa/dicabut/email lain ditolak, peran tak bisa dinaikkan melebihi peran sendiri.
6. `pnpm db:types`, Zod di `packages/core/schemas`, Dexie v4 (tabel `card_comments`, `space_activity`).

### B. Logika murni `packages/core/src/spaces` (TDD)
7. Matriks izin peran (11 §3.1) → `can(role, action)`; validasi ubah peran; parse sebutan `@nama` → `mentions`; ringkasan riwayat aktivitas jadi teks i18n; pilih kejadian yang perlu notifikasi.

### C. Sync ruang
8. `pullSpace(spaceId)`: tarik penuh tabel isi ruang saat bergabung ruang baru, lalu kembali ke pull biasa.
9. Keluar/dikeluarkan: hapus data lokal ruang itu + buang antrean outbox-nya (dengan pemberitahuan). Tes unit dengan gateway palsu.

### D. Tampilan ruang & undangan
10. Pemilih ruang di kanan atas Produktif & Workspace (Pribadi + ruang tim), ruang aktif diingat.
11. `/spaces` (daftar + buat ruang: nama, warna, inisial), `/spaces/:id` (anggota & peran, undang lewat email/tautan, cabut undangan, pengaturan, keluar, pindah kepemilikan, hapus ruang).
12. `/invite/:token` + "Undangan untukmu" → **layar persetujuan** (yang dicatat, siapa yang melihat, cara berhenti; 11 §6) → terima.

### E. Kerja tim di board
13. Assignee di detail kartu (avatar/inisial di kartu), "Ditugaskan ke saya" di Hari Ini dengan label ruang.
14. Komentar kartu + sebutan anggota; tab Riwayat di kartu/ruang.
15. Tombol tulis disembunyikan untuk Viewer (RLS tetap penjaga utamanya). Notifikasi lokal dari `space_activity`.

### F. Penutup
16. E2E Playwright: A membuat ruang & tautan undangan → B menerima (persetujuan) → B memindah kartu → A melihat kartu pindah + riwayat.
17. DoD 11 §9 (5B), README, `docs/manual-tests/fase-5b-ruang-tim.md`, AllInThis. Verifikasi: `pnpm verify`, `pnpm db:test` (tanpa reset).
18. Migration ke cloud **hanya setelah izin pemilik** (dry-run dulu).

## Risiko
- **RLS rumit** (peran, undangan, riwayat): dijaga pgTAP per skenario sebelum UI dibuat.
- **Data lokal setelah dikeluarkan** bisa tertinggal bila aplikasi offline lama; dibersihkan pada sync berikutnya.
- **Email undangan tidak terkirim otomatis** (keputusan 1): pengguna harus membagikan tautan sendiri atau penerima membuka aplikasi.
- **RAM terbatas**: tes app dijalankan dengan `--maxWorkers=2` saat Docker menyala.
- Fase 5C (tracking tim, Realtime, idle) **tidak** termasuk di sini.
