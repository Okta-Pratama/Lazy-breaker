# 12 — Fitur Keuangan Pribadi (`finance`)

> Bagian dari [blueprint.md](../../blueprint.md) · Fase **5D** · Logika: `packages/core/src/finance/`
> Tabel baru: `finance_pockets`, `finance_incomes`, `finance_expenses`, `finance_transfers`, `finance_goals` · Pengaturan: `user_settings.finance`
> Demo tampilan (disetujui pemilik 2026-12-06): <https://claude.ai/artifact/T2LzyiBk99gPMToYPdjw7g>, layar 6–7.
> Keputusan: `AllInThis/About.md` Log Keputusan #42–#43.

## 1. Tujuan
- Gaji yang masuk **langsung dibagi otomatis** oleh sistem ke pos-pos (amplop) sesuai aturan pengguna: nominal tetap dan/atau persen.
- Pengguna selalu tahu **sisa jatah** setiap pos dan sisa uang bulan ini, termasuk "±Rp… per hari sampai gajian".
- Mencatat pengeluaran harus secepat mungkin (2 ketukan), karena malas mencatat adalah alasan utama orang berhenti budgeting.
- Ini **alat pencatat dan anggaran**, bukan saran investasi atau keuangan.

## 2. Konsep
| Istilah | Arti |
|---|---|
| **Periode** | _Penghasilan tidak tetap: bulan kalender, lihat §12._ Dari tanggal gajian sampai sehari sebelum gajian berikutnya (mis. 25 Nov – 24 Des). Tanggal gajian di `user_settings.finance.payday` (1–31; bulan yang lebih pendek memakai hari terakhir) |
| **Pemasukan** | Gaji (berulang tiap periode) atau pemasukan lain (bonus, freelance). Setiap pemasukan dibagi ke pos |
| **Pos** | Amplop anggaran: Kebutuhan, Tabungan, Keinginan, Sedekah, dll. Bisa bertingkat satu level: *Kebutuhan › Makan, Transport, Listrik* |
| **Aturan alokasi** | Cara sebuah pos mendapat bagian: `fixed` (nominal tetap), `percent` (persen dari sisa setelah semua `fixed`), atau `remainder` (menerima sisa pembulatan) |
| **Sisa jatah** | `jatah periode + bawaan periode lalu + transfer masuk − transfer keluar − pengeluaran` |
| **Target** | Tujuan tabungan (mis. "Laptop baru Rp12 jt"), bisa menerima sisa pos di akhir periode |

## 3. Perhitungan Alokasi (`packages/core/src/finance/allocate.ts`, TDD)
1. Semua uang disimpan sebagai **bilangan bulat rupiah** (`bigint` di database, `number` aman di JS sampai 9 kuadriliun). Tidak ada desimal, jadi tidak ada selisih pembulatan.
2. Urutan pembagian satu pemasukan:
   1. Pos `fixed` diisi sesuai urutan `priority`. Jika pemasukan kurang, pos berprioritas rendah mendapat sebagian dan sisanya ditandai "kurang Rp…".
   2. Sisa dibagi ke pos `percent`. Total persen pos tingkat atas **wajib 100%** (divalidasi Zod di formulir aturan).
   3. Pembulatan memakai metode **sisa terbesar** (*largest remainder*), supaya jumlah semua pos **selalu sama persis** dengan pemasukan.
   4. Sub-pos membagi jatah induknya dengan cara yang sama.
3. **Contoh (demo):** gaji Rp8.000.000 → Cicilan motor `fixed` Rp1.500.000 → sisa Rp6.500.000 → Kebutuhan 50% Rp3.250.000, Tabungan 20% Rp1.300.000, Keinginan 20% Rp1.300.000, Sedekah 10% Rp650.000.
4. **Jatah harian:** `sisa pos ÷ hari tersisa di periode`, dibulatkan ke bawah per Rp500. Hanya untuk pos yang ditandai harian (Makan, Transport).
5. Fungsi murni: menerima pemasukan, aturan, dan tanggal sebagai parameter (tanpa `Date.now()`, CLAUDE.md §7). Tes wajib: total selalu sama, pemasukan lebih kecil dari total `fixed`, persen tidak 100 ditolak, satu pos saja, sub-pos, pemasukan kedua di tengah periode.

## 4. Akhir Periode
Setiap pos punya aturan `rollover`:
| Aturan | Sisa positif | Lewat batas (negatif) |
|---|---|---|
| `carry` (default) | Dibawa ke pos yang sama di periode berikutnya | Mengurangi jatah pos itu di periode berikutnya |
| `to_goal` | Dipindah ke target tertentu | Seperti `carry` |
| `reset` | Kembali ke "sisa uang" umum | Ditutup dari "sisa uang" umum |

- Penutupan periode dihitung di klien saat periode baru dimulai, lalu dicatat sebagai baris `finance_transfers` (`kind = 'rollover'`) dengan id **UUID v5 deterministik** (pos + periode), supaya dua perangkat tidak menutup periode dua kali (Log Keputusan #36).
- Pengguna selalu bisa melihat rinciannya ("Kenapa jatah Makan bulan ini Rp1.540.000?"), sesuai prinsip 09 §1.4.

## 5. Layar
| Layar | Isi |
|---|---|
| **Keuangan** (tab bawah) | Sisa uang bulan ini, bar alokasi, penjelasan pembagian gaji, daftar pos (sisa, terpakai, peringatan lewat batas), sub-pos saat diketuk, aturan akhir periode |
| **Catat pengeluaran** | Keypad nominal, pilih pos (dengan sisa masing-masing), catatan opsional, pratinjau "sisa setelah ini, ±Rp…/hari" atau peringatan lewat batas |
| **Atur aturan** | Daftar pos + aturan (`fixed`/`percent`/`remainder`), urutan prioritas, sub-pos, aturan akhir periode, warna. Validasi total 100% |
| **Pemasukan** | Gaji berulang (nominal, tanggal) + pemasukan lain; setiap pemasukan menampilkan hasil pembagiannya |
| **Target** | Daftar target tabungan + progres |
| **Laporan** | Rencana vs realisasi per pos, tren 6 periode, pos yang paling sering lewat batas, ekspor CSV |

- Rute: `/finance`, `/finance/expenses` (daftar uang keluar), `/finance/expense/new`, `/finance/expense/:id` (ubah, hapus), `/finance/rules`, `/finance/income`, `/finance/goals`, `/finance/report`.
- Tombol "Catat pengeluaran" juga ada di Hari Ini.

## 6. Integrasi
| Dengan | Perilaku |
|---|---|
| Hari Ini | Kartu "Sisa jatah hari ini" (pos harian) + tombol catat cepat |
| Jadwal | Pengingat tanggal gajian dan tagihan berulang (dibuat sebagai pengingat di perencana notifikasi, bukan event jadwal yang bisa bentrok) |
| Pengingat malam | Opsional: "Sudah catat pengeluaran hari ini?" pada jam pilihan (default 21:00) |
| AI Coach | **Opt-in terpisah** (`user_settings.coach.includeFinance`, default `false`). Hanya menerima agregat per pos (persen terpakai, lewat batas ya/tidak), tidak pernah daftar transaksi atau catatan |
| Ruang Tim | **Tidak ada.** Keuangan tidak pernah terlihat oleh anggota tim mana pun |

## 7. Privasi & Keamanan
- Semua tabel memakai RLS `user_id = auth.uid()` (pola lama), 4 policy, tes pgTAP.
- Tidak ada koneksi ke rekening bank atau e-wallet di v1: input manual.
- Ekspor CSV hanya disimpan ke perangkat pengguna.
- Fitur ini tidak memberi saran investasi. Teks UI menghindari kata seperti "sebaiknya investasikan".

## 8. Data (draf: SQL final ditulis di rencana Fase 5D dan diuji pgTAP)
| Tabel | Kolom penting | Catatan |
|---|---|---|
| `finance_pockets` | `id`, `user_id`, `parent_id` (nullable), `name`, `color`, `rule` (`fixed`/`percent`/`remainder`), `rule_value bigint` (rupiah atau basis poin 0–10000), `priority`, `is_daily`, `rollover` (`carry`/`to_goal`/`reset`), `rollover_goal_id`, `is_archived`, timestamps, `deleted_at` | Persen disimpan sebagai basis poin (50% = 5000) agar tetap bilangan bulat |
| `finance_incomes` | `id`, `user_id`, `amount bigint > 0`, `received_on date`, `kind` (`salary`/`other`), `note`, `allocation jsonb` (hasil pembagian saat dicatat), timestamps, `deleted_at` | `allocation` disimpan agar mengubah aturan tidak mengubah sejarah |
| `finance_expenses` | `id`, `user_id`, `pocket_id`, `amount bigint > 0`, `spent_at timestamptz`, `note`, timestamps, `deleted_at` | FK `(pocket_id, user_id)` |
| `finance_transfers` | `id`, `user_id`, `from_pocket_id`, `to_pocket_id`, `to_goal_id`, `amount bigint > 0`, `kind` (`manual`/`rollover`), `period_start date`, timestamps, `deleted_at` | Baris `rollover` ber-id deterministik |
| `finance_goals` | `id`, `user_id`, `name`, `target_amount bigint > 0`, `due_date`, `is_done`, timestamps, `deleted_at` | Terkumpul = Σ transfer masuk |

```jsonc
// user_settings.finance
{ "enabled": true, "currency": "IDR", "payday": 25, "salaryAmount": null,
  "eveningReminder": { "enabled": false, "time": "21:00" }, "dailyRoundTo": 500 }
```

- Setiap tabel mengikuti CLAUDE.md §8: `user_id`, `created_at`, `updated_at` + trigger, `deleted_at`, RLS + 4 policy, index `(user_id, updated_at)`, FK komposit, tes pgTAP.
- Semua tabel ikut sync engine biasa (LWW per baris, offline-first).

## 9. Platform
Sama di Android, Windows, dan Web (murni UI + data, tanpa kode native). Bisa dipakai offline.

## 10. Bukan Cakupan v1
Sinkron rekening bank/e-wallet, foto struk (OCR), banyak mata uang, investasi/aset, keuangan bersama pasangan atau tim, utang-piutang.

## 11. Definition of Done (Fase 5D)
- [x] Migration 5 tabel + `user_settings.finance` + RLS + pgTAP hijau; `pnpm db:types`
- [x] `allocate.ts`, jatah harian, dan penutupan periode dengan TDD (semua kasus §3.5, §4)
- [x] Layar Keuangan, Catat pengeluaran, Atur aturan, Pemasukan, Target, Laporan + CSV
- [x] Kartu Hari Ini + pengingat gajian/tagihan/malam
- [x] Navigasi bawah baru (09 §3): Keuangan menggantikan Buku, Buku pindah ke Lainnya
- [ ] Offline lalu online tanpa kehilangan data (uji manual, `docs/manual-tests/fase-5d-keuangan.md`, menunggu pemilik); [x] dua perangkat menutup periode tanpa duplikat (tes: id deterministik + index unik pgTAP)

## 12. Penghasilan Tidak Tetap (tambahan 2026-12-25, About #178)
- Pengaturan awal bertanya "Uangmu masuk seperti apa?". Pilihannya **Tetap** (bawaan, tidak ada yang berubah untuk pengguna lama) atau **Tidak tetap**. Bisa diganti di Pengaturan › Keuangan.
- **Periode** untuk yang tidak tetap adalah bulan kalender. Pertanyaan gaji, gaji bulanan, dan pengingat gajian tidak ditampilkan.
- **Aman dipakai per hari** = `sisa pos harian ÷ coverDays`, selalu dihitung dari hari ini.
- **Contoh pembagian:** Kebutuhan 60, Simpanan bulan sepi 20, Keinginan 10, Sedekah 10. Sakelar "Saya berdagang" menyisihkan Modal lebih dulu; sisanya dibagi dengan perbandingan yang sama.
- **Pakai simpanan** ditawarkan saat sisa pos harian kurang dari kebutuhan `coverDays ÷ 4` hari, menurut rata-rata belanja 30 hari terakhir. Uang hanya pindah setelah pengguna memilih nominalnya (`finance_transfers`, `kind = 'manual'`).
- **Data:** `user_settings.finance.incomeType` (`fixed`/`irregular`), `coverDays` (7/14/30), `bufferPocketId`. Tanpa migration.
- **Laporan:** pos induk memuat sub-posnya. "Lewat batas" hanya dihitung dari periode yang sudah selesai.
