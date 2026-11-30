# 📜 History — Riwayat Pembuatan & Commit

> Entri **terbaru di atas**. Diperbarui setiap tugas yang menghasilkan commit (lihat `CLAUDE.md` §3.1).
> Format: tanggal · fase · judul → dibuat/diubah → commit → catatan.

---

## 2026-12-01 · Pra-Fase · Blueprint dibuat
**Dibuat/diubah:**
- `blueprint.md`: blueprint utama (visi, keputusan teknologi, sinergi fitur, roadmap 11 fase, risiko)
- `CLAUDE.md`: aturan kerja Claude Code
- `PROMPTS.md`: prompt siap tempel per fase
- `README.md`: kerangka README profesional
- `docs/blueprint/01–10`: spesifikasi arsitektur, database, 6 fitur, UI/UX, testing & rilis
- `docs/blueprint/sql/`: draf skema SQL + tiruan Supabase + uji perilaku
- `AllInThis/`: History, About, Tech, Condition (versi awal)

**Commit:**
- _(belum ada: repo belum diinisialisasi; commit pertama dilakukan di Fase 0B)_

**Catatan:** Skema SQL diuji di PostgreSQL 16 dengan tiruan `auth`/`storage`: 24 tabel, 93 policy RLS, 28 skenario perilaku lulus. Dua bug ditemukan dan diperbaiki saat pengujian: (1) menghapus event yang tertaut alarm gagal karena constraint, sehingga alarm kini dinonaktifkan otomatis; (2) check-in milik event yang dihapus bisa bentrok di index unik, sehingga index dipecah dan riwayat tetap tersimpan.
