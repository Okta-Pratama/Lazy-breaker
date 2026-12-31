# 13 — Asisten

> Disetujui pemilik lewat gambar pada 2026-12-31 (About #279). Tahap 1: struk dan uang.
> Tahap A: tugas, jadwal, dan alarm, sesuai gambar pada 2027-01-01 (About #286).

Pengguna menulis atau mengirim foto. Asisten menyiapkan catatannya, lalu pengguna memeriksa dan menekan **Simpan**.

## 1. Aturan yang tidak boleh dilanggar
- **Mati sejak awal.** Sebelum dinyalakan, layar izin menjelaskan apa yang dikirim, ke mana, dan apa yang tidak bisa dijamin.
- **Hanya yang sengaja dikirim.** AI menerima foto dan tulisan dari kolom Asisten, tanggal dan jam sekarang, **nama** pos keuangan, dan (kalau disetujui) **nama** kolom papan tugas pribadi. Tidak ada saldo, riwayat, isi jadwal atau tugas, data tim, nama, atau email.
- **Penerimanya disebut.** Google Gemini lebih dulu, lalu AriaRouter dan DeepSeek (§7). Pengguna yang setuju sebelum ada Gemini tidak dikirim ke Google.
- **Yang bertambah ditanya lagi.** Kemampuan atau penerima baru tidak pernah aktif dari persetujuan lama.
- **Foto tidak disimpan** di server, di database, di log, maupun di perangkat. Percakapan hanya ada di memori dan hilang saat aplikasi ditutup.
- **AI tidak pernah menyimpan, mengubah, atau menghapus.** Ia hanya menyiapkan rancangan.
- **Bukan saran keuangan.** Pertanyaan selain mencatat ditolak dengan sopan.
- **Jadwal dari Asisten tidak mengunci aplikasi.** Kuncinya dipilih sendiri di formulir.

## 2. Alur
1. Kalimat sederhana ("makan siang 25rb", "gaji masuk 5 juta", "bayar kos 1,5 juta kemarin") dibaca di perangkat oleh `readSentence`. Gratis dan bisa tanpa internet.
2. Foto dan kalimat yang lebih rumit dikirim ke Edge Function `assistant`. Urutannya: periksa masuk, periksa bentuk permintaan, periksa izin, pesan jatah, tanya AI, periksa jawabannya, catat biayanya.
3. Jawabannya rancangan, **satu** pertanyaan, atau "tidak terbaca". Kalau hanya uang yang disetujui, pesan tanpa jumlah tidak dikirim sama sekali.
4. Rancangan disimpan lewat jalur yang sama dengan formulirnya, lalu bisa diurungkan.

Foto dikecilkan di perangkat (paling banyak 1,69 juta piksel, JPEG), sekaligus membuang lokasi di dalam fotonya. Foto yang sama tidak dibaca dua kali. Percakapan sebelumnya hanya ikut bila pesannya menjawab pertanyaan AI atau membetulkan rancangan ("bukan, 90rb").

## 3. Jatah dan biaya
| Batas | Bawaan |
|---|---|
| Foto per orang per hari | 5 |
| Pesan per orang per hari | 20 |
| Biaya semua orang per bulan | $5 |

- Foto hanya mengurangi jatah foto, tulisan hanya mengurangi jatah pesan. Harinya mengikuti zona waktu pengguna.
- Jatah dipesan sebelum AI ditanya, jadi foto yang dikirim bersamaan tidak bisa melewati batas. Kalau AI gagal menjawab, jatahnya dikembalikan. Kunci yang ditolak dan saldo yang habis disebut hanya kepada admin.
- Admin aplikasi (`app_admins`) mengubah batasnya di **Pengaturan › Jatah Asisten**. Yang terlihat hanya jumlah foto, pesan, pengguna, dan biayanya.
- Jatah satu orang bisa dibuat berbeda di **Pengaturan › Pengguna** (About #283); tanpa itu ia ikut jatah umum.
- Saat jatah habis, kalimat sederhana dan semua formulir tetap jalan. Di web dan desktop ada ajakan donasi untuk menambah jatah; di Android tidak (About #287).
- **Siapa yang bisa memakai** diatur per kemampuan: Mati, Admin saja, atau Semua orang. Bawaannya uang untuk semua orang, tugas/jadwal/alarm untuk admin saja.

## 4. Letak
- PC: di sidebar, di bawah Cari dan Pemberitahuan. HP: di **Lainnya**.
- **Pengaturan › Asisten:** mematikan, melihat sisa jatah, dan membaca lagi apa yang dikirim.

## 5. Android
Foto diambil lewat menu "Ambil foto" atau "Pilih dari galeri". Penjelasan izin kamera ada di menu yang sama, sebelum kamera dibuka.

## 6. Tugas, jadwal, dan alarm (tahap A)
- Kalimat seperti "alarm besok jam 5" atau "kuliah tiap Selasa jam 8 sampai 10" dibaca di perangkat oleh `readPlan`.
- "Jam 3" yang bisa pagi atau sore ditanyakan dengan dua tombol. Permintaan menghapus atau mengubah yang sudah ada ditolak di perangkat, dengan tombol ke halamannya.
- Satu pesan paling banyak 5 hal. Jawaban AI yang ganjil ditolak seluruhnya, tidak ditebak.
- Tanggalnya selalu dengan nama hari. Waktu yang sudah lewat ditandai dan tidak bisa disimpan.
- **Simpan semua** berjalan dalam satu transaksi, **Urungkan** membatalkan semuanya.
- Foto masih selalu dibaca sebagai struk.

## 7. Urutan AI
1. **Gemini**, kalau `GEMINI_API_KEY` dipasang dan penggunanya setuju dikirim ke Google. Ditunggu paling lama 20 detik.
2. **DeepSeek** lewat AriaRouter, kalau jatah Gemini habis (429), kuncinya ditolak, atau tidak menjawab.

Pengguna tidak melihat perpindahannya, dan jatahnya tetap berkurang satu. Alasan pindahnya ada di log fungsi, tanpa isi pesan. Biayanya dihitung sesuai AI yang menjawab; Gemini gratis dihitung $0.

## 8. Tahap berikutnya (belum disetujui untuk dikerjakan)
Pemilik ingin Asisten menjangkau semua fitur kecuali papan tulis (About #284), dengan risiko sekecil mungkin (#285). Rencananya, yang menggantikan urutan lama di bawah ini: `docs/superpowers/plans/2027-01-01-asisten-semua-fitur.md`.

2. Foto catatan jadi halaman buku. 3. Jadwal dan tugas lewat kalimat. 4. Bagikan foto dari galeri HP langsung ke Asisten.
