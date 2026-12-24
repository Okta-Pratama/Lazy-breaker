# Kata Motivasi Harian dan Agentic AI · Rencana

> **Status: menunggu persetujuan pemilik.** Belum ada kode, tabel, atau kunci yang dipasang.

**Tujuan:** satu kalimat motivasi di bawah sapaan Hari Ini, berganti tiap hari. Kalimat admin selalu didahulukan. Bila admin tidak menulis, AI (DeepSeek) yang mengisi.

## Cara kerjanya

1. Admin menulis kalimat di halaman baru "Kata motivasi" di Pengaturan. Tanggalnya boleh dipilih. Tanpa tanggal, kalimatnya masuk antrean dan dipakai di hari kosong berikutnya.
2. Tiap sore server menyiapkan tiga hari ke depan. Hari yang kosong diisi dari antrean. Bila antreannya habis, server meminta satu kalimat ke DeepSeek.
3. Aplikasi menyimpan kalimat hari ini dan tiga hari ke depan di perangkat, jadi tetap tampil tanpa internet.
4. Bila DeepSeek gagal atau saldonya habis, aplikasi memakai sekitar 30 kalimat bawaan. Barisnya tidak pernah kosong.
5. Kalimat buatan AI diberi keterangan kecil "Ditulis AI", sama seperti laporan Coach. Aturan DeepSeek mewajibkan pengguna diberi tahu. Admin bisa mengganti atau menghapusnya kapan saja.

## Keputusan yang diusulkan

| Hal            | Usulan                                                                                                       | Alasan                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Untuk siapa    | Satu kalimat yang sama untuk semua pengguna                                                                  | Satu permintaan per hari, dan tidak ada data pengguna yang dikirim |
| Model          | `deepseek-flash`, mode berpikir dimatikan                                                                    | Paling murah, dan satu kalimat tidak butuh berpikir panjang       |
| Bahasa         | AI menulis Indonesia dan Inggris sekaligus. Admin cukup menulis Indonesia                                    | Aplikasi punya dua bahasa                                         |
| Panjang        | Paling banyak 120 huruf                                                                                      | Muat dua baris di HP                                              |
| Nada           | Tenang dan konkret. Tanpa emoji, ayat, janji kesehatan, atau kutipan yang diatasnamakan tokoh                | AI sering salah mengutip, dan pengguna beragam                    |
| Siapa yang boleh menulis | Admin aplikasi yang baru memasukkan password, sama seperti katalog buku                            | Pengaman yang sudah ada dan sudah dites                           |

## Tugas

1. **Database:** migration baru `daily_quotes` (tanggal tampil, kalimat, penulis admin atau AI), RLS, jadwal harian, dan tes pgTAP. Tabel lama tidak berubah.
2. **`packages/core/src/quotes/`** (tes dulu): memilih kalimat untuk satu tanggal, memeriksa jawaban AI (panjang, bahasa, tidak mengulang 30 kalimat terakhir), dan kalimat bawaan.
3. **`supabase/functions/daily-quote/`:** mengisi hari kosong lewat DeepSeek. Polanya sama dengan `coach-weekly`.
4. **`packages/db/src/remote/daily-quotes.ts`:** mengambil dan menyimpan kalimat di perangkat, dan menulis untuk admin.
5. **`apps/app/src/features/quotes/`:** baris di Hari Ini, dan halaman admin di Pengaturan yang hanya tampil untuk admin.
6. Dokumen, README, dan langkah uji manual.

## Kunci API

Pemilik memasangnya sendiri di Supabase › Edge Functions › Secrets dengan nama `DEEPSEEK_API_KEY`. Kunci tidak boleh ada di kode website, `.env`, Vercel, repo, atau chat: semua yang ada di kode website bisa dibaca pengunjung, lalu dipakai menghabiskan saldo.

## Biaya

Satu permintaan per hari, sekitar 600 token masuk dan 120 token keluar. Dengan harga `deepseek-flash` ($0,15 dan $0,60 per sejuta token) itu sekitar setengah sen dolar per bulan, atau satu sen bila selalu jatuh di jam sibuk.

## Risiko

- **Butuh deploy ke cloud,** yang masih ditunda. Sebelum itu yang tampil hanya kalimat bawaan.
- **Kalimat AI bisa hambar.** Karena itu 30 kalimat terakhir dikirim sebagai larangan, dan admin bisa menggantinya.
- **Admin belum ada di cloud.** Akun admin harus didaftarkan dulu lewat SQL Editor (langkahnya sudah ada di README).

## Agentic AI: usulan tahap pertama

Satu kolom ketik. Pengguna menulis "besok jam 8 kuliah basis data 2 jam", lalu AI menyiapkan jadwalnya di formulir biasa, dan pengguna yang menekan Simpan.

| Kalimat pengguna                      | Yang disiapkan AI            |
| ------------------------------------- | ---------------------------- |
| "besok jam 8 kuliah basis data 2 jam" | Jadwal baru                  |
| "ingatkan kumpul laporan hari Jumat"  | Tugas bertenggat di papan    |
| "makan siang 25 ribu"                 | Pengeluaran dari pos Makan   |
| "mulai fokus skripsi 30 menit"        | Timer fokus                  |

- AI tidak pernah menyimpan, mengubah, atau menghapus sendiri.
- Tahap pertama hanya mengirim kalimat yang diketik, tanggal hari ini, dan nama pos atau papan. Jadwal, catatan, dan isi keuangan tidak dikirim.
- Tiap pengguna dibatasi per hari supaya saldo tidak habis oleh satu orang.

**Yang perlu diputuskan lebih dulu:** apa saja yang boleh dikerjakan AI, dan apakah kalimat pengguna boleh dikirim ke DeepSeek. Aturan privasi sekarang hanya mengizinkan angka ringkasan (CLAUDE.md §9), jadi aturannya, layar persetujuan, dan teks privasi di landing harus diubah bersama.

AI Coach sekarang memakai Claude dan juga menunggu kuncinya. Bila pemilik hanya punya kunci DeepSeek, Coach bisa ikut dipindah supaya cukup satu kunci. Itu mengganti keputusan lama (About #133), jadi butuh persetujuan tersendiri.

## Fakta DeepSeek (dibaca 2026-12-25)

- Kebijakan privasinya menyebut data diproses dan disimpan di Tiongkok: <https://cdn.deepseek.com/policies/en-US/deepseek-privacy-policy.html>
- Pembuat aplikasi yang bertanggung jawab atas data penggunanya sendiri: wajib memberi tahu, meminta persetujuan, dan menandai keluaran AI: <https://cdn.deepseek.com/policies/en-US/deepseek-open-platform-terms-of-service.html>
- Tidak ditemukan keterangan apakah isi permintaan lewat API dipakai melatih model. Anggap mungkin, sampai ada kepastian.
- Model dan harga: <https://api-docs.deepseek.com/quick_start/pricing>
