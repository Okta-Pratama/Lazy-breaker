# Uji Manual: Fase 9 — Saran mingguan (AI Coach)

> Di layar namanya **Saran mingguan**, dibuka dari **Perkembangan**. "Coach" tinggal nama tabel dan fungsinya.

Tes otomatis sudah mencakup:

- **Core (Vitest, `packages/core/src/coach/`):**
  - metrik mingguan hanya agregat: catatan sesi tidak ikut, nama aplikasi hanya dengan `shareAppNames`, keuangan hanya dengan `includeFinance`;
  - clamp jatah ±20% dan `[min, max]`, target ±20%, bonus 1–15 menit;
  - validasi balasan AI dan laporan template;
  - periode Senin–Minggu menurut hari produktif, laporan Senin sampai Rabu membaca minggu sebelumnya, jadwal cron per zona waktu;
  - opt-in, maksimal 1 laporan per minggu (termasuk dua permintaan bersamaan), dan HTTP handler (401/403/405/409).
- **Bundle Edge Function:** tes `coach-bundle.test.ts` gagal bila core berubah tetapi `pnpm coach:bundle` lupa dijalankan.
- **pgTAP:** kolom `wins`/`patterns`, unik per minggu, jadwal `pg_cron`, `coach_weekly_tick()` tidak memanggil apa pun tanpa Vault, rahasia terkirim sebagai header, dan pengguna tidak bisa memicu cron.
- **Layar React:** persetujuan, buat laporan, Terapkan dengan angka yang tertulis (jatah di-clamp ulang) dan Urungkan, Abaikan, bonus sekali saja, saran jadwal baru diterapkan setelah jadwalnya disimpan, laporan lama hanya dibaca, minggu yang belum selesai ditanya dulu, dan pesan offline.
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
- [ ] **Perkembangan** → "Mau saran dari AI seminggu sekali?". Muncul daftar "Yang dikirim ke AI" dan "Yang tidak pernah dikirim". Tombol "Buat sekarang" **belum** ada.
- [ ] Tekan **Nyalakan saran mingguan** tanpa menyalakan sakelar mana pun. Muncul "Belum ada laporan" dan hari laporan berikutnya.
- [ ] **Pengaturan → Perkembangan**: "Saran dari AI" menyala, kedua data tambahan mati, dan hari & jamnya bisa diganti. Di bawah harinya tertulis minggu mana yang dibaca.

### B. Laporan dari Claude
- [ ] Tekan **Buat sekarang**. Hari Kamis sampai Sabtu muncul pertanyaan dulu, karena minggunya belum selesai. Dalam ±10 detik muncul "Laporannya sudah siap" dan panel bertuliskan **ditulis AI**.
- [ ] "Angka minggu itu" masuk akal dibanding **Perkembangan** dan **Alarm & Kunci**.
- [ ] Teks ringkasan ≤ 120 kata, berbahasa Indonesia, suportif, dan tidak menyebut angka yang tidak ada di "Angka minggu itu".
- [ ] Tombol "Buat sekarang" hilang setelah minggu itu punya laporan (tidak ada laporan kedua).
- [ ] Senin sampai Rabu: laporannya tentang minggu **sebelumnya**, Senin sampai Minggu.
- [ ] Di Dashboard → *Edge Functions* → `coach-weekly` → *Logs*: tidak ada baris "memakai template". Kalau ada, catat alasannya (`no_api_key`, `invalid_reply`, `refusal`, …).

### C. Terapkan / Abaikan
- [ ] Saran jatah: tertulis "jadi …, sekarang …". Tekan **Terapkan** → **Pengaturan → Alarm & Kunci**, Jatah tiap hari berubah persis seperti yang tertulis, tidak lebih dari ±20%. **Urungkan** mengembalikannya.
- [ ] Saran target: **Terapkan** → target harian di Perkembangan berubah (±20%).
- [ ] Saran bonus (kalau ada): **Terapkan** → Waktu Santai hari ini bertambah (≤ 15 menit), dan di **Alarm & Kunci → Waktu Santai** muncul baris "Dari saran mingguan". Bonus hanya bisa diterapkan sekali.
- [ ] Saran jadwal (kalau ada): **Buka formulir jadwal** → terisi nama, jam, dan lamanya. Tekan Kembali: sarannya masih menunggu jawaban. Buka lagi, tekan Simpan: baru tertulis "Diterapkan".
- [ ] **Abaikan** pada satu saran → tertulis "Diabaikan", bisa diurungkan. Setelah semuanya dijawab, judulnya jadi "Semua saran sudah dijawab".
- [ ] Buka laporan lama di **Semua laporan** → bisa dibaca, tanpa tombol.

### D. Laporan otomatis (cron)
- [ ] Di **Pengaturan → Perkembangan**, setel **Hari laporan** = hari ini dan **Jam laporan** = 1 jam yang lalu. Hapus dulu laporan minggu ini lewat SQL Editor kalau sudah ada (`delete from coach_reports where period_start = '<senin minggu itu>'`). Senin sampai Rabu yang dihapus minggu sebelumnya.
- [ ] Tunggu sampai menit ke-5 jam berikutnya. Laporan baru muncul tanpa menekan tombol (buka ulang aplikasi agar sinkron).
- [ ] Bila tidak muncul: SQL Editor → `select * from cron.job_run_details order by start_time desc limit 5;` dan `select * from net._http_response order by created desc limit 5;`. Catat hasilnya.

### E. Tanpa AI (fallback)
- [ ] (Opsional) Hapus sementara secret `ANTHROPIC_API_KEY`, hapus laporan minggu ini, lalu buat laporan lagi. Tulisannya berubah jadi **disusun otomatis**, teks ringkas dari angka, dan saran tetap bisa diterapkan. Pasang lagi secret-nya setelah selesai.

### F. Data opsional
- [ ] Nyalakan **Sertakan nama aplikasi** dan buat laporan minggu berikutnya: AI boleh menyebut nama aplikasi. Kalau mati, hanya kategori (game, sosial, …).
- [ ] Nyalakan **Sertakan ringkasan keuangan**: AI hanya menyebut pos yang lewat batas (persen), tidak pernah nominal rupiah.

## Membaca log
- Log fungsi: Dashboard → *Edge Functions* → `coach-weekly` → *Logs*. Log hanya memuat id pengguna dan alasan memakai template, tidak ada data minggu.
- Biaya: Haiku 5.5 ±$0.10 per juta token masuk; satu laporan sekitar 3–5 ribu token, jadi biayanya sangat kecil per pengguna per minggu.
