# Fase 1 — Supabase, Auth, Sinkronisasi · Rencana Implementasi

> **Untuk agen pelaksana:** WAJIB memakai sub-skill superpowers:executing-plans (atau superpowers:subagent-driven-development). Langkah memakai checkbox (`- [ ]`).

**Tujuan:** Database Supabase lengkap (24 tabel, RLS, tes pgTAP), data lokal offline-first (Dexie + outbox + sync), auth email/sandi, onboarding langkah 1–5, dan halaman status sinkronisasi.

**Arsitektur:** Tiga milestone yang masing-masing bisa diuji sendiri.
- **A · Database:** migration + pgTAP + tipe hasil generate. Butuh Docker.
- **B · Data offline:** `packages/core` (id, skema Zod) dan `packages/db` (Dexie, outbox, sync engine). Diuji dengan `fake-indexeddb` dan **gateway palsu di memori**, jadi tidak butuh Docker dan bisa dikerjakan lebih dulu.
- **C · UI:** auth, onboarding, Pengaturan › Sinkronisasi, penjadwal sync. Memakai Supabase lokal (Docker) atau project cloud.

Sync engine hanya bergantung pada antarmuka `RemoteGateway`. Implementasi Supabase-nya tipis, mirip Repository pattern di Laravel: logika tidak tahu apakah datanya dari Eloquent atau array.

**Tech stack (versi terbaru saat dipasang):** Supabase CLI 3.x (devDependency), PostgreSQL + pgTAP, @supabase/supabase-js 2.x, Zod 4, Dexie 4 + dexie-react-hooks, uuid 14 (v7 dengan `msecs` disuntik, v5), fake-indexeddb 6.

**Spesifikasi:**
- `PROMPTS.md` (Fase 1)
- `docs/blueprint/02-database.md` §1–8 dan `docs/blueprint/sql/{schema-draft,behavior-test}.sql`
- `docs/blueprint/01-arsitektur.md` §4–5, §8
- `docs/blueprint/09-ui-ux.md` §5, §6 (Auth, Pengaturan › Sinkronisasi), §7, §8
- `CLAUDE.md` §7–8

## Batasan Global
- Branch baru `feat/fase-1-supabase-sync`, dibuat dari `feat/fase-0b-fondasi` (yang belum di-merge).
- Perubahan skema **hanya lewat migration** di `supabase/migrations/`. Setiap tabel punya RLS + 4 policy + index `(user_id, updated_at)` (CLAUDE.md §8).
- **Service role key tidak pernah ada di frontend, repo, atau chat.** Frontend hanya memakai URL + anon/publishable key dari `apps/app/.env.local`.
- `packages/core` tetap murni: tanpa Dexie/Supabase, waktu dan sumber acak **disuntikkan**.
- Semua data dari luar (Supabase, Dexie lama) divalidasi Zod dari `packages/core/schemas` sebelum dipakai.
- Semua teks UI lewat i18n (id + en). Tombol diawali kata kerja (09 §8).
- `devices.platform` di database memakai `'android' | 'windows' | 'web'`. Pemetaan dari `PlatformKind` (`desktop` → `windows`) dilakukan di satu fungsi.
- Commit Conventional Commits tanpa `Co-Authored-By`, tanpa push. `AllInThis/History.md` diperbarui setiap commit.

## Fokus Review
1. **Edit offline yang belum terkirim tidak boleh tertimpa pull.** Pull melewati baris yang masih punya antrean outbox (tes di Task 7).
2. **Batas batch pull dengan `updated_at` kembar** tidak boleh melewatkan baris. Cursor memakai pasangan `(updated_at, id)` (tes di Task 7).
3. **Logout di perangkat bersama** harus menghapus seluruh Dexie, termasuk outbox, dan membatalkan notifikasi. Data pengguna A tidak boleh terlihat oleh pengguna B (tes di Task 11).
4. **Env Supabase kosong atau salah** (lupa isi `.env.local`) tidak membuat layar putih. Muncul layar "Server belum dikonfigurasi" dengan langkah perbaikan (tes di Task 10).
5. **Tabel ber-kunci alami** (`reading_progress`, `event_exceptions`, `whiteboard_files`, `guard_apps`, `app_usage_daily`, `coach_reports`, `checkins`, `quota_ledger` mesin) memakai **UUID v5 deterministik**. Dua perangkat yang membuat baris yang sama menghasilkan id yang sama, jadi upsert by `id` tidak menggandakan atau ditolak (tes di Task 5).

---

## Milestone A · Database (butuh Docker Desktop)

### Task 1: Supabase CLI dan `supabase/`

**Files:** `package.json` (root, skrip `db:*` asli), `pnpm-workspace.yaml` (izinkan build script paket `supabase`), `supabase/config.toml`, `supabase/seed.sql`, `.gitignore` (`supabase/.temp/`, `supabase/.branches/`).

**Antarmuka:**
- `db:start` = `supabase start`
- `db:stop` = `supabase stop`
- `db:reset` = `supabase db reset`
- `db:test` = `supabase test db`
- `db:types` = `supabase gen types typescript --local > packages/db/src/database.types.ts`
- `config.toml`:
  - `project_id = "lazy-breaker"`
  - `[auth] site_url = "http://localhost:5173"`
  - `additional_redirect_urls`: `http://localhost:5173/**`, `tauri://localhost/**`, `http://tauri.localhost/**`, `com.oktapratama.lazybreaker://auth-callback`
  - `[auth.email] enable_confirmations = true` (email lokal ditangkap Inbucket/Mailpit)

- [ ] `pnpm add -Dw supabase`, lalu `pnpm exec supabase init`. Sesuaikan `config.toml`.
- [ ] Jalankan `pnpm db:start`. Diharapkan: Studio di http://127.0.0.1:54323 dan API di :54321.
- [ ] Commit: `build(supabase): CLI dan konfigurasi lokal`

### Task 2: Migration dari 02 §6

**Files:** `supabase/migrations/` berisi 13 file berurutan, isinya diambil **apa adanya** dari `docs/blueprint/sql/schema-draft.sql` sesuai urutan 02 §6:
- `20261201000001_core.sql`
- `…02_schedule.sql`
- `…03_productivity_base.sql`
- `…04_books.sql`
- `…05_workspace.sql`
- `…06_boards_sessions.sql`
- `…07_guard.sql`
- `…08_wakeup.sql`
- `…09_coach.sql`
- `…10_rls.sql`
- `…11_views.sql`
- `…12_signup.sql`
- `…13_storage.sql`

`supabase-stub.sql` **tidak** dibawa, karena itu hanya tiruan lokal.

- [ ] Jalankan `pnpm db:reset`. Diharapkan: semua migration diterapkan tanpa error.
- [ ] Cek di Studio: 24 tabel, RLS aktif di semua tabel, 2 view, 4 bucket.
- [ ] Commit: `feat(supabase): migration skema awal 24 tabel`

### Task 3: Tes pgTAP (13 skenario 02 §7)

**Files:**
- `supabase/tests/00_helpers.sql`: fungsi `tests.create_user(id, email)` dan `tests.act_as(id)`, yang mengatur role `authenticated` dan `request.jwt.claims`
- `supabase/tests/01_signup.test.sql` sampai `13_checkin_history.test.sql`: satu file per baris tabel 02 §7

Isi tiap skenario diterjemahkan dari `behavior-test.sql` ke `plan()`/`ok()`/`throws_ok()`/`results_eq()`. Skenario 2 (isolasi) memeriksa **ke-24 tabel**: B tidak melihat baris A dan `update` milik A mengubah 0 baris.

- [ ] Tulis tes. Jalankan `pnpm db:test`. Diharapkan: semua `ok`, 0 gagal.
- [ ] Buktikan tes bisa gagal: hapus sementara satu policy (`drop policy` di transaksi tes), skenario 2 harus gagal, lalu kembalikan.
- [ ] Commit: `test(supabase): 13 skenario pgTAP untuk RLS, constraint, trigger, view`

### Task 4: Tipe hasil generate dan CI database

**Files:** `packages/db/src/database.types.ts` (hasil generate, ikut di-commit), `.github/workflows/db.yml` (10 §3: dipicu perubahan `supabase/**`, lalu `supabase start` → `db reset` → `test db`).

- [ ] Jalankan `pnpm db:types`. Diharapkan: file berisi 24 tabel + 2 view. `pnpm typecheck` hijau.
- [ ] Commit: `build(db): tipe database hasil generate dan workflow db.yml`

---

## Milestone B · Data offline (tanpa Docker)

### Task 5: `packages/core/ids` (TDD)

**Files:** `packages/core/src/ids/{uuid.ts,uuid.test.ts,index.ts}`

**Antarmuka:**
- `newId(nowMs: number, random?: Uint8Array): string` → UUID v7. Waktu disuntik karena core tidak boleh membaca jam.
- `deterministicId(parts: readonly (string | number)[]): string` → UUID v5 dengan namespace tetap `LB_NAMESPACE`, nama = `parts.join(':')`.
- `export const LB_NAMESPACE = '6f0f5c2e-…'`: dibuat sekali dan ditulis apa adanya, tidak boleh berubah selamanya.

Tes:
- v7 dengan `nowMs` sama dan `random` sama menghasilkan id identik.
- v7 dengan `nowMs` lebih besar terurut lebih besar (string compare).
- Format versi 7 benar (`/^[0-9a-f]{8}-[0-9a-f]{4}-7/`).
- `deterministicId(['u1','base','2026-12-01'])` sama di dua pemanggilan, berbeda untuk input berbeda, dan berversi 5.
- `deterministicId([])` melempar error.

- [ ] RED → GREEN. Commit: `feat(core): uuid v7 dan v5 deterministik`

### Task 6: `packages/core/schemas` (Zod)

**Files:**
- `packages/core/src/schemas/settings.ts`: skema JSON `user_settings` 02 §5 dengan `.default()` di setiap field
- `packages/core/src/schemas/tables/*.ts`: satu file per kelompok (`core`, `schedule`, `productivity`, `books`, `workspace`, `guard`, `wakeup`, `coach`)
- `packages/core/src/schemas/sync.ts`: `syncTables` (daftar nama tabel + skema)
- Tes per file

**Antarmuka:**
- Per tabel ada `xxxRowSchema` (bentuk baris dari Supabase/Dexie) dan `type XxxRow = z.infer<…>`. Enum mengikuti `check` di SQL persis (mis. `events.kind`: `routine|recurring|step|once|sleep`).
- `userSettingsSchema` dengan bagian `schedule`, `guard`, `productivity`, `wakeup`, `coach`, dan `ui` (`ui.highlightLabels` dari audit Insbook, `ui.todayCards`, `ui.onboardingCompletedAt`).
- `defaultUserSettings(): UserSettings` = `userSettingsSchema.parse({})`.

Tes:
- `defaultUserSettings()` sama persis dengan nilai contoh 02 §5 (`prayer.method === 'kemenag'`, `guard.baseDailyMinutes === 60`, `productivity.dailyTargetMinutes === 180`, `coach.enabled === false`, dan seterusnya).
- Setiap row schema menerima satu baris contoh dari `behavior-test.sql` dan menolak satu nilai enum yang salah.
- `syncTables` berisi 24 nama tabel dan cocok dengan kunci `Tables` di `database.types.ts`. Dicek lewat tipe (`satisfies`) setelah Task 4. Sebelum itu ditandai `// TODO Task 4`.

- [ ] RED → GREEN. Commit: `feat(core): skema Zod tabel dan user_settings dengan default`

### Task 7: `packages/db`: Dexie, outbox, dan sync engine (TDD)

**Files:**
- `packages/db/src/local/{database.ts,tables.ts}`: Dexie `LazyBreakerDb`
- `packages/db/src/sync/{gateway.ts,engine.ts,merge.ts,cursor.ts}`
- `packages/db/src/sync/fake-gateway.ts`: hanya untuk tes, mensimulasikan trigger `updated_at`, unique index, dan RLS
- Tes: `*.test.ts` dengan `fake-indexeddb/auto`

**Antarmuka:**
- `LazyBreakerDb` (Dexie):
  - Satu store untuk tiap tabel di `syncTables`, index `id, updated_at`
  - `outbox` (`++seq, table, rowId, op: 'upsert', payload, createdAt, attempts`)
  - `outbox_dead` (tambah `error`)
  - `sync_cursors` (`table` → `{ updatedAt, id }`)
  - `kv`
- `interface RemoteGateway`:
  - `upsert(table, rows): Promise<Array<{ id; ok: true } | { id; ok: false; permanent: boolean; message: string }>>`
  - `pullSince(table, cursor, limit): Promise<Row[]>` (urut `updated_at, id`)
  - `stopRunningSession(id, endedAt): Promise<void>`
- `class SyncEngine({ db, gateway, now: () => number })`:
  - `push()`, `pull()`, `syncNow(): Promise<SyncReport>`
  - `status$` (observable: `idle | syncing | offline | error`, `lastSyncedAt`, `pending`, `dead`)
- Aturan 01 §4.4:
  - **LWW:** server menang saat pull, **kecuali** baris dengan antrean outbox.
  - **Error permanen** (RLS, validasi, FK) dipindah ke `outbox_dead`. Error sementara menaikkan `attempts`, lalu dicoba lagi.
  - **Konflik "satu sesi berjalan":** sesi lama dihentikan di `started_at` sesi baru, lalu push ulang.
  - **Soft delete** = upsert `deleted_at`.
  - **Tabel pull-only** (`coach_reports`) tidak pernah di-push kecuali field `status`.

Tes:
1. Buat → outbox → push → outbox kosong → pull → baris lokal memakai `updated_at` server.
2. Perubahan dari "perangkat lain" (diubah langsung di gateway) muncul setelah pull.
3. **Edit offline + baris yang sama berubah di server:** pull tidak menimpa edit lokal yang masih antre. Setelah push, server berisi edit lokal (last write).
4. Pull dengan 3 baris ber-`updated_at` sama dan `limit` 2: ketiga baris tetap terambil.
5. Error permanen masuk `outbox_dead` dan tidak memblokir baris lain. Error sementara tetap di outbox dengan `attempts + 1`.
6. Dua sesi berjalan (dua "perangkat" offline): setelah sync, hanya satu yang `ended_at is null`, dan yang lama berakhir tepat di `started_at` sesi baru.
7. Soft delete tersinkron, dan baris terhapus tidak muncul di query repository.
8. Gateway melempar error jaringan, lalu `status` menjadi `offline`, data lokal utuh, dan sync berikutnya berhasil.

- [ ] RED → GREEN untuk setiap tes. Commit: `feat(db): Dexie, outbox, dan sync engine offline-first` (bisa beberapa commit)

### Task 8: Repository dan hook live query

**Files:** `packages/db/src/repo/{repository.ts,use-live-rows.ts}`, tes.

**Antarmuka:**
- `createRepository<T extends SyncTableName>(db, table, { now, newId })` menghasilkan:
  - `create(input): Promise<Row>`: mengisi `id`, `user_id`, `created_at`, `updated_at` lokal, menulis Dexie + outbox dalam **satu transaksi**
  - `update(id, patch)`
  - `softDelete(id)`
  - `get(id)`
  - `list(filter?)`: tanpa baris `deleted_at`
- `useLiveRows(query: () => Promise<T[]>, deps): T[] | undefined` (dexie-react-hooks).

Tes:
- `create` menulis Dexie dan outbox secara atomik. Jika outbox gagal, baris tidak tersimpan.
- `list` tidak mengembalikan baris yang di-soft-delete.
- Hasil validasi Zod gagal menolak `create` dengan pesan field yang jelas.

- [ ] RED → GREEN. Commit: `feat(db): repository generik dan hook live query`

---

## Milestone C · UI (butuh Supabase lokal atau cloud)

### Task 9: Gateway Supabase dan client

**Files:**
- `packages/db/src/remote/{supabase-client.ts,supabase-gateway.ts}`
- `apps/app/src/app/env.ts`: Zod `VITE_SUPABASE_URL` (url) dan `VITE_SUPABASE_ANON_KEY` (min 20 karakter)

**Antarmuka:**
- `createSupabaseClient({ url, anonKey, storage: SecureStoragePort })`: penyimpanan sesi auth lewat port (01 §5).
- `SupabaseGateway implements RemoteGateway`:
  - Kode error PostgREST `42501`, `23503`, `23514`, `23505`, dan `PGRST*` dianggap permanen.
  - Error jaringan dianggap sementara.

- [ ] Uji integrasi (dilewati otomatis jika Supabase lokal mati): `packages/db/test/integration/gateway.int.test.ts` membuat 2 pengguna, lalu memastikan push/pull dan isolasi RLS berjalan lewat gateway sungguhan. Tambahkan skrip root `test:int` (`pnpm --filter @lazy-breaker/db test:int`). Jalankan dengan `pnpm db:start && pnpm test:int`.
- [ ] Commit: `feat(db): gateway Supabase dan client dengan SecureStoragePort`

### Task 10: Auth

**Files:** `apps/app/src/features/auth/{index.ts,routes/{SignInPage,SignUpPage,ForgotPasswordPage,ResetPasswordPage}.tsx,hooks/useSession.ts,lib/sign-out.ts}`, `apps/app/src/app/AuthGate.tsx`, i18n.

**Antarmuka:**
- Rute baru (ditambahkan ke 09 §3 dan dicatat di Log Keputusan):
  - `/auth/sign-in`
  - `/auth/sign-up`
  - `/auth/forgot`
  - `/auth/reset` (tautan dari email)
- `AuthGate` mengatur ke mana pengguna diarahkan:
  - Tanpa sesi → `/onboarding` (slide selamat datang → akun).
  - Sudah punya sesi tapi `ui.onboardingCompletedAt` kosong → langkah onboarding berikutnya.
  - Selain itu → rute yang diminta.
- `signOut({ db, platform, supabase })`: hapus semua Dexie (`db.delete()` + buka ulang), lalu `platform.notifications.cancelAll()` dan `platform.guard.stop()` jika didukung, lalu `supabase.auth.signOut()`.
- Setelah masuk, sistem melakukan upsert baris `devices` (id = `kv.deviceId`, dibuat sekali per instalasi), lalu `syncNow()`.
- Formulir memakai validasi **blur-first**, label terlihat, pesan error tanpa menyalahkan (09 §8). Error Supabase dipetakan ke teks i18n: email belum dikonfirmasi, sandi salah, email terpakai, jaringan.

Tes (RTL, gateway/auth palsu):
- Tanpa sesi, membuka `/` diarahkan ke onboarding.
- Sandi < 8 karakter menampilkan error setelah blur, bukan saat mengetik.
- Error "Invalid login credentials" menampilkan teks i18n yang ramah.
- `signOut` mengosongkan semua tabel Dexie **dan** outbox, lalu `cancelAll` terpanggil.
- Env kosong menampilkan layar "Server belum dikonfigurasi" berisi langkah `.env.local`, bukan crash.

- [ ] RED → GREEN. Commit: `feat(auth): daftar, masuk, lupa sandi, keluar, registrasi perangkat`

### Task 11: Onboarding langkah 1–5 (09 §5)

**Files:** `apps/app/src/features/onboarding/routes/{WelcomePage,AccountStep,TimezoneStep,ScheduleStep,TargetStep,DoneStep}.tsx`, `features/onboarding/lib/steps.ts`.

**Antarmuka:**
- Langkah:
  1. Selamat datang: 3 slide (masalah, cara kerja, janji privasi).
  2. Akun: memakai form Task 10.
  3. Zona waktu (default `Intl…timeZone`, divalidasi `isValidTimeZone`) dan lokasi: tombol "Pakai lokasi saat ini" lewat Geolocation, opsional, bisa dilewati. Hasilnya disimpan ke `profiles.timezone/latitude/longitude`.
  4. Jadwal dasar: jam tidur dan bangun, disimpan ke `user_settings.schedule.sleep` + `ui.onboardingDraft.sleepTime/wakeTime`. Pembuatan event `sleep` sungguhan di Fase 3.
  5. Target harian: default 180 menit, disimpan ke `user_settings.productivity.dailyTargetMinutes`.
  6. Selesai: `ui.onboardingCompletedAt`, lalu ke Hari Ini.
- Semua penyimpanan lewat repository (offline-first). Draf langkah yang belum selesai disimpan di `kv`, jadi bisa dilanjutkan setelah aplikasi ditutup.

Tes:
- Alur lengkap 1→6 menyimpan nilai yang benar ke Dexie.
- Langkah lokasi bisa dilewati tanpa izin.
- Zona waktu tidak valid ditolak.
- Menutup lalu membuka lagi melanjutkan dari langkah terakhir.

- [ ] RED → GREEN. Commit: `feat(onboarding): langkah 1–5 dan penyimpanan offline`

### Task 12: Penjadwal sync dan Pengaturan › Sinkronisasi

**Files:** `apps/app/src/app/sync/{SyncProvider.tsx,use-sync-status.ts}`, `features/settings/routes/SyncSettingsPage.tsx` (`/settings/sync`), banner offline di `AppShell`.

**Antarmuka:**
- Sync berjalan:
  - saat login
  - saat event `online`
  - setiap 30 detik ketika `document.visibilityState === 'visible'`
  - saat aplikasi kembali ke depan
  - **tidak** paralel (dikunci)
- Halaman Sinkronisasi:
  - status
  - waktu sync terakhir (format relatif, i18n)
  - jumlah antrean
  - daftar `outbox_dead` dengan pesan yang ramah + tombol "Coba lagi" (kembali ke outbox) dan "Buang perubahan"
  - tombol "Sinkronkan sekarang"
- Banner tipis "Offline. Perubahan tersimpan di perangkat dan dikirim saat online." (09 §7).

Tes:
- Event `offline` menampilkan banner. Event `online` memicu `syncNow`.
- Dua pemicu bersamaan hanya menjalankan satu sync.
- "Coba lagi" memindahkan item dead ke outbox.

- [ ] RED → GREEN. Commit: `feat(settings): status sinkronisasi, antrean gagal, banner offline`

### Task 13: Dokumentasi, uji manual, dan verifikasi akhir

- [ ] `pnpm verify` hijau, `pnpm db:reset && pnpm db:test` hijau.
- [ ] README: Instalasi (Docker, `pnpm db:start`, `.env.local`), Struktur Tabel dari migration sungguhan, Testing (`db:test`, `test:int`).
- [ ] AllInThis: Tech.md (tabel, migration, bucket, versi), Condition.md, About.md (rute auth, id deterministik untuk tabel ber-kunci alami, Supabase project), History.md.
- [ ] Langkah uji manual untuk pemilik: sinkron antar dua browser, offline lalu online, logout di perangkat bersama.
- [ ] Review akhir oleh reviewer terpisah, lalu perbaiki Critical/Important.

---

## Definition of Done (PROMPTS.md Fase 1)
- [ ] Tes RLS (pgTAP) dan tes sync hijau
- [ ] Data yang dibuat di satu browser muncul di browser lain (uji pemilik, langkah ditulis)
- [ ] Offline lalu online tidak kehilangan data (uji pemilik + tes otomatis Task 7 #3, #8)
- [ ] AllInThis + README (Struktur Tabel) diperbarui, commit

## Yang perlu disiapkan pemilik
1. **Docker Desktop + WSL 2** sebelum Milestone A: `winget install Docker.DockerDesktop`. WSL 2 sudah ada. Buka Docker Desktop sekali sampai statusnya "running".
2. **Project Supabase cloud** (untuk uji antar perangkat, bisa menyusul setelah Milestone A). Langkah persisnya ditulis di README saat Task 13:
   - Buat project baru `lazy-breaker` di supabase.com, region Singapore. **Simpan password database di password manager**, jangan di chat.
   - Authentication › URL Configuration: isi Site URL dan Redirect URLs sesuai Task 1.
   - Isi `apps/app/.env.local` dengan **Project URL** dan **publishable/anon key** (Settings › API). **Bukan** service role key.
   - Di terminal Anda sendiri: `pnpm exec supabase login`, `pnpm exec supabase link --project-ref <ref>` (password diminta di terminal), lalu `pnpm exec supabase db push`.

## Risiko
- **Docker** membutuhkan virtualisasi aktif di BIOS dan RAM ±4 GB untuk Supabase lokal.
- **Supabase CLI 3.x** mungkin berbeda dari dokumentasi yang saya kenal. Saya ikuti `--help` versi terpasang.
- **24 skema Zod ditulis tangan** bisa menyimpang dari SQL. Tes Task 6 mencocokkannya dengan `database.types.ts`.
- **Katalog Insbook (`book_catalog`)** belum dibuat. Itu menunggu jawaban soal hak PDF dan migrasi data, dan masuk Fase 2.
