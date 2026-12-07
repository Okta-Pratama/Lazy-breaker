# Uji Manual Fase 5B: Ruang Tim

Hal di bawah ini **tidak bisa diuji otomatis**: dua orang di dua perangkat sungguhan, notifikasi
sistem Android/Windows, tautan undangan dari aplikasi chat, dan layar sentuh. Tes otomatis sudah
mencakup aturan database (pgTAP), logika ruang, tampilan, dan alur A mengundang B → B bergabung →
B memindah kartu → A melihatnya (`pnpm test:e2e`). Centang setelah dicoba; kalau gagal, catat
perangkat, akun (A/B), dan langkah terakhir.

## Persiapan
1. **Cloud belum dimigrasi untuk ruang tim (About #94).** Uji dengan Supabase **lokal**
   (`pnpm db:start`), atau minta migration `20261207000003_team_spaces.sql` dikirim ke cloud dulu
   (`pnpm exec supabase db push --dry-run` lalu tanpa `--dry-run`, hanya setelah pemilik setuju).
2. Siapkan **dua akun**: A (pemilik) dan B (anggota). Pakai dua peramban berbeda, atau satu
   peramban + satu HP, supaya sesi tidak tercampur.
3. Web: `pnpm dev` → http://localhost:5173. Android: `pnpm android:sync`, lalu di
   `apps/app/android`: `./gradlew assemblePlayDebug`. Windows: `pnpm desktop:dev`.
4. Izinkan notifikasi di akun B (Pengaturan › Jadwal & Sholat › pengingat) supaya bagian
   Notifikasi bisa dicoba.

## Membuat ruang & undangan (akun A)
- [ ] Produktif › tombol ruang di kanan atas (tertulis "Ruang Pribadi") › **Kelola ruang** › **Buat ruang tim**: isi nama + pilih warna → halaman ruang terbuka, A tercatat sebagai Pemilik ("Kamu").
- [ ] **Undang anggota** › Peran Editor › email kosong › **Buat undangan** → tautan tampil sekali; **Salin tautan** berhasil; di HP tombol **Bagikan** membuka lembar bagikan.
- [ ] Undangan muncul di **Undangan aktif**; **Cabut** menghapusnya dari daftar, dan tautan yang dicabut ditolak saat dibuka.
- [ ] Undangan **lewat email** (isi email akun B) → B melihatnya di Produktif › Kelola ruang › **Undangan untukmu** (tanpa email masuk ke kotak surat, ini memang disengaja).

## Bergabung (akun B)
- [ ] Buka tautan undangan **sebelum masuk akun** → diminta masuk/daftar → setelah masuk (dan onboarding bila akun baru), aplikasi kembali ke halaman undangan.
- [ ] Layar persetujuan menjelaskan apa yang dicatat, siapa yang melihat, apa yang tidak pernah dibagikan, dan cara berhenti. **Bergabung** baru aktif setelah kotak persetujuan dicentang.
- [ ] Setelah bergabung: halaman ruang terbuka, board & whiteboard ruang tim langsung ada (tanpa menunggu), pemberitahuan "Kamu bergabung ke …" muncul.
- [ ] Tautan yang sama dibuka lagi → "Kamu sudah menjadi anggota ruang ini" + tombol **Buka ruang**.
- [ ] Undangan kedaluwarsa/dicabut/untuk email lain memberi pesan yang jelas (bukan halaman kosong).

## Bekerja bersama
- [ ] Pemilih ruang di **Produktif** dan **Workspace**: ganti ke ruang tim → hanya board/whiteboard ruang itu yang tampil; board/whiteboard baru dibuat di ruang yang sedang aktif.
- [ ] B memindah kartu / menambah kartu → A melihatnya setelah sync (buka ulang layar atau tunggu sync berkala).
- [ ] B **mengubah kartu buatan A** (judul, kolom, tenggat) → tersimpan di server (tidak masuk antrean gagal di Pengaturan › Sinkronisasi).
- [ ] Detail kartu › **Ditugaskan ke** B → di kartu muncul lingkaran inisial B; di HP B kartu itu muncul di **Hari Ini › Ditugaskan ke saya**.
- [ ] **Komentar**: ketik `@` lalu awal nama anggota → saran nama muncul → pilih → kirim. Ubah dan hapus komentar sendiri; komentar orang lain tidak punya tombol ubah/hapus.
- [ ] Halaman ruang › **Riwayat**: kartu dibuat/dipindah/selesai, penugasan, komentar, anggota bergabung/peran berubah tercatat dengan nama yang benar.
- [ ] Whiteboard tim disunting A dan B bergantian (juga satu offline lalu online lagi) → coretan keduanya tergabung; bila bentrok di elemen yang sama muncul salinan konflik.

## Peran
- [ ] A mengubah peran B menjadi **Pembaca** → di perangkat B setelah sync: keterangan "Kamu Pembaca di ruang ini…", tidak ada tombol Board baru / tambah kartu / tambah kolom / simpan kartu, kartu tidak bisa digeser, whiteboard terbuka dalam mode lihat. B **tetap bisa berkomentar**.
- [ ] Admin tidak bisa mengubah/mengeluarkan Pemilik; pilihan peran yang tampil tidak lebih tinggi dari perannya sendiri.
- [ ] A **Pindahkan kepemilikan** ke B → B menjadi Pemilik, A menjadi Admin.

## Notifikasi (akun B, izin notifikasi aktif)
- [ ] A menugaskan kartu ke B → notifikasi "A menugaskan "…" kepadamu" muncul di HP/PC B setelah sync. Ketuk → board kartu itu terbuka.
- [ ] A menyebut `@B` di komentar → notifikasi "menyebutmu".
- [ ] A memindah kartu tugas B ke kolom Selesai → notifikasi "menyelesaikan".
- [ ] Aksi B sendiri **tidak** memunculkan notifikasi di perangkat B. Baru bergabung ke ruang yang riwayatnya panjang **tidak** memunculkan banjir notifikasi lama.
- [ ] Android: notifikasi berada di channel **Ruang tim** (Pengaturan Android › Aplikasi › Lazy Breaker › Notifikasi).
- [ ] Windows: toast muncul walau jendela diperkecil ke tray.

## Keluar & dikeluarkan
- [ ] B **Keluar dari ruang** → kembali ke daftar ruang; board/whiteboard ruang itu hilang dari perangkat B; pemilih ruang kembali ke Ruang Pribadi.
- [ ] A **mengeluarkan** B saat B offline dengan perubahan belum terkirim → saat B online: pemberitahuan "Kamu tidak lagi menjadi anggota … N perubahan yang belum terkirim ikut dibuang", data ruang hilang dari perangkat B.
- [ ] Pemilik tidak bisa keluar sebelum memindahkan kepemilikan (tombol diganti keterangan).
- [ ] A **Hapus ruang** → semua anggota kehilangan ruang itu setelah sync.
