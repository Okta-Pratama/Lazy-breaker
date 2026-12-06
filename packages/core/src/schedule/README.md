# `schedule`: logika murni Jadwal (Fase 3)

Spesifikasi: `docs/blueprint/03-fitur-jadwal.md`. Semua fungsi menerima waktu sebagai parameter.

| File | Isi |
|---|---|
| `occurrences.ts` | Ekspansi event (rrule + pengecualian + langkah dari anchor) ke kejadian UTC |
| `prayer.ts` | Waktu sholat Kemenag (`adhan`), jendela sholat, celah |
| `conflicts.ts` | Bentrok + tingkat keparahan, bentrok sholat, saran slot, tidur sehat, utang tidur |
| `rrule-builder.ts` | Pemilih pengulangan ramah ↔ RRULE |
| `routine-chain.ts` | Offset & baris langkah Rangkaian Rutinitas |
| `recurrence-edit.ts` | Ubah/hapus jadwal berulang: ini saja / ini & berikutnya / semua |
| `notifications.ts` | Rencana notifikasi deterministik (horizon 14 hari) |
