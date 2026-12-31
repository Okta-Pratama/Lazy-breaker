# 📜 History — Riwayat Pembuatan & Commit

> Entri **terbaru di atas**. Diperbarui setiap tugas yang menghasilkan commit (lihat `CLAUDE.md` §3.1).
> Format: tanggal · fase · judul → dibuat/diubah → commit → catatan.

---

## 2027-01-01 · Fase 10 · Asisten tahap A, jatah perorangan, donasi, dan Gemini (branch `feat/asisten-tahap-a`)
**Dibuat/diubah:**
- `packages/core/src/assistant/`: perintah tugas, jadwal, dan alarm yang dibaca di perangkat atau AI; urutan Gemini lalu DeepSeek (About #286, #288)
- `supabase/migrations/20270102000001_assistant_access.sql`: akses per kemampuan dan daftar jatah perorangan
- `apps/app/src/features/assistant/`: rancangan yang bisa diubah, persetujuan ulang, kontak donasi (About #287), dan Jatah Asisten
- `productivity`, `schedule`, `wakeup`: menambah tugas, jadwal, dan alarm tanpa formulir
- `docs/manual-tests/asisten.md`: 20 kalimat untuk dicoba dengan AI asli
**Commit:**
- `395f2d7` feat(assistant): perintah tugas, jadwal, dan alarm dengan akses per kemampuan
- `4fcd432` feat(app): tambah tugas, jadwal, dan alarm tanpa formulir
- `176fb7b` feat(assistant): rancangan tugas, jadwal, alarm, jatah perorangan, dan kontak donasi
- `4c33a59` feat(assistant): tanya Gemini dulu, pindah ke DeepSeek saat jatahnya habis
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1243, app 693, db 140, pgTAP 507 lulus; E2E 21 lulus, 2 dilewati. Layarnya dilihat di PC, HP, dan 320px, terang dan gelap, dengan jawaban AI tiruan. AI asli, Gemini, dan HP fisik belum dicoba. Belum di-push; migration dan fungsinya belum di cloud.

## 2027-01-01 · Fase 10 · Rencana Asisten yang minim risiko (branch `feat/kelola-pengguna`)
**Dibuat/diubah:**
- `docs/superpowers/plans/2027-01-01-asisten-semua-fitur.md`: pagar pengaman, batas, dan urutan tahap dari yang paling aman (About #285)
- Catatan Kelola Pengguna: sudah online, CI, Windows, dan Database di GitHub hijau
**Commit:**
- docs: commit dokumen ini sendiri
**Catatan:** Belum ada kode Asisten yang berubah; menunggu persetujuan pemilik. Commit ini belum di-push.

## 2027-01-01 · Fase 10 · Kelola Pengguna untuk admin (branch `feat/kelola-pengguna`)
**Dibuat/diubah:**
- `supabase/migrations/20270101000001_admin_users.sql`: daftar dan rincian pengguna, jatah Asisten per orang, admin, akun nonaktif, dan riwayat tindakan (About #283)
- `packages/core/src/admin/`, `packages/db/src/remote/admin-remote.ts`: bentuk data dan panggilannya
- `apps/app/src/features/users/`: halaman Pengguna dan rinciannya; `VillagePicture`; pesan masuk untuk akun nonaktif
- `docs/superpowers/plans/2027-01-01-asisten-semua-fitur.md`: rencana Asisten untuk semua fitur, belum dikerjakan (About #284)
**Commit:**
- `1cfdc4d` feat(db): kelola pengguna, jatah Asisten per orang, dan riwayat tindakan admin
- `eb8f088` feat(settings): halaman Pengguna untuk admin
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1157, app 681, db 140, pgTAP 494 lulus; E2E 21 lulus, 2 dilewati. Penolakan akun nonaktif dan jatah khusus dicoba terhadap Supabase lokal sungguhan. Migration-nya dikirim ke cloud (37/37 cocok), lalu branch di-push dan di-merge ke `main` (`7e8876e`) setelah persetujuan pemilik ("Ya, kirim").

## 2027-01-01 · Fase 10 · Asisten lewat AriaRouter (branch `feat/asisten`)
**Dibuat/diubah:**
- `apps/app/src/i18n/`: layar izin dan pesan admin menyebut AriaRouter (About #282)
- README, `docs/manual-tests/asisten.md`, `docs/blueprint/13-asisten.md`: `DEEPSEEK_BASE_URL`
**Commit:**
- `91ffeeb` feat(assistant): dukung AriaRouter dan sebutkan di layar izin
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1154 dan app 674 lulus. E2E 21 lulus. Fungsinya dipasang ulang di cloud, lalu branch di-push dan di-merge ke `main` (`aeaa759`) setelah persetujuan pemilik ("Ya, kirim"). Jawaban AI yang asli belum dicoba.

## 2027-01-01 · Fase 10 · Asisten menyebut sebab AI gagal (branch `feat/asisten`)
**Dibuat/diubah:**
- `packages/core/src/assistant/`: kunci ditolak dan saldo habis punya kode sendiri; "4 hari" dan "jam 10.30" bukan jumlah uang (About #281)
- `supabase/functions/assistant/`: spasi di sekitar kunci dibuang
- `apps/app/src/features/assistant/`: sebabnya tampil untuk admin saja; "Coba lagi" mengganti pesan yang gagal
**Commit:**
- `e042308` fix(assistant): sebut kunci atau saldo DeepSeek yang ditolak, dan jangan gandakan pesan saat dicoba lagi
- docs: commit dokumen ini sendiri
**Catatan:** Log fungsi online mencatat `http_401`, jadi `DEEPSEEK_API_KEY` di Supabase ditolak DeepSeek dan harus diganti pemilik. Tes core 1154, app 674, db 139 lulus (satu tes buku gagal saat semua tes berjalan bersamaan, lalu lulus tiga kali diulang). E2E tidak diulang. Belum di-push dan fungsinya belum dipasang ulang.

## 2027-01-01 · Fase 10 · Tabel dan fungsi Asisten di cloud (branch `feat/asisten`)
**Dibuat/diubah:**
- Project cloud `Lazy-breaker`: `20261231000001_assistant.sql` diterapkan (36/36 cocok) dan Edge Function `assistant` dipasang (About #280)
**Commit:**
- docs: commit dokumen ini sendiri
**Catatan:** Tidak ada kode yang berubah. Kunci DeepSeek dan pembacaan struk asli belum dicoba.

## 2026-12-31 · Fase 10 · Asisten tahap 1: struk dan uang (branch `feat/asisten`)
**Dibuat/diubah:**
- `packages/core/src/assistant/`: pembaca kalimat, prompt, pemeriksa jawaban, biaya, dan jatah (About #279)
- `supabase/migrations/20261231000001_assistant.sql`, `supabase/functions/assistant/`: jatah per hari, batas biaya, dan pintu ke DeepSeek
- `packages/db/src/remote/assistant-remote.ts`: panggilan dari aplikasi
- `apps/app/src/features/assistant/`: percakapan, layar izin, Pengaturan › Asisten, dan Jatah Asisten untuk admin
- `features/finance/lib/use-money-drafts.ts`: rancangan disimpan lewat jalur yang sama dengan formulir
- `docs/blueprint/13-asisten.md`, CLAUDE.md §9: aturan privasinya
**Commit:**
- `4f7c9cc` feat(assistant): baca kalimat uang, periksa jawaban DeepSeek, dan Edge Function-nya
- `d6f2a86` feat(db): jatah Asisten, pemakaian per hari, dan batas biaya dari admin
- `a335ec6` feat(app): layar Asisten, izin, dan Jatah Asisten untuk admin
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1153, app 672, db 139, pgTAP 451, dan E2E 21 lulus (satu tes papan tim gagal saat laptop tidur, lalu lulus dua kali diulang). Fungsinya dicoba di laptop dengan DeepSeek palsu; DeepSeek asli dan HP fisik belum. Migration dan fungsinya belum di cloud.

## 2026-12-31 · Fase 10 · Lampiran tugas dan keuangan tim siap di cloud (branch `feat/ux-awam`)
**Dibuat/diubah:**
- Project cloud `Lazy-breaker`: `20261229000001_card_attachments.sql` dan `20261229000002_space_money.sql` diterapkan lewat `supabase db push --remote` (dry-run dulu, disetujui pemilik); `migration list --remote` 35/35 cocok, ketiga tabelnya terbaca di cloud (About #278)
**Commit:**
- docs: commit dokumen ini sendiri
**Catatan:** Tidak ada kode yang berubah. Unggah lampiran dan nota terhadap cloud belum dicoba.

## 2026-12-31 · Fase 10 · Landing dengan jalan setapak dan tampilan asli aplikasi (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/landing/components/HeroScene.tsx`, `lib/sky-path.ts`: bukit, ayunan, dan matahari atau bulan di jam pengunjung (About #277)
- `components/Features.tsx`: empat fitur utama di sepanjang jalan setapak, empat fitur lain sebaris
- `components/{Devices,LandingSections}.tsx`: laptop dan HP berisi tampilan asli aplikasi, penutup dengan pondok
- `brand/landing/*`: gambar goresan dibuat dari `shared/pictures`; `e2e/landing-shot.spec.ts` membuat tampilan aplikasinya (id dan en)
- `TodayLine.tsx` (kamar dan garis hari) dihapus
**Commit:**
- `23aa44d` feat(landing): satu jalan setapak dengan gambar berwarna dan tampilan asli aplikasi
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1133, app 661, ui 63, dan 21 tes E2E lulus; lint, tipe, dan build web berhasil. Dilihat di sembilan ukuran layar dari 320 sampai 2560 px, siang dan malam, id dan en. Kelancaran gerakannya belum dicoba di HP fisik.

## 2026-12-31 · Fase 10 · Masuk, Pengaturan, dan semua halaman rincian dengan gambar sendiri (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `shared/pictures/*`, `PictureHead`, `SectionPicture`, `Page` (`picture`, `figure`, `above`): kepala halaman dengan gambar khas tiap topik (About #275)
- `shared/SettingRows`, `SelectField`: isian berupa baris, bukan kotak (About #276)
- `features/auth`, `onboarding`: pondok kayu di halaman masuk dan daftar
- Rincian tugas, jadwal, rapat, catat uang, alarm, Waktu Santai, layar pagi, Saran mingguan, Tim, buku, dan panel kecil
- `AmountField` diganti `AmountHead`; `MainPanel` dihapus karena tidak dipakai lagi
**Commit:**
- `7ba86d5` feat(ui): gambar tiap topik, kepala halaman bergambar, dan baris isian
- `e0d6fc4` feat(app): masuk, daftar, dan langkah awal dengan pondok kayu
- `f66a503` feat(schedule): rincian jadwal, rapat, dan formulirnya bergambar
- `0a31de2` feat(productivity): rincian tugas dan catatan waktu berupa baris
- `e0bc1e0` feat(finance): catat uang dengan nominal besar dan toples pos
- `5bec58b` feat(guard): Waktu Santai, alarm, dan layar pagi dengan gambar sendiri
- `591b011` feat(settings): bagian pengaturan bergambar dan panel kecil seragam
- `afcde32` feat(app): Tim, Saran mingguan, dan buku memakai kepala bergambar
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1133, app 661, ui 63, dan 21 tes E2E lulus; lint, tipe, dan build web berhasil. Dilihat di lebar 1440, 820, 390, dan 320 px, dengan akun sementara; tema gelap dilihat di 1440 dan 390 px. Belum dicoba di HP fisik (langkahnya di `docs/manual-tests/perapian-ui.md`). APK tidak dibangun ulang karena tidak ada kode native yang berubah.

## 2026-12-31 · Fase 10 · Produktif dengan gunung, jalan setapak, rak kayu, dan kartu berkotak (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/productivity/day-tasks.ts`: hitungan "tugas hari ini" (selesai, bertenggat, sedang dikerjakan, terlambat)
- `features/productivity/components/{ClimbHero,MountainScene,TodayCount}.tsx`: pendakian tugas hari ini di papan pribadi dan tim (About #273)
- `CardTile.tsx`, `BoardView.tsx`, `column-class.ts`, `TeamTasksColumn.tsx`: kartu berkotak, foto dan nama yang mengerjakan di papan tim, kolom bersusun di HP (About #274)
- `features/schedule/components/DayTrail.tsx`: jalan setapak di tampilan Hari
- `shared/{Plank,shelf-class,ShelfItem}`, `NotebookCover`, `BookCover`: rak kayu dan sampul berwarna rata
**Commit:**
- `d4d8815` feat(core): hitungan tugas hari ini untuk pendakian di Produktif
- `41d6ddc` feat(books): buku, papan tulis, dan bacaan berdiri di rak kayu
- `cf449a5` feat(schedule): jadwal per hari jadi jalan setapak dengan bendera di kegiatan sekarang
- `a051cd7` feat(productivity): pendakian tugas hari ini dan kartu berkotak dengan nama yang mengerjakan
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1133, app 661, ui 61, dan 21 tes E2E lulus; lint, tipe, dan build web berhasil. Dilihat di lebar 1440, 820, 390, dan 320 px, terang dan gelap, dengan akun sementara. APK tidak dibangun ulang karena tidak ada kode native yang berubah. Menggeser tugas dicoba dengan mouse, belum dengan jari di HP fisik.

## 2026-12-31 · Fase 10 · Tema biru dan langit dengan warna alam (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/ui/src/styles/theme.css`: tombol biru, panel langit muda, tulisan biru tua, tema gelap biru malam (About #271); warna alam untuk gambar tiap halaman (About #272)
- `SkyScene` (matahari, bukit, pohon), `AlarmDial`, `MoneyJar`, `Plant`, sampul buku dan profil, landing, email akun, pembaca EPUB
- `android/.../values/guard_colors.xml`: layar kunci dan alarm biru malam
- `packages/core/src/productivity/session.ts`: sesi yang lupa dimatikan tanpa aplikasinya disentuh lagi berakhir satu detik sesudah mulai, karena server menolak yang nol detik
**Commit:**
- `5d066eb` fix(core): sesi yang lupa dimatikan tanpa disentuh tidak lagi ditolak server
- `d7527ab` feat(android): layar kunci dan alarm memakai warna biru malam
- `1b1c83d` feat(ui): tema biru dan langit dengan warna alam di gambar tiap halaman
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1128, app 657, ui 61 lulus; lint, tipe, build web, unit Android, dan APK debug berhasil. Dilihat di 16 halaman pada PC dan HP, terang dan gelap, dengan akun sementara. Layar kunci dan alarm Android belum dilihat di HP.

## 2026-12-31 · Fase 10 · Pemberitahuan dengan kotak surat, notifikasi bertombol, dan logo baru (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/notices/notices.ts`: kelompok Baru, Jadwal hari ini, Sudah dibaca (About #269)
- `features/notices/components/{Mailbox,Stamp,ReminderSettingsLink}.tsx` dan `NoticeList.tsx`: kotak surat, perangko, daftar terkelompok
- `packages/platform/src/adapters/android/notifications.ts`: gambar per jenis, tombol per jenis, satu pendengar native untuk semua
- `features/productivity/components/TaskReminderActions.tsx` dan formulir uang keluar: Tandai selesai dan Catat sudah dibayar dari notifikasi
- `shared/Logo.tsx`, `scripts/generate-icons.js`, ikon web/Android/Windows, splash: simbol putih di lingkaran biru (About #270)
**Commit:**
- `1c137cb` feat(core): kelompok pemberitahuan dan tombol di pengingat tugas dan tagihan
- `7596fb3` feat(android): notifikasi bergambar, tombol per jenis, dan satu pendengar untuk semua
- `7488632` feat(notices): Pemberitahuan dengan kotak surat, tandai selesai dan catat tagihan dari notifikasi
- `5587b34` feat(ui): logo putih di lingkaran biru untuk aplikasi, web, Android, dan Windows
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1128, app 657, platform 56, ui 59, db 137, Rust 59, dan unit Android lulus; lint, tipe, build web, dan APK debug berhasil. Di emulator Android layar pembuka biru, logo di panel notifikasi, warna, gambar, dan tombolnya terdaftar di sistem; menekan tombolnya belum dicoba karena emulatornya macet. Belum dicoba di HP fisik.

## 2026-12-31 · Fase 10 · Perkembangan dengan kebun fokus (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/productivity/plant.ts`: tinggi tanaman tiap hari dan garis targetnya (About #268)
- `features/productivity/components/{Plant,FocusGarden,FocusTypes}.tsx`: gambar tanaman, kebunnya, dan waktu tiap jenis; Target, Skor, peta, jam, dan Unduh tanpa kartu
- `features/coach/components/CoachRow.tsx` menggantikan `CoachSummary`; `shared/Headline.tsx` dipakai bersama Keuangan
- Dihapus karena tidak dipakai lagi: `shared/Ruler.tsx` dan `packages/core/src/ruler/`
**Commit:**
- `a804554` feat(core): tinggi tanaman dan garis target di kebun fokus
- `6bd91bb` feat(productivity): Perkembangan dengan kebun fokus, tanpa kartu
- `28c59d9` refactor(core): hapus hitungan garis ukur yang tidak dipakai lagi
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1126, app 653, platform 56, ui 59, db 137 lulus; lint, tipe, dan build bersih; tes browser Produktif dan sidebar lulus. Dilihat di 1440, 1024, 820, 390, dan 320 px, tema gelap, minggu lalu, dan akun baru, dengan akun sementara. Belum dicoba di HP fisik.

## 2026-12-31 · Fase 10 · Halaman sebelumnya tanpa kartu putih (branch `feat/ux-awam`)
**Dibuat/diubah:**
- Hari Ini, Alarm & Kunci, Tambah alarm, dan Pemberitahuan: bagiannya langsung di latar, dipisah judul, jarak, dan garis tipis (About #267)
- `shared/card.ts` jadi `shared/scene-button.ts`: kartu putihnya dihapus, tombol di bidang biru tetap
**Commit:**
- `3d779c2` refactor(ui): Hari Ini, Alarm & Kunci, dan Pemberitahuan tanpa kartu putih
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 654 lulus; lint, tipe, dan build bersih; tes browser sidebar, jadwal, tim, dan Produktif lulus. Dilihat dengan akun sementara di PC dan HP, tema gelap, dan akun baru. Belum dicoba di HP fisik.

## 2026-12-31 · Fase 10 · Keuangan dengan toples, tanpa kartu (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/finance/jar.ts`: berapa baris koin di toples sebuah pos (About #266)
- `features/finance/components/{MoneyJar,PocketShelf,SeeAll}.tsx`: gambar toples, raknya, dan tautan "Lihat semua"; `PocketRows` diganti `PocketShelf`
- `features/finance/components/{FinancePanel,HistoryRows,GoalGauge}.tsx`, `routes/FinancePage.tsx`: angka utama di latar, Riwayat dua baris, bilah halus, tanpa kartu
- `packages/ui`: warna toples di `theme.css`
**Commit:**
- `03469fa` feat(core): isi toples pos keuangan
- `2194d38` feat(finance): Keuangan dengan rak toples, tanpa kartu
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1128, app 654, platform 56, ui 59, db 137 lulus; lint, tipe, dan build bersih; tes browser sidebar dan jadwal lulus. Dilihat di 1440, 820, 390, dan 320 px, juga gelap, nominal ratusan juta, sub-pos lewat batas, dan saat belum ada uang masuk, dengan akun sementara.

## 2026-12-31 · Fase 10 · Alarm & Kunci dengan jam beker (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/wakeup/sleep-span.ts`: tidur yang diakhiri sebuah alarm (About #265)
- `features/wakeup/components/{AlarmHero,AlarmDial}.tsx`: kartu alarm berikutnya dengan jam beker dan waktu tidur
- `features/wakeup/components/{AlarmOverview,WakeHistory,AlarmForm,AlarmEditor}.tsx`: kartu Alarm, dan halaman Tambah alarm dengan jam besar
- `features/guard/components/{LockSection,SilenceSection}.tsx`: kartu Waktu Santai dengan lama tiap aplikasi dipakai, kartu Senyap satu sakelar
- `shared/{card,Bar}`: kartu putih dan bilah halus dipakai bersama Hari Ini (dulu `today-card`)
- `packages/ui`: sakelar menyala berwarna biru; warna jam beker di `theme.css`
- Dihapus: `LeisureGauge`
**Commit:**
- `a4f9c91` feat(core): lama tidur sebelum alarm bangun
- `14ae1da` feat(ui): sakelar yang menyala berwarna biru
- `fb9aa05` feat(guard): Alarm & Kunci dengan jam beker, waktu tidur, dan kartu yang lebih jelas
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1125, app 653, platform 56, ui 59, db 137 lulus; lint, tipe, build, tes dan build Android bersih; tes browser sidebar, jadwal, tim, dan Produktif lulus. Dilihat di 1440, 820, 390, dan 320 px, juga gelap, saat dimatikan sementara, dan saat belum ada alarm, dengan akun sementara. Belum dicoba di HP fisik.

## 2026-12-31 · Fase 10 · Pemberitahuan (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/notices/`: daftar pemberitahuan (gabung dengan rencana, urut, belum dibaca, saringan, per hari) (About #264)
- `apps/app/src/app/data/notices.ts`: catatan dan tanda dibaca di Dexie `kv`, per perangkat
- `features/notices/`: halaman `/notices`, panel di samping sidebar, lonceng dengan angka
- `features/schedule/lib/{reminders,use-reminders}.ts`: pengingat dicatat sebelum memeriksa izin; tulisan di layar HP diawali jenisnya; ketukan pada pengingat tugas membuka kartunya
- `features/spaces/lib/team-notices.ts`: kabar tim untuk notifikasi HP dan daftar
- `packages/core/src/finance/reminders.ts`: nominal tagihan bila posnya berjumlah tetap; saluran `uang` dan `tugas` di port notifikasi
**Commit:**
- `fe7ef5e` feat(core): daftar pemberitahuan (gabung, urut, belum dibaca, per hari)
- `b08ed8c` feat(schedule): pengingat menyebut jenisnya, dicatat untuk Pemberitahuan, saluran uang dan tugas sendiri
- `1a9c47d` feat(app): halaman dan panel Pemberitahuan dengan lonceng di sidebar dan Hari Ini
- docs: commit dokumen ini sendiri
**Catatan:** Tes core 1119, app 652, platform 56, ui 59, db 137 lulus; lint, tipe, dan build bersih; tes browser sidebar, jadwal, tim, tracking tim, dan Produktif lulus. Dilihat di 1440, 820, 390, dan 320 px, juga gelap, dengan akun sementara yang dibuka dua hari berturut-turut (jam tiruan). Notifikasi di layar HP belum dicoba di HP fisik.

## 2026-12-31 · Fase 10 · Tombol Catat waktu lebih kecil (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/productivity/components/TrackTime.tsx`, `features/schedule/components/TodayNow.tsx`: lingkaran besar di kartu langit jadi tombol pendek di bawah judul (About #263)
- `shared/TimeRing.tsx`: lingkaran di baris tugas 32 px, gambarnya dipakai bersama lewat `RingMark`
- `features/notebooks/components/OpenNotesButton.tsx`: ukurannya disamakan
**Commit:**
- `e61ff2e` feat(today): Catat waktu jadi tombol pendek di bawah judul, lingkaran tugas mengecil
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 644 lulus; lint dan tipe bersih; tes browser Produktif, jadwal, dan tim lulus. Dilihat di 1440, 390, dan 320 px, siang dan malam. Belum dicoba di HP fisik.

## 2026-12-30 · Fase 10 · Hari Ini memakai desain Langit (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/schedule/components/{SkyScene,TodayNow,TodayNext}.tsx`: kegiatan sekarang di atas langit yang mengikuti jam, lalu daftar Berikutnya dengan sholat sebaris (About #262)
- `packages/core/src/sky/`: letak matahari dan bulan menurut jam
- `shared/{TimeRing,SummaryNumber}.tsx`: lingkaran waktu dengan garis halus, angka besar dengan bilah
- `packages/ui/src/styles/theme.css`: latar putih kebiruan dan warna langit; menu aktif biru di sidebar dan menu bawah
- `shared/DoneToggle.tsx`: bidang sentuh lingkaran tugas kembali 44 px di kolom sempit
- Dihapus: `TodayFlow`, `Rail`
**Commit:**
- `72f553c` feat(today): Hari Ini memakai desain Langit dengan kartu putih dan angka besar
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 644 lulus; lint, tipe, dan build bersih; tes browser Produktif, jadwal, tim, dan sidebar lulus. Dilihat di 1440, 1024, 390, dan 320 px pada pagi, siang, sore, dan malam, terang dan gelap. Belum dicoba di HP fisik.

## 2026-12-30 · Fase 10 · Hari Ini jadi Alur hari (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/schedule/components/{TodayFlow,TodayNow,Rail}.tsx`: satu garis dari atas ke bawah menggantikan panel lebar, garis hari, dan daftar terpisah (About #261)
- `shared/TimeRing.tsx`, `features/productivity/{components/TrackTime,components/TrackCard,lib/tracking}`: lingkaran pencatat waktu untuk Belajar, tugas tim, dan waktu luang
- `features/productivity/components/AddTaskButton.tsx`, `lib/add-quick-task.ts`: tombol cepat Tugas; `shared/SummaryRow.tsx`: baris Ringkasan
- Kategori jadwal **Belajar**; panduan pengguna baru jadi empat langkah
- Dihapus: `DayRuler`, `TodayNext`, dan `dayRuler` di core (tidak dipakai lagi)
**Commit:**
- `1824fb9` feat(today): Hari Ini jadi Alur hari, waktu dicatat lewat lingkaran, kategori Belajar
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 643 lulus; lint, tipe, dan build bersih; tes browser Produktif, jadwal, dan tim lulus. Dilihat di 1440, 1024, 390, dan 320 px, terang dan gelap. Belum dicoba di HP fisik. Akun lokal pemilik diisi data contoh (id berawalan `da7a0000`).

## 2026-12-30 · Fase 10 · Pengaturan disusun ulang, rencana asisten AI (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `shared/SettingsPage.tsx`, `shared/SettingRows.tsx`, `shared/settings-sections.ts`: daftar bagian di kiri dan bentuk baris yang sama di semua setelan (About #260)
- `features/settings/`: bagian Umum, Pengingat, Akun & data; daftar HP menulis pilihan yang sedang berlaku
- `features/{schedule,productivity,finance,guard,coach}/`: isi dipindah ke bagiannya, kalimatnya diperjelas; alamat lama dialihkan
- `docs/superpowers/plans/2026-12-30-asisten-ai.md`: rencana chat dan foto struk dengan DeepSeek, menunggu persetujuan
**Commit:**
- `caa9198` feat(settings): Pengaturan jadi sembilan bagian dengan daftar di kiri dan kalimat lebih jelas
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 638 lulus; lint, tipe, dan build bersih; tes browser 7 lulus (offline, sidebar, Produktif, jadwal, Realtime pribadi, buku). Dilihat di 1440, 1024, 390, dan 320 px, terang dan gelap. Belum dicoba di HP fisik.

## 2026-12-30 · Fase 10 · Sidebar lebih rapi (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `app/layout/Sidebar.tsx`: paling banyak satu daftar terbuka, hanya selama ditunjuk; penanda biru untuk bagian yang aktif; Pengaturan menetap di bawah (About #259)
- `e2e/sidebar.spec.ts`: daftar menutup saat pindah, dan menu yang lewat di bawah kursor diam tidak ikut terbuka
**Commit:**
- `60f6879` feat(ui): sidebar hanya membuka bagian yang ditunjuk, Pengaturan menetap di bawah
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 637 lulus; lint, tipe, dan build bersih; tes browser sidebar lulus. Dicoba dengan dua tim, tema terang dan gelap, 1440 px. Saat satu daftar menutup, menu di bawahnya masih naik.

## 2026-12-30 · Fase 10 · Tugas jadi satu tampilan, bagian menu saat ditunjuk (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/productivity/`: pilihan Daftar/Papan dihapus; tulis cepat di atas papan; `TeamTasksColumn.tsx` untuk tugas dari tim (About #257)
- `app/layout/Sidebar.tsx`: bagian Produktif dan tiap tim terbuka saat ditunjuk atau lewat keyboard (About #258)
- `shared/Page.tsx`: nama bagian di samping judul halaman
**Commit:**
- `d38476a` feat(productivity): daftar dan papan tugas jadi satu tampilan
- `29987b1` feat(ui): bagian Produktif dan tim terbuka di sidebar saat ditunjuk
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 637 lulus; lint, tipe, dan build bersih; tes browser 17 lulus (Produktif, sidebar, tim, jadwal, buku, bingkai, tracking). Dilihat di 1440, 820, 390, dan 320 px. Belum dicoba di HP fisik.

## 2026-12-30 · Fase 10 · Isi landing dirapikan (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/landing/`: lima fitur lain di bawah tiga gambar, kalimat Web dan penutup baru, tulisan "Jarak antargaris" dihapus (About #256)
- `e2e/landing-shot.spec.ts`: pembuat tangkapan layar Hari Ini, **belum dipasang** (menunggu desain aplikasi selesai)
**Commit:**
- `38b6974` feat(ui): landing menyebut semua fitur, kalimat Web dan penutup diperbaiki
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 637, core 1117, db, ui, dan platform lulus; lint, tipe, dan build bersih; tes browser sidebar lulus. Dilihat di 1440 dan 390 px.

## 2026-12-30 · Fase 10 · Landing dipercantik (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `brand/landing/art.html`, `assets/art.json`: gambar `awake` (kamar pagi) dan `devices` (laptop, komputer, HP), dengkur, dan nama goresan yang bergerak
- `Sketch`, `Features`, `LandingSections`, `paper.css`: gambar digores saat terlihat, kertas ditempel selotip, unduhan dua kolom, penutup berdiri di atas garis kaki halaman (About #255)
**Commit:**
- `a6f82f1` feat(ui): gambar kamar pagi, gambar perangkat, dan gerakan halus di landing
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 637, core 1117, db, ui, dan platform lulus; lint, tipe, dan build bersih; tes browser sidebar lulus. Satu tes buku catatan sempat melewati batas 5 detik saat dua bagian tes berjalan bersamaan, lulus saat diulang. Dilihat di 320, 390, 820, dan 1440 px; gerakannya dicek di 1280 px. Belum dicoba di HP fisik.

## 2026-12-30 · Fase 10 · Landing lebih putih dan lebih ringkas (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/landing/paper.css`, `assets/art.json`, `brand/landing/art.html`: kertas putih tulang, kuningnya hanya di sebagian pinggir (About #253)
- Dihapus: `DayWalk`, `DayExamples`, `GuardDemo`, bagian Privasi, beserta teks dan tesnya (About #254)
**Commit:**
- `8118a14` style(ui): kertas landing putih tulang, kuningnya hanya di sebagian pinggir
- `1d50f20` refactor(ui): hapus contoh satu hari dan bagian privasi dari landing
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 637 (12 lebih sedikit karena tes bagian yang dihapus ikut hilang), core 1117, db 137, ui 59, platform 56 lulus; lint, tipe, dan build bersih; tes browser sidebar lulus. Dilihat di PC (1440 px) dan HP (390 px). Belum dicoba di HP fisik.

## 2026-12-29 · Fase 10 · Landing page kertas tua dan goresan tangan (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/landing/`: tema `paper.css`, `Sketch` (gambar, bingkai, garis), `Features` (tiga gambar), `TodayLine` jadi kamar dengan garis hari dan jam dinding sungguhan; semua bagian lain ikut gaya yang sama (About #252)
- `apps/app/brand/landing/`: pembuat gambar dan kertasnya
- Semua teks landing dan slogan ditulis ulang, Indonesia dan Inggris
**Commit:**
- `c2244ef` feat(ui): landing page bergaya kertas tua dan goresan tangan dengan teks baru
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 649, core 1117, db 137 lulus; lint, tipe, dan build bersih; tes browser sidebar lulus. Satu tes kecepatan di core sempat gagal saat komputer sibuk, lulus saat diulang sendiri. Dilihat di 320, 390, 820, dan 1440 px, juga dengan tema perangkat gelap. Belum dicoba di HP fisik.

## 2026-12-29 · Fase 10 · Keuangan tim (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `supabase/migrations/20261229000002_space_money.sql`: `space_projects`, `space_money`, bucket `space-receipts`, pembersih file yatim mengenal nota (**baru di lokal, belum di cloud**)
- `packages/core/src/finance/team-money.ts`: sisa tim, per project, anggaran, dan CSV; izin `add_deposit` dan `manage_money`
- `features/team-money/`: `TeamMoneyPanel`, `EntrySheet`, `ProjectSheet`; bagian Keuangan di sidebar dan halaman tim (About #251)
- Dua tes lama dibuat menunggu layar: detail tugas dan ganti akun
**Commit:**
- `fa31e15` feat(db): project dan catatan uang tim, nota, dan aksesnya
- `c8d109f` feat(core): hitungan sisa dan anggaran uang tim, izin mencatat
- `c18a9db` test(app): tes ganti akun menunggu halaman tampil dulu
- `1556082` feat(spaces): halaman Keuangan di tim
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 649, core 1117, db 137, database 422 lulus; tes browser Produktif, sidebar, ruang tim, tracking lulus. Dicoba dengan dua akun di browser: setoran dan nota anggota sampai ke pemilik tanpa muat ulang. Dilihat di 320, 390, dan 1600 px. Belum dicoba di HP fisik.

## 2026-12-29 · Fase 10 · Papan dan isi tugas ala Trello, lampiran, beberapa checklist (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `supabase/migrations/20261229000001_card_attachments.sql`: tabel lampiran, bucket `card-files`, pembersih file yatim mengenal lampiran (**baru di lokal, belum di cloud**)
- `CardForm`, `CardDetail`: jendela lebar dua kolom; `CardAttachments`, `CardChecklists`, `lib/attachments.ts`, `lib/card-files.ts`
- `CardTile`: sampul dari gambar lampiran, tanda deskripsi, jumlah lampiran, checklist penuh; `AddColumn`, `BoardView`: tambah list dan tugas lebih jelas
- `TeamTimer`: timer di atas papan tim, sama dengan halaman pribadi
- `packages/core`: `parseChecklists`, `checklistRows`
**Commit:**
- `c118425` feat(db): lampiran tugas
- `eb1a45d` feat(core): beberapa checklist berjudul
- `193be4a` feat(productivity): papan dan isi tugas ala Trello, timer di halaman tim
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 644, core 1108, db 137, database 398 lulus. Tes browser 15 lulus; satu tes papan tulis (Komponen induk) sempat gagal sekali di rangkaian penuh, lalu lulus tiga kali saat dijalankan sendiri. Dilihat di 390 dan 1600 px. Belum dicoba di HP fisik.

## 2026-12-29 · Fase 10 · Satu rak buku dan papan tulis, bagian tim di sidebar (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/productivity/components/ShelfPanel.tsx` + `lib/shelf.ts`: satu rak dengan satu tombol Tambah, dipakai di Produktif dan tim (About #247); `NotebookTile`, `WhiteboardTile`, `NewNotebook`, `NewWhiteboard`, `shared/ShelfItem`; `NotebooksPanel` dan `WhiteboardsPanel` dihapus
- `Sidebar`: Tugas, Rapat, Buku di bawah tim yang dibuka; `TeamHome` selebar layar (About #248)
- `TeamPanel` + `TeamSettings`: anggota dan pengaturan satu panel; `SpaceDetail` dan `SpaceSettingsPage` dihapus, alamat lamanya dialihkan
- `filterCards` menerima orang; Saring dan kartu tugas menampilkan foto anggota (`MemberFaces`)
**Commit:**
- `8325cd4` feat(core): saringan tugas menurut orangnya
- `207a3fa` feat(spaces): satu rak, bagian tim di sidebar, panel anggota
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 641 lulus; tes browser 17 lulus (tim, tracking, produktif, papan tulis, buku, sidebar). Dilihat di 320, 390, 820, 1440, dan 1845 px. Belum dicoba di HP fisik.

## 2026-12-29 · Fase 10 · Satu papan otomatis untuk setiap tim (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/productivity/lib/use-team-board.ts` + `ensureTeamBoard`: papan tim dibuat sendiri, sekali saja (About #246)
- `SpaceBoard`: tim tanpa Papan baru dan pilihan papan; di HP tombol Saring sebaris dengan saringan orang
- Rincian tugas, Hari Ini, dan Rapat menulis nama tim, bukan "Papan Utama"
**Commit:**
- `02bd1f9` feat(productivity): tiap tim langsung punya satu papan
- docs: commit dokumen ini sendiri
**Catatan:** Tes app 638 lulus; E2E `spaces`, `productivity`, `teamtrack` lulus. Dua perangkat pemilik yang membuka tim lama bersamaan menghasilkan satu papan di server lokal. Tes profil yang sesekali gagal (tidak menunggu halaman) dibetulkan.

## 2026-12-29 · Fase 10 · Buku catatan jadi folio bergaris (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/notebook/page.ts`: kertas 716 × 1099 satuan (215 × 330 mm), 37 baris; tulisan utama buku lama melebar saat dibaca (About #245)
- `features/notebooks`: laptop satu halaman besar yang digulir, dua halaman hanya di layar lebar; di HP halaman membesar saat menulis; gambar dan papan sisipan lebih besar
- Cetak: `@page` folio, dan `PrintPlugin.kt` memakai ukuran folio
**Commit:**
- `31fe1b9` feat(books): kertas buku jadi folio bergaris 37 baris
- docs: commit dokumen ini sendiri
**Catatan:** Tes unit 1.992 lulus, E2E `notebooks` lulus, lint, typecheck, build web, dan build Android bersih. PDF dari Chromium dua halaman 215 × 330 mm. HP fisik belum dicoba.

## 2026-12-29 · Fase 10 · Timer menyatu dengan papan, tim punya halaman sendiri (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core`: `workingColumn` = kolom tujuan saat timer sebuah tugas dimulai
- `features/productivity`: tab Tugas berisi `TimerPanel`, Daftar atau Papan (`SpaceBoard`), dan `TodayFocus`; halaman `/focus/log` dan `/spaces/:id` (`TeamHome`); alamat papan lama dialihkan (About #243, #244)
- `features/spaces`: halaman `/spaces` (timku, buat, gabung); pemilih ruang dan `active-space-store` dihapus
- `app/layout`: daftar tim di sidebar dan Lainnya
- Dihapus karena diganti: `StartForm`, `BoardList`, `FocusSettingsButton`, `SpaceSwitcher`, `SpacePage`
**Commit:**
- `634d00b` feat(core): kolom tujuan saat timer sebuah tugas dimulai
- `2a88df7` feat(productivity): timer dan papan tugas di satu tab, tiap tim punya halaman sendiri, pemilih ruang dihapus
- `9bf5775` docs: timer di tab Tugas, halaman tim, dan keputusan #243 sampai #244
**Catatan:** Tes unit 1.991 lulus (core 1.102, platform 56, db 137, ui 59, app 637), lint, typecheck, dan build bersih. Layarnya dilihat dengan data contoh di 320, 390, dan 1280 px, gelap, dan huruf 200%. E2E 21/21 lulus terhadap Supabase lokal, termasuk `productivity`, `spaces`, dan `teamtrack` yang disesuaikan dengan alur baru.

## 2026-12-29 · Fase 10 · "Datamu belum lengkap" di website (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `apps/app/src/app/FirstSync.tsx`: kendala server punya kalimat sendiri, tidak lagi "Internet terputus" (About #242)
**Commit:**
- `338f193` fix(app): data akun yang gagal diambil karena server tidak lagi disebut internet terputus
- docs: commit dokumen ini sendiri
**Catatan:** `main` (PR 17, 2026-12-26) memuat aplikasi baru, sedangkan cloud belum punya 6 tabelnya, jadi setiap unduhan pertama gagal. 12 migration dikirim ke cloud hari yang sama atas izin pemilik, dan semua tabel sudah terbaca. Tes unit 1.983 lulus. Tes browser tidak dijalankan karena Docker mati.

## 2026-12-26 · Fase 10 · Uji pemakaian halaman Pengaturan (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/settings`: halaman depan dengan Akun, Fitur, Tampilan, dan Aplikasi; Keluar, tema, bahasa, dan zona waktu langsung di sana; email dan kata sandi di lembar; perubahan yang ditolak disebut nama dan sebabnya; pengingat, izin, dan bantuan yang dirapikan (About #235, #237 sampai #239)
- `features/schedule`, `features/productivity`: isi Pengaturan Produktif di satu halaman, dipilih dari daftar dan langsung tersimpan (About #234 sampai #236), dan pertanyaan zona waktu di Hari Ini (About #237)
- `packages/db`: waktu sinkron terakhir disimpan di `kv`
- `features/onboarding`: langkahnya menunggu pengaturan akun terunduh (About #240)
- `features/spaces`, `wakeup`, `books`, `schedule`: halaman "tidak ditemukan" dengan sebab dan tombol (About #241)
- `apps/app/src/shared/`: `RowArrow`, `ZoneSelect`, `time-zones`; tombol ikon di kepala halaman pindah baris saat huruf besar
- Dihapus karena diganti: `AccountPage`, `AppearancePage`, `ScheduleSettingsPage`, `LoginSection`, `SignOutCard`, `DeadItem`, `ProductivitySettingsSections`, `ProductiveSettingsTabs`
- `docs/`: hasil uji, daftar kekurangan (T86 baru), blueprint 03, 05, dan 09, dan panduan uji `pengaturan.md`
**Commit:**
- `93f1829` feat(db): waktu sinkron terakhir diingat di perangkat, jadi tetap benar saat dibuka tanpa internet
- `9f8ec71` fix(app): jadwal, rapat, alarm, buku, dan undangan yang tidak ditemukan menyebut sebabnya dan punya tombol keluar
- `052af82` fix(onboarding): langkahnya menunggu pengaturan akun terunduh, jadi Lanjut tidak lagi mati selamanya
- `f838381` feat(settings): Pengaturan dengan Keluar, tema, dan zona waktu di halaman depan, Produktif jadi satu halaman, dan keadaan penyimpanan apa adanya
- docs: commit dokumen ini sendiri
**Catatan:** 42 temuan, 40 selesai. Dua menunggu pemilik: hapus akun (G23) dan alamat email bantuan (G34). Tes unit 1.982 dan tes browser 21 lulus. Belum dicoba di HP fisik, dan email ganti kata sandi baru dicoba di kotak surat lokal. Keenam halaman di sidebar selesai, menunggu tinjauan pemilik.

## 2026-12-26 · Fase 10 · Uji pemakaian halaman Perkembangan (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/productivity`: Perkembangan dengan satu panel, tujuh hari terakhir atau minggu lalu, target yang diketuk untuk diubah, skor yang menyebut alasannya, 12 minggu dan jam fokus yang bisa dibaca tanpa mouse, dan unduhan dengan kabar (About #226 sampai #228, #232, #233)
- `features/coach`: Saran mingguan (dulu AI Coach) dengan persetujuan yang lebih jelas, saran yang menulis perubahannya dan bisa diurungkan, laporan lama untuk dibaca, dan "Buat sekarang" yang bertanya dulu (About #229 sampai #231)
- `packages/core`: `productivity/progress.ts` baru, skor dengan bangun tepat waktu dan Waktu Santai, minggu yang dibaca laporan; bundle Edge Function dibuat ulang
- `apps/app/src/shared/`: `DayColumns` dibaca dengan tombol panah, judul halaman berhenti membesar sebelum keluar layar, `BackState.saved`
- Dihapus karena diganti: `StatsCharts`, `StatsSection`, `TargetRing`, `ScoreBreakdown`, `CoachSettingsCard`, `OptInCard`, `Toggle`
- `docs/`: hasil uji, daftar kekurangan, blueprint 04, 05, dan 09, dan panduan uji manual mengikuti layar yang baru
**Commit:**
- `839993e` feat(core): waktu fokus tujuh hari dengan pembandingnya, peta 12 minggu, jam fokus, dan skor yang ikut menghitung bangun dan Waktu Santai
- `5e8b083` feat(core): laporan mingguan yang dibuat Senin sampai Rabu membaca minggu sebelumnya, lengkap
- `c6f4970` feat(app): batang per hari dibaca dengan tombol panah, judul panjang tidak keluar layar saat huruf besar, dan asal halaman tahu formulirnya tersimpan
- `ef776e9` feat(productivity): Perkembangan dengan tujuh hari terakhir, target yang diubah di tempat, dan rincian skor yang menyebut alasannya
- `377dfc3` feat(coach): Saran mingguan yang menulis perubahan persisnya, bisa diurungkan, dan jadwalnya baru diterapkan setelah disimpan
- docs: commit dokumen ini sendiri
**Catatan:** 28 temuan, semuanya selesai di aplikasi. Tes unit 1.955 dan tes browser 21 lulus. Laporan yang benar-benar ditulis AI dan aturan minggu di server belum terbukti: kunci dan fungsinya belum di cloud. Recharts tidak dipakai lagi, paketnya menunggu keputusan pemilik.

## 2026-12-26 · Fase 10 · Uji pemakaian halaman Alarm & Kunci (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/wakeup`: panel alarm berikutnya, daftar semua alarm, formulir alarm yang menyebut kapan berbunyi, tombol Dengarkan, riwayat bangun, dan izin yang hanya menanyakan yang kurang (About #218, #219, #224)
- `features/guard`: kunci aplikasi dan HP senyap di halaman yang sama, halaman Waktu Santai dengan tujuh batang, batas per aplikasi di lembar, dan pengaturan berupa kalimat (About #218, #221 sampai #223)
- `packages/core/src/wakeup`: daftar alarm menurut waktu bunyinya, alarm sekali yang mati sesudah lewat, dan nada contoh untuk web
- `packages/ui`, `apps/app/src/shared/`: fokus kembali ke pembukanya, sakelar yang terlihat saat mati, panel utama dan langkah izin yang dipakai bersama, baris yang turun saat huruf besar (About #225)
- Android dan Windows: istilah di notifikasi, layar kunci, dan ikon tray disamakan (About #220); uji bunyi menerima suara dan volume
- `docs/`: hasil uji, daftar kekurangan, blueprint 04 dan 08, dan panduan uji manual mengikuti layar yang baru
**Commit:**
- `6998d11` feat(core): daftar alarm menurut waktu bunyinya, alarm sekali yang mati sesudah lewat, dan nama aplikasi yang selalu boleh
- `59f66ff` feat(ui): fokus kembali ke tombol pembuka setelah lembar ditutup, sakelar lebih jelas, dan baris yang turun saat huruf besar
- `07aafc5` feat(android): dengarkan suara alarm sebelum disimpan, dan istilah di notifikasi serta layar kunci sama dengan di aplikasi
- `0bcff62` feat(desktop): tulisan layar kunci dan ikon tray memakai istilah yang sama dengan aplikasi
- `d414f14` feat(guard): Alarm & Kunci dengan satu panel, alarm yang menyebut kapan berbunyi, dan kunci yang mudah diatur
- `1d7a59e` test(productivity): tes browser menunggu sesinya tersimpan sebelum pindah halaman
- docs: commit dokumen ini sendiri
**Catatan:** 40 temuan, semuanya selesai di aplikasi. Tes unit 1.930, tes browser 21, dan tes Rust 59 lulus; tes dan build debug Android lulus. Belum diuji di HP fisik (bunyi, getar, kamera, layar kunci sungguhan) dan di Windows. Warna oranye di layar alarm dan layar kunci Android masih menunggu pemilik.

## 2026-12-26 · Fase 10 · Uji pemakaian halaman Keuangan (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/finance`: halaman utama satu panel dengan lembar pos, satu Riwayat, lembar Pindahkan uang, Pembagian uang, Target, Laporan, dan Pengaturan Keuangan (About #212 sampai #217)
- `packages/core/src/finance`: riwayat gabungan, membagi ulang satu bulan, hitungan per bulan untuk target, menyesuaikan persen, dan penutupan bulan lalu yang tidak ikut berubah saat aturannya diganti
- `apps/app/src/shared/`: judul sejajar panah kembali di PC, pesan Urungkan di atas tombol Simpan, contoh isian kotak cari tidak terpotong
- `docs/`: hasil uji, daftar kekurangan, blueprint 12, dan panduan uji manual mengikuti layar yang baru
**Commit:**
- `88ce840` feat(core): riwayat gabungan, bagi ulang satu periode, dan hitungan per bulan untuk target
- `bc67c54` feat(core): persen pembagian bisa disesuaikan otomatis, dan bulan yang sudah lewat tidak ikut berubah saat aturannya diganti
- `1f72314` fix(app): judul sejajar dengan panah kembali di PC, dan pesan Urungkan tampil di atas tombol Simpan
- `a7aa1d0` feat(finance): Keuangan dengan satu panel, satu Riwayat, pindah uang, dan pembagian yang mudah diatur
- docs: commit dokumen ini sendiri
**Catatan:** 36 temuan, 35 selesai; satu menunggu keputusan pemilik (K35, perlu migration kecil). Tes unit 1.859 dan tes browser 21 lulus. Belum diuji di HP fisik dan di dua perangkat.

## 2026-12-26 · Fase 10 · Uji pemakaian halaman Produktif, kelima tab (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/schedule`: satu formulir untuk semua jadwal, tampilan dan tanggal kalender di alamat, lingkaran selesai, persiapan sebelum jadwal (About #205, #206)
- `features/productivity`: tab Fokus dengan satu timer dan pengingat istirahat, tab Tugas mulai dari tugasku, rincian tugas terbuka di tempat dan tersimpan saat ditutup (About #207, #208)
- `features/books`, `features/notebooks`, `features/workspace`: tab Buku dua kolom, bacaan jadi daftar, warna bacaan ikut tema, contoh isi untuk buku dan papan baru; tulisan terakhir buku sendiri tidak hilang (About #204, #209)
- `features/spaces`: status di baris anggota, laporan yang terbaca di HP, riwayat per hari, undangan siap kirim (About #210)
- `packages/core`: giliran fokus dan istirahat, tugasku dari semua ruang, tenggat cepat, saran jam mulai, status diri sendiri di tim
- `apps/app/src/shared/`, `packages/ui`: tombol Simpan yang selalu terlihat, isian salah disorot, tombol dan baris yang turun saat huruf besar (About #211)
- `docs/`: hasil uji, daftar kekurangan, blueprint, dan panduan uji manual mengikuti layar yang baru
**Commit:**
- `fa49433` fix(books): tulisan di buku sendiri tidak hilang saat halaman ditutup atau dimuat ulang
- `8701b81` feat(core): saran jam mulai jadwal baru, dan mengubah seri tanpa tanggal akhir tidak lagi gagal
- `5874f0c` feat(app): tombol Simpan formulir panjang selalu terlihat, isian yang salah disorot, dan asal halaman berantai
- `d74db6e` feat(schedule): jadwal baru satu formulir, tandai selesai dengan lingkaran, dan pulang ke hari yang tadi dilihat
- `dda52dd` feat(core): giliran fokus dan istirahat untuk pengingat, dan istirahat tidak terpotong dua kali saat diam
- `1bdc039` feat(ui): papan ketik HP tidak langsung menutupi lembar, dan angka di kanan daftar tetap satu kolom
- `77ff582` feat(productivity): tab Fokus dengan satu timer, catatan waktu per hari, dan pengingat istirahat sungguhan
- `dbeba7c` feat(core): semua tugasku yang belum selesai, dan tenggat cepat (hari ini, besok, pekan ini)
- `570e4c8` feat(productivity): tab Tugas mulai dari tugasku, dan rincian tugas terbuka di tempat
- `eeee92c` feat(core): tema baca EPUB ikut tema aplikasi sampai pembaca memilih sendiri
- `5b8312e` refactor(app): useIsDark dipakai bersama, bukan milik papan tulis saja
- `ec4d337` feat(books): tab Buku dua kolom di PC, bacaan jadi daftar, dan halaman buku tidak tertutup bilah alat
- `70dc040` feat(core): status diri sendiri di tim, lama kerja di riwayat, dan undangan yang masih berlaku
- `a555988` feat(spaces): tab Tim dengan status yang jelas, laporan jadi daftar, dan pengaturan tanpa zona berbahaya
- `d1ea41f` fix(ui): huruf besar tidak membuat halaman kelebaran, dan tab yang dipilih selalu terlihat
- docs: commit dokumen ini sendiri
**Catatan:** 39 temuan, 38 selesai; satu menunggu keputusan pemilik (P32). Tes unit 1.816 dan tes browser 21 lulus. Belum diuji di HP fisik, terutama pengingat istirahat saat layar terkunci.

## 2026-12-26 · Fase 10 · Uji pemakaian halaman Hari Ini (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `docs/uji-pemakaian.md`: catatan uji per halaman, dilihat dari pengguna gaptek, profesional, dan kritikus
- `packages/core/src/productivity/cards.ts`, `spaces/meta.ts`: tenggat dalam kata sehari-hari, urutan tugas, nama panggilan
- `features/today`, `features/schedule`, `features/productivity`: satu daftar "Tugas" yang bisa dicentang, jadwal lewat ditandai sekali ketuk dan bisa diurungkan, panduan memulai hanya memuat langkah yang tersisa (About #200 sampai #202)
- `apps/app/src/shared/`: `use-back-to.ts` pulang ke halaman asal, `use-document-title.ts` judul tab per halaman, `DoneToggle.tsx` lingkaran selesai (About #203)
- `AppShell.tsx`: tautan "Lewati ke isi" untuk pengguna keyboard
- `packages/ui/src/components/section.tsx`: judul bagian dan baris daftar turun baris saat hurufnya besar
**Commit:**
- `11ceb69` feat(core): tenggat dalam kata sehari-hari, urutan tugas hari ini, dan nama panggilan
- `2630106` feat(ui): judul bagian dan baris daftar turun baris saat hurufnya besar
- `bf23392` refactor(app): pengaturan tampilan pindah dari fitur buku ke app/data
- `99042d8` feat(app): panah kembali ke halaman asal, judul tab per halaman, dan pintasan lewati ke isi
- `8c1cdbd` feat(today): Hari Ini lebih pendek, tugas bisa dicentang, dan jadwal lewat ditandai sekali ketuk
- docs: commit dokumen ini sendiri
**Catatan:** Halaman Sari di HP turun dari 3.393 ke 2.374 px. Belum diuji di HP fisik.

## 2026-12-25 · Fase 10 · Perubahan terkirim segera, perangkat baru menunggu data lengkap (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/db/src/sync/`: unduhan pertama per batch dan beberapa tabel sekaligus, perubahan bisa dikirim tanpa mengunduh ulang
- `apps/app/src/app/`: perubahan dikirim sesaat setelah dibuat dan saat aplikasi ditinggalkan, layar "Menyiapkan data akunmu" menunggu data utama (About #199)
**Commit:**
- `2618e8d` perf(db): unduhan pertama per batch dan beberapa tabel sekaligus, perubahan bisa dikirim tanpa mengunduh
- `f92870c` fix(platform): perubahan terkirim segera, perangkat baru menunggu data lengkap
- docs: commit dokumen ini sendiri
**Catatan:** Diukur di laptop: perubahan tiba di server 2,1 detik setelah dibuat (tadinya sekitar 30 detik), akun padat siap dalam 1,6 detik.

## 2026-12-25 · Fase 10 · Perubahan papan tidak hilang saat halaman dimuat ulang (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/workspace/{draft-note,merge,files,blb}.ts`: bentuk catatan darurat, dan kanvas yang mengikuti hasil gabungan
- `packages/db/src/whiteboard/saver.ts`: `keep`/`restore`/`open`, draf tab lain digabung, versi dasar mengikuti yang tampil
- `apps/app/src/app/data/draft-rescue.ts`: catatan di `localStorage`, dihapus saat keluar dari akun
- `use-whiteboard-session.ts`, `use-pending-flush.ts`, `SaveIndicator.tsx`: mencatat saat halaman mati, menampilkan hasil gabungan, dan status "Belum tersimpan, dicoba lagi"
- `apps/app/e2e/{frames,workspace}.spec.ts`: E2E muat ulang seketika, dan dua perangkat dengan papan terbuka
- `packages/core/src/workspace/element.ts`: Urungkan bekerja untuk data tambahan pertama sebuah benda (sambungan prototipe dan sejenisnya, About #198)
**Commit:**
- `576dc4a` feat(core): catatan darurat papan dan kanvas yang mengikuti hasil gabungan
- `00e6c6c` fix(db): simpanan papan tidak menghapus benda dari perangkat atau tab lain
- `c3c1e82` fix(workspace): perubahan papan tidak hilang saat halaman dimuat ulang atau ditutup
- `c3c97a8` fix(workspace): urungkan bekerja untuk data tambahan pertama sebuah benda
- docs: commit dokumen ini sendiri
**Catatan:** Bug yang sama ada di buku sendiri (0,6 detik terakhir) dan belum diperbaiki. Belum diuji di HP fisik; langkahnya di `docs/manual-tests/papan-rancangan.md` nomor 60 sampai 62.

## 2026-12-25 · Fase 10 · Pena dan gabung bentuk di papan tulis (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/workspace/{vector,path-edit,shapes,combine}.ts`: titik dan kurva, ubah titik, bentuk biasa jadi bentuk pena, satukan/potong/irisan/kecualikan
- `packages/core/src/workspace/{effects,copies}.ts`: benda yang dibalik tetap di tempatnya, di gambar efek dan di salinan komponen
- `apps/app/src/features/workspace/components/PenOverlay.tsx`, `lib/use-camera.ts`: lapisan menggambar dan mengubah titik
- `StylePanel.tsx`, `WhiteboardEditor.tsx`: tombol Pena, Ubah titik, dan Gabung bentuk
- `apps/app/e2e/frames.spec.ts`: E2E pena
**Commit:**
- `2aa9ddc` feat(core): bentuk pena, ubah titik, dan gabung bentuk
- `59cf254` feat(workspace): alat Pena, Ubah titik, dan Gabung bentuk
- docs: commit dokumen ini sendiri
**Catatan:** Rencana papan lebih lengkap (bagian D sampai K) selesai. Belum diuji di HP fisik; langkahnya di `docs/manual-tests/papan-rancangan.md` nomor 56 sampai 59.

## 2026-12-25 · Fase 10 · Komponen induk di papan tulis (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/workspace/copies.ts`: tanda induk dan salinan, penerusan perubahan, samakan, lepas, dan salinan baru
- `packages/core/src/workspace/arrange.ts`: benda baru di depan susunan tanpa kotak yang diurungkan kini kembali persis
- `packages/core/src/workspace/saved.ts`: Komponen saya tidak membawa ikatan ke papan asalnya
- `StylePanel.tsx`, `LayersPanel.tsx`, `WhiteboardEditor.tsx`: bagian Komponen induk di Gaya, lambangnya di Lapisan
- `apps/app/e2e/frames.spec.ts`: E2E komponen induk
**Commit:**
- `3e55ae8` fix(core): urungkan benda baru di depan susunan tanpa kotak
- `01ff6c8` feat(core): komponen induk yang salinannya ikut berubah
- `ac1aec7` feat(workspace): komponen induk di panel Gaya dan Lapisan
- docs: commit dokumen ini sendiri
**Catatan:** Diperiksa: core 965, ui 55, platform 56, db 101, app 456, lint, typecheck, build, dan E2E 19/19. Papan 1.000 elemen dengan 200 salinan: 14 ms per perubahan. Dua perangkat diuji di logika penggabungan, belum dengan HP fisik. Android belum dibangun ulang. Database tidak berubah.

## 2026-12-25 · Fase 10 · Papan tulis: prototipe (bagian I) (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/workspace/prototype.ts` + tes: sambungan, halaman pertama, dan daerah ketuk per halaman
- `apps/app/src/features/workspace/components/{PrototypePanel,PrototypeLinks,PrototypePlayer}.tsx`: tab Prototipe, panah dan titik biru di kanvas, dan layar untuk mencobanya
- `apps/app/src/features/workspace/components/{DesignPanel,StylePanel,WhiteboardEditor}.tsx`: tab ketiga, lembar HP yang dipakai bersama, tombol Coba di atas papan
- `packages/core/src/workspace/saved.ts`: Komponen saya melepas sambungan ke halaman yang tidak ada di papan tujuan
- `apps/app/e2e/frames.spec.ts`: tarik titik biru, urungkan, muat ulang, coba, kembali
**Commit:**
- `d24d3c0` feat(core): sambungan prototipe antar bingkai
- `6dc07dc` feat(workspace): prototipe yang bisa diketuk di papan tulis
- docs: commit dokumen ini sendiri
**Catatan:** E2E 18/18; semua tes unit, lint, tipe, dan build lulus. Tanpa perubahan database. Tombol kembali Android belum diatur khusus; belum diuji di HP fisik (langkah 46 sampai 51 di `docs/manual-tests/papan-rancangan.md`).

## 2026-12-25 · Fase 10 · Papan tulis: susun otomatis (bagian H) (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/workspace/arrange.ts` + tes: arah, jarak, tepi, perataan; kotak di belakang ikut membesar; yang menumpang di atas kotak ikut kotaknya
- `apps/app/src/features/workspace/components/{StylePanel,StyleFields,WhiteboardEditor}.tsx`: sakelar dan setelannya, dirapikan setelah menarik, menghapus, menempel, dan Urungkan
- `apps/app/src/features/workspace/components/LayersPanel.tsx`: sorotan baris hilang saat pilihannya dilepas di kanvas
- `apps/app/e2e/frames.spec.ts`: tarik untuk mengubah urutan, urungkan, muat ulang, hapus
**Commit:**
- `696c825` feat(core): susun otomatis untuk bingkai dan kelompok
- `22545ca` feat(workspace): sakelar Susun otomatis di panel Gaya
- docs: commit dokumen ini sendiri
**Catatan:** Unit core 936, ui 55, platform 56, db 101, app 449; E2E 17/17. Tanpa perubahan database. Belum diuji di HP fisik (langkah 40 sampai 45 di `docs/manual-tests/papan-rancangan.md`).

## 2026-12-25 · Fase 10 · Papan tulis: ikon, komponen tambahan, dan Komponen saya (bagian F) (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `supabase/migrations/20261225000007_design_components.sql` + pgTAP: tabel pribadi untuk Komponen saya
- `packages/core/src/workspace/{design,strokes,saved,placement}.ts`: bingkai Tablet dan Ukuran bebas, enam komponen baru, ikon sebagai garis, simpan dan pakai ulang pilihan
- `apps/app/src/features/workspace/components/{DesignPanel,SavedDesigns,StylePanel,WhiteboardEditor}.tsx`, `lib/icons.ts`: panel Rancang, bagian Komponen saya, sakelar Kisi dan Garis bantu
- `apps/app/src/app/layout/AppShell.tsx`: pesan Urungkan juga muncul di halaman papan
- `apps/app/e2e/frames.spec.ts`: simpan di satu papan, pakai di papan lain, ganti nama, hapus, urungkan
**Commit:**
- `e2db7cc` feat(db): tabel design_components untuk Komponen saya
- `a878ff1` feat(core): bingkai tablet, komponen baru, ikon, dan simpan-pakai ulang rancangan
- `ef98a1e` feat(workspace): ikon, Komponen saya, serta sakelar Kisi dan Garis bantu di papan tulis
- docs: commit dokumen ini sendiri
**Catatan:** Unit core 921, ui 55, platform 56, db 101, app 448; pgTAP 384 (33 file); E2E 15 dari 16, lalu tes Rancang lulus setelah pencarian tombolnya diperjelas. Migration belum dikirim ke cloud. Belum diuji di HP fisik (langkah 34 sampai 39 di `docs/manual-tests/papan-rancangan.md`).

## 2026-12-25 · Fase 10 · Gradasi, bayangan, dan sudut di papan tulis (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/workspace/effects.ts`: gambar pendamping (SVG) untuk gradasi, bayangan, sudut per pojok, dan latar bingkai
- `inspect.ts`, `layers.ts`, `placement.ts`, `files.ts`, `merge.ts`, `packages/db/src/whiteboard/images.ts`: pendamping bukan isi papan, tidak diunggah, dan ikut bendanya saat digabung
- `lib/effect-loader.ts`, `WhiteboardEditor.tsx`: gambar dimuat dulu sebelum dipasang, mengikuti tarikan dan urungkan
- `StylePanel.tsx`, `StyleFields.tsx`: Jadikan gradasi, Bayangan, sudut per pojok; juga di lembar HP
- `e2e/frames.spec.ts`: tes "Efek"
**Commit:**
- `92eedf0` feat(core): gradasi, bayangan, sudut per pojok, dan latar bingkai di papan tulis
- `7136086` feat(workspace): atur gradasi, bayangan, dan sudut di panel Gaya
- docs: commit dokumen ini sendiri
**Catatan:** Diuji di peramban (laptop terang dan gelap, HP 375 px), ekspor PNG, sampul, dan E2E; belum di HP fisik. **Bug dari panel Gaya sebelumnya ikut diperbaiki:** setelah menggeser warna, Urungkan malah membatalkan langkah sebelum geseran, dan warna terakhir yang dipilih kadang tidak terpakai.

## 2026-12-25 · Fase 10 · Panel Gaya di papan tulis (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/workspace/inspect.ts`: ukuran, letak, putaran, sudut, rata, jarak, warna, dan panah yang mengikuti
- `packages/core/src/workspace/element.ts`: alat bantu elemen yang dipakai bersama Lapisan
- `StylePanel.tsx`, `StyleFields.tsx`, `DesignPanel.tsx`: tab Gaya di laptop, lembar Gaya di HP
- `lib/measure-text.ts`, `lib/new-item-style.ts`: ukur ulang teks, gaya benda berikutnya
- `blb.ts`, `merge.ts`: warna proyek ikut berkas papan
**Commit:**
- `825987b` feat(core): baca dan ubah ukuran, rata, dan gaya benda di papan tulis
- `d288f93` feat(workspace): panel Gaya di papan tulis, laptop dan HP
- docs: commit dokumen ini sendiri
**Catatan:** Diuji di peramban (laptop terang dan gelap, HP 375 px) dan E2E; belum di HP fisik. Tes menemukan panel yang muncul terlambat membuat isi papan tidak di tengah; tempatnya kini disediakan sejak awal.

## 2026-12-25 · Fase 10 · Rencana fitur desain ala Figma (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `docs/superpowers/plans/2026-12-25-papan-lebih-lengkap.md`: bagian G sampai J
- `docs/gaya-desain/desain-lengkap-pc.png`: contoh panel Gaya lengkap dan Prototipe
**Commit:**
- `57cdb5c` docs: rencana fitur desain ala Figma di papan tulis
- docs: commit dokumen ini sendiri
**Catatan:** Baru rencana dan gambar. Gradasi, bayangan, dan sudut berbeda diuji lewat SVG di editor, belum ada kode aplikasi.

## 2026-12-25 · Fase 10 · Contoh gambar panel Ukuran dan Gaya (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `docs/gaya-desain/ukuran-gaya-{pc,hp}.png` dan usulan tata letak di `docs/superpowers/plans/2026-12-25-papan-lebih-lengkap.md`
**Commit:**
- `ac30f8b` docs: contoh gambar panel Ukuran dan Gaya
**Catatan:** Baru gambar, belum ada kode. Menunggu persetujuan pemilik.

## 2026-12-25 · Fase 10 · Panel Lapisan di papan tulis (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/workspace/layers.ts`: susunan lapisan, urutan, pindah bingkai, nama, sembunyi, kunci
- `LayersPanel.tsx`, `LayerActions.tsx`, `lib/layer-view.ts`: panel di laptop dan HP
- `WhiteboardEditor.tsx`, `editor-chrome.css`: tombol Lapisan, panel gaya pindah ke kanan
- `lib/use-whiteboard-session.ts`: papan yang digambar tanpa jeda tetap disimpan
**Commit:**
- `169bfc2` docs: contoh gambar panel Lapisan
- `59e183b` feat(core): logika lapisan papan tulis (urutan, bingkai, nama, sembunyi, kunci)
- `4fd3446` fix(workspace): papan yang digambar tanpa jeda tetap disimpan, status Tersimpan jadi jujur
- `b924dae` feat(workspace): panel Lapisan di papan tulis, panel gaya pindah ke kanan
- docs: commit dokumen ini sendiri
**Catatan:** Core 848, app 436, E2E 13 alur lolos. Tidak ada perubahan database. Belum diuji di HP fisik: `docs/manual-tests/papan-rancangan.md`.

## 2026-12-25 · Fase 10 · Template papan tulis dan tombol buku (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/workspace/templates.ts`: enam template digambar ulang, setiap kotak berisi petunjuk
- `TemplatePreview.tsx`: gambar isi template di pilihan papan baru
- Tab Buku: tombol **Buku baru** dan **Papan baru** terpisah; jenis buku diberi penjelasan singkat
- `TextBox.tsx`: fokus pindah seketika saat tulisan lanjut ke halaman berikutnya
**Commit:**
- `792c1d0` fix(workspace): huruf hilang saat tulisan buku pindah halaman
- `8a1446a` feat(workspace): template papan tulis digambar ulang dengan pratinjau, tombol Buku baru dan Papan baru dipisah
- docs: commit dokumen ini sendiri
**Catatan:** Core 824, app 430, E2E 12 alur lolos (satu gagal di putaran pertama karena huruf hilang; penyebabnya diperbaiki lalu diulang: buku dan papan 4/4, di bawah CSP 2/2). Situs yang tayang masih berisi `main` tanpa buku sendiri.

## 2026-12-25 · Fase 10 · Revisi tahap 6 selesai: buku sendiri (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `apps/app/src/features/notebooks/`: tab Buku, layar buku (HP satu halaman, laptop dua), tulis di mana saja, rumus, tabel, gambar, papan sisipan, coretan, Urungkan, bagikan, cetak/PDF
- `packages/core/src/notebook/page.ts`: aturan halaman, menempel ke garis, pemotongan tulisan antarhalaman
- `packages/db`: gambar buku offline (Dexie versi 9), migration `20261225000006_profile_books.sql`
- `packages/platform` + `PrintPlugin.kt`: cetak
- Hari Ini (Buka catatan, Lanjutkan), Cari sampai isi halaman, profil (Buku saya)
**Commit:**
- `e126ca9` feat(platform): cetak halaman lewat jendela cetak web dan Android
- `00c9a48` feat(db): aturan halaman buku, gambar buku offline, dan jumlah buku di profil
- `169e7a3` feat(workspace): buku sendiri: tulis, rumus, gambar, coretan, dan tersambung ke jadwal, Cari, Hari Ini, dan profil
- docs: commit dokumen ini sendiri
**Catatan:** Core 820, platform 56, db 101, ui 55, app 430, pgTAP 375, E2E 12/12, offline 1/1, buku dan papan tulis di bawah CSP 2/2, build Android berhasil. Belum diuji di HP fisik: `docs/manual-tests/buku-sendiri.md`. E2E menemukan huruf teracak saat mengetik cepat melewati batas halaman; sudah diperbaiki sebelum commit.

## 2026-12-25 · Fase 10 · Revisi tahap 6, bagian dasar: database buku sendiri (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `supabase/migrations/20261225000005_notebooks.sql`: `notebooks`, `notebook_pages`, bucket `notebook-files`, trigger penggabungan + 24 tes pgTAP
- `packages/core/src/notebook/boxes.ts`: aturan penggabungan yang sama untuk halaman yang sedang dibuka
- `packages/db`: tabel lokal (Dexie versi 8) dan siaran langsung ruang tim
**Commit:**
- `aed7d06` feat(db): buku sendiri: buku, halaman, gambar, dan penggabungan per kotak tulisan
- docs: commit dokumen ini sendiri
**Catatan:** Belum ada layarnya. Uji tanpa internet dan uji CSP dijalankan ulang untuk tahap 4, 5, 7, dan 8: lolos.

## 2026-12-25 · Fase 10 · Revisi tahap 8: Hari Ini versi lengkap (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/schedule/components/TodayNow.tsx`: HP senyap, aplikasi terkunci, dan tombol tautan rapat
- `features/books/components/TodayReading.tsx`: Lanjutkan bacaan terakhir
- `features/wakeup/components/TodayAlarm.tsx`: alarm terdekat, termasuk alarm rapat
**Commit:**
- `4df5bbd` feat(today): Hari Ini versi lengkap: tautan rapat, HP senyap, Lanjutkan, dan alarm berikutnya
- docs: commit dokumen ini sendiri
**Catatan:** "Buka catatan" menyusul bersama buku sendiri (tahap 6).

## 2026-12-25 · Fase 10 · Revisi tahap 7: rapat tim (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `supabase/migrations/20261225000004_space_meetings.sql`: rapat dan jawaban anggota + 22 tes pgTAP
- `packages/core/src/schedule/meetings.ts`: rapat menjadi kejadian di jadwal; `wakeup/native-config.ts`: alarm rapat
- `features/schedule/routes/MeetingPages.tsx`, `components/MeetingForm.tsx`: halaman dan formulir rapat
- `TeamSchedule`: rapat dan tenggat satu daftar; Senyap otomatis dan Cari mengenal rapat
- Android: `dismiss: button` di `WakeConfig.kt` dan `AlarmActivity.kt`
**Commit:**
- `7674c77` feat(db): rapat tim, jawaban anggota, dan alarm rapat di logika inti
- `ee698c7` feat(wakeup): alarm rapat yang berhenti dengan satu tombol
- `3b4ce48` feat(schedule): rapat tim di jadwal, ruang tim, senyap otomatis, dan Cari
- docs: commit dokumen ini sendiri
**Catatan:** Alarm rapat belum diuji di HP fisik; langkahnya di `docs/manual-tests/rapat-tim.md`.

## 2026-12-25 · Fase 10 · Revisi tahap 5: Profil di setiap akun (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `supabase/migrations/20261225000003_profiles.sql`: kolom `headline`, `bio`, `cover`, `show_stats`; fungsi `space_member_profile`, `can_see_avatar`; foto terbuka untuk teman satu tim
- `packages/core/src/productivity/month-numbers.ts`: angka bulan ini, aturannya sama dengan fungsi SQL
- `features/profile`, `features/spaces/routes/MemberPage.tsx`, `shared/ProfileHeader|ProfilePhoto|ProfileNumbers`: profil saya dan profil teman; foto di Hari Ini, sidebar, dan daftar anggota
- Pengaturan › Akun jadi "Email dan kata sandi"; nama dan foto pindah ke Profil
**Commit:**
- `b82fc24` feat(db): profil akun yang bisa dibaca teman satu tim, foto, dan angka bulan ini
- `5bb191e` feat(app): halaman profil, ubah profil, dan profil teman setim
- docs: commit dokumen ini sendiri
**Catatan:** Tes: pgTAP 328, core 781, platform 56, db 101, ui 55, app 409; E2E 11/11; build Android berhasil. Angka ketiga (buku) dan "Buku saya" menyusul di tahap 6.

## 2026-12-25 · Fase 10 · Revisi tahap 4: Keuangan untuk penghasilan tidak tetap (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/finance/irregular.ts`: jatah harian dari hari ini, bagian modal, tawaran simpanan; `report.ts` memuat sub-pos di induknya
- `features/finance`: pengaturan awal baru, `BufferOffer`, `ExpensesPage`, `ExpenseForm` (ubah, hapus, tanggal); warna-warni pos dihapus
- Blueprint 12 §12, README, `docs/manual-tests/keuangan-tidak-tetap.md`; T2 dan T3 selesai
**Commit:**
- `f156488` feat(core): keuangan untuk penghasilan tidak tetap, laporan pos induk memuat sub-pos
- `fd81da4` feat(finance): penghasilan tidak tetap, simpanan bulan sepi, dan daftar uang keluar yang bisa diubah
- docs: commit dokumen ini sendiri
**Catatan:** Tes: core 779, platform 56, db 101, ui 55, app 405; E2E 11/11; build Android berhasil. Database tidak berubah.

## 2026-12-25 · Fase 10 · Papan rancangan bagian C: panel Rancang (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/workspace/design.ts`, `placement.ts`: bingkai HP/laptop, enam komponen, mencari tempat kosong
- `features/workspace`: `DesignPanel`, `lib/design-items`; `WhiteboardEditor` (klik, tarik, tombol Sisipkan di HP); `fit-text-to-font` memuat Nunito
- E2E panel Rancang; blueprint 06, README, Tech, `docs/manual-tests/papan-rancangan.md`
**Commit:**
- `15ccb67` feat(core): bingkai layar dan komponen siap pakai untuk papan tulis
- `e50f7d5` feat(workspace): panel Rancang dan tombol Sisipkan di papan tulis
- docs: commit dokumen ini sendiri
**Catatan:** Tes: core 758, platform 56, db 101, ui 55, app 402; E2E 11/11, offline 1/1, CSP 3/3; build Android berhasil. Database tidak berubah. Belum diuji di HP fisik. Belum di-push.

## 2026-12-25 · Fase 10 · Papan rancangan bagian A dan B: bingkai jadi sampul kartu (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/db/src/whiteboard/`: `saver` mengirim baris papan baru sebelum berkasnya; `frames` menggambar, menyimpan, dan memuat gambar bingkai
- `supabase/migrations/20261225000002_whiteboard_frames.sql` + pgTAP 28: tabel bingkai, kolom di kartu, berkas papan tim terbuka untuk anggota
- `packages/core/src/workspace/frames.ts`: daftar bingkai, tanda isi berubah
- `features/workspace`: `FramePicker`, `FrameCover`, `BlobImage`, `lib/linked-frame`; papan bisa dibuka tepat di satu bingkai
- `features/productivity`: `CardDesign` (Gambar rancangan) dan sampul di `CardTile`
- E2E `frames.spec.ts` dengan dua akun; blueprint 02, 05, 06, 11, README, Tech, `docs/manual-tests/papan-rancangan.md`
**Commit:**
- `4ec1367` fix(workspace): papan baru langsung tersimpan ke server
- `f018380` feat(db): bingkai papan tulis sebagai sampul kartu, berkas papan tim terbuka untuk anggota
- `0655193` feat(workspace): bingkai papan tulis tampil sebagai sampul kartu tugas
- docs: commit dokumen ini sendiri
**Catatan:** Tes: core 741, platform 56, db 101, ui 55, app 401; pgTAP 311; E2E 10/10, offline 1/1, CSP 2/2; build Android berhasil. Belum diuji di HP fisik. Migration belum di cloud. Belum di-push.

## 2026-12-25 · Fase 10 · Rencana papan tulis untuk merancang (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `docs/superpowers/plans/2026-12-25-papan-rancangan.md`: bingkai papan jadi sampul kartu, panel Rancang
- `docs/gaya-desain/rancangan-{hp,pc}.png`: contoh gambar
**Commit:**
- docs: commit dokumen ini sendiri
**Catatan:** Baru rencana, kode aplikasi belum diubah. Menunggu persetujuan pemilik.

## 2026-12-25 · Fase 10 · Revisi tahap 3 selesai: rumus di papan tulis (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/workspace/formula.ts`: data rumus, ukuran SVG, letak rumus baru, ganti isi di tempatnya
- `features/workspace`: `FormulaSheet`, `lib/formula-engine` (MathLive + MathJax), `lib/formula-keys`; tombol Rumus dan Ubah rumus di `WhiteboardEditor`
- Tes Jadwal yang kadang gagal diperbaiki (kelemahan tes, bukan aplikasi)
- Blueprint 06, README, Tech, `docs/manual-tests/rumus.md`
**Commit:**
- `d2846ea` test(schedule): tunggu formulir tertutup sebelum mengecek tanda suara HP
- `2f1a6ef` feat(core): rumus papan tulis disimpan bersama tulisan aslinya
- `d244ad4` feat(workspace): tombol Rumus dengan papan ketik matematika di papan tulis
- docs: commit dokumen ini sendiri
**Catatan:** Tes: core 734, platform 56, db 89, ui 55, app 401; E2E 9/9, offline 1/1, CSP Workspace 1/1; build Android berhasil. Belum diuji di HP fisik. Belum di-push.

## 2026-12-25 · Fase 10 · Revisi tahap 2 selesai: Pengaturan dikelompokkan (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/settings`: `SettingsPage` tiga kelompok; halaman baru `RemindersPage`, `PermissionsPage`, `AppearancePage`; `use-phone-permissions`; `AccountCard` jadi `SignOutCard` di Akun; Unduh data pindah ke Data dan sinkron
- `shared/`: `LinkRows`, `use-back-to`, `ProductiveSettingsTabs`
- Target pindah ke Pengaturan › Perkembangan (`TargetSettings`)
- Layar kecil: sampul buku tanpa gambar memakai ikon, judul papan tulis dan catatan waktu boleh dua baris, bar tanggal dan form Fokus tidak lagi bertabrakan di 320 px
- Blueprint 03–06, 08, 09, README, Tech, `docs/manual-tests/penjaga.md` mengikuti nama dan letak baru
**Commit:**
- `d89ff53` fix(ui): judul, tanggal, dan pilihan tidak lagi terpotong di layar kecil
- `ea341ce` feat(settings): Pengaturan dikelompokkan jadi Akun, Fitur, dan Aplikasi
- docs: commit dokumen ini sendiri
**Catatan:** Tes: core 718, platform 56, db 89, ui 55, app 399; E2E 9/9, offline 1/1; build Android berhasil. Belum diuji di HP fisik. Belum di-push.

## 2026-12-25 · Fase 10 · Revisi tahap 1 selesai, tahap 2 separuh jalan (branch `feat/ux-awam`)
**Dibuat/diubah:**
- Tahap 1: Penjaga jadi Alarm & Kunci, senyap hanya dari jadwal yang ada, Cari jadi lembar (`SearchSheet`)
- Tahap 2: tab Jadwal, Fokus, Tugas, Buku, Tim di `FocusPage`; `SchedulePanel`, `ReadingPanel`, `LogPanel`, `BoardsPanel`, `TeamSchedule`; halaman `/books/notes`; `SchedulePage`, `LibraryPage`, `SearchPage` dihapus, alamat lamanya dialihkan
- Menu tinggal 6; menu bawah HP: Hari Ini, Produktif, Keuangan, Alarm, Lainnya
**Commit:**
- `343d0ff` feat(guard): Penjaga jadi Alarm & Kunci, dan senyap hanya dari jadwal yang ada
- `6081825` feat(search): Cari jadi lembar di atas halaman
- `2090cea` feat(productivity): Jadwal dan Buku jadi tab di Produktif, menu tinggal enam
**Catatan:** Belum: Pengaturan dikelompokkan, E2E, Android (sync + gradle), cek layar 320px dan bahasa Inggris, blueprint, README, Tech.

## 2026-12-25 · Fase 10 · Rencana revisi bertambah: profil, nama Penjaga, rumus, halaman buku (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `docs/superpowers/plans/2026-12-25-revisi-lima-poin.md`: poin 6 sampai 9, tahap menjadi delapan
- `docs/gaya-desain/revisi-{profil,nama,buku-hp,laptop}.png`: gambar contoh
**Commit:**
- docs: commit dokumen ini sendiri
**Catatan:** Baru rencana, kode aplikasi belum diubah. Menunggu persetujuan pemilik.

## 2026-12-25 · Fase 10 · Rencana revisi lima poin (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `docs/superpowers/plans/2026-12-25-revisi-lima-poin.md`: rencana enam tahap
- `docs/gaya-desain/revisi-*.png`: gambar contoh HP dan PC
**Commit:**
- `5fa6048` docs: rencana revisi Cari, Produktif, senyap, Hari Ini, dan Keuangan tidak tetap
**Catatan:** Baru rencana, kode aplikasi belum diubah. Menunggu persetujuan pemilik.

## 2026-12-25 · Fase 10 · Menu Penjaga: alarm darurat dan HP senyap otomatis (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `features/guard`: `GuardPage` satu halaman (Waktu Santai, Alarm, Saat ada jadwal), `SilenceSheet`, `SilencePicker`, `DuringSchedule`, `use-sound-sync`
- `features/wakeup`: `AlarmSection`, `MuteSheet`, `TodayMuted`, `WakeExtras`; `WakeUpPage` dan `AlarmCard` dihapus, `/wakeup` dialihkan ke `/guard`
- Jadwal: pilihan "Suara HP" di formulir, tanda kecil (mengunci, senyap, getar, ada alarm)
- `packages/core`: `sound/`, `wakeup/mute.ts`; `packages/platform`: `SoundModePort`
- Android: paket `sound/`, bungkam dan tombol Darurat di `RingService`/`AlarmActivity`
- `supabase/migrations/20261225000001_wake_emergency.sql`
**Commit:**
- `b1406d4` feat(core): bungkam alarm, catatan darurat, dan jam senyap otomatis
- `b2a815b` feat(supabase): catat alarm yang dihentikan darurat
- `787b5d7` feat(android): alarm bisa dibungkam atau dihentikan darurat, HP senyap saat ada jadwal
- `7f2e021` fix(core): jam mulai senyap tidak bergeser saat jadwal pertamanya lewat
- `107ccbb` feat(platform): port suara HP untuk senyap otomatis
- `d0aca15` feat(guard): Lazy Guard dan Wake Up jadi satu halaman Penjaga, dengan senyap otomatis
- `1665cd8` fix(android): tombol Darurat tetap terlihat saat soal dan keyboard terbuka
- docs: commit dokumen ini sendiri
**Catatan:** Core 718, aplikasi 372, ui 55, db 89, platform 56, pgTAP 286, JUnit + lint Android, E2E produksi + CSP 9/9, E2E tanpa internet 1/1. Emulator Android 17: senyap dan getar menyala lalu kembali normal, alarm dibungkam hanya bergetar. **Belum terbukti:** menahan tombol Darurat (koneksi emulator putus) dan semuanya di HP fisik.

## 2026-12-25 · Fase 10 · Statistik dan AI Coach jadi "Perkembangan" (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `StatsPage.tsx` memuat `CoachSummary`; menu Coach dihapus, `/coach` tetap jalan
**Commit:**
- `2eb47b9` feat(coach): Statistik dan AI Coach jadi satu halaman Perkembangan
- `403e400` test(productivity): rapikan format tes Perkembangan

## 2026-12-25 · Fase 10 · Produktif, Workspace, dan Ruang Tim jadi satu menu (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `FocusPage.tsx`: tab Fokus · Tugas · Papan tulis · Tim; `BoardList.tsx` jadi daftar dengan tenggat terdekat dan kemajuan
- `SpaceSwitcher.tsx`: selalu tampil, sekaligus tempat membuat dan bergabung ke ruang tim; `TeamPanel.tsx`, `MyInvites.tsx`, `SpaceSettingsPage.tsx` baru
- `WhiteboardsPanel.tsx` (dulu `WorkspacePage.tsx`); `SpacesPage.tsx` dihapus, isinya pindah ke pemilih ruang
- Alamat lama `/workspace`, `/spaces`, `/spaces/:id` dialihkan; menu 13 → 11
- `packages/ui`: komponen `Menu`
- `index.html`: alamat ikon tab diberi versi karena browser masih menyimpan ikon "LB" lama
**Commit:**
- `8476a7b` fix(app): browser mengambil ikon tab yang baru, bukan ikon LB lama yang tersimpan
- `220e23d` feat(ui): menu titik tiga untuk aksi yang jarang dipakai
- `4e054ca` feat(productivity): Produktif, Workspace, dan Ruang Tim jadi satu menu bertab
- docs: commit dokumen ini sendiri
**Catatan:** Aplikasi 364/364, core 703, ui 55, typecheck, ESLint, Prettier, E2E produksi + CSP 9/9, E2E tanpa internet 1/1. Dilihat di Chromium (HP terang/gelap, PC terang); HP fisik, Safari, dan Windows belum. Database tidak berubah.

## 2026-12-25 · Fase 10 · Tampilan yang disamakan dipasang (branch `feat/ux-awam`)
**Dibuat/diubah:**
- Isi `usulan/landing` (contoh ketiga) digabung ke `feat/ux-awam`
- `docs/gaya-desain.md`, blueprint 09, About #165: aturan huruf, sudut, tombol, dan menu yang baru
**Commit:**
- `41e5529` feat(ui): pasang tampilan yang disamakan di semua halaman
- docs: commit dokumen ini sendiri
**Catatan:** Kodenya sama persis dengan contoh ketiga yang sudah diuji. Selanjutnya revisi per halaman, landing paling akhir.

## 2026-12-25 · Fase 10 · Contoh ketiga: satu aturan tampilan di semua halaman (branch lokal `usulan/landing`)
**Dibuat/diubah (hanya di branch contoh):**
- Huruf: Plus Jakarta Sans saja (Barlow batal), di aplikasi ukuran 12/14/16/24 ditambah 30 untuk skor, paling tebal 600 dan hanya untuk judul dan angka utama
- Sudut: 8 px untuk tombol, isian, dan pilihan; 10 px untuk kartu, panel, dan dialog
- `button.tsx`, `switch.tsx`, `ChoiceGroup.tsx`: kapsul, `ButtonCap`, dan `subtabs` dihapus; satu bentuk untuk semuanya
- Sidebar, menu bawah, dan tab: penanda abu yang sama, tetap meluncur
- Lebar isi dan tepi kiri disamakan di Wake Up, Lazy Guard, Buku, Ruang, papan tugas, dan Catat pengeluaran
**Commit:**
- `a98d9bc` refactor(ui): satu huruf, satu bentuk tombol, dan tepi yang sama di semua halaman
- docs: commit dokumen ini sendiri (di `feat/ux-awam`)
**Catatan:** Contoh kedua ditolak pemilik (terlalu ramai dan memaksa). Menunggu persetujuan; `feat/ux-awam` tidak berubah. Aplikasi 358/358, core, db, platform, ui, typecheck, ESLint, Prettier, E2E produksi + CSP 9/9, dan E2E tanpa internet lulus. Dilihat di Chromium: 18 halaman di HP (terang, gelap) dan PC (terang). HP fisik, Safari, Firefox, dan PC gelap belum.

## 2026-12-25 · Fase 10 · Contoh kedua: judul lebih kecil, tombol kapsul, menu yang meluncur (branch lokal `usulan/landing`)
**Dibuat/diubah (hanya di branch contoh):**
- `packages/ui/src/components/button.tsx`: tombol berbentuk kapsul, `ButtonCap` (ujung bulat berisi ikon yang bergerak saat ditunjuk), tautan dengan garis yang terisi dari kiri
- `packages/ui/src/components/switch.tsx` (baru): sakelar dengan garis jarum di kepalanya, dipakai di Wake Up
- `apps/app/src/shared/use-glide.ts` (baru): kapsul penanda yang meluncur, dipakai tab (`ChoiceGroup`), sidebar, dan menu bawah HP
- `features/landing/`: judul 56 px (sebelumnya sampai 94 px), garis hari yang terangkat mengikuti kursor dan membaca jarak waktunya
- `features/productivity/components/BoardView.tsx`: papan tugas tidak lagi melebarkan halaman di HP (A9)
- Pilihan kecil di formulir, saringan papan, dan menu Keuangan ikut berbentuk kapsul
**Commit:**
- `f6741a0` feat(ui): tombol kapsul dengan ujung ikon, dan sakelar
- `ce6e9e4` feat(ui): kapsul penanda yang meluncur di tab, sidebar, dan menu bawah
- `137b977` fix(productivity): papan tugas tidak lagi melebarkan halaman di HP
- `d925da2` feat(ui): judul landing diperkecil, garis harinya bisa dipakai mengukur
- `85256f2` feat(ui): tombol dan pilihan kapsul dipakai di semua halaman
- docs: Condition, rencana kata motivasi, commit dokumen ini sendiri (di `feat/ux-awam`)
**Catatan:** Menunggu persetujuan pemilik; `feat/ux-awam` tidak berubah. Gambar contohnya memakai huruf Barlow yang belum dipasang (butuh izin unduh). Di branch contoh: aplikasi 360/360, bagian bersama 57/57, core, db, dan platform lulus, typecheck, ESLint, Prettier, build web, E2E build produksi + CSP 9/9, dan E2E tanpa internet 1/1. Dilihat di Chromium pada lebar 320 sampai 1920 px, terang dan gelap. HP fisik, Safari, dan Firefox belum.

## 2026-12-24 · Fase 10 · Tes aplikasi tidak lagi gagal palsu saat komputer sibuk (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `apps/app/src/test/setup.ts`: batas tunggu 4 detik untuk semua tes, menggantikan pengaturan yang sama di 9 berkas
**Commit:**
- `0fafb05` test(app): batas tunggu halaman lazy diatur sekali untuk semua tes
- docs: Condition, commit dokumen ini sendiri
**Catatan:** Lima tes gagal bergantian saat komputer sibuk (dua proses tes sekaligus, sebagian bersama ESLint); semuanya menunggu halaman lazy lebih dari 1 detik. Setelah diubah, 334/334 lulus dengan beban yang lebih berat. Pengecekan ulang branch: core 703, db 89, platform 55, ui 51, E2E tanpa internet 1/1, E2E build produksi + CSP 9/9.

## 2026-12-24 · Fase 10 · Contoh landing page baru, belum dipasang (branch lokal `usulan/landing`)
**Dibuat/diubah (hanya di branch contoh):**
- `features/landing/components/`: `TodayLine` (garis hari selebar layar, jarumnya jam pengunjung), `DayWalk` + `DayExamples` (satu hari dari 05.30 sampai tidur, contohnya bergerak saat digulir), `GuardDemo` (panel Lazy Guard yang bisa dicoba)
- `features/landing/lib/`: `day-line.ts` dan `guard-demo.ts` (hitungan murni, tes dulu), `day-clock.ts`, `layout.ts`; `use-landing-motion.ts` tinggal gulir halus dan satu sapuan jarum
- `PhonePreview.tsx` dihapus, teks `landing.*` ditulis ulang di `id.json` dan `en.json`
**Commit:**
- `2d07bfa` feat(ui): hitungan garis hari dan contoh Lazy Guard untuk landing
- `5d5a38e` feat(ui): usulan landing page "Satu hari, diukur"
- docs: Condition, gaya desain, commit dokumen ini sendiri (di `feat/ux-awam`)
**Catatan:** Menunggu persetujuan pemilik; landing di `feat/ux-awam` tidak berubah. Di branch contoh: tes aplikasi 350/350, typecheck, ESLint, Prettier, dan build web lolos. Dilihat di Chromium pada lebar 320, 390, 820, 1280, 1440, dan 1920 px, terang dan gelap, Indonesia dan Inggris: tidak ada yang meluber. HP fisik, Safari, dan Firefox belum.

## 2026-12-24 · Fase 10 · Sudut tegas dan sidebar yang melebar saat ditunjuk (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/ui/src/styles/theme.css`: sudut 2/4/6/8 px, varian `can-hover:` untuk perangkat bermouse
- 27 komponen di semua fitur: pil, ikon bulat, dan bilah berujung bulat ditegaskan; sama di tombol layar blokir Android dan template email
- `apps/app/src/app/layout/Sidebar.tsx`: selebar ikon, melebar selama ditunjuk; tombol ciutkan dan `sidebarCollapsed` dihapus
- `apps/app/src/shared/Page.tsx`: lebar halaman maksimum 1280 px
- `apps/app/e2e/sidebar.spec.ts` (baru): lebar, isi yang tidak bergeser, klik menu, dan keyboard
- `features/schedule/components/TodayNow.tsx`: tombol rata dengan ujung garis bila tidak ada menu titik tiga
**Commit:**
- `4ab4303` feat(ui): sudut tegas 2/4/6/8, tanpa pil dan ikon bulat
- `3938798` feat(ui): sidebar PC melebar hanya saat ditunjuk
- `99ab030` fix(schedule): tombol panel Sekarang rata dengan ujung garis
- `b1aaddb` fix(supabase): template email ikut abu netral dan sudut tegas
- `6c156ac` feat(android): sudut tombol layar blokir 4dp, sama dengan web
- docs: About #163–#164, blueprint 03 & 09, gaya desain, Tech, Condition, commit dokumen ini sendiri
**Catatan:** Tes aplikasi 334/334 dan bagian bersama 51/51, E2E 9/9, Android 30/30 plus build debug. 45 layar dilihat di PC dan HP, terang dan gelap, di Chromium. Layar blokir di HP fisik dan email di kotak masuk sungguhan belum dilihat.

## 2026-12-24 · Fase 10 · Gaya Garis Ukur dipasang di bagian bersama, Hari Ini, dan Jadwal (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/core/src/ruler/` (baru): hitungan garis ukur; `schedule`: bentrok dekat dan nanti, langkah persiapan digabung
- `packages/ui`: token jarak, spasi kata, warna garis, `Panel`, `Section`, `ListRow`, jendela formulir (tengah atau kanan di PC)
- `apps/app/src/shared`: `Ruler`, `Gauge`, `Fold`, `Page`, `ChoiceGroup`; menu dan tab bergaris biru
- `features/schedule`: Hari Ini dengan panel "Sekarang" dan garis hari, Jadwal per hari di HP dan per pekan di PC
**Commit:**
- `960de63` feat(core): hitungan garis ukur, bentrok dekat/nanti, dan langkah persiapan
- `4b88778` feat(ui): token dan komponen gaya Garis Ukur
- `30093de` feat(ui): menu, tab, dan bagian halaman mengikuti gaya Garis Ukur
- `82d895b` feat(ui): jendela formulir berjarak lega, simpan di kanan
- `38768e5` feat(schedule): Hari Ini dan Jadwal bergaya Garis Ukur
**Catatan:** `pnpm verify` lolos (1233 tes), E2E 8/8, E2E tanpa internet 1/1. Diuji dengan judul 60 huruf, Rp125.750.000, lebar 320 px, dan huruf 130%. HP fisik, Safari, Firefox, Windows, dan huruf 200% belum.

## 2026-12-24 · Fase 10 · Catatan kekurangan tampilan dan usulan gaya desain (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `docs/kekurangan-tampilan.md` (baru): 83 butir, termasuk bagian khusus teks terpotong dan ruang bernafas, lengkap dengan letak kodenya
- `docs/gaya-desain.md` + `docs/gaya-desain/` (baru): usulan gaya "Garis Ukur" dengan 5 contoh gambar
- `docs/kesiapan-publikasi.md`: A4 dan A9 disesuaikan dengan kondisi sekarang
**Commit:**
- `1b7e017` docs: catat kekurangan tampilan dan usulan gaya desain Garis Ukur
- docs: aturan gaya dicocokkan dengan contoh gambarnya, commit dokumen ini sendiri
**Catatan:** Hanya dokumen, tidak ada kode aplikasi yang diubah. Diperiksa di Chromium dengan akun contoh di Supabase lokal. HP fisik, Safari, Firefox, dan Windows belum. Blueprint 09 dan Log Keputusan baru diperbarui setelah pemilik menyetujui gayanya.

## 2026-12-24 · Fase 10 · Tema gelap abu netral (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/ui/src/styles/theme.css`: di tema gelap, tombol & progres `#b8b8b8`, menu aktif `#404040`, kartu sorotan `#2e2e2e`; krem dan cokelat dihapus
**Commit:**
- `3fccc0d` feat(ui): tema gelap memakai abu netral tanpa krem dan cokelat
- docs: About #162, blueprint 09, Tech, commit dokumen ini sendiri
**Catatan:** `pnpm verify`, Gradle, E2E 8/8, dan E2E tanpa internet lolos. Tujuh halaman dilihat di browser PC. Belum dilihat di HP fisik.

## 2026-12-24 · Fase 10 · Charcoal menggantikan krem di tema terang, warna grafik redup (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/ui/src/styles/theme.css`: tema terang memakai abu netral + charcoal; `--series-*` diredupkan di dua tema, tambah `--series-neutral`
- `features/productivity/lib/activity-color.ts` (baru): warna bawaan jenis aktivitas dipetakan ke `--series-*` saat tampil
- Kotak yang berisi tombol atau teks redup (pengingat gajian, status bangun, tantangan alarm) memakai abu lembut, bukan charcoal
**Commit:**
- `1df5d6c` feat(ui): charcoal menggantikan krem di tema terang dan warna seri diredupkan
- `f5cf9c1` feat(productivity): warna bawaan jenis aktivitas tampil redup mengikuti tema
- docs: About #161, blueprint 09, Tech, Condition, audit, commit dokumen ini sendiri
**Catatan:** `pnpm verify` lolos (app 325 tes), Gradle lolos, E2E 8/8 dan E2E tanpa internet. Dilihat di browser: terang & gelap. Belum dilihat di HP fisik.

## 2026-12-24 · Fase 10 · Keterangan Guard & Wake Up di web (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `apps/app/src/shared/AppOnlyNotice.tsx` (baru), dipakai `GuardPage` dan `WakeUpPage`; `downloads.ts` pindah ke `shared/`
**Commit:**
- `d5b90b9` feat(app): keterangan jujur di Lazy Guard dan Wake Up versi web
- docs: About #160, Condition, audit, commit dokumen ini sendiri
**Catatan:** `pnpm verify` lolos (app 322 tes). Dilihat di browser 375 & 1280 px. E2E penuh tidak dijalankan ulang. Contoh warna redup (C5) sudah dikirim ke pemilik, belum diterapkan.

## 2026-12-24 · Fase 10 · Web bisa dibuka tanpa internet (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `apps/app/vite-plugin-offline.ts` (baru): service worker lewat `vite-plugin-pwa`; `src/app/pwa.ts`, `update-store.ts`, `layout/UpdateToast.tsx`: pesan "Versi baru tersedia"
- `public/notification-click.js` (baru) dipakai bersama `sw.js` dan `notification-sw.js`; adapter notifikasi web tidak lagi menggantikan service worker yang sudah ada
- `e2e/offline.spec.ts` + skrip `test:e2e:offline`, ikut di CI `db.yml`
**Commit:**
- `4ebc812` refactor(platform): notifikasi web memakai service worker aplikasi bila sudah terpasang
- `2943f62` feat(app): web bisa dibuka tanpa internet dan memberi tahu versi baru
- `f4300b6` test(app): langkah Urungkan berpindah halaman lewat menu
- docs: About #159, Condition, Tech, README, audit, commit dokumen ini sendiri
**Catatan:** `pnpm verify` lolos (core 676, ui 45, platform 55, db 89, app 320), Gradle lolos, E2E 7/8 dalam satu putaran; tes Jadwal gagal karena memuat ulang halaman di saat yang sama dengan Urungkan, diperbaiki, lalu lolos 4 kali berturut-turut. E2E offline 1/1. Pemberitahuan versi baru dicoba di Chromium terhadap build produksi. Belum dicoba di HP fisik, Safari, atau Vercel.

## 2026-12-24 · Fase 10 · Audit bagian C, D, E (branch `feat/ux-awam`)
**Dibuat/diubah:**
- Jadwal: bentrok sholat digabung, check-in satu tombol, yang sudah lewat dilipat, pilih kota, tanda hari ini & bentrok di kalender minggu, halaman lebar di PC
- Akun: `/settings/account` (nama, foto, email, kata sandi, unduh data), `/settings/help`, lihat kata sandi, kirim ulang email aktivasi
- `/search`, Urungkan setelah hapus, istilah awam, format waktu seragam, notifikasi laporan Coach, manifest web, template email Indonesia, versi 0.1.0 satu sumber
**Commit:**
- `302af12` feat(core): kelompokkan bentrok sholat dan daftar kota Indonesia
- `e372ec6` feat(supabase): template email berbahasa Indonesia
- `6169d6a` build(app): satu sumber versi 0.1.0
- `b1467c0` fix(ui): kotak centang dan radio mengikuti palet
- `de55600` feat(schedule): bentrok ringkas, check-in satu tombol, pilih kota, halaman lebar
- `ad5a35b` feat(db): runUndoable
- `784a629` feat(auth): lihat kata sandi, kirim ulang email aktivasi, perbaiki email
- `aabb6c8` feat(app): urungkan hapus, istilah awam, format waktu, pengaturan ringkas
- `3e57c0d` feat(app): manifest dan ikon web
- `589a3d1` feat(coach): notifikasi laporan mingguan siap
- `7a65506` feat(app): akun, unduh data, bantuan, pencarian
- `19e9454` test(app): e2e mengikuti istilah baru dan menguji Urungkan
- docs: About #158, Condition, Tech, README, audit, commit dokumen ini sendiri
**Catatan:** `pnpm verify` lolos (core 676, ui 45, platform 54, db 89, app 317), pgTAP 284, `cargo test` 59 + clippy, Gradle tes + APK debug (versi 0.1.0). E2E: 7 lolos dalam satu putaran; 1 gagal karena teks tes masih format lama, diperbaiki, lalu lolos saat dijalankan sendiri. Dilihat di browser 375 & 1440 px, terang & gelap. Belum diuji di HP fisik.

## 2026-12-23 · Fase 10 · Nama aplikasi menjadi Lazybreaker (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `i18n/id.json` & `en.json`, `index.html` (judul), `capacitor.config.ts`, `strings.xml` & string Guard/Wake Up, `tauri.conf.json`, `tray.rs`, `lib.rs`, README
- `packages/core/src/coach/prompt.ts` + bundle `coach-core.js`; tes yang memeriksa nama
**Commit:**
- `43a58d9` refactor(app): nama aplikasi disamakan menjadi Lazybreaker
- docs: About #157, Condition, History, commit dokumen ini sendiri
**Catatan:** lint, typecheck, tes (1.165), build web, Gradle, `cargo test`, dan clippy lolos. E2E tidak dijalankan ulang.

## 2026-12-23 · Fase 10 · Logo baru di header dan ikon (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `apps/app/src/shared/Logo.tsx` (baru): logo lengkap/simbol; dipakai `Sidebar`, `LandingPage`, `AuthLayout`, `WelcomePage`, `SplitLayout`
- `apps/app/brand/logo-horizontal.svg` (berkas asli pemilik), `apps/app/scripts/generate-icons.js` + skrip `icons`
- `favicon.svg`, ikon & splash Android, warna latar ikon dan splash Android 12+ (`styles.xml`), `src-tauri/icons`
**Commit:**
- `807660f` build(app): ikon web, Android, Windows, dan splash memakai logo baru Lazybreaker
- `20cede8` feat(ui): logo baru di sidebar, landing, masuk, dan layar sambutan
- docs: About #156, Tech, Condition, audit, commit dokumen ini sendiri
**Catatan:** `pnpm verify` lolos (core 672, ui 45, platform 54, db 87, app 307), Gradle `testPlayDebugUnitTest assemblePlayDebug` lolos, `cargo test` 59 lolos. Ikon, splash, dan layar sambutan dilihat di emulator Android; ikon Windows baru dilihat sebagai gambar.

## 2026-12-23 · Fase 10 · Audit kesiapan publikasi (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `docs/kesiapan-publikasi.md`: daftar kekurangan (wajib, toko & hukum, bug, kenyamanan, fitur belum ada, keamanan & operasional), pengerja, dan urutan yang disarankan
- `AllInThis/Condition.md`: tautan ke audit; status hosting dibetulkan (website sudah tayang)
**Commit:**
- `e9f43de` docs: audit kesiapan publikasi (daftar kekurangan, prioritas, pengerja)
- docs: History & Condition untuk audit, commit dokumen ini sendiri
**Catatan:** tidak ada kode yang diubah. HP fisik, Windows, dan dashboard cloud tidak diperiksa.

## 2026-12-21 · Revisi pemilik 2 · UI lega, kartu bermotif, landing di web (branch `feat/ux-awam`)
**Dibuat/diubah:**
- `packages/ui`: `theme.css` (palet charcoal + sand + biru langit, token `sand`, `sand-soft`, `sky`, `sky-soft`, `ink-panel`, utilitas `motif-rings`/`motif-dots`, sudut 6/10/16/20), `card.tsx` (`tone` + `motif`), tombol, lencana (`sky`), isian, layar kosong, dialog, sheet; tes kontras ditambah 11 pasangan
- `apps/app/src/shared/SplitLayout.tsx` (baru): kerangka masuk/daftar/onboarding terbagi di PC; `Page.tsx` (lebar 1200 px, header lega)
- `app/layout/Sidebar.tsx` (kelompok, Pengaturan di bawah, tanpa label terlihat), `BottomNav.tsx`
- Hari Ini: kartu Sekarang (sand + lingkaran), progres charcoal (`TargetRing tone="onDark"`), jadwal berbentuk baris (`OccurrenceItem`), garis "sekarang" biru langit
- Semua halaman: isian berlatar putih, kartu & judul bagian seragam (53 file), timer berjalan bermotif, kalender minggu berblok, Pengaturan dua kolom di PC, formulir Keuangan tidak melebar
- Landing: `RequireAuth.tsx`, `LandingPage.tsx`, `WelcomePage.tsx`, `AccountCard.tsx`, `InvitePage.tsx`; `features/landing/lib/web-trial.ts` dihapus
**Commit:**
- `91ba619` fix(app): web selalu membuka landing page, Coba via web langsung ke daftar akun
- `4c946b9` feat(ui): palet charcoal + sand + biru langit, motif kartu, sudut bertingkat, komponen dasar lebih lega
- `62ce385` feat(app): sidebar berkelompok tanpa label tambahan, halaman memakai lebar PC, masuk/daftar/onboarding terbagi dengan panel merek di PC
- `fe9ac50` feat(app): Hari Ini dengan kartu Sekarang bermotif, progres charcoal, dan jadwal berbentuk baris
- `6da20cc` feat(app): gaya isian, kartu, judul bagian seragam di semua halaman; timer berjalan bermotif; kalender minggu berblok; Pengaturan dua kolom di PC
- `8b02d4c` fix(app): logo terlihat di panel gelap dan nama jenis tidak diulang di timer berjalan
- `58833f3` test(app): E2E realtime menunggu langganan socket terakhir, pembersih E2E menghapus buku akun lain yang merujuk katalog uji
- docs: catatan revisi pemilik 2 (About #155, History, Condition, Tech, README, blueprint 09)
**Catatan:** dicek di browser (PC 1280/1440, HP 375, tema gelap); `pnpm verify` dan E2E (8/8) lulus. Tes realtime sebelumnya kadang gagal karena pendengar frame dipasang terlambat (balasan join tiba dalam milidetik); kini dipasang langsung di handler websocket. Android/desktop tidak disentuh.

## 2026-12-21 · Revisi pemilik 1 · UX untuk pengguna awam (branch `feat/ux-awam`)
**Dibuat/diubah:**
- Onboarding: `TimezoneStep.tsx` (WIB/WITA/WIT), `ScheduleStep.tsx` + `use-onboarding.ts` (jadwal tidur otomatis), `DoneStep.tsx` (cara kerja 3 langkah); `schedule/lib/draft.ts` (`sleepEventFields`); `shared/ChoiceGroup.tsx` (varian `list`)
- Hari Ini: `today/components/GettingStarted.tsx`, sapaan di `TodayPage.tsx`, `TodaySchedule` (slot `intro`); tes `today.test.tsx`
- Navigasi & bahasa: `Sidebar.tsx` (nama menu saat ciut), `nav-items.ts` (Ruang Tim), `id.json`/`en.json`
- Form & Produktif: `EventForm.tsx` (Opsi lainnya, durasi cepat, petunjuk, rutin cukup pilih hari), urutan jenis di `ScheduleSubpages.tsx`, `FocusPage.tsx`, `SpaceSwitcher.tsx`
- Layar kosong: `packages/ui` `EmptyState.highlights`, `shared/use-string-list.ts`, `guard/components/HowFreeTimeWorks.tsx`; `i18n.test.ts` menerima daftar
- E2E `schedule.spec.ts` (jadwal tidur dari onboarding); blueprint 09 §3, §5
**Commit:**
- `7e003aa` feat(app): onboarding ramah awam (WIB/WITA/WIT, jadwal tidur otomatis, cara kerja 3 langkah) dan Mulai di sini di Hari Ini
- `027cb72` feat(app): nama menu tampil di sidebar ciut dan istilah teknis diganti bahasa sehari-hari
- `ea67884` feat(app): form jadwal ringkas (Opsi lainnya, durasi cepat, rutin cukup pilih hari) dan header Produktif lebih lega
- `193202f` feat(app): layar kosong menjelaskan manfaat fitur dan Lazy Guard menjelaskan cara kerja Waktu Santai
- `963bc36` test(app): E2E jadwal memperhitungkan jadwal tidur dari onboarding
- docs: UX pengguna awam (About #154, History, Tech, Condition, README, blueprint 09) — commit dokumen ini sendiri
**Catatan:** `pnpm verify` hijau (ui 25, app 307). `pnpm test:e2e` 8/8. Diperiksa di browser (laptop & HP 375 px) dengan akun uji lokal. Warna & jarak belum disentuh (poin 2 berikutnya).

## 2026-12-24 · Fase 10 · Realtime Ruang Pribadi (branch `feat/personal-realtime`)
**Dibuat/diubah:**
- `supabase/migrations/20261224000001_personal_realtime.sql` + `supabase/tests/26_personal_realtime.test.sql`; `20_team_tracking.test.sql` (publication kini berisi tabel tim **dan** pribadi)
- `packages/db/src/remote/space-realtime.ts` (`watchOwn`, `PERSONAL_REALTIME_TABLES`, `personalSubscriptions`), `testing.ts` (`FakeSpaceRealtime.watchOwn/emitOwnChange`); tes
- `apps/app/src/app/PersonalLiveHost.tsx` (dipasang di `RequireAuth`) + `personal-live.test.tsx`
- `apps/app/e2e/personal-realtime.spec.ts`
- Docs: blueprint 01 §4.5, About #153, Tech, Condition, README
**Commit:**
- `b0c3585` feat(supabase): tabel Ruang Pribadi masuk publication Realtime (devices & log sengaja tidak)
- `e09105e` feat(db): watchOwn untuk bel Realtime baris pribadi (tanpa devices)
- `0c14b81` feat(app): PersonalLiveHost menjalankan sync saat bel Realtime baris pribadi berbunyi
- `e2f18af` test(app): E2E Realtime Ruang Pribadi (< 5 detik, tanpa loop bel)
- docs: Realtime Ruang Pribadi (About #153, History, Tech, Condition, README, blueprint 01) — commit dokumen ini sendiri
**Catatan:** pgTAP PASS (284). `pnpm verify` hijau (db 87, app 300). `pnpm test:e2e` 8/8 lulus; E2E baru gagal bila `PersonalLiveHost` dilepas (kausal). Belum diuji terhadap Realtime cloud; migration belum di cloud.

## 2026-12-23 · Fase 10 · Pembersih file yatim (branch `feat/storage-cleanup`)
**Dibuat/diubah:**
- `supabase/migrations/20261223000001_storage_cleanup.sql` (`storage_orphans`, `storage_cleanup_tick`, job `storage-cleanup`) + `supabase/tests/25_storage_cleanup.test.sql` (13 tes); `packages/db/src/database.types.ts`
- `supabase/functions/storage-cleanup/index.ts`, `supabase/config.jsonc` (`verify_jwt=false`)
- `docs/manual-tests/pembersih-file-yatim.md`, README (langkah deploy + tabel lapisan)
- Tes `team-cards` (fokus awal panel) dan `use-reader-progress` (tanpa setImmediate palsu)
- Docs: About #151–#152, Tech (fungsi, env, migration), Condition
**Commit:**
- `3415aad` feat(supabase): storage_orphans() dan cron mingguan untuk pembersih file yatim
- `4d7d86b` feat(supabase): Edge Function storage-cleanup (mode uji coba bawaan, maks 500 file per putaran)
- `28bcd5c` test: tes team-cards menunggu fokus awal panel sebelum mengetik; tes progres baca tidak memalsukan setImmediate
- docs: pembersih file yatim (About #151-#152, History, Tech, Condition, README) — commit dokumen ini sendiri
**Catatan:** pgTAP PASS (281 tes). Uji lokal `functions serve`: 401 tanpa/salah rahasia, uji coba hanya mencatat, mode hapus menghapus file, jalur cron → pg_net → fungsi 200. `pnpm verify` hijau (app 298); `pnpm test` 11 run lulus. Belum di cloud.

## 2026-12-22 · Fase 10 · CI E2E dengan Realtime (branch `ci/e2e-realtime`)
**Dibuat/diubah:**
- `.github/workflows/db.yml`: job E2E tidak lagi mengecualikan `realtime`
- Docs: About #150, Condition
**Commit:**
- `9af843d` ci: nyalakan Realtime untuk E2E (tes Tracking Tim selalu gagal sejak Fase 5C) — cherry-pick dari `efae227`
- docs: CI Realtime (About #150, History, Condition) — commit dokumen ini sendiri
**Catatan:** E2E lokal setelah PR #8: `pnpm test:e2e` 7/7 lulus, `test:e2e:csp` 7/7 lulus. Hasil CI GitHub belum terlihat (perlu dicek setelah push).

## 2026-12-22 · Fase 10 · Sisa temuan lanjutan (branch `fix/sisa-temuan-2`)
**Dibuat/diubah:**
- `supabase/migrations/20261222000002_catalog_files_hidden_when_deleted.sql` + `supabase/tests/24_catalog_files_deleted.test.sql`; `packages/db/src/database.types.ts`
- `apps/app/src/app/data/device.ts` (`deviceLabel`) + tes; `PdfReader`, `EpubReader`, `GuardAppsPage`; i18n `device.default.*`
- `pnpm-workspace.yaml` (`engineStrict`), `.npmrc` dihapus
- Docs: About #148–#149, Tech, Condition
**Commit:**
- `0f036cd` fix(supabase): file & sampul katalog yang dihapus tidak bisa lagi dibaca pengguna biasa
- `3b2f4d8` fix(app): nama perangkat bawaan ditampilkan sesuai bahasa aplikasi
- `a80b477` build: engineStrict dipindah ke pnpm-workspace.yaml (pnpm 12 mengabaikan engine-strict di .npmrc)
- docs: sisa temuan lanjutan (About #148-#149, History, Tech, Condition) — commit dokumen ini sendiri
**Catatan:** `pnpm verify` hijau (app 298); `pnpm db:reset && pnpm db:test` PASS. Migration baru belum di cloud.

## 2026-12-22 · Fase 10 · Sisa temuan tanpa perangkat (branch `fix/temuan-tertunda`)
**Dibuat/diubah:**
- `apps/app/src/features/books/lib/use-reader-progress.ts` (+ tes hook baru): posisi pertama = patokan, buka buku saja tidak tercatat
- `features/books/components/NotesPanel.tsx`, `EpubReader.tsx`, `BookCover.tsx`, `lib/hooks.ts` (`useCoverUrl` → `{ url, refresh }`); tes sampul
- `packages/db/src/local/table-meta.ts` (`updateColumns`), `remote/supabase-gateway.ts` (`updatePayload`); tes
- `packages/core/src/time/local-day.ts` (`formatToParts`); bundle `supabase/functions/_shared/coach-core.js` dibuat ulang
- `packages/platform/src/adapters/web/notifications.ts` + `apps/app/public/notification-sw.js`; tes
- `supabase/migrations/20261222000001_catalog_server_delete_time.sql` + `supabase/tests/23_catalog_delete_time.test.sql`
- Docs: About #145–#147, Tech (migration, pohon), Condition
**Commit:**
- `d92b4f5` fix(books): buku yang baru dibuka tidak tercatat mulai dibaca sebelum pembaca berpindah
- `65675a4` fix(books): label highlight tersinkron tampil tanpa buka ulang panel, highlight terbaru menang di CFI sama, sampul kedaluwarsa diminta ulang
- `891a281` fix(db): ubahan coach_reports hanya mengirim status & saran (tidak menimpa metrik/teks AI)
- `aee1780` fix(core): toLocalDay merakit YYYY-MM-DD dari formatToParts (tidak bergantung pola locale en-CA)
- `d37c261` fix(platform): notifikasi web di Chrome Android lewat service worker bila new Notification() ditolak
- `2407652` fix(supabase): waktu hapus katalog dari jam server, tidak bisa ditimpa setelah dihapus
- docs: sisa temuan (About #145-#147, History, Tech, Condition) — commit dokumen ini sendiri
**Catatan:** `pnpm verify` hijau (ui 24, core 672, platform 54, db 86, app 296); `pnpm db:reset && pnpm db:test` 264 tes PASS. Notifikasi Chrome Android belum dicoba di HP sungguhan. Migration baru belum di cloud.

## 2026-12-22 · Fase 10 · Temuan review yang tertunda (branch `fix/temuan-tertunda`)
**Dibuat/diubah:**
- `packages/db/src/sync/engine.ts` (`FK_RETRY_LIMIT`), `remote/supabase-gateway.ts` (PGRST204/205 sementara), `remote/supabase-client.ts` (`fetchWithTimeout`), `testing.ts` (`FakeGateway.failWith`); tes
- `apps/app/src/app/FirstSync.tsx` (baru, layar memuat + offline), `RequireAuth.tsx`, `features/onboarding/routes/StepsGate.tsx`, `features/settings/components/AccountCard.tsx`; tes auth
- `features/books/lib/number-format.ts` (+ tes): persen & ukuran file `Intl`; `ReaderToolbar`, `SearchPanel`, `EpubReader`, `BookDetailPage`; placeholder email i18n (`auth.fields.emailPlaceholder`, `auth.firstSync.loading`)
- Tes `team-cards` & `coach-ui` menunggu keadaan yang benar
- Docs: About #142–#144, Condition
**Commit:**
- `f66227a` fix(db): FK 23503 dicoba lagi (maks 10x) dan tabel/kolom belum ada di cloud (PGRST204/205) tidak membuang data ke antrean gagal
- `17516f8` fix(db): batas waktu permintaan Supabase (30 dtk data, 90 dtk Edge Function, Storage bebas) agar sync dan Keluar tidak menggantung
- `b192c12` fix(app): Keluar memperingatkan antrean gagal dan menghitung ulang saat diklik; onboarding menunggu profil; layar memuat saat sync pertama
- `376b962` fix(books): persen, zoom, dan ukuran file mengikuti bahasa aplikasi; placeholder email lewat i18n
- `f958806` test: tunggu panel kartu tertutup dan tampilan Coach diperbarui (tes tidak lagi flaky saat semua paket berjalan)
- docs: temuan tertunda (About #142-#144, History, Condition) — commit dokumen ini sendiri
**Catatan:** `pnpm verify` hijau 2× berturut-turut (ui 24, core 672, platform 53, db 84, app 293); `pnpm test` 4/4 lulus setelah perbaikan race. Belum diuji di HP/Windows sungguhan (batas waktu fetch di jaringan buruk).

## 2026-12-22 · Fase 10 · Polish tanpa build rilis (branch `feat/fase-10-polish`)
**Dibuat/diubah:**
- `apps/app/src/features/books/lib/pending-progress.ts` (+ tes): jurnal progres baca sinkron; `use-reader-progress.ts` mencatat/menghapus jurnal; `LibraryPage`, `BookDetailPage`, `ReaderPage` memutar ulang jurnal (reader menunggu)
- `packages/ui/src/styles/theme.css`: warna lolos WCAG AA + cincin fokus global
- `apps/app/src/features/productivity/team-cards.test.tsx`: `findByRole` untuk saran @anggota
- Docs: About #138–#141, Condition
**Commit:**
- `30fef6c` fix(books): progres baca tidak hilang saat keluar reader lalu halaman langsung dimuat ulang
- `c81ebb4` fix(ui): kontras WCAG AA (success/warning terang, merah error di tema gelap) + cincin fokus keyboard global
- `d15a869` test(productivity): tunggu saran @anggota muncul (tes team-cards tidak lagi flaky)
- docs: polish Fase 10 (rilis ditunda, About #138-#141, History, Condition) — commit dokumen ini sendiri
**Catatan:** Build rilis ditunda atas keputusan pemilik (About #138). `pnpm verify` hijau (ui 24, core 672, platform 53, db 79, app 289). `pnpm --dir apps/app test:e2e:csp` 7/7 (sebelumnya 6/7); E2E Buku diulang 3×, semua lulus, dan gagal bila perbaikan dicabut. Pemecahan bundle dicoba lalu dibatalkan (About #139). Pemindaian aksesibilitas 14 halaman di browser (DB lokal) bersih.

## 2026-12-21 · Fase 9 · AI Coach (branch `feat/fase-9-ai-coach`)
**Dibuat/diubah:**
- `packages/core/src/coach/`: `metrics.ts` (metrik mingguan agregat + Zod), `period.ts` (minggu Senin–Minggu, `isCoachDue`), `report.ts` (skema laporan, clamp, template, `normalizeAiReport`), `prompt.ts` (system prompt + JSON Schema), `run.ts` (`buildCoachReport`), `job.ts` (`runCoachForUser`, `runCoachCron`, `handleCoachRequest` dengan store disuntikkan); `schemas/settings.ts` `coach.includeFinance`; `schemas/tables.ts` `wins`/`patterns`; tes (TDD)
- `supabase/functions/coach-weekly/index.ts` (adaptor Deno: Supabase service role + `@anthropic-ai/sdk` structured outputs), `supabase/functions/_shared/coach-core.js` (bundle), `supabase/config.jsonc` (`verify_jwt=false` untuk fungsi ini)
- `supabase/migrations/20261221000001_coach_cron.sql` (kolom `wins`/`patterns`, pg_cron + pg_net, `coach_weekly_tick()` membaca Vault), `supabase/tests/22_coach_cron.test.sql`; `packages/db/src/database.types.ts`
- `apps/app/vite.coach.config.ts` + `coach-bundle-hash.ts` + `src/test/coach-bundle.test.ts`; skrip `pnpm coach:bundle`
- `packages/db/src/remote/coach-remote.ts` (`SupabaseCoachRemote`, `FakeCoachRemote`); Services/DataContext `coach`
- `apps/app/src/features/coach/`: `/coach` (opt-in, laporan, angka, Terapkan/Abaikan, kartu jatah disarankan, riwayat), `/settings/coach`, `lib/{data,apply,format}.ts`, tes UI; `features/schedule/lib/prefill.ts` (`newScheduleLink`); i18n id/en
- Docs: `docs/manual-tests/fase-9-ai-coach.md` (baru), `docs/blueprint/{01,02,04}`, README, About #133–#137, Tech, Condition
**Commit:**
- `e935c40` feat(coach): metrik mingguan agregat, clamp, laporan template, prompt & validasi output AI (core, TDD)
- `0d5ac12` feat(coach): Edge Function coach-weekly (adaptor Deno + bundle core), handler teruji dengan store & Claude palsu
- `918e934` feat(supabase): kolom wins/patterns coach_reports + pg_cron per jam ke coach-weekly (rahasia di Vault), tes pgTAP
- `1c6fed4` fix(coach): pengguna tanpa catatan disarankan mulai mencatat, bukan menurunkan target
- `fa502a6` feat(schedule): form jadwal baru bisa diisi awal dari tautan (dipakai saran AI Coach)
- `bbed40d` feat(coach): layar /coach (opt-in, laporan, Terapkan/Abaikan, riwayat) + /settings/coach + tombol buat laporan
- `1e2f85b` style(schedule): format prefill
- `a81ed77` docs: Fase 9 AI Coach selesai (uji manual, DoD 04 §8, README, AllInThis, About #133-#137)
**Catatan:** `pnpm verify` hijau (core 672, ui 24, platform 53, db 79, app 285, build web). `pnpm db:reset && pnpm db:test` 261/261. Uji ujung-ke-ujung lokal: `supabase functions serve` + server Claude palsu (403 → 201 → 409, JWT palsu & rahasia salah 401, cron 200, saran 500 tersimpan 72, balasan rusak → template). Layar `/coach` dicek di browser (desktop & HP) terhadap Supabase lokal. Belum: migration & fungsi di cloud, secret, Vault, dan Claude sungguhan (menunggu pemilik). Android/Rust tidak tersentuh. `team-cards.test.tsx` sekali flaky saat seluruh tes app jalan, lulus 3/3 saat diulang.

## 2026-12-21 · Fase 8 · Wake Up disederhanakan: hanya wajah + matematika (branch `feat/fase-8-wake-up`)
**Dibuat/diubah:**
- `packages/core/src/schemas/{settings,tables}.ts`: `challengeTypeSchema` = `face | math`; entri lama (pose/dance/object) dibuang saat parse, `objectTargets` dihapus, default tantangan wajah + matematika; tes
- `apps/app/src/features/wakeup/`: form tanpa pilihan benda/pose, draf alarm, i18n id/en; tes
- Android: hapus `ObjectHunt.kt`, `PoseLogic.kt`, `CameraChallenges.kt`, model `efficientdet_lite0.tflite`, dependensi ML Kit pose & MediaPipe, `tools:overrideLibrary`, musik dance (`ToneSynth`/`TonePlayer`/`RingService`); `CameraChallengeRunner` khusus wajah; `ChallengePlan` mengganti jenis tak dikenal dengan matematika; tes JUnit disesuaikan
- Docs: `blueprint.md`, `docs/blueprint/{01,02,08,10}`, README, `docs/manual-tests/fase-8-wake-up.md`, About #132, Tech, Condition
**Commit:**
- `f43e1b8` refactor(wakeup): hapus tantangan pose, dance, cari benda (wajah + matematika saja, data lama tetap terbaca)
- `894788f` refactor(android): Wake Up hanya tantangan wajah ML Kit + matematika; buang MediaPipe, ML Kit pose, model EfficientDet (APK release 108 MB -> 25 MB)
- `d907423` docs: Wake Up disederhanakan jadi wajah + matematika (About #132, blueprint, README, uji manual)
**Catatan:** `pnpm verify` hijau (core 638, ui 24, platform 53, db 78, app 276); Android `testPlayDebugUnitTest assemblePlayDebug assembleSideloadDebug lintPlayDebug` + `assemblePlayRelease` sukses (JUnit 30/30, lint 0 error). APK release 25,4 MB, debug 34,2 MB. Tes `team-cards` sempat gagal sekali saat `pnpm verify` (flaky, lulus 3× saat diulang).

## 2026-12-21 · Fase 8 · Wake Up: onboarding, uji ujung-ke-ujung, docs (branch `feat/fase-8-wake-up`)
**Dibuat/diubah:**
- `apps/app/src/features/onboarding/routes/DoneStep.tsx`: tombol *Atur alarm Wake Up sekarang* (Android) → `/wakeup/setup`; i18n `onboarding.done.wake*`; tes onboarding (+1, web tidak menawarkan)
- `apps/app/src/features/wakeup/wakeup-ui.test.tsx`: tes ujung-ke-ujung log native → `wake_logs` + check-in done → pesan bonus di layar pagi
- `docs/manual-tests/fase-8-wake-up.md` (baru), DoD `docs/blueprint/08-fitur-wake-up.md` §10, README (fitur ✅, cara pakai, analogi Kotlin, testing, log `LazyWake`)
**Commit:**
- `a74eee7` feat(wakeup): onboarding langkah 7 ke izin Wake Up + tes ujung-ke-ujung layar pagi
- `96f6701` docs: Fase 8 Wake Up selesai (uji manual, DoD, README, AllInThis)
**Catatan:** `pnpm verify` hijau (core 636, ui 24, platform 53, db 78, app 275); `pnpm android:sync` + `./gradlew testPlayDebugUnitTest assemblePlayDebug assembleSideloadDebug lintPlayDebug` sukses (JUnit 34/34, lint 0 error). Uji HP fisik menunggu pemilik.

## 2026-12-21 · Fase 8 · Wake Up: tantangan kamera (branch `feat/fase-8-wake-up`)
**Dibuat/diubah:**
- `android/app/src/main/java/.../wakeup/`: `CameraChallengeRunner.kt` (CameraX + ML Kit + MediaPipe), logika murni `FaceLiveness.kt`, `ObjectHunt.kt`, `PoseLogic.kt` (`Body`, `PoseCounter`, `DanceRoutine`), `ChallengeGuards.kt` (`StallWatch`, `DarkWatch`); `AlarmActivity.kt` (langkah kamera, ganti ke matematika, snooze setelah wajah, mode gelap, musik dance), `ToneSynth.kt` (+ ketukan dance), `TonePlayer.kt` (`switchSound`), `RingService.kt` (`setSound`), `CameraChallenges.kt`
- `assets/wakeup/efficientdet_lite0.tflite`; `variables.gradle` + `app/build.gradle` (CameraX 1.7.0, ML Kit wajah/pose, MediaPipe 1.5.0, `noCompress tflite`, `abiFilters`); `AndroidManifest.xml` (`tools:overrideLibrary` MediaPipe); string id/en; tes `CameraLogicTest.kt` (7)
**Commit:**
- `cbb6b4a` feat(android): tantangan kamera Wake Up (wajah+liveness, cari benda, pose, dance) + fallback gelap/macet/kamera gagal
**Catatan:** `pnpm android:sync` + `./gradlew testPlayDebugUnitTest assemblePlayDebug lintPlayDebug` sukses (JUnit 34/34, lint 0 error). APK debug 118 MB / release universal 108 MB (About #131). Tantangan kamera belum diuji di HP fisik.

## 2026-12-21 · Fase 8 · Wake Up native: penjadwal, ring service, layar alarm (branch `feat/fase-8-wake-up`)
**Dibuat/diubah:**
- `apps/app/android/app/src/main/java/.../wakeup/`: murni (dites JUnit) `WakeConfig.kt` (parser konfigurasi v1), `AlarmPlanner.kt` (waktu bunyi berikutnya: `times` → aturan berulang → `fallbackClock`), `WakeLogBook.kt` (log + cursor `seq`), `RingPolicy.kt` (volume, headset 40%, ramp, jeda telepon, waktu habis), `MathChallenge.kt`, `ChallengePlan.kt` (urutan/acak, kamera → matematika), `ToneSynth.kt` (5 suara sintetis); Android: `WakeStore.kt` (`wake.json` atomik), `WakeScheduler.kt` (`setAlarmClock`, fallback tidak tepat, snooze), `AlarmReceiver.kt`, `WakeBootReceiver.kt`, `WakePermissions.kt`, `TonePlayer.kt` (AudioTrack aliran alarm), `RingService.kt` (FGS `mediaPlayback`), `AlarmActivity.kt` + `res/layout/activity_alarm.xml`, `WakeNotifications.kt`, `WakeEvents.kt`, `WakeAlarmPlugin.kt`, `CameraChallenges.kt`
- `AndroidManifest.xml` (izin exact alarm, full-screen intent, FGS media playback, wake lock, getar, kamera; service, activity, 2 receiver), `src/sideload/AndroidManifest.xml` (`USE_EXACT_ALARM`), `MainActivity.kt` (daftar plugin), `values{,-en}/wake_strings.xml`; tes `src/test/.../wakeup/` (15 tes)
**Commit:**
- `096e3f7` feat(android): Wake Up native - setAlarmClock, penjadwalan ulang, ring service, layar alarm + matematika
**Catatan:** `pnpm android:sync` + `./gradlew testPlayDebugUnitTest assemblePlayDebug` sukses (JUnit 27/27, APK play-debug 13,5 MB); `lintPlayDebug` 0 error (lint menangkap `setShowWhenLocked` butuh API 27 → ada jalur Android 8.0). Belum diuji di HP fisik.

## 2026-12-21 · Fase 8 · Wake Up: logika, kontrak native, sinkron, UI (branch `feat/fase-8-wake-up`)
**Dibuat/diubah:**
- `packages/core/src/wakeup/`: `alarm-times.ts` (`resolveAlarmTimes`, `fallbackClock`), `native-config.ts` (`buildWakeNativeConfig`, skema konfigurasi v1, horizon 7 hari), `logs.ts` (`wakeLogRecordSchema`, `toWakeLogRow`, `isWakeOnTime`, `wakeCheckin`, `wakeStats`) + tes; `guard/history.ts` memakai `isWakeOnTime`; `schemas/settings.ts` + `wakeup.sickModeUntil`
- `packages/platform`: `WakeAlarmPort` ditulis ulang (izin, `applyConfig`, `getStatus`, `testRing`, `pullLogs`, `onDismissed`), adapter Android `wake-alarm.ts` (plugin `WakeAlarm`), `listener.ts` (dipakai bersama Guard)
- `apps/app/src/features/wakeup`: `lib/sync.ts` (`runWakeSync`, `pullWakeLogs`), `lib/use-wake-sync.ts` + `components/WakeSync.tsx` (dipasang di `RequireAuth`), `lib/alarm-draft.ts`, `lib/describe.ts`, `lib/hooks.ts`, `lib/format.ts`; rute `WakeUpPage` (daftar, izin, uji bunyi, Mode Sakit, statistik), `AlarmEditPage` (`/wakeup/new`, `/wakeup/:id`), `WakeSetupPage` (`/wakeup/setup`), `MorningPage`; i18n id/en; `src/test/fake-wake.ts`; `AppShell.test.tsx` (Wake Up di web/Windows kini daftar + keterangan)
**Commit:**
- `3985fc2` feat(wakeup): waktu bunyi alarm, kontrak native, log & check-in bangun
- `57e53fd` feat(platform): kontrak WakeAlarmPort + adapter Android (plugin WakeAlarm)
- `71d12ad` feat(wakeup): sinkron jadwal alarm ke native, log bangun ke wake_logs & check-in
- `7274009` feat(wakeup): UI alarm (daftar, form 3 mode waktu, izin, uji bunyi, Mode Sakit, statistik, layar pagi)
**Catatan:** `pnpm verify` hijau (core 636, ui 24, platform 53, db 78, app 273, build web). Bagian Kotlin (plugin `WakeAlarm`, ring service, layar alarm, tantangan) belum dibuat; di Android saat ini `applyConfig` akan gagal karena plugin belum ada (ditangkap & dicatat di console). Tanpa migration baru (tabel sudah ada sejak `…08_wakeup.sql`).

## 2026-12-20 · Fase 7 · Lazy Guard Windows (branch `feat/fase-7-guard-windows`)
**Dibuat/diubah:**
- `apps/app/src-tauri/src/guard/`: `decision.rs` (salinan `decideBlock` + 48 fixture bersama), `config.rs`, `model.rs`, `engine.rs` (blokir, peringatan, tutup paksa dengan hitung mundur, celah mati, jeda), `usage.rs`, `store.rs` (`guard.json`), `catalog.rs` (exe dilindungi, preset game, exe pilihan), `os.rs` + `win.rs` (Win32), `service.rs` (thread 1 detik, jendela `block`), `commands.rs` (perintah Tauri), `texts.rs`
- `apps/app/src-tauri/src/{lib,tray}.rs`: single-instance, autostart (`--autostart`), ✕ ke tray, status tray + Jeda 15 menit; `Cargo.toml` (windows 0.62, chrono, chrono-tz, uuid, plugin autostart & single-instance); `tauri.conf.json` (CSP, jendela utama tersembunyi saat start); `capabilities/default.json` (`main`, `block`)
- `packages/platform`: port `BlockScreenPort`, `GuardPort.pickApp`; adapter desktop `tauri.ts`, `guard.ts`, `idle.ts`, `block-screen.ts` + tes
- `apps/app/src/features/guard`: `BlockRoot` + `BlockScreenView` (rute `/block`), `lib/block.ts`, setup versi Windows (tanpa izin, tombol pilih `.exe`), i18n id/en; `main.tsx` merender layar blokir di `/block`
- `apps/app/vite-plugin-tauri-csp.ts` + `pnpm test:e2e:csp`; `.github/workflows/windows.yml`
- `docs/manual-tests/fase-7-guard-windows.md`, 04 §8 DoD, README, `AllInThis/` (About #118–#122)
**Commit:**
- `fe8acfe` feat(desktop): mesin keputusan Guard Rust + fixture bersama
- `79799f6` feat(desktop): engine Guard, pencatat pemakaian, dan store lokal
- `376afe9` feat(desktop): lapisan Win32 Guard dan katalog aplikasi Windows
- `20786e7` feat(desktop): service Guard, perintah Tauri, tray, autostart, single-instance
- `a98479b` feat(guard): adapter Guard & idle Windows, layar blokir React
- `a141213` build(desktop): CSP Tauri + pnpm test:e2e:csp untuk memvalidasinya
- `14e77bb` ci: job Windows (cargo test, clippy, installer NSIS sebagai artifact)
- `79c7216` feat(guard): pilih file .exe sendiri di setup Guard Windows
- `bf1470b` docs: Fase 7 Guard Windows (uji manual, DoD, README, AllInThis #118-#122)
**Catatan:** Dikerjakan di Mac. `pnpm verify` hijau (app 254, platform 51); `cargo test` 59/59; clippy `-D warnings` bersih untuk macOS dan target Windows (cek kompilasi). `pnpm test:e2e:csp` 6/7: tes pembaca Buku gagal juga tanpa CSP (race lama simpan progres saat keluar reader, Condition §4). CI Windows belum berjalan (branch belum di-push); uji manual di laptop Windows menunggu pemilik.

## 2026-12-20 · Antar-fase · E2E di Mac
**Dibuat/diubah:**
- `apps/app/e2e/workspace.spec.ts`: `Control+a` → `ControlOrMeta+a` (pilih semua di Excalidraw juga jalan di macOS)
- `AllInThis/Condition.md` (§2, §3, §5, §6), `About.md` (#117)
- Di luar repo: browser Playwright (Chrome for Testing 159 + headless shell + ffmpeg) di `~/Library/Caches/ms-playwright`
**Commit:**
- `fb380dc` test(workspace): pintasan pilih-semua lintas OS di E2E (About #117)
**Catatan:** `pnpm test:e2e` 7/7 di Mac (sebelumnya 6/7: tes konflik Workspace gagal karena Ctrl vs Cmd). Semua verifikasi §6 kini hijau di Mac.

## 2026-12-20 · Antar-fase · Supabase lokal di Mac
**Dibuat/diubah:**
- `AllInThis/Condition.md` (§2, §3, §5, §6), `About.md` (#116)
- Di luar repo: image Docker Supabase lokal, `supabase/.temp/rest-version` dihapus (cache, diabaikan git), `apps/app/.env.localdb.local` (diabaikan git)
**Commit:**
- `a6df955` docs: Supabase lokal jalan di Mac, pgTAP 252/252 (About #116)
**Catatan:** `pnpm db:test` 252/252 (22 file), `pnpm test:int` 7/7. `pnpm test:e2e` belum, karena browser Playwright (±295 MB) belum diunduh dan 6 tes gagal saat membuka browser.

## 2026-12-19 · Antar-fase · Setup MacBook
**Dibuat/diubah:**
- `apps/app/android/gradlew`: izin eksekusi (mode 755)
- `AllInThis/Condition.md` (§2, §3, §5, §6, §9), `About.md` (#115)
- Di luar repo: Homebrew, Docker Desktop, Android Studio + SDK 37, Zulu JDK 21, rustup; `~/.zshrc` (`JAVA_HOME`, `ANDROID_HOME`), `~/.gradle/gradle.properties` (JBR 25), `apps/app/.env.local` (cloud, diabaikan git), Supabase CLI login + link
**Commit:**
- `024c5da` chore(android): gradlew bisa dieksekusi + catatan setup Mac (About #115)
**Catatan:** `cargo test` 7/7 + `clippy -D warnings` bersih; Gradle `testPlayDebugUnitTest assemblePlayDebug` sukses (JUnit 12/12, 25 menit build pertama); `migration list` cloud 21/21. Supabase lokal belum (unduhan image dihentikan, wifi tidak stabil), jadi `db:test`/E2E belum dijalankan di Mac.

## 2026-12-18 · Antar-fase · Pindah ke MacBook
**Dibuat/diubah:**
- `AllInThis/Condition.md`: ditulis ulang untuk kondisi terkini (semua fase 0A–6 di `main`, fase lama dipadatkan jadi tabel, lingkungan Mac, §9 tool Mac); Audit Insbook §8 tetap
- `AllInThis/Tech.md`: status, versi Node/Kotlin/Room, jumlah migration & tes pgTAP, catatan lingkungan
- `AllInThis/About.md` (#114), `README.md` (prasyarat Mac)
**Commit:**
- `e870837` docs: pindah pengembangan ke MacBook (About #114)
**Catatan:** `pnpm verify` hijau di Mac (core 613, platform 39, db 78, ui 24, app 241, build web). Docker, JDK 21, Android SDK, dan Rust belum terpasang di Mac, jadi `db:test`, E2E, Gradle, dan `cargo` belum dijalankan di Mac.

## 2026-12-14 · Fase 5D · Keuangan
**Dibuat/diubah:**
- `supabase/migrations/20261214000001_finance.sql`, `supabase/tests/21_finance.test.sql` (20 tes), `packages/db/src/database.types.ts`
- `packages/core/src/finance/` (baru): `period.ts`, `allocate.ts`, `balance.ts`, `closing.ts`, `reminders.ts`, `report.ts` + tes; `schemas/tables.ts` & `settings.ts` (`financeSettingsSchema`), `schedule/notifications.ts` (jenis pengingat Keuangan)
- `packages/db`: naturalKey gaji & penutupan, Dexie v5; `packages/ui/src/styles/theme.css` (token `--series-*`)
- `apps/app/src/features/finance/` (baru): 7 rute, komponen, `lib/`, `finance.test.tsx`; `app/router.tsx`, `RequireAuth.tsx` (`FinanceSync`), `layout/nav-items.ts` (Keuangan di bawah, Buku ke Lainnya), `features/today` (kartu), `features/settings` (entri), `features/schedule/lib` (pengingat), i18n id/en
- `docs/superpowers/plans/2026-12-14-fase-5d-keuangan.md`, `docs/manual-tests/fase-5d-keuangan.md`, `docs/blueprint/12-fitur-keuangan.md` (DoD), `README.md`, `AllInThis/*` (About #112–#113)
**Commit:**
- `0feb544` feat(finance): database Keuangan + logika core · `32b4a86` feat(finance): tampilan Keuangan + perbaikan review (About #113)
**Catatan:** migration dikirim ke cloud (dry-run lalu push, 2026-12-14), lalu merge `af2a81d` ke `main` + push atas permintaan pemilik. Dicek di browser terhadap Supabase lokal (desktop & HP 375 px).

## 2026-12-14 · Fase 6 · Lazy Guard Android
**Dibuat/diubah:**
- `packages/core/src/guard/` (baru): `quota.ts` (mesin kuota), `decide.ts` (`decideBlock` + Lazy Lock), `native-config.ts` (kontrak TS/Kotlin), `history.ts` (input kuota dari riwayat); `packages/core/fixtures/guard-decisions.json` (48 kasus); `productivity/aggregate.ts` (`manualWeightedSeconds`)
- `packages/platform`: `GuardPort` final + adapter Android (`createAndroidGuard`)
- `apps/app/android`: `MainActivity.kt`, flavor `play`/`sideload`, KSP/Room/DataStore/WorkManager, paket `guard/` (service, layar blokir, receiver, plugin), resource id/en, JUnit `GuardDecisionTest` + `UsageTrackingTest`
- `apps/app/src/features/guard/`: sinkron, layar ringkasan/onboarding/aplikasi/statistik/pengaturan; `features/productivity` (`/focus?start`), `features/onboarding` (langkah Selesai + `StepsGate` exitTo), `features/settings` (entri Lazy Guard), `test/fake-guard.ts`
- `docs/superpowers/plans/2026-12-14-fase-6-guard-android.md`, `docs/manual-tests/fase-6-guard-android.md`, `README.md`, `AllInThis/*` (About #104–#110)
**Commit:**
- `de2c46e` docs: rencana Fase 6 · `1020f58` docs: temuan dokumentasi Android
- `3f058f5` · `ccb0919` mesin kuota · `5adfdb1` decideBlock + fixture · `24e8d91` buildGuardNativeConfig · `fd6759d` input kuota dari riwayat
- `e6520e5` Kotlin + flavor + JUnit · `6c65f29` komponen native · `92fdcf8` fix kunci map pemakaian
- `989f41b` GuardPort + adapter · `b16dfc7` sinkron Guard + interupsi sesi · `0df4c0b` GuardSync + Lanjutkan sesi + `/focus?start`
- `ca8cb68` tampilan Lazy Guard · `619ccf4` Selalu diizinkan + checklist manual · `baf1563` fix unhandled rejection plugin · `1333e2c` onboarding + README
- `19c3b6e` fix(guard): perbaikan review akhir Fase 6 (About #111) · `975298a` merge ke `main` + push (2026-12-14, atas permintaan pemilik; ikut membawa Fase 5B & 5C)
- test(productivity): batas tunggu board pertama 10 detik (terukur 1,0–1,4 detik di suite penuh)
**Catatan:** `pnpm verify` hijau (core 552, platform 39, db 77, ui 24, app 225); Gradle: JUnit 10/10 (fixture 48 kasus), `assemblePlayDebug` + `assembleSideloadDebug` sukses, `lintPlayDebug` 0 error (16 peringatan lama dari template). Belum diuji di HP fisik; checklist di `docs/manual-tests/fase-6-guard-android.md`.

## 2026-12-10 · Fase 5C · Migration tracking tim ke cloud
**Dibuat/diubah:**
- Project cloud `Lazy-breaker`: migration `20261210000001_team_tracking.sql` diterapkan (20/20)
- `AllInThis/About.md` (#103), `Condition.md`, `Tech.md`: status cloud
**Commit:**
- `6ebf399` docs: migration tracking tim sudah di cloud (About #103)
**Catatan:** dry-run `--remote` dulu, lalu push dengan `--yes`; `migration list --remote` cocok semua, dry-run berikutnya `upToDate`.

## 2026-12-10 · Fase 5C · Tracking Tim (A–E)
**Dibuat/diubah:**
- `supabase/migrations/20261210000001_team_tracking.sql` + `supabase/tests/20_team_tracking.test.sql`: sesi ruang tim wajib kartu, riwayat sesi & idle, batas idle ruang 1–30, tabel ruang tim di publication Realtime, kanal status privat (`realtime.messages`)
- `packages/core/src/teamtrack/` (baru): idle, status anggota, laporan, CSV (TDD)
- `packages/platform/src/adapters/web/idle.ts`: `IdlePort` mencatat input terakhir + `onActivity`
- `packages/db/src/remote/space-realtime.ts` (baru): Presence + `postgres_changes` sebagai pemicu sync
- `packages/ui/src/components/choice-dialog.tsx` (baru)
- `apps/app/src/features/productivity/`: deteksi idle + dialog, pengaturan batas idle Ruang Pribadi
- `apps/app/src/features/spaces/`: halaman Tracking (status langsung, laporan, CSV), `SpaceLiveHost`, batas idle di pengaturan ruang, "Tim X · N online" di Hari Ini
- `apps/app/e2e/teamtrack.spec.ts` (baru), `productivity.spec.ts` (menjawab dialog idle)
- `docs/blueprint/11-fitur-tim.md` (DoD 5C, keputusan), `README.md`, `docs/manual-tests/fase-5c-tracking-tim.md`
**Commit:**
- `4101147` docs: rencana Fase 5C
- `83f80ef` feat(core): teamtrack
- `f82a2fd` feat(supabase): sesi ruang tim wajib kartu, riwayat sesi & idle, batas idle, Realtime tabel ruang tim
- `6cb3024` feat(core): jenis riwayat sesi & idle di skema dan teks riwayat ruang
- `d777f51` feat(platform): IdlePort mencatat input terakhir dan berlangganan aktivitas
- `b8d5b81` feat(supabase): kanal status ruang privat
- `710b8c2` feat(db): Realtime per ruang
- `e032ede` feat(ui): ChoiceDialog
- `50fd268` feat(productivity): deteksi idle timer + dialog; Pembaca tanpa tombol timer
- `e3898b2` feat(spaces): halaman Tracking, Realtime per ruang, batas idle ruang, Tim online di Hari Ini
- `fa13b3f` test(spaces): E2E B menyalakan timer → A melihat status < 3 detik → laporan cocok dengan sesi mentah
- `f399102` chore: abaikan folder runtime alat lain (.github/modernize) di ESLint & Prettier
- `6d9bc97` test(spaces): E2E tracking mengisi space_id eksplisit
- `7d8645f` test(productivity): E2E menjawab dialog idle setelah jam dimajukan 30 menit
- `077d191` feat(productivity): pengaturan batas idle Ruang Pribadi
- `f89e604` docs: Fase 5C — DoD blueprint 11, README, uji manual
**Catatan:** `pnpm verify` lulus (core 458, platform 35, ui 24, db 77, app 203 + 1 tes baru, build); `pnpm db:test` 232/232; E2E 7/7. Migration `20261210000001` **belum di cloud**, branch belum di-push (About #100–#102).

## 2026-12-07 · Fase 5B · Migration ruang tim ke cloud
**Dibuat/diubah:**
- Project cloud `Lazy-breaker`: migration `20261207000003_team_spaces.sql` diterapkan (19/19)
- `AllInThis/About.md` (#99), `Condition.md`, `Tech.md`: status cloud
**Commit:**
- `e30aba3` docs: migration ruang tim sudah di cloud (About #99)
**Catatan:** dry-run `--remote` dulu, lalu push; `migration list --remote` cocok semua. Branch di-push ke `origin/feat/fase-5b-ruang-tim` (2026-12-07).

## 2026-12-07 · Fase 5B · Bagian F: E2E, perbaikan, penutup
**Dibuat/diubah:**
- `apps/app/e2e/spaces.spec.ts` (baru): dua konteks peramban, A mengundang → B setuju & bergabung → B memindah kartu → A melihatnya
- `supabase/migrations/20261207000003_team_spaces.sql` + `19_team_spaces.test.sql`: pembuat ruang bisa membaca barisnya sendiri (upsert + returning)
- `packages/db/src/sync/engine.ts`: `syncNow` di tengah sync menjalankan satu putaran tambahan
- `apps/app/src/features/workspace/components/WhiteboardEditor.tsx`: mode lihat untuk Pembaca
- `docs/blueprint/11-fitur-tim.md` (keputusan 5B, DoD), `README.md`, `docs/manual-tests/fase-5b-ruang-tim.md`
**Commit:**
- `39f5bbc` fix(supabase): pembuat ruang tim bisa membaca barisnya sendiri (upsert + returning ditolak RLS)
- `eeb82a9` feat(workspace): whiteboard ruang tim terbuka dalam mode lihat untuk Pembaca
- `1e8698d` fix(db): syncNow saat sync berjalan menjalankan satu putaran tambahan agar perubahan di tengah ikut terkirim
- `083e3ac` test(spaces): E2E A mengundang → B setuju & bergabung → B memindah kartu → A melihatnya
- `e3ff5d8` test(app): batas tunggu tes UI panjang agar stabil saat pnpm verify berjalan paralel
- `6288bbe` docs: Fase 5B selesai di lokal — blueprint 11, DoD, README, uji manual, About #98
**Catatan:** `pnpm verify` lulus (core 435, platform 31, db 76, ui 24, app 199, build); `pnpm db:test` 211/211; E2E 6/6; `cargo clippy -D warnings` bersih, `cargo test` 7/7. Migration 000003 **belum di cloud**; branch belum di-push (About #98).

## 2026-12-07 · Fase 5B · Bagian E: penugasan, komentar, riwayat, notifikasi
**Dibuat/diubah:**
- `packages/platform/src/ports/notifications.ts` + adapter web/Android/Windows: `showNow`, channel `ruang`; `src-tauri/src/scheduler.rs`: perintah `notifications_show_now`
- `packages/core/src/spaces/meta.ts`: `notificationIdFor` (id notifikasi stabil dari id riwayat)
- `apps/app/src/features/spaces/components/`: `SpaceNotifier`, `CardComments` (saran `@nama`), `SpaceActivityList`
- `apps/app/src/features/productivity/`: pilihan "Ditugaskan ke" & komentar di detail kartu, avatar penanggung jawab di kartu, mode Pembaca di board, `AssignedCards` di Hari Ini; tes `team-cards.test.tsx`
**Commit:**
- `4d27037` feat(spaces): notifikasi lokal saat ditugaskan, disebut, atau kartu tugasku selesai (web, Android, Windows)
- `2efb62c` feat(spaces): penanggung jawab kartu, komentar dengan @nama, riwayat ruang, dan 'Ditugaskan ke saya' di Hari Ini
- `0d573d9` feat(productivity): board ruang tim untuk Pembaca tanpa tambah kartu/kolom, pengaturan kolom, dan geser
**Catatan:** app 199 tes lulus sebelum pemindahan tes kartu tim (kini spaces 9 + team-cards 2), platform 8/8 notifikasi, core spaces 51; `cargo clippy -D warnings` bersih, `cargo test` 7/7. Belum dicek di browser/HP (About #97).

## 2026-12-07 · Fase 5B · Bagian D: tampilan ruang & undangan
**Dibuat/diubah:**
- `packages/db/src/sync/engine.ts`: baris ruang buatan anggota lain dikirim sebagai update (PATCH), bukan upsert
- `packages/db/src/remote/spaces-remote.ts` (baru) + RPC `space_member_profiles` di migration 000003: undangan, keluar, pindah kepemilikan, nama anggota
- `apps/app/src/features/spaces/` (baru): `/spaces`, `/spaces/:spaceId`, `/invite/:token`, `/invite/by-id/:inviteId`, layar persetujuan, pemilih ruang, pemberitahuan gabung/dikeluarkan, lanjut ke undangan setelah login; 7 tes komponen
- `apps/app/src/features/{productivity,workspace}`: board & whiteboard mengikuti ruang aktif, mode Pembaca
- `apps/app/src/app/data/local-data.ts`: baris ruang tim buatan orang lain tidak lagi memicu penghapusan data lokal
**Commit:**
- `f1e89b3` fix(db): ubahan anggota tim pada baris buatan orang lain dikirim sebagai update (upsert ditolak policy insert)
- `35c9d2f` feat(db): layanan online ruang tim (undangan, keluar, pindah kepemilikan, nama anggota)
- `61b3790` fix(db): baris ruang tim buatan anggota lain tidak lagi dianggap data akun lain
- `956e6a4` feat(spaces): halaman ruang, undangan (tautan/email), layar persetujuan, pemberitahuan gabung/keluar
- `8b65fb7` feat(spaces): pemilih ruang di Produktif & Workspace, board/whiteboard mengikuti ruang aktif, mode Pembaca
**Catatan:** app 195/195 tes, typecheck & ESLint bersih; belum dicek di browser (About #96).

## 2026-12-07 · Fase 5B · Bagian B & C: logika ruang & sync
**Dibuat/diubah:**
- `packages/core/src/spaces/` (baru): `permissions`, `mentions`, `activity` (teks riwayat & notifikasi), `meta` (inisial, warna, nama, tautan undangan, kode error); 50 tes, cakupan ±98%
- `packages/db/src/sync/engine.ts`: `reconcileSpaces`, `subscribeSpaceEvents`, tarik penuh per ruang; `gateway.ts`/`testing.ts`/`supabase-gateway.ts`: filter ruang; `sync/spaces.test.ts` (7 tes)
- `apps/app/src/app/data/DataProvider.tsx`: engine tahu pengguna yang masuk
**Commit:**
- `279edbc` feat(core): logika ruang tim — izin per peran, sebutan @nama, riwayat & notifikasi, inisial/warna/tautan undangan
- `97cbb07` feat(db): sync ruang tim — tarik penuh saat bergabung, bersihkan data & antrean saat keluar/dikeluarkan
**Catatan:** core 434, db 71, app (data & pengaturan) 46 lulus; typecheck & ESLint bersih (About #95).

## 2026-12-07 · Fase 5B · Bagian A: database Ruang Tim
**Dibuat/diubah:**
- `supabase/migrations/20261207000003_team_spaces.sql`: undangan, penjaga peran, komentar kartu, riwayat aktivitas, assignee wajib anggota
- `supabase/tests/19_team_spaces.test.sql` (49 tes), helper `tests.add_member`, tes 17 memakai helper itu
- `packages/core/src/schemas/{tables,online}.ts`: skema `card_comments`, `space_activity`, `space_invites` + hasil RPC undangan
- `packages/db`: tipe database, Dexie versi 4, meta tabel (riwayat tanpa soft delete)
- `docs/superpowers/plans/2026-12-07-fase-5b-ruang-tim.md`: rencana (disetujui pemilik)
**Commit:**
- `53e9dce` feat(supabase): ruang tim — undangan (hash token), peran ketat, komentar kartu, riwayat aktivitas
- `8e53a11` feat(db): skema Zod, tipe, & Dexie v4 untuk komentar kartu, riwayat ruang, undangan
**Catatan:** Migration diterapkan ke lokal dengan `supabase migration up` (tanpa reset); pemindahan fungsi ke skema `private` diterapkan ke lokal dengan skrip delta. `pnpm db:test` 208/208, core 384, db 64, typecheck db bersih. Belum di cloud (About #94).

## 2026-12-07 · Fase 5 · Koreksi merek pihak lain
**Dibuat/diubah:**
- `apps/app/src/features/workspace/components/WhiteboardEditor.tsx`: menu utama & layar sambutan kustom, `aiEnabled={false}`, tanpa ekspor/tema bawaan
- `apps/app/src/features/workspace/components/editor-chrome.css` (baru): sembunyikan tautan Bantuan, pustaka, "Terbitkan", bagian "Generate"
- `apps/app/src/i18n/id.json`, `en.json`: teks sambutan; tanpa Trello/Clockify/Google Drive; label format `.excalidraw` netral
- `apps/app/src/features/workspace/workspace.test.tsx`: tes menu & layar sambutan tanpa merek
**Commit:**
- `8dbafdc` fix(workspace): hapus merek, tautan & layanan Excalidraw dari editor dan teks UI
**Catatan:** Audit visual (Edge headless, akun demo dihapus lagi): kata "excalidraw" di layar = 0; menu alat lainnya hanya Alat bingkai, Web Embed, Laser pointer; dialog Bantuan hanya pintasan keyboard. Tes workspace + landing 25/25, typecheck & lint lulus (About #93).

## 2026-12-07 · Supabase cloud · Migration whiteboard
**Dibuat/diubah:**
- Project cloud Lazy-breaker: migration `20261207000002_whiteboard_blb.sql` diterapkan (`scene_path`, RPC `save_whiteboard_file`, trigger pelindung)
- `AllInThis/*`, `docs/manual-tests/fase-5-workspace-d.md`: catatan "belum di cloud" diperbarui
**Commit:**
- (commit dokumen ini)
**Catatan:** Dry-run hanya menampilkan migration ini; setelah dikirim, dry-run ulang menyatakan "Remote database is up to date" (About #92).

## 2026-12-07 · Fase 5 · Bagian F: penutup
**Dibuat/diubah:**
- `apps/app/e2e/workspace.spec.ts` (baru): template Catatan Kuliah → tabel 3×3 & teks → `.blb` di Storage → perangkat lain menambah elemen saat peramban offline → tergabung otomatis → perangkat lain mengubah teks yang dihapus di peramban → salinan konflik
- `apps/app/e2e/support/test-data.ts`: pembersihan file `whiteboard-files` akun uji
- `docs/blueprint/06-fitur-workspace.md` (DoD §10), rencana Fase 5 (status), `AllInThis/*`, README
**Commit:**
- `1d966e0` test(workspace): E2E whiteboard (template, tabel, .blb di Storage, gabung per elemen, salinan konflik)
**Catatan:** Verifikasi: E2E 5/5 (buku ×2, produktif, jadwal, workspace); `pnpm db:test` 159/159 (tanpa reset); `cargo clippy --all-targets -D warnings` bersih + `cargo test` 7/7 (pertama kali lulus untuk `save_file_as`); `pnpm verify`: lint + typecheck lulus, core 379, platform 28, db 64, ui 24; app 184/186 di run penuh (2 tes timeout karena Docker memakai RAM), diulang dengan `--maxWorkers=2` → 186/186; build web berhasil.

## 2026-12-07 · Fase 5 · Bagian E: integrasi kartu & sesi workspace
**Dibuat/diubah:**
- `apps/app/src/features/productivity/components/CardSheet.tsx` + `lib/hooks.ts` (`useSpaceWhiteboards`) + `routes/BoardPage.tsx`: pilih "Tautan whiteboard" di detail kartu (whiteboard satu ruang) dan tautan "Buka whiteboard"
- `apps/app/src/features/workspace/components/WhiteboardEditor.tsx` + `lib/hooks.ts` (`useLinkedCards`): baris "Ditautkan ke kartu X" yang membuka kartunya di board
- `apps/app/src/features/workspace/lib/use-editing-session.ts` (baru) + `use-whiteboard-session.ts` (`onEdit`): waktu aktif menyunting → sesi `workspace` saat keluar editor / aplikasi ke latar
- `ProductivitySettingsSections.tsx` (`WorkspaceCountsAs`) + `ProductivitySettingsPage.tsx`: Pengaturan › Produktif › "Waktu menyunting whiteboard"
- i18n `focus.card.whiteboard/openWhiteboard`, `focus.settings.workspace*`, `workspace.editor.linkedTo` (id/en); tes: 1 di productivity, 3 di workspace
**Commit:**
- `349229b` feat(workspace): tautan kartu ↔ whiteboard dan waktu menyunting dicatat sebagai sesi workspace
**Catatan:** Tanpa migration (kolom `cards.linked_whiteboard_id`, `activity_sessions.whiteboard_id`, sumber `workspace`, dan pengaturan `workspaceCountsAs` sudah ada). Tes komponen lulus (workspace 13, productivity 8); belum dicek di browser karena Supabase lokal mati dan RAM mepet (langkah uji manual ditambahkan).

## 2026-12-07 · Hosting · Web demo di Vercel
**Dibuat/diubah:**
- `apps/app/vercel.json`: install pnpm `--frozen-lockfile`, `pnpm build`, keluaran `dist`, semua rute → `index.html`, cache 1 tahun untuk `/assets`
- `README.md`: bagian "Hosting web (Vercel)"; `AllInThis/About.md` #89; `AllInThis/Condition.md` langkah pemilik
**Commit:**
- `9b42aa9` build(app): konfigurasi Vercel (pnpm, vite build, SPA) dan panduan hosting web (About #89)
**Catatan:** Project Vercel `lazy-breaker` dibuat pemilik (Root Directory `apps/app`); deploy pertama memakai `main` (Fase 1, tanpa landing page). Production Branch perlu diganti ke `feat/fase-5-workspace`. Build lokal `pnpm build` berhasil; tes app diulang dengan 2 worker 182/182 lulus (6 tes sempat gagal di `pnpm verify` karena timeout saat RAM penuh).

## 2026-12-07 · Fase 5 · Bagian D: gambar, thumbnail, ekspor/impor
**Dibuat/diubah:**
- `packages/core/src/workspace/files.ts` (+ 7 tes): gambar yang perlu diunggah / terlalu besar (10 MB), gambar tanpa data, nama file Storage aman, nama file ekspor aman untuk Windows
- `packages/db/src/whiteboard/images.ts` (baru, + tes): unggah gambar ke `whiteboard-files/{owner}/{board}/img-{fileId}.{ext}`, catat di `whiteboard_files`, cache Dexie `whiteboard_file_cache`, isi ulang dataURL saat memuat (cache → unduh)
- `packages/db/src/whiteboard/saver.ts` + `remote/whiteboard-remote.ts`: gambar diunggah sebelum `.blb`, thumbnail `thumb-v{n}-{acak}.png` tiap simpan (yang lama dihapus), `uploadFile`/`downloadFile`/`signedUrl`
- `packages/platform`: `FileExportPort` (web unduhan; Android `@capacitor/filesystem` + `@capacitor/share`; Windows perintah Tauri `save_file_as`)
- `apps/app/src-tauri/src/export.rs` (baru) + `lib.rs`, `Cargo.toml`: dialog simpan lewat `tauri-plugin-dialog`
- `apps/app/src/features/workspace`: `lib/render.ts` (PNG/SVG/thumbnail), `lib/export.ts` (ekspor 4 format, impor `.blb`/`.excalidraw`), `ExportSheet.tsx`, `WhiteboardThumbnail.tsx`, tombol Ekspor di editor, tombol Impor di daftar; hapus papan ikut membuang gambar
- `apps/app/src/features/productivity`: ekspor CSV Statistik lewat `FileExportPort`
- `apps/app/android`: plugin filesystem & share tersinkron
**Commit:**
- `518cf94` feat(core): util file whiteboard (gambar, nama file ekspor)
- `e9d6c41` feat(db): gambar whiteboard ke Storage + cache offline, thumbnail tiap simpan
- `cb688ec` feat(workspace): gambar tersinkron antarperangkat dan thumbnail di daftar whiteboard
- `6f29c75` feat(platform): FileExportPort (web unduhan, Android lembar bagikan, Windows dialog simpan)
- `8f877da` fix(productivity): ekspor CSV Statistik lewat FileExportPort (berfungsi di Android)
- `fb71e4c` feat(workspace): ekspor PNG/SVG/.blb/.excalidraw dan impor .blb/.excalidraw
- `cc9db9f` feat(desktop): perintah save_file_as (dialog simpan) untuk FileExportPort
- `f5b71b3` fix(workspace): hapus whiteboard ikut membuang gambar di Storage dan cache lokal
- `d16cf05` build(android): sinkron plugin Capacitor filesystem dan share
**Catatan:** Dicek di Edge terhadap Supabase lokal: gambar + `.blb` + thumbnail masuk Storage, perangkat kedua (cache kosong) menampilkan gambar, thumbnail di daftar, ekspor PNG/SVG/`.blb` terunduh, impor `.blb` membuat papan baru. **`cargo clippy`/`cargo test` belum lulus diverifikasi**: kompilasi crate `windows` gagal karena RAM bebas ±2 GB (bukan error kode). Tanpa migration baru (About #88).

## 2026-12-07 · Perapian UI/UX · Bagian 4, animasi Motion, penutup
**Dibuat/diubah:**
- `apps/app/src/features/today/routes/TodayPage.tsx`: `PageHeader`, dua kolom di layar lebar (jadwal | progres & kartu bertenggat)
- `apps/app/src/features/schedule/components/TodaySchedule.tsx`: tombol "Tambah jadwal" ganda disembunyikan saat kosong
- `apps/app/src/features/schedule/routes/SchedulePage.tsx`: tombol Pengaturan cukup ikon di HP
- `apps/app/src/features/settings/routes/SettingsPage.tsx` + i18n `settings.subtitle`/`featuresTitle`: Pengaturan berupa daftar menu
- `apps/app/src/shared/motion.tsx` (baru) + `app/layout/AppShell.tsx`: `MotionProvider` (LazyMotion + `reducedMotion="user"`) dan transisi masuk halaman
- `README.md` (catatan waktu di Fitur & Cara Pakai), `docs/manual-tests/perapian-ui.md` (baru)
**Commit:**
- `899e7fa` feat(ui): rapikan Hari Ini (dua kolom di desktop), Pengaturan berupa daftar menu, tombol header Jadwal ringkas di HP
- `7f67abc` feat(ui): transisi halaman halus dengan Motion (menghormati kurangi animasi)
**Catatan:** `pnpm verify` hijau (core 372, platform 24, db 55, ui 24, app 179, build). Dicek di Edge (390×844 & 1440×900) dengan Supabase lokal; akun demo sementara sudah dihapus. Perapian UI/UX selesai (About #87); berikutnya Fase 5 bagian D.

## 2026-12-07 · Perapian UI/UX · Bagian 3: Produktif ala Trello + Clockify
**Dibuat/diubah:**
- `packages/core/src/productivity/time-log.ts` (+ 9 tes): sesi per hari produktif, total per kartu, patch ubah jam sesi
- `apps/app/src/features/productivity/routes/FocusPage.tsx`: tab Catatan waktu / Papan, catat manual, ubah & hapus sesi
- `components/TimeLog.tsx` (bar timer + daftar per hari), `SessionSheet.tsx` (ubah/hapus sesi), `BoardList.tsx` (daftar board + total waktu)
- `CardTile.tsx`, `BoardView.tsx`, `CardSheet.tsx`, `BoardPage.tsx`: waktu kerja kartu & kolom, penanda timer berjalan, riwayat waktu kartu; kembali ke tab Papan
- `StartSheet.tsx`, `timer-store.ts`, `timer-actions.ts`, `use-timer.ts`: catatan "Sedang mengerjakan apa?" saat mulai
- `lib/spent.ts`, `lib/use-card-seconds.ts`, i18n `focus.views` & `focus.log` (id/en)
- `docs/blueprint/05-fitur-produktivitas.md`: bagian Catatan Waktu
**Commit:**
- `f09cca5` feat(core): catatan waktu per hari, total per kartu, dan ubah jam sesi
- `ae34304` feat(productivity): tab Catatan waktu ala Clockify (bar timer, sesi per hari, lanjutkan, ubah & hapus sesi)
- `a54db3c` feat(productivity): waktu kerja di kartu, kolom, dan daftar board + riwayat waktu kartu
- `3fd63b7` fix(productivity): rapikan bar catatan waktu, tombol header, dan isian jam di HP
**Catatan:** Tanpa migration (memakai kolom `note` & `deleted_at` yang sudah ada). `pnpm verify` hijau (core 372, app 179 tes). Dicek di Edge (390×844 & 1440×900) terhadap Supabase lokal dengan akun demo sementara (sudah dihapus). E2E Playwright diarahkan ke `/focus?view=boards`, belum dijalankan ulang.

## 2026-12-07 · Perapian UI/UX · Teks template whiteboard tidak terpotong
**Dibuat/diubah:**
- `apps/app/src/features/workspace/lib/fit-text-to-font.ts` (+ tes): tunggu Excalifont termuat, ukur ulang teks, terapkan hanya bila ukuran berubah
- `apps/app/src/features/workspace/components/WhiteboardEditor.tsx`: dipanggil saat editor dipasang; versi elemen yang berubah dinaikkan lalu papan dipaskan ulang ke layar
- `apps/app/src/features/workspace/workspace.test.tsx`: mock `restoreElements`
**Commit:**
- `62b09aa` fix(workspace): ukur ulang teks whiteboard setelah Excalifont termuat agar template tidak terpotong
**Catatan:** Dicek di browser (Edge, 390×844) pada template Catatan Kuliah & Rencana Mingguan. Papan lama yang terlanjur terpotong pulih saat dibuka (About #85).

## 2026-12-07 · Perapian UI/UX · Tema minimalis & animasi landing
**Dibuat/diubah:**
- `packages/ui/src/styles/theme.css`: token terang & gelap dari palet pemilik (Charcoal #343434, Warm Gray #8E8B82, Sand #E9DCBE, Off-white #F3F3F3); radius 10 px; token `decor`
- `packages/ui/src/styles/contrast.test.ts`: pasangan kontras tambahan (keterangan di kartu & jalur tab)
- Oranye dihapus: `favicon.svg`, `index.html` (theme-color terang/gelap), `capacitor.config.ts` (warna ikon notifikasi), sampul cadangan buku, tautan & tanda cari reader; warna peringatan/tidur memakai token
- `apps/app/src/app/layout/NavIcon.tsx`: pil Sand di menu aktif bottom nav
- `apps/app/src/features/landing/lib/use-landing-motion.ts`: Lenis (gulir halus + tautan jangkar dengan offset header) + GSAP (judul per baris dengan SplitText, elemen hero berurutan, parallax cuplikan HP, kartu muncul saat digulir)
- `apps/app/src/app/AppShell.test.tsx`: tes muat rute dipecah per rute
**Commit:**
- `552773c` feat(ui): tema minimalis dengan palet Charcoal, Warm Gray, Sand, dan Off-white
- `d2e2b86` test(ui): pecah tes muat rute menjadi satu tes per rute agar tidak kena batas waktu
- `c77d103` build(app): pasang gsap, @gsap/react, lenis, dan motion
- `02bcbd2` feat(ui): animasi landing page dengan GSAP (judul per baris, muncul saat digulir, parallax) dan gulir halus Lenis
- `8adb973` docs: tema minimalis & animasi landing (History, About #84, Condition, Tech)
**Catatan:** ui 30 tes (kontras), app 173, typecheck, ESLint, Prettier, build (chunk landing ±58 KB gzip). Dicek di browser terang & gelap. Animasi Motion di dalam aplikasi menyusul.

---

## 2026-12-07 · Perapian UI/UX · Bagian 2: Pola tampilan umum
**Dibuat/diubah:**
- `apps/app/src/shared/Page.tsx`: `PageHeader` (tombol kembali, judul, kalimat penjelas, aksi) + `PAGE_CLASS`; `Page` memakainya
- `apps/app/src/shared/ListControls.tsx`: `ListToolbar`, `SearchField` (ikon, tombol hapus), `SortSelect` (hanya ikon di HP)
- `apps/app/src/shared/ChoiceGroup.tsx`: varian `tabs` (segmented control satu baris, judul hanya untuk pembaca layar)
- Jadwal, Produktif, Statistik, Buku, Workspace, Pengaturan Produktif & Sinkronisasi: header seragam + penjelas; ikon pengaturan diberi teks "Pengaturan"; Statistik & sub-pengaturan punya tombol kembali
- Buku: tab tampilan & rak jadi tab, cari + urut satu baris (sampul langsung terlihat di layar pertama HP). Workspace: cari + urut satu baris; tombol "Buat whiteboard" di header hanya bila sudah ada papan
- Jadwal kosong (tanpa jadwal & tanpa waktu sholat): kalender kosong tidak lagi tampil di bawah pesan kosong
- `apps/app/src/app/layout/nav-items.ts`: `mobileParent`, `findMobileActiveKey` (Statistik menyorot Produktif di bottom nav) + tes
**Commit:**
- `e36a259` feat(ui): header halaman seragam, cari/urut ringkas, tab tampilan, dan sorotan nav yang tepat
- `46f61bb` docs: perapian UI bagian 2 (History, About #83, Condition, Tech)
**Catatan:** app 158 tes, typecheck, ESLint, Prettier, build. Dicek di browser ukuran HP. Tes rute "memuat setiap rute" sekali kena batas waktu saat mesin sibuk (lulus saat diulang, lihat Condition §4).

---

## 2026-12-07 · Perapian UI/UX · Bagian 1: Landing page web
**Dibuat/diubah:**
- `apps/app/src/features/landing/`: `LandingPage` (`/welcome`: hero + cuplikan layar Hari Ini dari HTML, 6 fitur dengan lencana "Segera" untuk Guard/Wake Up, cara kerja 3 langkah, privasi, unduh Android/Windows/Web, footer), `LandingSections`, `PhonePreview`, `lib/downloads.ts` (tautan unduhan dari env, divalidasi Zod), `lib/web-trial.ts` (penanda "Coba via web")
- `apps/app/src/app/RequireAuth.tsx`: pengunjung web belum masuk → `/welcome` sampai menekan "Coba via web"; Android/Windows tetap ke onboarding
- `apps/app/src/app/router.tsx`: rute `/welcome` di luar kerangka aplikasi
- `apps/app/.env.example`, `src/vite-env.d.ts`: `VITE_DOWNLOAD_ANDROID_URL`, `VITE_DOWNLOAD_WINDOWS_URL`
- `apps/app/src/i18n/{id,en}.json`: bagian `landing`
**Commit:**
- `ed402bf` feat(ui): landing page web dengan promosi, unduhan, dan tombol Coba via web
- `6a613b1` docs: perapian UI bagian 1 landing page (History, About #82, Condition, Tech)
**Catatan:** 4 tes baru (landing pertama kali, diingat setelah "Coba via web", Android tanpa landing, sudah masuk → "Buka aplikasi", validasi tautan). Verifikasi: app 156 tes, typecheck, ESLint, Prettier, build. Dicek di browser (HP 375 px & desktop 1280 px).

---

## 2026-12-07 · Fase 5 · Bagian C: Daftar & editor Excalidraw
**Dibuat/diubah:**
- `apps/app/package.json`: `@excalidraw/excalidraw` 0.18.1
- `apps/app/vite-plugin-package-assets.ts` (dulu `vite-plugin-pdfjs-assets.ts`): plugin salin aset paket yang umum; pdf.js ke `/pdfjs/`, font Excalidraw ke `/excalidraw-assets/` (tanpa Xiaolai CJK 13 MB)
- `apps/app/src/features/workspace/routes/WorkspacePage.tsx`: daftar whiteboard (cari, urut, pin, ganti nama, hapus, buat dari 6 template)
- `apps/app/src/features/workspace/routes/EditorPage.tsx` + `components/WhiteboardEditor.tsx`: editor layar penuh, tema ikut aplikasi, bahasa `id-ID`, indikator simpan, banner salinan konflik & "dimuat ulang", catatan layar < 360 dp, tool Tabel (sisipkan & ubah ukuran)
- `components/{NewWhiteboardSheet,RenameSheet,TableSheet,SaveIndicator}.tsx`
- `lib/use-whiteboard-session.ts`: muat (draf → cache → server), draf tiap 1,5 detik, server tiap 10 detik / ke latar belakang / online / keluar editor, konflik, muat versi perangkat lain
- `lib/{saver,hooks,actions,use-pending-flush,scene-signature,use-is-dark,template-icons}.ts`
- `apps/app/src/app/data/*`: layanan `whiteboards` (`SupabaseWhiteboardRemote`)
- `packages/db/src/testing.ts`: `FakeWhiteboardRemote` dipakai bersama
- `apps/app/src/i18n/{id,en}.json`: teks workspace
- `docs/blueprint/06-fitur-workspace.md` §4–5: tombol ubah ukuran tabel di header, simpan `.blb`, tema tidak disimpan
**Commit:**
- `9131bee` build(app): pasang Excalidraw 0.18.1 dan salin font-nya ke excalidraw-assets
- `690c251` test(db): pindahkan FakeWhiteboardRemote ke testing agar dipakai tes aplikasi
- `0c49bf2` feat(workspace): daftar whiteboard dan editor Excalidraw dengan autosave, konflik, dan tool Tabel
- `3a65bac` docs: Fase 5 bagian C (History, About #81, Condition, Tech, blueprint 06)
**Catatan:** 10 tes komponen baru (Excalidraw dipalsukan di jsdom). Verifikasi: app 152, db 55, typecheck, ESLint, Prettier, build (Excalidraw di chunk `EditorPage` terpisah, ±334 KB gzip). Dicek di browser terhadap Supabase lokal: buat papan Cornell → template tampil, tema gelap, font dari `/excalidraw-assets/`; simpan → versi 2, sisip tabel → 3, ubah ukuran → 4, file `.blb` lama terhapus.

---

## 2026-12-07 · Fase 5 · Bagian B: Logika murni workspace
**Dibuat/diubah:**
- `packages/core/src/workspace/blb.ts`: format `.blb` (encode/decode, validasi Zod, kompatibel `.excalidraw`), `cleanScene` (tanpa elemen terhapus, appState terpilih, file yang dipakai saja, opsi lepas dataURL)
- `packages/core/src/workspace/merge.ts`: `mergeScenes` gabung tiga arah per elemen + daftar bentrok; `conflictCopyTitle`
- `packages/core/src/workspace/editing-time.ts`: waktu aktif menyunting (jeda ≤ 2 menit), ringkasan sesi
- `packages/core/src/workspace/skeleton.ts`, `templates.ts`: 6 template (Kosong, Cornell, Mind Map, Rencana Mingguan, Brainstorm, Kanban), teks dari i18n
- `packages/core/src/workspace/table.ts`: buat tabel, baca isi, ubah ukuran dengan isi sel dipertahankan, kenali tabel dari pilihan
**Commit:**
- `99ffe4a` feat(core): logika workspace (format .blb, gabung per elemen, template, tabel, waktu menyunting)
- `41cbeed` docs: Fase 5 bagian B (History, About #80, Condition, Tech)
**Catatan:** TDD; 56 tes baru, cakupan `core/workspace` 98,8% statement / 99% baris. Core 362 tes, typecheck, ESLint, Prettier, build bersih.

---

## 2026-12-07 · Fase 5 · Bagian A: Database & simpan whiteboard (.blb)
Branch: `feat/fase-5-workspace` (dari `feat/fase-4-produktif`; belum di-push).

**Dibuat/diubah:**
- `supabase/migrations/20261207000002_whiteboard_blb.sql`: kolom `scene_path`, RPC `save_whiteboard_file` (cek base version + validasi path folder papan, `.blb`), trigger `whiteboards_protect_scene` (upsert sync tidak bisa menimpa scene/scene_path/version/thumbnail), `save_whiteboard` lama ikut memakai penanda
- `supabase/tests/18_whiteboard_blb.test.sql`: 15 tes pgTAP
- `packages/db/src/local/database.ts`: Dexie versi 3 (`whiteboard_drafts`, `whiteboard_scene_cache`, `whiteboard_file_cache`)
- `packages/db/src/remote/whiteboard-remote.ts`: unggah/unduh/hapus `.blb`, RPC simpan, metadata server, klasifikasi error
- `packages/db/src/whiteboard/saver.ts`: draf lokal → unggah → RPC; konflik → gabung per elemen → simpan ulang; bentrok elemen sama → papan salinan konflik
- `packages/core/src/schemas/tables.ts`, `database.types.ts`: `scene_path`
- `docs/superpowers/plans/2026-12-07-fase-5-workspace.md`: rencana Fase 5 (revisi 1)
**Commit:**
- `205ac6e` feat(supabase): isi whiteboard sebagai file .blb + pelindung scene dari upsert sync
- `8dcdf70` feat(db): draf whiteboard (Dexie v3) dan penyimpan .blb dengan gabung per elemen
- `18ff96d` docs: rencana Fase 5 Workspace (revisi 1, .blb)
- `4fc0570` docs: Fase 5 bagian A (History, About #79, Condition, Tech)
**Catatan:** Verifikasi: `pnpm db:test` 159/159 (migration diterapkan dengan `supabase migration up`, tanpa `db:reset`), core 306, db 55, app 142 (satu tes banner offline sempat gagal karena beban mesin, lulus saat diulang sendiri), typecheck, ESLint, Prettier, build. Migration **belum** dikirim ke cloud. Codec `.blb` & gabung per elemen yang asli dibuat di bagian B (penyimpan menerimanya lewat injeksi).

---

## 2026-12-07 · Fase 4 · Migration ruang ke cloud
**Dibuat/diubah:**
- Project cloud `Lazy-breaker`: `20261207000001_spaces.sql` diterapkan lewat `supabase db push --remote` (dry-run dulu, disetujui pemilik); `migration list --remote` 17/17 cocok; tipe cloud sama dengan `packages/db/src/database.types.ts`
- `AllInThis/{About,Condition,Tech,History}.md`: status cloud diperbarui (About #78)
**Commit:**
- `0374065` docs: migration ruang sudah di cloud (About #78)
**Catatan:** Tidak ada file kode yang berubah.

---

## 2026-12-07 · Fase 4 · Bagian F: Penutup
Branch: `feat/fase-4-produktif` (belum di-push).

**Dibuat/diubah:**
- `apps/app/e2e/productivity.spec.ts`: alur emas kartu → ▶ timer → selesai + rating → Statistik & skor → Hari Ini → sesi di server (Ruang Pribadi, tertaut ke kartu)
- `docs/blueprint/05-fitur-produktivitas.md` §9 & `11-fitur-tim.md` §9 (Fase 4): DoD dicentang
- `docs/manual-tests/fase-4-produktif.md`: langkah uji manual (sentuh, dua perangkat, pomodoro, CSV Android, dll.)
- `README.md` (Produktif ✅, E2E, tautan uji manual), `AllInThis/Condition.md` (Fase 4 selesai, catatan RAM & Gradle)
**Commit:**
- `67746ef` test(productivity): E2E kartu → timer → statistik & skor → server
- `fa279e2` docs: DoD Fase 4 dan langkah uji manual produktif
**Catatan:** Verifikasi akhir: core 306, platform 24, db 39, ui 18, app 142, typecheck, ESLint per paket, Prettier, build; `pnpm test:e2e` 4/4; `pnpm db:test` 144/144 (tanpa `db:reset`); `cargo clippy -D warnings` & `cargo test` bersih; `pnpm android:sync` + `./gradlew testDebugUnitTest assembleDebug` berhasil setelah Gradle dipaksa memakai JDK 21 (daemon sempat memakai JRE ekstensi VS Code tanpa `jlink`). E2E sempat gagal karena jam peramban dimajukan dari awal tes, bukan dari saat sesi mulai; tesnya yang diperbaiki, bukan aplikasinya.

---

## 2026-12-07 · Fase 4 · Bagian E: Statistik & skor
Branch: `feat/fase-4-produktif` (belum di-push).

**Dibuat/diubah:**
- `packages/core/src/productivity/day-score.ts`: `scheduleScoreParts` (event wajib & sholat yang sudah lewat/di-check-in), `weekSeries` (Senin–Minggu per jenis); `score.ts`: sholat dibagi jumlah yang sudah lewat
- `apps/app/src/features/productivity/lib/{use-stats,stats-format}.ts`: semua angka statistik dari data lokal, label hari, urutan tumpukan, unduh CSV
- `components/{TargetRing,ScoreBreakdown,StatsCharts,StatsSection,TodayProgress}.tsx`, `routes/StatsPage.tsx`: layar Statistik + kartu "Progres produktif" di Hari Ini
- `features/schedule/index.ts`: ekspor kejadian & check-in untuk skor; i18n id/en `focus.stats.*`
- Dependensi baru: `recharts` 3.11.3
- Tes: `day-score.test.ts` (4), `score.test.ts` (+1), `stats.test.tsx` (4); batas tunggu tes rute AppShell dinaikkan (rute Statistik memuat recharts)
**Commit:**
- `1bd790b` feat(core): bahan skor dari jadwal dan deret mingguan statistik
- `fd2aa6e` feat(productivity): layar Statistik (cincin target, skor, minggu, heatmap, jam produktif, CSV) dan kartu progres di Hari Ini
**Catatan:** Verifikasi: core 306, platform 24, db 39, ui 18, app 142, typecheck, ESLint per paket, Prettier, build OK. Tes app dijalankan dengan `--maxWorkers=2` karena RAM sistem hampir habis (worker sempat crash `Zone Allocation failed`). Dicek di browser lokal dengan satu catatan manual uji (heatmap, jam produktif, rasio aktif, kartu Hari Ini); catatan uji lalu di-soft delete.

---

## 2026-12-07 · Fase 4 · Bagian D: Timer & aktivitas
Branch: `feat/fase-4-produktif` (belum di-push).

**Dibuat/diubah:**
- `packages/core/src/productivity/session.ts`: `finishSessionPatch` (ended_at, paused_seconds termasuk jeda berjalan/istirahat pomodoro, active_seconds); `activity-types.ts`: `slugFromName`
- `apps/app/src/features/productivity/lib/{timer-store,timer-actions,use-timer,settings,duration,activity-icons}.ts`: state lokal timer (jeda, konfirmasi "masih jalan", interaksi terakhir), aksi mulai/jeda/lanjut/selesai/buang, sesi berjalan, pengaturan produktif
- `components/{TimerHost,StartSheet,FinishSheet,ManualSheet,ActivityIcon,ProductivitySettingsSections}.tsx`: bar timer global, lembar mulai/selesai, catat manual, pengaturan jenis & target
- `routes/ProductivitySettingsPage.tsx` (`/settings/productivity`), `FocusPage` (Mulai fokus, Catat manual, ikon pengaturan), tombol ▶ di kartu, `AppShell` memasang `TimerHost`, i18n id/en
- Tes: `timer.test.tsx` (4 tes: alur jeda/lanjut/selesai, akhiri sesi sebelumnya, catat manual, pengaturan)
**Commit:**
- `c27541d` feat(core): finishSessionPatch dan slug jenis aktivitas
- `08d5696` feat(productivity): timer global, pomodoro, catat manual, pengaturan jenis & target
- `e9d03cb` docs: README Produktif bagian A–D (fitur, cara pakai, struktur tabel)
**Catatan:** Tes menemukan bug: menutup dialog "Akhiri sesi sebelumnya?" ikut menghapus permintaan mulai, jadi lembar pilih jenis tidak muncul; diperbaiki sebelum commit. Verifikasi: core 301, platform 24, db 39, ui 18, app 138, typecheck & build OK. `pnpm lint` satu repo kehabisan memori (RAM sistem tinggal ~2 GB), jadi ESLint dijalankan per paket (semua bersih) + `prettier --check` bersih. Dicek di browser lokal: mulai → jeda → lanjut → selesai dengan catatan, tersinkron ke Supabase lokal (sesi uji lalu di-soft delete).

---

## 2026-12-07 · Fase 4 · Bagian C: Board ala Trello
Branch: `feat/fase-4-produktif` (di-push pemilik).

**Dibuat/diubah:**
- `packages/core/src/productivity/cards.ts`: status tenggat, filter kartu, `parseChecklist`, `completionPatch`, `planCardReminders`; `schemas/tables.ts`: `checklistItemSchema`
- `apps/app/src/features/productivity/lib/{hooks,board-actions,format,use-now}.ts`: data board, aksi (buat/pindah/hapus board, kolom, kartu)
- `apps/app/src/features/productivity/components/{BoardView,CardTile,CardSheet,ColumnSheet,BoardSettings,BoardFilters,DueCards}.tsx`
- `routes/FocusPage.tsx` (daftar board), `routes/BoardPage.tsx` (board), `features/today` (kartu bertenggat), `features/schedule/lib/{use-reminders,reminders}.ts` (pengingat tenggat), i18n id/en
- Dependensi baru: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `react-markdown`
**Commit:**
- `0ec332b` feat(productivity): board ala Trello (dnd-kit, detail kartu, filter, kartu bertenggat di Hari Ini) _(dibuat pemilik)_
- `e3bd8cf` docs: hash commit baru setelah riwayat dibersihkan dari atribusi (About #74)
**Catatan:** `pnpm verify` lulus (core 294, app 134). Dicek di browser lokal: tambah kartu, geser mouse ke kolom Selesai, geser keyboard, detail kartu, tampilan HP; perubahan tersinkron ke Supabase lokal. Riwayat git ditulis ulang tanpa baris atribusi AI dan branch fitur di-push ulang (About #74).

---

## 2026-12-07 · Fase 4 · Bagian B: logika murni produktivitas
Branch: `feat/fase-4-produktif` (belum di-push).

**Dibuat/diubah:**
- `packages/core/src/productivity/position.ts`: posisi DnD (rata-rata tetangga, normalisasi < 1e-6, hanya mengirim baris yang berubah)
- `packages/core/src/productivity/session.ts`: durasi, jeda berjalan, `activeSeconds`, pengaman lupa matikan, pomodoro, validasi catat manual, batas menit manual kuota
- `packages/core/src/productivity/aggregate.ts`: hari produktif (batas 04:00), total harian berbobot, progres target, streak, heatmap, distribusi per jam, rasio aktif, CSV
- `packages/core/src/productivity/score.ts`: skor harian 0–100 dengan normalisasi komponen tanpa data
**Commit:**
- `59d4ae5` feat(core): logika produktivitas (posisi DnD, sesi, agregat, skor)
**Catatan:** TDD, 55 tes baru (core 281 total, productivity 100% baris). `pnpm verify` lulus penuh (app 128/128). Keputusan hitungan di About #73.

---

## 2026-12-07 · Fase 4 · Bagian A: fondasi ruang
Branch: `feat/fase-4-produktif` (dari `feat/fase-3-jadwal`; belum di-push).

**Dibuat/diubah:**
- `docs/superpowers/plans/2026-12-07-fase-4-produktif.md`: rencana Fase 4 (disetujui pemilik)
- `supabase/migrations/20261207000001_spaces.sql`: tabel `spaces` & `space_members`, fungsi `space_role`/`is_space_member`/`personal_space_id`, `space_id` + backfill ke Ruang Pribadi, FK komposit `(…, space_id)`, trigger `fill_space_id` & `guard_space_row`, kolom 5B/5C, RLS keanggotaan, `handle_new_user` baru
- `supabase/tests/17_spaces.test.sql` (25 tes), `04_composite_fk` disesuaikan, `15/16` katalog hanya menghitung baris uji
- `packages/core/src/schemas/tables.ts`: skema `spaces`, `space_members`, `space_id` di tabel isi ruang (26 tabel)
- `packages/db`: Dexie versi 2, `database.types.ts`, tes disesuaikan
- `apps/app/src/app/data/spaces.ts`, `features/books/lib/use-reading-session.ts`: sesi baca masuk Ruang Pribadi
**Commit:**
- `bc4e39f` docs: rencana Fase 4 Produktif + fondasi ruang
- `17cd8bf` test(supabase): tes katalog hanya menghitung baris uji (aman dengan data lokal)
- `661c565` feat(supabase): fondasi ruang (spaces, space_members, space_id + backfill, RLS keanggotaan)
- `933256d` feat(db): skema Zod, tipe, dan Dexie v2 untuk ruang
- `bf0f6b5` feat(books): sesi baca disimpan di Ruang Pribadi
**Catatan:** pgTAP 144/144, typecheck & lint bersih, tes unit semua paket lulus (app 128/128 dijalankan terpisah karena memori penuh saat emulator jalan), integrasi 7/7, E2E 3/3. Migration diterapkan lokal dengan `supabase migration up`; **cloud belum** (menunggu persetujuan pemilik + `--dry-run`).

---

## 2026-12-07 · Fase 3 · Bagian D: penutup (E2E, zona waktu, README, uji manual)
Branch: `feat/fase-3-jadwal` (belum di-push). **Fase 3 selesai di lokal.**

**Dibuat/diubah:**
- `apps/app/e2e/schedule.spec.ts`: alur emas jadwal sampai server; `e2e/support/app.ts`: helper bersama (books.spec memakainya)
- `packages/core/src/schedule/occurrences.ts` (`timeZone`), `OccurrenceItem.tsx`: label jam asli untuk jadwal zona lain + tes
- `docs/blueprint/03-fitur-jadwal.md` (DoD §9 dicentang), `docs/manual-tests/fase-3-jadwal.md`, `README.md`

**Commit:**
- `d2e52be` test(schedule): E2E jadwal (buat, bentrok, Hari Ini, Agenda, check-in sampai server)
- `417192d` feat(schedule): label zona asli untuk jadwal dari zona waktu lain
- `45be090` docs: README Fase 3, DoD 03 §9, langkah uji manual jadwal & pengingat

**Catatan:** `pnpm verify` hijau, E2E 3/3, gradle & cargo bersih. `db:test` 115/118 karena data katalog lokal pemilik (lihat Condition §4).

---

## 2026-12-07 · Fase 3 · Bagian C: pengingat web, Android, Windows
Branch: `feat/fase-3-jadwal` (belum di-push).

**Dibuat/diubah:**
- `packages/platform/src/ports/notifications.ts`: kontrak notifikasi lengkap (channel, izin, alarm tepat waktu, aksi)
- `packages/platform/src/adapters/{web,android,desktop}/notifications.ts` + `notifications.test.ts`
- `apps/app/src-tauri/src/scheduler.rs`: rencana tersimpan + thread toast; `lib.rs` mendaftarkan plugin & perintah
- `apps/app/capacitor.config.ts`, `android/app/src/main/res/drawable/ic_stat_lb.xml`: ikon status bar
- `apps/app/src/features/schedule/lib/{reminders,use-reminders}.ts`, `components/{ReminderSync,ReminderCard}.tsx`, `reminders.test.tsx`; `RequireAuth` memasang `ReminderSync`; i18n `schedule.reminders.*`

**Commit:**
- `d1429f5` feat(platform): kontrak notifikasi lengkap + adapter Android (local-notifications) dan Windows
- `28e57b5` feat(desktop): scheduler.rs menyimpan rencana pengingat dan menembakkan toast Windows
- `ef3906d` feat(android): plugin local-notifications dan ikon status bar pengingat
- `0db5a65` feat(schedule): sinkron pengingat, aksi Selesai/Tunda/Lewati, layar izin notifikasi

**Catatan:** `pnpm verify` hijau (app 127, platform 24, core 224). `cargo clippy -D warnings` bersih, `cargo test` 6 lolos. `./gradlew testDebugUnitTest assembleDebug` berhasil (dengan `ANDROID_HOME` diset per perintah). Belum diuji di HP/PC sungguhan.

---

## 2026-12-07 · Fase 3 · Bagian B: tampilan Jadwal & Hari Ini
Branch: `feat/fase-3-jadwal` (belum di-push).

**Dibuat/diubah:**
- `apps/app/src/features/schedule/lib/`: hook data (baris, konteks zona/lokasi/pengaturan, kejadian + sholat), antrean pengaturan jadwal, draf form ↔ baris event, cek bentrok draf, penerapan rencana edit/hapus, check-in
- `features/schedule/components/`: `TodaySchedule`, `OccurrenceItem`, `CalendarViews` (Minggu/Agenda/Bulan), `ConflictList`, `EventForm` (+ pemilih pengulangan), `DraftEditor`, `ScopeSheet`, `Toggle`
- `features/schedule/routes/`: `SchedulePage`, `ScheduleSubpages` (wizard, detail, rangkaian), `ScheduleSettingsPage` (`/settings/schedule`); `features/today` memakai `TodaySchedule`; kartu tautan di Pengaturan
- `packages/core/src/schedule/occurrences.ts`: penanda `allDay`
- i18n `schedule.*` & `today.*` (id + en)

**Commit:**
- `cc2b007` feat(schedule): tandai kejadian sepanjang hari (allDay)
- `53be190` feat(schedule): lapisan data jadwal (kejadian, pengaturan, check-in, draf, rencana edit)
- `9c6f8b5` feat(schedule): Hari Ini, tampilan Minggu/Agenda/Bulan, wizard, ubah berulang, rangkaian, pengaturan sholat & tidur
- `1ffd0de` test(schedule): tes alur Hari Ini, wizard, bentrok, edit berulang, rangkaian

**Catatan:** `pnpm verify` hijau (app 122 tes, core 224). Dicek di browser (1280 px & HP 375 px) terhadap Supabase lokal tanpa mengubah data pemilik.

---

## 2026-12-06 · Fase 3 · Bagian A: logika core Jadwal
Branch: `feat/fase-3-jadwal` (dari `feat/fase-2-buku`, belum di-push).

**Dibuat/diubah:**
- `packages/core/src/time/zoned.ts`: jam dinding ↔ instan UTC per zona (aman DST), util hari lokal
- `packages/core/src/schedule/`: `occurrences` (rrule + pengecualian + langkah), `prayer` (adhan, Kemenag, jendela, celah), `conflicts` (bentrok, sholat, saran slot, tidur sehat, utang tidur), `rrule-builder`, `routine-chain`, `recurrence-edit`, `notifications` (id FNV 31-bit, keepalive hari ke-12)
- Dependensi core: `rrule` 2.8.1, `adhan` 4.4.6
- Rencana fase: `docs/superpowers/plans/2026-12-06-fase-3-jadwal.md`

**Commit:**
- `39a7acb` docs: rencana Fase 3 Jadwal
- `08c641b` feat(core): util jam dinding zona waktu untuk jadwal
- `a2519cc` feat(schedule): ekspansi kejadian (rrule, pengecualian, langkah rangkaian)
- `2f6e2a8` feat(schedule): waktu sholat Kemenag, jendela, dan celah sholat
- `e016555` feat(schedule): deteksi bentrok, saran slot, dan tidur sehat
- `85b032c` feat(schedule): pemilih RRULE, Rangkaian Rutinitas, edit berulang, rencana pengingat

**Catatan:** `pnpm verify` hijau; core 224 tes, cakupan 96,7% statement. Acuan sholat = sumber sekunder (About #68).

---

## 2026-12-06 · Fase 2 · Skema dikirim ke Supabase cloud (About #67)
**Dibuat/diubah:**
- Project cloud `Lazy-breaker`: 16 migration diterapkan lewat `supabase db push --remote` (dry-run dulu); `migration list --remote` 16/16 cocok; tipe cloud sama dengan `packages/db/src/database.types.ts`
- `AllInThis/Condition.md`, `Tech.md`, `About.md` (#67)

**Commit:**
- `docs: skema sudah diterapkan ke Supabase cloud (About #67)` (commit dokumen ini)

**Catatan:** belum ada akun/admin di cloud; Site URL & Redirect URLs Auth di dashboard belum dipastikan.

---

## 2026-12-06 · Fase 2 · Pustaka = katalog (About #66)
Branch: `feat/fase-2-buku` (sudah di-push, belum di-merge).

**Dibuat/diubah:**
- `apps/app/src/features/books/lib/add-book.ts`: `syncCatalogToLibrary` (baris `books` per entri katalog, id deterministik, judul ikut katalog, entri terhapus disembunyikan); `addCatalogBook` dihapus
- `lib/hooks.ts`: `useCatalogLibrary()` menyelaraskan pustaka saat online
- `components/AddBookSheet.tsx` → `components/CatalogSheet.tsx`: khusus admin, tanpa tombol Tambah
- `routes/LibraryPage.tsx`, `components/BooksView.tsx`: tombol "Kelola katalog" hanya untuk admin; pesan kosong untuk pembaca/offline/admin
- `routes/BookDetailPage.tsx`: tombol "Unduh ke perangkat" (file utuh); "Hapus buku" ditiadakan
- i18n `id.json`/`en.json`; tes `books-lib.test.ts` (+4), `books.test.tsx`, E2E `books.spec.ts`
- Dokumen: blueprint 07 §3.1/§3.4, About #66, Condition, Tech, README

**Commit:**
- `0fdf9a1` feat(books): pustaka langsung menampilkan katalog; unduh ke perangkat; pembaca tanpa tambah/hapus
- `5852e2d` test(books): E2E pembaca langsung melihat katalog dan mengunduh ke perangkat

**Catatan:** `pnpm verify` hijau (app 111 tes), E2E 2/2. Permintaan pemilik: pembaca hanya melihat katalog; buku diunduh utuh agar tidak terlihat setengah saat offline.

---

## 2026-12-06 · Fase 2 · E2E Playwright + review akhir (Fase 2 selesai di lokal)
Branch: `feat/fase-2-buku` (belum di-merge, belum di-push).

**Dibuat/diubah:**
- `apps/app/playwright.config.ts`, `apps/app/e2e/`: E2E alur emas buku terhadap Supabase lokal (About #65); `pnpm test:e2e` diaktifkan; job E2E di `.github/workflows/db.yml`
- `supabase/migrations/20261206000002_catalog_admin_upload.sql` (belum dikirim ke cloud): `created_by` diisi & dikunci server (trigger), batas panjang judul/penulis, cast klaim `amr` aman; pgTAP +9 kasus (118 tes)
- Review akhir oleh 2 reviewer terpisah (database/keamanan, UI/reader). Diperbaiki:
  - file katalog tidak dihapus saat jawaban server hilang (bisa membuat entri tanpa file)
  - data lokal tidak diklaim jika gagal dihapus (cegah data akun lain tampil)
  - toolbar reader: muncul saat difokus keyboard, `inert` di Mode Zen; menu HP tertutup dengan Escape/ketuk di luar
  - slider EPUB menyimpan saat blur/batal; panah tidak membalik halaman saat dialog konfirmasi; PDF bisa digulir keyboard
  - error tambah buku, tandai selesai, hapus buku, dan simpan progres ditangani; kunci i18n & komentar sisa alur lama dibersihkan
  - pembersihan E2E memeriksa error dan hanya untuk localhost
- Dokumen: 07 §7 (DoD dicentang), README (Fase 2 ✅, Testing E2E), Tech, Condition, About #65

**Commit:**
- `e958c4d` fix(books): perbaikan review akhir reader dan pustaka
- `9347830` test(books): pembersihan E2E memeriksa error dan hanya untuk Supabase lokal
- `5ec5c88` fix(books): jangan hapus file katalog saat jawaban server hilang; data lokal tidak diklaim bila gagal dihapus
- `8b1e27c` fix(supabase): kunci created_by katalog, batas panjang judul, cast amr aman
- `62f6bef` ci: jalankan E2E Playwright di workflow Database dengan Supabase lokal
- `42cb2f7` test(books): E2E Playwright alur katalog admin sampai progres baca tersimpan
- `d34fb3e` fix(supabase): catat pengunggah katalog lewat default created_by = auth.uid()

**Catatan:** `pnpm verify` hijau (unit 338: core 154, platform 19, db 39, ui 18, app 108), pgTAP 118/118, integrasi 7/7, E2E 2/2 (diulang 6 kali, stabil setelah 2 perbaikan locator). Temuan minor yang ditunda dicatat di Condition §4. Job E2E di CI belum teruji karena belum di-push.

---

## 2026-12-06 · Fase 2 · Katalog admin langsung di aplikasi (password admin)
Branch: `feat/fase-2-buku` (belum di-merge, belum di-push).

**Dibuat/diubah:**
- `supabase/migrations/20261206000002_catalog_admin_upload.sql`: `is_confirmed_app_admin()` (klaim JWT `amr` password ≤ 15 menit), `book_catalog` berbasis file (`file_path`, `cover_path`, `file_size_bytes`, `total_pages`), `books` wajib dari katalog (`catalog_id`, path `catalog/`), policy storage folder `catalog/`, `book-files` 50 MB
- `supabase/tests/`: helper `tests.act_as_confirmed`, `15_book_catalog` ditulis ulang, `16_catalog_files` baru (total 109 tes)
- `packages/core`: skema `books`/`book_catalog` baru, `MAX_BOOK_FILE_BYTES` 50 MB
- `packages/db`: `catalogFilePath`/`catalogCoverPath`, `SupabaseBookCatalog.create/update/remove` (0 baris = `RLS_DENIED`), uji integrasi admin password vs magic link
- `apps/app/src/features/books`: `AddBookSheet` (katalog + unggah/ubah/hapus admin), `AdminPasswordForm`, `lib/admin-confirm.ts`, `uploadCatalogBook`; halaman `CatalogAdminPage` & `catalog-draft` dihapus; unggah pribadi & tautan ditiadakan; label sumber "Katalog"
- Dokumen: About #64, 07 §3.1/§6/§7, 02-database §8, Tech, README, Condition

**Commit:**
- `2257f78` fix(books): label sumber buku 'Katalog' di halaman detail
- `c0df37d` feat(books): kelola katalog langsung di sheet Tambah buku dengan password admin
- `3c4eb19` feat(db): skema & layanan katalog berbasis file unggahan
- `4140e0e` feat(supabase): katalog admin dengan konfirmasi password dan file di folder catalog/

**Catatan:** `pnpm verify` hijau (core 154, platform 19, db 39, ui 18, app 104), pgTAP 109/109, integrasi 7/7. Uji browser lokal: admin unggah PDF (password salah ditolak, benar diterima), ubah tanpa password ulang, hapus; pembaca hanya melihat katalog, menambah, dan membuka PDF. Akun uji dihapus setelahnya. `db:reset` menghapus akun lokal pemilik.

---

## 2026-12-06 · Fase 2 · Keputusan pemilik: buku hanya dari admin, legacy dihapus
Branch: `feat/fase-2-buku` (belum di-merge, belum di-push).

**Dibuat/diubah:**
- `legacy/Insbook/` dihapus (23 file di git + `.env` lokal); rujukannya di `eslint.config.js`, `.prettierignore`, README, dan Tech dibersihkan. `CLAUDE.md` §2 diberi catatan bahwa folder sudah dihapus
- `AllInThis/About.md`: keputusan #60 (hapus legacy), #61 (data Insbook tidak diimpor), #62 (buku hanya dari admin lewat unggah file), #63 (tetap Supabase Free, batas file 50 MB)
- `AllInThis/Condition.md`: pertanyaan §7 yang terjawab dicentang, progres Fase 2 dan langkah berikutnya diperbarui

**Commit:**
- `4b5d78b` chore: hapus legacy/Insbook setelah port selesai
- `75eb0b3` docs: catat hasil uji browser perbaikan data lokal antarakun
- `8b6c7d0` docs: catat perbaikan data lokal antarakun di AllInThis dan arsitektur

**Catatan:** `pnpm verify` hijau (330 tes) setelah folder dihapus. Rencana teknis katalog khusus admin (#62) menunggu persetujuan pemilik sebelum dikerjakan.

---

## 2026-12-06 · Fase 2 · Perbaikan: data lokal akun lama tampil untuk akun lain
Branch: `feat/fase-2-buku` (belum di-merge, belum di-push).

**Dibuat/diubah:**
- `packages/db/src/sync/engine.ts`: `SyncEngine.idle()` menunggu sync yang sedang berjalan tanpa memulai yang baru
- `apps/app/src/app/data/local-data.ts` (baru): `clearLocalData` (dipakai juga saat Keluar) + `claimLocalData` (penanda pemilik di Dexie `kv`, data lama tanpa penanda diperiksa dari isinya)
- `apps/app/src/app/data/DataProvider.tsx`: sesi baru dibuka ke layar dan sync baru jalan setelah pemilik data lokal dipastikan
- Tes: `local-data.test.ts` (5), `auth.test.tsx` (akun lain masuk tanpa Keluar; akun sama masuk lagi), `engine.test.ts` (2)
- `docs/blueprint/01-arsitektur.md` §5: aturan pembersihan saat akun berganti

**Commit:**
- `65d2cbb` fix(auth): data lokal akun lama tidak tampil untuk akun lain
- `c11f7b6` feat(db): SyncEngine.idle menunggu sync berjalan tanpa memulai yang baru
- `2209a1c` docs: catat reader EPUB, pengaturan baca, dan temuan uji di AllInThis

**Catatan:** `pnpm verify` hijau (330 tes). Tes kebocoran dipastikan **gagal** di kode lama dan lulus setelah perbaikan. Di browser terhadap Supabase lokal: akun uji A menambah buku, akun A dihapus, dan token sesinya dibuang tanpa Keluar. Data A masih ada di perangkat sampai akun lain masuk (pemeriksaan terjadi saat masuk). Saat akun uji C masuk di browser yang sama: buku A, cache file bukunya, dan profil A terhapus. Penanda pemilik menjadi C, dan C diarahkan ke onboarding (bukan memakai profil A). Akun uji A, B, C sudah dihapus dari Supabase lokal.

---

## 2026-12-06 · Fase 2 · Reader EPUB (foliate-js) + pengaturan baca
Branch: `feat/fase-2-buku` (belum di-merge, belum di-push).

**Dibuat/diubah:**
- `apps/app/src/vendor/foliate-js/`: salinan foliate-js resmi (commit `78914ae`, MIT) tanpa diubah + SHA-256 di README; stub untuk MOBI/FB2/CBZ/PDF/zip.js; deklarasi `.d.ts` sendiri
- `packages/core/src/schemas/settings.ts`: `readerSettingsSchema` (`ui.reader`), `READER_FONT_SIZE`, `READER_LINE_HEIGHT`; `books/progress.ts`: `fractionProgress`
- `apps/app/src/features/books/lib/`: `epub-loader` (fflate), `epub-sanitize` (penjaga konten 3 lapis + CSP per dokumen), `epub-style` (CSS & atribut paginator), `reader-search` (mesin cari PDF & EPUB), `use-reader-progress`, `ui-settings` (antrean tulis `user_settings.ui`)
- `apps/app/src/features/books/components/`: `EpubReader`, `TocPanel`, `ReaderSettingsPanel`, `ReaderParts`; `ReaderToolbar` (navigasi halaman atau persen), `NotesPanel` & `SearchPanel` tidak lagi khusus PDF, `PdfReader` memakai komponen bersama, `ReaderLoader` membuka EPUB (+ `?loc=<CFI>`)
- `apps/app/src/i18n/{id,en}.json`: `books.reader.settings.*`, `errors.epub`, persen & posisi
- `docs/blueprint/02-database.md` §5: bentuk `user_settings.ui` (termasuk `reader`)

**Commit:**
- `a23f43e` feat(books): reader EPUB dengan foliate-js
- `57ffac3` feat(books): pemuat ZIP, penjaga konten, dan gaya baca EPUB
- `d3b7538` fix(books): perubahan user_settings.ui beruntun tidak saling menimpa
- `1d657d3` feat(core): pengaturan baca ui.reader dan fractionProgress
- `2514339` build(books): vendor foliate-js untuk reader EPUB

**Catatan:** `pnpm verify` hijau (321 tes Vitest: core 151, platform 19, db 37, ui 18, app 96; build web, chunk `EpubReader` 67 KB lazy). Database tidak disentuh. Diuji di browser terhadap **Supabase lokal** dengan EPUB uji 4 bab yang salah satunya berisi konten jahat (akun uji sementara, sudah dihapus beserta filenya):
- **Keamanan:** tidak ada `<script>`/`<iframe>`/atribut `on*`, tautan `javascript:` dibuang, meta CSP ada, `eval` di iframe diblokir, dan `window.__pwned` tetap kosong.
- **Navigasi:** mode halaman 2 kolom dan mode gulir, tautan antarbab, tautan luar dengan `noopener`, daftar isi bertingkat, cari ("mercusuar3" → Bab 3, hasil diberi garis).
- **Pengaturan & anotasi:** pengaturan tema, huruf, spasi, margin, dan mode; highlight 3 warna; label warna; bookmark maju; catatan per posisi.
- **Progres & sinkron:** `?loc=`, buka ulang di posisi terakhir, dan data tersinkron ke server (progres 56,75% + CFI + `device_id`, 5 anotasi, `ui.reader`).
- **Regresi PDF:** cari, highlight, dan catatan masih jalan.

Dua bug ditemukan saat uji dan sudah diperbaiki:
1. Klik cepat di pengaturan baca kehilangan perubahan (lost update).
2. Menyimpan highlight di mode gulir melompatkan posisi ke awal bab (gaya foliate diterapkan ulang di setiap render).

Satu temuan belum diperbaiki: data lokal akun lama tampil untuk akun lain (Condition §4).

---

## 2026-12-06 · Fase 2 · Buku: data, Storage, pustaka, reader PDF
Branch: `feat/fase-2-buku` (dari `main`; belum di-merge, belum di-push).

**Dibuat/diubah:**
- `docs/superpowers/plans/2026-12-06-fase-2-buku.md`: rencana Fase 2 (17 tugas, 6 milestone)
- `packages/core/src/books/`: lokasi (`page:N`, CFI, `book`, JSON highlight PDF), progres & tawaran selesai, bookmark maju, `resolveResume`, reducer Sesi Membaca, rects highlight (port Insbook), `shelfBooks`, `checkBookFile`; `schemas/online.ts` (book_catalog, app_admins)
- `supabase/migrations/20261206000001_book_catalog.sql`: `app_admins` + `is_app_admin()`, `book_catalog`, `reading_progress.device_id`, batas bucket `book-files` 100 MB / `book-covers` 5 MB; `supabase/tests/15_book_catalog.test.sql` (12 tes); tes 14 tidak lagi menghitung jumlah tabel tetap
- `packages/db`: `remote/book-storage.ts`, `remote/book-catalog.ts`, `repository.create(…, { id })`, cek drift ikut tabel online, uji integrasi `books.int.test.ts`
- `packages/platform`: `BookFilesPort` + adapter web IndexedDB (`lazy-breaker-files`)
- `packages/ui`: `ConfirmDialog`
- `apps/app/src/features/books/`: Pustaka (rak, cari, urut, tab Catatan/Highlight/Bookmark), Tambah buku (unggah/katalog/tautan), Detail buku, Kelola katalog (admin), Reader PDF (toolbar, panel catatan, daftar isi, cari, popup highlight), hook Sesi Membaca; `apps/app/vite-plugin-pdfjs-assets.ts`; kunci i18n `books.*`

**Commit:**
- `250ce03` docs: perbarui AllInThis, README, dan spesifikasi DB untuk Fase 2 Buku
- `310290d` feat(books): pustaka, tambah buku, detail, katalog admin, dan reader PDF
- `58900dd` feat(ui): ConfirmDialog pengganti confirm() bawaan
- `8004ce1` feat(db): repository.create bisa memakai id dari pemanggil
- `048626e` feat(db): file buku di Storage, katalog bersama, dan cache file offline
- `754fb82` feat(supabase): katalog buku bersama, admin aplikasi, perangkat pada progres baca
- `d44defa` feat(books): logika murni lokasi, progres, sesi membaca, rects highlight
- `21127af` docs: rencana implementasi Fase 2 Buku

**Catatan:** `pnpm verify` hijau (lint tanpa peringatan, typecheck, 294 tes Vitest, build web), `pnpm db:test` 95/95, `pnpm test:int` 7/7. Reader PDF diuji di browser terhadap **Supabase lokal** dengan PDF uji 30 halaman (akun uji sementara, sudah dihapus): virtualisasi (hanya 3–5 halaman di DOM), lompat halaman, zoom 120% (highlight tetap pas), highlight dari seleksi, bookmark maju otomatis 10 → 25, cari di buku, daftar isi kosong, catatan per halaman, menu HP, buka lagi di halaman terakhir; data tersinkron ke server (progres 83,33% + device_id, `total_pages` terisi, highlight, bookmark, satu sesi `reader`). Belum: reader EPUB (menunggu pilihan pustaka), skrip impor Insbook, E2E Playwright, review akhir.

---

## 2026-12-06 · Blueprint 1.1 · Ruang Tim, Tracking Tim, Keuangan
Branch: `main` (belum di-push).

**Dibuat/diubah:**
- `docs/blueprint/11-fitur-tim.md` (baru): ruang pribadi & tim, peran, undangan, assignee, komentar, kunci sunting whiteboard, tracking tim (Presence, idle per platform, laporan), privasi & UU PDP, draf skema & RLS
- `docs/blueprint/12-fitur-keuangan.md` (baru): pos & aturan alokasi, perhitungan bigint + sisa terbesar, akhir periode, layar, draf 5 tabel
- `blueprint.md` → versi 1.1: tujuan, non-goal, anti-goal, matriks platform, modul, sinergi, keamanan, roadmap 5B/5C/5D, risiko, glosarium
- `docs/blueprint/01, 02, 05, 06, 09, 10`: Realtime dimajukan ke 5C, ringkasan tabel tambahan + pgTAP 14–21, board/whiteboard di dalam ruang, navigasi & rute baru, checklist uji manual tim & keuangan
- `PROMPTS.md`: langkah fondasi ruang di Fase 4 + prompt Fase 5B, 5C, 5D
- `AllInThis/About.md` (fitur baru + Log Keputusan #37–#43), `AllInThis/Condition.md`

**Commit:**
- `df8c062` docs: blueprint 1.1 tambah Ruang Tim, Tracking Tim, dan Keuangan

**Catatan:** Disetujui pemilik setelah melihat demo 7 layar (<https://claude.ai/artifact/T2LzyiBk99gPMToYPdjw7g>). Baru dokumen: belum ada kode atau migration. Rencana Fase 2 di `docs/superpowers/plans/2026-12-06-fase-2-buku.md` tidak ikut di-commit.

---

## 2026-12-01 · Fase 1 · Supabase, auth, sinkronisasi
Branch: `feat/fase-1-supabase-sync` (dari `feat/fase-0b-fondasi`; belum di-merge, belum di-push).

**Dibuat/diubah:**
- `supabase/`: config.jsonc, 13 migration (identik 02 §6), 14 file tes pgTAP (80 tes), seed.sql
- `packages/core`: `ids/` (UUID v7 & v5 deterministik), `schemas/` (Zod 24 tabel + user_settings dengan default)
- `packages/db`: Dexie + outbox, sync engine, repository, gateway & client Supabase, antrean gagal, tipe hasil generate + cek drift, uji integrasi
- `packages/ui`: `TextField`
- `apps/app`: lapisan data (AuthService, DataProvider, hooks), auth (masuk/daftar/lupa/reset/keluar), onboarding (selamat datang + 4 langkah), Pengaturan › Akun & Sinkronisasi, banner offline, layar "Server belum dikonfigurasi"
- `.github/workflows/db.yml`, README (Instalasi, Testing, Struktur Tabel), AllInThis

**Commit:**
- `39ba0b3` fix(db): pull memakai jendela tumpang-tindih agar baris yang commit terlambat tidak terlewat
- `6e29568` refactor(settings): pisahkan DeadItem dan formatRelative
- `bc9f3ea` feat(settings): status sinkronisasi, antrean gagal, dan banner offline
- `dac1a92` feat(auth): daftar, masuk, lupa sandi, keluar, registrasi perangkat, dan onboarding langkah 3–6
- `7119f07` feat(db): gateway Supabase, client dengan SecureStoragePort, dan uji integrasi lokal
- `aa4833e` build: naikkan batas heap ESLint (lint bertipe kehabisan memori)
- `12ff781` build(db): kecualikan tipe hasil generate dari lint; supavisor tidak dijalankan di CI
- `f45af65` build(db): tipe database hasil generate, cek drift skema, dan workflow db.yml
- `04ca040` test(supabase): 13 skenario pgTAP untuk RLS, constraint, trigger, view, storage
- `1c544a5` feat(supabase): migration skema awal 24 tabel, 93 policy RLS, view, storage
- `6d5dbf3` style(db): hapus type assertion yang tidak perlu di repository
- `72894d2` feat(db): repository generik dan hook live query
- `97e8a03` feat(db): Dexie, outbox, dan sync engine offline-first dengan gateway palsu untuk tes
- `1747d3b` feat(core): skema Zod 24 tabel dan user_settings dengan default
- `89b19ae` feat(core): uuid v7 dan v5 deterministik dengan namespace tetap
- `34dba00` build(supabase): CLI 3.4 dan konfigurasi lokal (auth, redirect, sandi min 8)
- `0dc3842` docs: rencana implementasi Fase 1

**Catatan:** pnpm verify hijau (168 tes Vitest), pnpm db:test 80/80 pgTAP. Uji integrasi pnpm test:int belum dijalankan karena Docker Desktop mati di tengah sesi. Migration belum dikirim ke project cloud. Rencana: docs/superpowers/plans/2026-12-01-fase-1-supabase-auth-sync.md.

---

## 2026-12-01 · Fase 0B · Fondasi monorepo
Branch: `feat/fase-0b-fondasi` (belum di-merge ke `main`, belum di-push).

**Dibuat/diubah:**
- Root: `package.json` (skrip 10 §2), `pnpm-workspace.yaml`, `tsconfig.base.json`, `.editorconfig`, `.gitattributes`, `.nvmrc`, `.prettierrc.json`, `eslint.config.js` (aturan lapisan), `.gitignore` (keystore, build native)
- `packages/core`: Vitest + `time/local-day.ts` (`toLocalDay`, `isValidTimeZone`), dikerjakan dengan TDD
- `packages/platform`: `detectPlatform`, `capabilitiesFor`, kelima port 01 §3, adapter web, stub android/desktop
- `packages/ui`: token tema (Breaker Orange, slate, radius 12/8), font Plus Jakarta Sans, Button/Card/Badge/Sheet/Tooltip/Separator/Skeleton/EmptyState
- `packages/db`: paket kosong (Fase 1)
- `apps/app`: Vite + React + Tailwind 4, i18n id/en, tema terang/gelap tanpa kedipan, TanStack Query, Zustand, layout responsif (bottom nav + sheet Lainnya / sidebar), semua rute 09 §3 sebagai placeholder, 404, Error Boundary per fitur, Pengaturan > Tampilan
- `apps/app/android`: proyek Capacitor 9 (`com.oktapratama.lazybreaker`, SDK 37)
- `apps/app/src-tauri`: Tauri 2, jendela utama + ikon tray (Buka/Keluar), target NSIS + MSI
- `.github/workflows/ci.yml`, `README.md`, keempat file `AllInThis/`

**Commit:**
- `b66b1d0` fix(app): jalan kembali dari error layar penuh, pesan Wake Up khusus Android, safe-area
- `903494b` build: tutup celah aturan lapisan ESLint dan uji aturannya
- `82fef5c` fix(platform): SecureStorage web tidak mengembalikan sesi basi; tambah platformsWith
- `75131e0` fix(ui): kontras warna primary dan destructive memenuhi WCAG AA
- `65e70bc` docs: README dan AllInThis Fase 0B
- `98bb364` ci: workflow lint, typecheck, test, build
- `9ffdbb5` fix(app): badge dan pesan fitur khusus Android yang tepat di Windows
- `7980c2b` build(desktop): tambah Tauri 2 dengan jendela utama dan ikon tray
- `d754012` build(android): kecualikan Capacitor 9.0.0 dari batas umur rilis pnpm
- `2cafde4` build(android): tambah platform Android Capacitor
- `323e2c9` build: eslint aturan lapisan, prettier, skrip verify
- `b6d3f8f` feat(app): layout responsif, navigasi, dan rute placeholder
- `152184f` feat(app): kerangka Vite React, Tailwind, i18n, tema, TanStack Query, Zustand
- `fd9e509` feat(ui): token tema, font Plus Jakarta Sans, komponen dasar shadcn dan EmptyState
- `7b6b75a` feat(platform): deteksi platform, capabilities, port dan adapter web
- `985428e` feat(core): toLocalDay dan isValidTimeZone
- `e526980` test(core): util hari lokal
- `02a75db` chore: normalisasi line ending LF lewat .gitattributes
- `8484544` chore: workspace pnpm, editorconfig, tsconfig dasar
- `42e2acb` docs: rencana implementasi Fase 0B
- `9838b22` docs: audit Insbook dan ringkasan Fase 0A di AllInThis

**Catatan:** Review akhir oleh reviewer terpisah menemukan 0 Critical, 6 Important, 10 Minor. Lima Important diperbaiki dengan TDD (kontras warna, celah aturan ESLint, sesi basi di SecureStorage, jebakan error di layar penuh, pesan Wake Up di web); satu (inset layar Android) diperbaiki di CSS tetapi harus diuji di emulator. Minor dicatat di Condition.md §4. `pnpm verify` hijau (63 tes Vitest), `cargo clippy -D warnings` bersih, `cargo test` 3/3, `pnpm desktop:dev` membuka jendela. Build Gradle Android belum dijalankan karena JDK 21 belum terpasang (lihat Condition.md). Rencana lengkap: `docs/superpowers/plans/2026-12-01-fase-0b-fondasi.md`.

---

## 2026-12-01 · Fase 0A · Audit Insbook
**Dibuat/diubah:**
- `AllInThis/Condition.md`: bagian Audit Insbook (§8) + cek tool (§9)
- `AllInThis/About.md`: sejarah singkat Insbook + Log Keputusan #10–#11

**Commit:**
- `9be358e` chore: initial commit — blueprint Lazy Breaker dan source legacy Insbook
- `9838b22` docs: audit Insbook dan ringkasan Fase 0A di AllInThis

---

## 2026-12-01 · Pra-Fase · Blueprint dibuat
**Dibuat/diubah:**
- `blueprint.md`: blueprint utama (visi, keputusan teknologi, sinergi fitur, roadmap 11 fase, risiko)
- `CLAUDE.md`: aturan kerja Claude Code
- `PROMPTS.md`: prompt siap tempel per fase
- `README.md`: kerangka README profesional
- `docs/blueprint/01–10`: spesifikasi arsitektur, database, 6 fitur, UI/UX, testing & rilis
- `docs/blueprint/sql/`: draf skema SQL + tiruan Supabase + uji perilaku
- `AllInThis/`: History, About, Tech, Condition (versi awal)

**Commit:**
- `9be358e` chore: initial commit (dibuat bersama Fase 0A atas permintaan pemilik)

**Catatan:** Skema SQL diuji di PostgreSQL 16 dengan tiruan `auth`/`storage`: 24 tabel, 93 policy RLS, 28 skenario perilaku lulus. Dua bug ditemukan dan diperbaiki saat pengujian: (1) menghapus event yang tertaut alarm gagal karena constraint, sehingga alarm kini dinonaktifkan otomatis; (2) check-in milik event yang dihapus bisa bentrok di index unik, sehingga index dipecah dan riwayat tetap tersimpan.
