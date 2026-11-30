# 🚦 Condition — Kondisi Saat Ini

> Selalu ditulis ulang agar mencerminkan **kondisi terkini** (lihat `CLAUDE.md` §3.4).
> **Terakhir diperbarui:** 2026-12-01

## 1. Fase Aktif
**Pra-Fase: Blueprint selesai.** Berikutnya: **Fase 0A (Kenalan & Audit Insbook)**, gunakan prompt di `PROMPTS.md`.

| Fase | Status |
|---|---|
| 0A Audit Insbook | ⏳ Belum mulai |
| 0B Fondasi | ⏳ |
| 1 Supabase, Auth, Sync | ⏳ |
| 2 Buku | ⏳ |
| 3 Jadwal | ⏳ |
| 4 Produktif | ⏳ |
| 5 Workspace | ⏳ |
| 6 Guard Android | ⏳ |
| 7 Guard Windows | ⏳ |
| 8 Wake Up | ⏳ |
| 9 AI Coach | ⏳ |
| 10 Polish & Rilis | ⏳ |

## 2. Yang Sudah Ada
- Dokumen blueprint lengkap (`blueprint.md`, `docs/blueprint/01–10`, `CLAUDE.md`, `PROMPTS.md`, `README.md`).
- Draf skema SQL yang **sudah diuji** di PostgreSQL 16 dengan tiruan Supabase (`docs/blueprint/sql/`).

## 3. Yang Belum Ada
- Kode aplikasi (belum ada sama sekali).
- Repo git, project Supabase, CI.

## 4. Bug & Keterbatasan yang Diketahui
- Belum ada (belum ada kode).

## 5. ⚠️ Hal yang Perlu Diperhatikan
- **Kebijakan Android berubah tiap versi.** Sebelum Fase 6 dan 8, verifikasi ulang aturan foreground service (`specialUse`), peluncuran dari latar belakang dengan overlay, exact alarm (`SCHEDULE_EXACT_ALARM` vs `USE_EXACT_ALARM`), dan full-screen intent di developer.android.com untuk `targetSdk` yang dipakai.
- **Google Play:** AccessibilityService untuk aplikasi non-aksesibilitas butuh deklarasi + pengungkapan yang jelas. Build `play` tidak memakainya.
- **Merek HP di Indonesia** (Xiaomi, Oppo, Vivo, Realme, Samsung, Infinix/Tecno) agresif mematikan layanan latar belakang. Uji Guard & Wake Up di HP fisik.
- **Waktu sholat:** parameter Kemenag (Subuh 20°, Isya 18°, ihtiyat 2 menit) harus diverifikasi terhadap jadwal resmi.
- **Excalidraw offline:** aset/font wajib di-host sendiri.
- **Rahasia:** jangan pernah commit `.env.local`, service role key, API key Claude, keystore.

## 6. Langkah Berikutnya
1. Pemilik menyiapkan checklist di `blueprint.md` §15 (terutama source Insbook di `legacy/insbook/`).
2. Jalankan **Prompt Fase 0A**.

## 7. Info yang Ditunggu dari Pemilik
- [ ] Source code Insbook (path/URL repo)
- [ ] Merek & versi Android HP yang dipakai untuk uji (mempengaruhi panduan OEM)
- [ ] Konfirmasi kota utama untuk verifikasi waktu sholat (mis. Probolinggo)

## 8. Audit Insbook
_(Diisi di Fase 0A.)_
