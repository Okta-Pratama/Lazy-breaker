# Rencana Fase 5D — Keuangan

> Spesifikasi: `docs/blueprint/12-fitur-keuangan.md` (seluruhnya, DoD §11) · `09-desain-ux.md` §3 (navigasi baru) · About #42–#43
> Branch: `feat/fase-5d-keuangan` (dibuat dari `main` setelah Fase 6)
> Status: **menunggu persetujuan pemilik**

## Kondisi awal
- `user_settings` menyimpan pengaturan per bagian sebagai kolom `jsonb` (`schedule`, `guard`, …); belum ada `finance`.
- Sync engine (Dexie ↔ Supabase, LWW per baris), `naturalKey` + UUID v5 di `table-meta.ts`, dan `useLiveRows` sudah teruji: tabel baru cukup didaftarkan.
- Perencana notifikasi (`useReminderSync`) sudah menggabungkan beberapa sumber (`planNotifications`, `planCardReminders`), jadi pengingat keuangan masuk sebagai satu sumber lagi.
- Ekspor CSV (UTF-8 + BOM) sudah ada di `core/teamtrack/csv.ts` dan `FileExportPort`.
- Bottom nav masih `Hari Ini · Jadwal · Produktif · Buku · Lainnya`.

## Tugas

### A. Database (+ pgTAP)
1. Migration `20261214000001_finance.sql`: 5 tabel `finance_pockets`, `finance_incomes`, `finance_expenses`, `finance_transfers`, `finance_goals` sesuai 12 §8 + kolom `user_settings.finance jsonb`.
   - Uang `bigint` (rupiah bulat), persen dalam basis poin 0–10000, check `amount > 0`.
   - Sub-pos hanya satu level (trigger: induk tidak boleh punya induk).
   - FK komposit `(…_id, user_id)` agar tidak bisa menunjuk data milik orang lain; transfer wajib punya tujuan (`to_pocket_id` atau `to_goal_id`).
   - RLS `user_id = auth.uid()` + 4 policy, trigger `updated_at`, index `(user_id, updated_at)`. **Tidak** ada akses dari ruang tim.
2. pgTAP `21_finance.test.sql`: pengguna lain tidak bisa membaca/menulis; nominal 0/negatif ditolak; sub-pos dua level ditolak; FK lintas pengguna ditolak; persen > 10000 ditolak. Lalu `pnpm db:types`.

### B. `packages/core/src/finance` (TDD, fungsi murni tanpa `Date.now()`)
3. `period.ts`: periode dari tanggal gajian (payday 31 di bulan pendek = hari terakhir), hari tersisa, periode sebelumnya/berikutnya.
4. `allocate.ts`: `fixed` per prioritas (kurang → ditandai "kurang Rp…"), sisa ke `percent` (total tingkat atas wajib 100%), `remainder` menerima sisa, **sisa terbesar** agar total selalu sama persis; sub-pos membagi jatah induknya. Tes wajib 12 §3.5: total selalu sama, pemasukan < total `fixed`, persen ≠ 100 ditolak, satu pos, sub-pos, pemasukan kedua di tengah periode, contoh demo Rp8 jt.
5. `balance.ts`: sisa jatah per pos (`jatah + bawaan + transfer masuk − keluar − pengeluaran`), sisa uang umum, jatah harian (dibulatkan ke bawah per `dailyRoundTo`), pratinjau "sisa setelah pengeluaran ini".
6. `closing.ts`: penutupan periode (`carry` / `to_goal` / `reset`, termasuk minus) → baris `finance_transfers kind='rollover'` dengan id UUID v5 (pos + periode). Tes: dua perangkat menutup periode yang sama → id identik, tidak ada duplikat.
7. `report.ts` + CSV: rencana vs realisasi per pos, tren 6 periode, pos paling sering lewat batas.
8. `reminders.ts`: gajian, tagihan, pengingat malam → item untuk perencana notifikasi yang sudah ada.
9. Schema Zod: `financeSettingsSchema` (12 §8) di `user_settings`, formulir aturan (validasi 100%), formulir pengeluaran/pemasukan/target.

### C. Data lokal
10. Daftarkan 5 tabel di Dexie + `table-meta.ts` (naturalKey untuk transfer rollover) + repository, ikut sync biasa.

### D. UI (`apps/app/src/features/finance`)
11. Rute `/finance`, `/finance/expense/new`, `/finance/rules`, `/finance/income`, `/finance/goals`, `/finance/report` sesuai 12 §5:
    - **Keuangan:** sisa uang bulan ini, bar alokasi, "Kenapa jatah Makan segini?", daftar pos, sub-pos saat diketuk.
    - **Catat pengeluaran:** keypad nominal, pilih pos (dengan sisanya), catatan opsional, pratinjau. Target: 2 ketukan setelah nominal.
    - **Atur aturan**, **Pemasukan**, **Target**, **Laporan + CSV**.
    - Saat pertama kali: wizard singkat (tanggal gajian, gaji, templat pos 50/20/20/10 yang bisa diubah).
12. Hari Ini: kartu "Sisa jatah hari ini" (pos harian) + tombol catat cepat.
13. Navigasi (09 §3): bottom nav `Hari Ini · Jadwal · Produktif · Keuangan · Lainnya`; Buku pindah ke Lainnya; sidebar mendapat Keuangan setelah Ruang.
14. Pengaturan Keuangan: tanggal gajian, gaji, pengingat malam (default mati, 21:00), pembulatan harian.

### E. Penutup
15. E2E: catat gaji → pembagian benar → catat pengeluaran → sisa & jatah harian berubah → periode baru tertutup sekali.
16. Docs: blueprint 12 (DoD), README (fitur + analogi Laravel), uji manual `docs/manual-tests/fase-5d-keuangan.md` (offline → online), AllInThis 4 file.
17. Verifikasi: `pnpm verify`, `pnpm db:test`, E2E, review akhir oleh reviewer terpisah, commit.

## Keputusan yang saya ambil (dicatat di About)
- **Tagihan berulang = pos dengan tanggal jatuh tempo.** Blueprint menyebut pengingat tagihan tetapi tidak punya tempat menyimpannya. Saya tambahkan kolom `due_day` (1–31, opsional) di `finance_pockets`, mis. *Cicilan motor, tanggal 5*. Pengingat H-1 dan pada harinya. Tidak perlu tabel baru.
- **Gaji tidak dicatat otomatis.** Di tanggal gajian, Keuangan menampilkan "Gaji sudah masuk? Catat Rp8.000.000" (1 ketukan, nominal bisa diubah), karena gaji nyata bisa berbeda. Id baris gaji deterministik per periode, jadi dua perangkat tidak mencatatnya dua kali.
- **Pemasukan kedua di tengah periode:** pos `fixed` hanya diisi kekurangannya di periode itu; sisanya dibagi menurut persen. Jadi bonus tidak membayar cicilan dua kali.
- **Pengaturan AI Coach `includeFinance`** ditunda ke Fase 9 (belum ada pemakainya).

## Risiko
- **Persetujuan klien:** di `Condition.md` masih ada catatan memastikan klien setuju Keuangan masuk v1. Saya anggap pilihanmu "Fase 5D" berarti lanjut; konfirmasi ke klien tetap di tanganmu.
- Mengganti tab Buku di bottom nav mengubah kebiasaan pengguna lama; tes navigasi diperbarui.
- Migration baru perlu dikirim ke Supabase cloud setelah selesai (dry-run dulu, dengan persetujuanmu).
