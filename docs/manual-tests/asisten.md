# Uji manual: Asisten

## Sekali saja, sebelum dicoba online
1. Pasang `DEEPSEEK_API_KEY` sendiri di Supabase › **Edge Functions › Secrets**. Kuncinya dari AriaRouter, jadi pasang juga `DEEPSEEK_BASE_URL` = `https://router.ariaseta.com/v1`. Jangan tempel kuncinya di chat, `.env`, atau Vercel. Tanpa kunci ini Asisten menjawab "belum siap".
2. Pasang fungsinya: `pnpm exec supabase functions deploy assistant --remote`.
3. Pastikan akun admin sudah terdaftar di aplikasi online, lalu di **SQL Editor** jalankan (ganti alamatnya):
   ```sql
   insert into public.app_admins (user_id)
   select id from auth.users where email = 'ALAMAT-ADMIN'
   on conflict do nothing;
   ```

## Dengan DeepSeek asli (belum pernah dicoba)
- [ ] Foto struk minimarket yang jelas: jumlah, toko, dan tanggalnya benar.
- [ ] Struk panjang, pudar, atau terlipat: jumlahnya benar, atau Asisten bertanya satu hal.
- [ ] Foto yang bukan struk: dijawab tidak terbaca, tidak ada rancangan.
- [ ] "tadi beli kado buat adik 150 ribu sama bungkusnya 10 ribu": jumlahnya masuk akal.
- [ ] Setelah rancangan muncul, tulis "bukan, 90rb": jumlahnya berubah.
- [ ] Bandingkan biaya di **Pengaturan › Jatah Asisten** dengan tagihan AriaRouter.

## Di HP Android
- [ ] Ketuk gambar kamera: ada penjelasan, "Ambil foto", dan "Pilih dari galeri".
- [ ] "Ambil foto" meminta izin kamera, lalu fotonya tampil di kolom tulis.
- [ ] Tolak izin kamera: "Pilih dari galeri" tetap jalan.
- [ ] Saat papan ketik terbuka, kolom tulis tidak tertutup.
- [ ] Mode pesawat: "makan 25rb" tetap jadi rancangan; foto dijawab perlu internet.
