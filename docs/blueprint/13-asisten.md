# 13 — Asisten

> Disetujui pemilik lewat gambar pada 2026-12-31 (About #279). Tahap 1: struk dan uang.

Pengguna menulis atau mengirim foto. Asisten menyiapkan catatannya, lalu pengguna memeriksa dan menekan **Simpan**.

## 1. Aturan yang tidak boleh dilanggar
- **Mati sejak awal.** Sebelum dinyalakan, layar izin menjelaskan apa yang dikirim, ke mana, dan apa yang tidak bisa dijamin.
- **Hanya yang sengaja dikirim.** AriaRouter (perantara yang dipilih pemilik, About #282) lalu DeepSeek menerima foto dan tulisan dari kolom Asisten, tanggal hari ini, dan **nama** pos keuangan. Tidak ada saldo, riwayat, jadwal, tugas, nama, atau email.
- **Foto tidak disimpan** di server, di database, di log, maupun di perangkat. Percakapan hanya ada di memori dan hilang saat aplikasi ditutup.
- **AI tidak pernah menyimpan, mengubah, atau menghapus.** Ia hanya menyiapkan rancangan.
- **Bukan saran keuangan.** Pertanyaan selain mencatat uang ditolak dengan sopan.

## 2. Alur
1. Kalimat sederhana ("makan siang 25rb", "gaji masuk 5 juta", "bayar kos 1,5 juta kemarin") dibaca di perangkat oleh `readSentence`. Gratis dan bisa tanpa internet.
2. Foto dan kalimat yang lebih rumit dikirim ke Edge Function `assistant`. Urutannya: periksa masuk, periksa bentuk permintaan, periksa izin, pesan jatah, tanya DeepSeek, periksa jawabannya, catat biayanya.
3. Jawabannya rancangan, **satu** pertanyaan, atau "tidak terbaca". Pesan tanpa jumlah uang tidak dikirim sama sekali.
4. Rancangan disimpan lewat jalur Keuangan yang sama dengan formulirnya, lalu bisa diurungkan.

Foto dikecilkan di perangkat (paling banyak 1,69 juta piksel, JPEG), sekaligus membuang lokasi di dalam fotonya. Foto yang sama tidak dibaca dua kali. Percakapan sebelumnya hanya ikut bila pesannya menjawab pertanyaan AI atau membetulkan rancangan ("bukan, 90rb").

## 3. Jatah dan biaya
| Batas | Bawaan |
|---|---|
| Foto per orang per hari | 5 |
| Pesan per orang per hari | 20 |
| Biaya semua orang per bulan | $5 |

- Foto hanya mengurangi jatah foto, tulisan hanya mengurangi jatah pesan. Harinya mengikuti zona waktu pengguna.
- Jatah dipesan sebelum DeepSeek ditanya, jadi foto yang dikirim bersamaan tidak bisa melewati batas. Kalau AI gagal menjawab, jatahnya dikembalikan. Kunci yang ditolak dan saldo yang habis disebut hanya kepada admin.
- Admin aplikasi (`app_admins`) mengubah batasnya di **Pengaturan › Jatah Asisten**. Yang terlihat hanya jumlah foto, pesan, pengguna, dan biayanya.
- Jatah satu orang bisa dibuat berbeda di **Pengaturan › Pengguna** (About #283); tanpa itu ia ikut jatah umum.
- Saat jatah habis, kalimat sederhana dan formulir Keuangan tetap jalan.

## 4. Letak
- PC: di sidebar, di bawah Cari dan Pemberitahuan. HP: di **Lainnya**.
- **Pengaturan › Asisten:** mematikan, melihat sisa jatah, dan membaca lagi apa yang dikirim.

## 5. Android
Foto diambil lewat menu "Ambil foto" atau "Pilih dari galeri". Penjelasan izin kamera ada di menu yang sama, sebelum kamera dibuka.

## 6. Tahap berikutnya (belum disetujui untuk dikerjakan)
Pemilik ingin Asisten menjangkau semua fitur kecuali papan tulis (About #284), dengan risiko sekecil mungkin (#285). Rencananya, yang menggantikan urutan lama di bawah ini: `docs/superpowers/plans/2027-01-01-asisten-semua-fitur.md`.

2. Foto catatan jadi halaman buku. 3. Jadwal dan tugas lewat kalimat. 4. Bagikan foto dari galeri HP langsung ke Asisten.
