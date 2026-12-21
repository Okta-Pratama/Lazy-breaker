# Uji Manual & Deploy: Pembersih file yatim (About #151)

Tes otomatis sudah mencakup:

- **pgTAP (`supabase/tests/25_storage_cleanup.test.sql`, 13 tes):** `storage_orphans()` hanya mendaftar file yang tua (> 30 hari) dan tidak ditunjuk baris hidup:
  - katalog aktif, katalog yang baru dihapus, unggahan baru, isi & gambar whiteboard yang dipakai, dan avatar yang dipakai **tidak** terdaftar;
  - katalog yang dihapus > 30 hari, file tanpa baris, isi whiteboard lama, dan avatar lama terdaftar;
  - batas jumlah per putaran, masa tenggang minimal 1 hari, jadwal cron, dan pengguna tidak bisa memanggil apa pun.
- **Uji ujung-ke-ujung lokal (sudah dijalankan Claude, 2026-12-21)** dengan `supabase functions serve` + DB lokal:
  - tanpa rahasia / rahasia salah → 401;
  - mode uji coba → file terdeteksi dan dicatat di log, **tidak** dihapus;
  - `STORAGE_CLEANUP_DRY_RUN=false` → file terhapus dari Storage, putaran berikutnya kosong;
  - jalur lengkap `storage_cleanup_tick()` → pg_net → fungsi → 200, file terhapus.

Yang di bawah ini butuh **project cloud**, jadi hanya bisa dilakukan pemilik.

## Persiapan (sekali saja)

> Analogi Laravel: seperti *scheduled job* mingguan (`$schedule->weekly()`) yang memanggil sebuah route dengan token rahasia. Daftar file dihitung oleh query SQL; route-nya yang menghapus file di "disk" Storage.

1. **Secrets Edge Function:** Supabase Dashboard → project **Lazy-breaker** → *Edge Functions* → *Secrets*:
   - `STORAGE_CLEANUP_CRON_SECRET` = teks acak panjang (mis. hasil `openssl rand -hex 32`, **berbeda** dari rahasia Coach)
   - **Jangan** pasang `STORAGE_CLEANUP_DRY_RUN` dulu: tanpa itu fungsi hanya mencatat (uji coba).
2. **Migration & fungsi ke cloud** (sekalian dengan migration Fase 9 dan katalog):
   ```bash
   pnpm exec supabase db push --remote --dry-run
   ```
   ```bash
   pnpm exec supabase db push --remote
   ```
   ```bash
   pnpm exec supabase functions deploy storage-cleanup
   ```
3. **Vault untuk cron:** Dashboard → *SQL Editor* (ganti `<ref>`; `<rahasia>` sama dengan `STORAGE_CLEANUP_CRON_SECRET`):
   ```sql
   select vault.create_secret('https://<ref>.supabase.co/functions/v1/storage-cleanup', 'storage_cleanup_function_url');
   select vault.create_secret('<rahasia>', 'storage_cleanup_cron_secret');
   ```

## Checklist

### A. Uji coba (tidak menghapus apa pun)
- [ ] SQL Editor: `select * from public.storage_orphans();` menampilkan daftar file yang akan dihapus (boleh kosong). Periksa: tidak ada file buku/whiteboard yang masih kamu pakai.
- [ ] Picu sekali tanpa menunggu Minggu: `select public.storage_cleanup_tick();` lalu beberapa detik kemudian `select status_code, content from net._http_response order by id desc limit 1;` → `200` dan `"dryRun":true`.
- [ ] Dashboard → *Edge Functions* → `storage-cleanup` → *Logs*: ada baris `storage-cleanup [uji coba] <bucket>/<path>` untuk setiap file dalam daftar.

### B. Mengaktifkan penghapusan (setelah A terlihat benar)
- [ ] Tambah secret `STORAGE_CLEANUP_DRY_RUN` = `false`.
- [ ] Picu lagi (`select public.storage_cleanup_tick();`) → respons `"dryRun":false` dengan `removed` sama dengan `found` dan `failed` 0.
- [ ] Aplikasi tetap normal: buka beberapa buku dan whiteboard yang masih aktif.
- [ ] `select * from public.storage_orphans();` sekarang kosong (atau hanya file yang baru melewati 30 hari).

### Mematikan lagi
- Hapus secret `STORAGE_CLEANUP_DRY_RUN` (kembali ke uji coba), atau hentikan jadwal: `select cron.unschedule('storage-cleanup');`
