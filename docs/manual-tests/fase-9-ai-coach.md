# Uji Manual: Fase 9 — AI Coach

Tes otomatis sudah mencakup:

- **Core (Vitest, `packages/core/src/coach/`):**
  - metrik mingguan hanya agregat: catatan sesi tidak ikut, nama aplikasi hanya dengan `shareAppNames`, keuangan hanya dengan `includeFinance`;
  - clamp jatah ±20% dan `[min, max]`, target ±20%, bonus 1–15 menit;
  - validasi balasan AI dan laporan template;
  - periode Senin–Minggu menurut hari produktif, jadwal cron per zona waktu;
  - opt-in, maksimal 1 laporan per minggu (termasuk dua permintaan bersamaan), dan HTTP handler (401/403/405/409).
- **Bundle Edge Function:** tes `coach-bundle.test.ts` gagal bila core berubah tetapi `pnpm coach:bundle` lupa dijalankan.
- **pgTAP:** kolom `wins`/`patterns`, unik per minggu, jadwal `pg_cron`, `coach_weekly_tick()` tidak memanggil apa pun tanpa Vault, rahasia terkirim sebagai header, dan pengguna tidak bisa memicu cron.
- **Layar React:** opt-in, buat laporan, Terapkan (jatah di-clamp ulang), Abaikan, bonus sekali saja, saran jadwal membuka form terisi, dan pesan offline.
- **Uji ujung-ke-ujung lokal (sudah dijalankan Claude, 2026-12-21):** `supabase functions serve` + DB lokal + server Claude palsu. Hasilnya:
  - 403 sebelum opt-in;
  - 201 lalu 409 di minggu yang sama;
  - 401 untuk JWT palsu dan rahasia cron salah;
  - cron 200;
  - saran 500 menit tersimpan 72;
  - balasan rusak jatuh ke template.

Yang di bawah ini butuh **project cloud + kunci Claude sungguhan**, jadi hanya bisa dilakukan pemilik.

## Persiapan (sekali saja)

> Analogi Laravel: Edge Function itu seperti *route API* yang di-deploy terpisah. Supabase *secrets* setara `.env` di server production. *Vault* adalah tempat rahasia terenkripsi di dalam database, dibaca oleh job cron (mirip `php artisan schedule:run` yang memanggil URL dengan token).

1. **Kunci API Claude:** buat di [platform.claude.com](https://platform.claude.com) → *API Keys*. Jangan ditempel di chat atau di repo.
2. **Secrets Edge Function:** buka Supabase Dashboard → project **Lazy-breaker** → *Edge Functions* → *Secrets*, lalu tambahkan:
   - `ANTHROPIC_API_KEY` = kunci dari langkah 1
   - `AI_MODEL` = `claude-haiku-5-5`
   - `COACH_CRON_SECRET` = teks acak panjang (mis. hasil `openssl rand -hex 32`)
3. **Migration & fungsi ke cloud** (dari akar repo, setelah `supabase link`):
   ```bash
   pnpm exec supabase db push --remote --dry-run
   ```
   ```bash
   pnpm exec supabase db push --remote
   ```
   ```bash
   pnpm exec supabase functions deploy coach-weekly
   ```
4. **Vault untuk cron:** Dashboard → *SQL Editor*, jalankan (ganti `<ref>` dan `<rahasia>`; `<rahasia>` harus sama dengan `COACH_CRON_SECRET`):
   ```sql
   select vault.create_secret('https://<ref>.supabase.co/functions/v1/coach-weekly', 'coach_function_url');
   select vault.create_secret('<rahasia>', 'coach_cron_secret');
   ```
   Tanpa langkah ini, laporan otomatis mingguan tidak jalan. Tombol manual tetap berfungsi.

## Checklist

### A. Opt-in & privasi
- [ ] Buka **Coach** (menu samping, atau "Lainnya" di HP). Muncul layar "Coach mingguan, kalau kamu mau" dengan daftar data yang dikirim dan "Yang tidak pernah dikirim". Tombol "Buat laporan minggu ini" **belum** muncul.
- [ ] Tekan **Aktifkan Coach** tanpa mencentang apa pun. Kartu "Pengaturan Coach" muncul dengan kedua centang data dalam keadaan mati.
- [ ] **Pengaturan → Pengaturan Coach** membuka halaman yang sama (centang & hari/jam).

### B. Laporan dari Claude
- [ ] Tekan **Buat laporan minggu ini**. Dalam ±10 detik muncul "Laporan minggu ini siap." dan kartu laporan berlabel **Ditulis AI**.
- [ ] Angka di "Angka minggu ini" masuk akal dibanding halaman Statistik/Lazy Guard.
- [ ] Teks ringkasan ≤ 120 kata, berbahasa Indonesia, suportif, dan tidak menyebut angka yang tidak ada di kartu angka.
- [ ] Tekan tombol itu lagi → "Laporan minggu ini sudah ada." (tidak ada laporan kedua).
- [ ] Di Dashboard → *Edge Functions* → `coach-weekly` → *Logs*: tidak ada baris "memakai template". Kalau ada, catat alasannya (`no_api_key`, `invalid_reply`, `refusal`, …).

### C. Terapkan / Abaikan
- [ ] Saran jatah: tekan **Terapkan** → Lazy Guard → Pengaturan, jatah dasar berubah dan tidak lebih dari ±20% dari nilai sebelumnya.
- [ ] Saran target: **Terapkan** → target harian Produktif berubah (±20%).
- [ ] Saran bonus (kalau ada): **Terapkan** → Waktu Santai hari ini bertambah (≤ 15 menit), dan di "Kenapa?" muncul baris dari Coach. Bonus hanya bisa diterapkan sekali.
- [ ] Saran jadwal (kalau ada): **Buka form jadwal** → form jadwal baru terisi judul/jam/durasi. Belum tersimpan sampai kamu menekan Simpan.
- [ ] **Abaikan** pada satu saran → label "Diabaikan". "Abaikan laporan ini" → status riwayat berubah jadi "Diabaikan".

### D. Laporan otomatis (cron)
- [ ] Di Pengaturan Coach, setel **Hari laporan** = hari ini dan **Jam laporan** = 1 jam yang lalu. Hapus dulu laporan minggu ini lewat SQL Editor kalau sudah ada (`delete from coach_reports where period_start = '<senin minggu ini>'`).
- [ ] Tunggu sampai menit ke-5 jam berikutnya. Laporan baru muncul tanpa menekan tombol (buka ulang aplikasi agar sinkron).
- [ ] Bila tidak muncul: SQL Editor → `select * from cron.job_run_details order by start_time desc limit 5;` dan `select * from net._http_response order by created desc limit 5;`. Catat hasilnya.

### E. Tanpa AI (fallback)
- [ ] (Opsional) Hapus sementara secret `ANTHROPIC_API_KEY`, hapus laporan minggu ini, lalu buat laporan lagi. Label berubah jadi **Laporan otomatis**, teks ringkas dari angka, dan saran tetap bisa diterapkan. Pasang lagi secret-nya setelah selesai.

### F. Data opsional
- [ ] Centang **Sertakan nama aplikasi** dan buat laporan minggu berikutnya: AI boleh menyebut nama aplikasi. Tanpa centang, hanya kategori (game, sosial, …).
- [ ] Centang **Sertakan ringkasan keuangan**: AI hanya menyebut pos yang lewat batas (persen), tidak pernah nominal rupiah.

## Membaca log
- Log fungsi: Dashboard → *Edge Functions* → `coach-weekly` → *Logs*. Log hanya memuat id pengguna dan alasan memakai template, tidak ada data minggu.
- Biaya: Haiku 5.5 ±$0.10 per juta token masuk; satu laporan sekitar 3–5 ribu token, jadi biayanya sangat kecil per pengguna per minggu.
