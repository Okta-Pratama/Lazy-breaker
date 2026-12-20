# Uji Manual: Fase 7 — Lazy Guard Windows

Tes otomatis sudah mencakup mesin keputusan Rust (48 kasus fixture yang **sama** dengan Vitest
dan JUnit), engine Guard (blokir, peringatan, hitung mundur tutup paksa, celah mati, jeda),
pencatat pemakaian, store lokal, katalog aplikasi, adapter TypeScript, dan layar blokir React.
CI `windows.yml` membuktikan kode Win32 terkompilasi, `cargo test` + `clippy` lulus di Windows,
dan menghasilkan installer.

Yang di bawah ini hanya bisa dibuktikan di **laptop Windows sungguhan**: jendela di atas
aplikasi lain, tray, autostart, kunci layar, idle seluruh sistem, dan SmartScreen.

Centang setelah dicoba. Kalau gagal, catat versi Windows, langkah terakhir, dan potongan log
(lihat *Membaca log*).

## Persiapan

Pilih salah satu:

- **Installer dari CI (paling mudah):** buka tab *Actions* di GitHub → workflow **Windows** →
  run terbaru yang hijau → unduh artifact `lazy-breaker-windows-installer` → jalankan
  `Lazy Breaker_x.y.z_x64-setup.exe`. Installer belum ditandatangani (Fase 10), jadi SmartScreen
  menampilkan "Windows protected your PC": klik **More info → Run anyway**.
  Catatan: installer CI hanya terhubung ke Supabase cloud bila variabel repo
  `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` diisi (Settings → Secrets and variables →
  Actions → *Variables*). Kalau kosong, aplikasi menampilkan "Server belum dikonfigurasi".
- **Dari kode (untuk melihat log):** di laptop Windows, `git pull` branch
  `feat/fase-7-guard-windows`, isi `apps/app/.env.local`, lalu dari akar repo:
  ```powershell
  pnpm install
  pnpm desktop:dev
  ```

Siapkan juga: satu game atau aplikasi yang ingin dibatasi (mis. Steam, atau Notepad untuk uji
cepat), dan satu aplikasi bank/peta bila ada.

## Membaca log

- Mode `pnpm desktop:dev`: log Guard tampil di terminal (baris berawalan `lazy_breaker_lib::guard`).
- Data Guard lokal: `%APPDATA%\com.oktapratama.lazybreaker\guard.json` (konfigurasi, pemakaian
  harian, event). Boleh dibuka dengan Notepad, **jangan diedit** saat aplikasi berjalan.

## A. Setup (04 §6, versi Windows)

- [ ] Buka **Lazy Guard**. Wizard langsung ke langkah *Kenalan* → *Pilih aplikasi* → *Kuota* →
      *Uji coba* (tanpa langkah izin Android).
- [ ] Daftar aplikasi berisi aplikasi yang sedang punya jendela **dan** pintasan Start Menu,
      dengan nama yang wajar (mis. "Steam", bukan "steam.exe"). Game populer otomatis berkategori game.
- [ ] Explorer, Task Manager, Settings, Maps, Phone Link, dan Lazy Breaker sendiri **tidak muncul**
      di daftar (aplikasi yang dilindungi tidak bisa dibatasi).
- [ ] **Uji coba blokir:** tekan tombol uji coba → layar blokir menutupi seluruh layar dengan
      teks uji coba, lalu tertutup sendiri ±10 detik kemudian.

## B. Blokir karena kuota (04 §4)

- [ ] Batasi Notepad dengan batas harian kecil (mis. 2 menit), simpan. Buka Notepad.
- [ ] Toast **"5 menit lagi"** / **"1 menit lagi"** muncul sesuai sisa waktu (dengan kuota 2 menit
      hanya "1 menit lagi").
- [ ] Saat habis: layar blokir penuh muncul **di atas** Notepad; Notepad diminimalkan.
- [ ] Klik Notepad dari taskbar lagi → layar blokir muncul lagi. Setelah **3 kali dibuka dalam
      5 menit**, layar menampilkan hitung mundur 10 detik lalu Notepad ditutup paksa.
- [ ] Tombol **Kembali** menutup layar blokir; aplikasi lain (browser, Explorer) tetap bisa dipakai.
- [ ] Ikon tray: tooltip dan baris status di menu menunjukkan "Waktu Santai hari ini habis"
      (sebelum habis: "Sisa Waktu Santai N menit").

## C. Jadwal, Lazy Lock, sesi fokus

- [ ] Buat jadwal dengan mode **strict** yang sedang berjalan sekarang. Buka aplikasi terbatas →
      diblokir, hitung mundur 10 detik, lalu ditutup.
- [ ] Mode **focus**: diblokir tanpa tutup paksa; tombol utama (mis. "Mulai fokus N menit" /
      "Buka sesi") membuka jendela utama di halaman yang tepat.
- [ ] Lazy Lock (bila aktif di pengaturan): pada jamnya, aplikasi terbatas diblokir dengan teks Lazy Lock.

## D. Akses Darurat

- [ ] Di layar blokir tekan **Akses darurat** → tombol baru aktif setelah hitung mundur 30 detik
      dan centang komitmen.
- [ ] Setelah dikonfirmasi, aplikasi bisa dipakai 5 menit, lalu diblokir lagi.
- [ ] Jatah darurat hari itu habis → tampil "Jatah akses darurat hari ini sudah habis".

## E. Tray, ✕, single-instance

- [ ] Klik ✕ di jendela utama → jendela **tersembunyi** (bukan keluar); ikon tray tetap ada.
- [ ] Klik kiri ikon tray / menu "Buka Lazy Breaker" → jendela muncul lagi.
- [ ] Jalankan Lazy Breaker lagi dari Start Menu saat sudah berjalan → tidak muncul jendela
      kedua; jendela yang ada dibawa ke depan.
- [ ] Menu tray **"Jeda Guard 15 menit"** → dialog konfirmasi. Pilih *Jeda*: aplikasi terbatas
      bisa dibuka; status tray "Guard dijeda sampai HH.MM". Setelah 15 menit blokir kembali.
- [ ] Setelah jeda, di aplikasi (Lazy Guard → riwayat/statistik) tercatat event
      **service_stopped** dengan alasan pengguna.
- [ ] Menu tray **Keluar** menutup aplikasi sepenuhnya.

## F. Autostart & celah mati

- [ ] Nyalakan Guard, restart Windows. Lazy Breaker berjalan otomatis **tanpa** membuka jendela
      (hanya ikon tray), dan blokir tetap berlaku.
- [ ] Matikan Guard → cek *Task Manager → Startup apps*: Lazy Breaker tidak lagi ada / disabled.
- [ ] Saat Guard menyala, tutup paksa Lazy Breaker dari Task Manager, tunggu ±2 menit, jalankan
      lagi → di riwayat Guard tercatat interupsi (`service_stopped`, alasan killed).
      Restart Windows biasa **tidak** boleh tercatat sebagai interupsi.

## G. Idle untuk Produktif & Tracking Tim (05, 11)

- [ ] Nyalakan timer Produktif, lalu jangan sentuh mouse/keyboard selama batas idle (default
      5 menit) **sambil memakai aplikasi lain di depan** → aplikasi menganggap idle (idle dihitung
      dari seluruh Windows, bukan hanya jendela Lazy Breaker).
- [ ] Gerakkan mouse di aplikasi lain → kembali aktif.

## H. Keterbatasan yang diketahui (bukan bug)

- Game yang berjalan **sebagai Administrator** tidak bisa diminimalkan atau ditutup paksa oleh
  aplikasi biasa; layar blokir tetap menutupinya.
- Game layar penuh eksklusif (bukan *borderless*) bisa menutupi layar blokir sampai pengguna
  Alt+Tab. Pemakaian tetap dihitung.
- Selama layar terkunci (Win+L), pemakaian tidak dihitung.
- SmartScreen/antivirus bisa memperingatkan installer karena belum ditandatangani (Fase 10).
