# 🛠 Tech — Teknologi, Struktur File, Skema Database

> Diperbarui setiap ada dependensi, folder, migration, atau kontrak native baru (lihat `CLAUDE.md` §3.3).
> **Status: Fase 0A–6 (termasuk 5B–5D) selesai, semuanya di `main`** (diperbarui 2026-12-18). Baris bertanda _(Fase N)_ masih rencana.
> **Lingkungan pengembangan:** MacBook Apple Silicon (macOS 26.6) sejak 2026-12-18 (About #114); sebelumnya laptop Windows. Status tool di Mac: `Condition.md` §9.

## 1. Teknologi
| Lapisan | Teknologi | Versi terpasang |
|---|---|---|
| Runtime & paket | Node.js, pnpm workspaces | Node 24.24.0 di Mac (min. 22, `.nvmrc` 24), pnpm 12.25.1 |
| Bahasa | TypeScript (strict), Rust, Kotlin | TypeScript 6.0.3 (dikunci di bawah 6.1 karena typescript-eslint), rustc 1.98.1 (di Windows; belum dipasang di Mac), Kotlin (lewat Android Gradle Plugin) + KSP 2.3.15 |
| Build web | Vite, @vitejs/plugin-react; vite-plugin-pwa (+ workbox-build, workbox-window) untuk buka tanpa internet | 8.4.0, 6.3.0; 2.0.0 (7.4.1, 7.4.1) |
| UI | React, React Router (SPA, mode data), Tailwind CSS (+ @tailwindcss/vite), radix-ui, class-variance-authority, tailwind-merge, tw-animate-css, lucide-react | 19.3.1, 8.5.3, 4.3.5, 1.8.1, 0.7.1, 3.7.1, 1.4.0, 1.84.0 |
| Font | @fontsource-variable/plus-jakarta-sans (di-host sendiri); landing: Excalifont, disalin dari paket Excalidraw (lisensi OFL 1.1) | 5.3.0 |
| State & validasi | TanStack Query, Zustand, Zod (skema 24 tabel + user_settings di packages/core) | 5.108.4, 5.1.0, Zod 4.6.7 |
| ID | uuid (v7 terurut waktu, v5 deterministik dengan namespace tetap) | 14.0.3 |
| Jadwal (core) | rrule (ekspansi pengulangan), adhan (waktu sholat, parameter Kemenag) | 2.8.1, 4.4.6 |
| i18n | i18next, react-i18next (id utama, en) | 27.2.10, 18.0.3 |
| Offline | Dexie + dexie-react-hooks (outbox, outbox_dead, sync_cursors, kv; `kv.local-data-owner` = pemilik data lokal; `kv.sync.last-at` = waktu sinkron terakhir; v3: whiteboard_drafts, whiteboard_scene_cache, whiteboard_file_cache; v6: whiteboard_frames, whiteboard_frame_cache) | 4.4.7, 4.4.0 |
| Backend | Supabase: PostgreSQL 17 (lokal), Auth email+sandi (PKCE), Storage; @supabase/supabase-js; Supabase CLI (devDependency, config.jsonc); Realtime; **Edge Functions** (Deno 2, `coach-weekly`, `storage-cleanup`, `assistant`, `verify_jwt=false`); pg_cron + pg_net + Vault (cron Coach & pembersih Storage) | supabase-js 2.119.2, CLI 3.4.0, edge-runtime 1.79.5 lokal |
| Waktu | date-fns, @date-fns/tz, rrule, adhan | _(Fase 3)_ |
| Board | @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities (DnD); react-markdown (deskripsi kartu, tanpa HTML mentah) | 6.3.1, 10.0.0, 3.2.2; 10.1.0 |
| Grafik | Digambar sendiri: `shared/DayColumns.tsx` (batang per hari atau jam), `FocusGarden.tsx` + `Plant.tsx` (kebun fokus, SVG), `FocusMap.tsx`, `FocusHoursChart.tsx`. Recharts masih terpasang tetapi tidak diimpor lagi (About #233) | recharts 3.11.3 |
| Animasi | gsap + @gsap/react (ScrollTrigger) & lenis: hanya landing; motion: animasi mikro aplikasi | 3.15.1, 2.1.2, 1.3.30, 15.0.1 |
| Workspace | @excalidraw/excalidraw | 0.18.1 (font di-host sendiri di `/excalidraw-assets/`, tanpa Xiaolai) |
| Editor buku sendiri | @tiptap/core · pm · starter-kit · extension-list · extension-table | 3.35.3 (MIT); dimuat saat sebuah buku dibuka |
| Rumus | mathlive · mathjax | 0.111.4 (MIT) · 3.2.2 (Apache-2.0); dimuat saat lembar Rumus dibuka, tersedia offline |
| Reader | PDF: react-pdf + pdfjs-dist (worker, cMaps, font, wasm, ICC di-host sendiri), @tanstack/react-virtual (virtualisasi halaman). EPUB: **foliate-js disalin** ke `src/vendor/foliate-js` (bukan npm, About #54) + fflate untuk membaca ZIP & metadata | react-pdf 11.1.0, pdfjs-dist 6.5.438, @tanstack/react-virtual 3.14.32, fflate 0.8.3, foliate-js commit `78914ae` (2026-12-06) |
| Android | @capacitor/core, @capacitor/android, @capacitor/cli (compileSdk/targetSdk 37, minSdk 26), @capacitor/local-notifications 9.0.0, @capacitor/filesystem 9.0.0, @capacitor/share 9.0.2 (ekspor file); Room 2.8.5, DataStore, WorkManager (Lazy Guard, Fase 6); **Wake Up (Fase 8):** CameraX 1.7.0, ML Kit face-detection 16.1.7 (model bundled); `abiFilters` arm64-v8a + armeabi-v7a _(ML Kit pose, MediaPipe, dan model EfficientDet dihapus 2026-12-21, About #132)_ | 9.0.0 |
| Windows | Tauri 2 (`tauri` crate fitur `tray-icon`, tauri-plugin-log, tauri-plugin-notification 2.8.1, tauri-plugin-dialog 2.9.0, tauri-plugin-single-instance 2.5.5, tauri-plugin-autostart 2.7.0, @tauri-apps/cli, @tauri-apps/api); Guard: crate `windows` 0.62.2 (Win32, hanya Windows), chrono 0.4.46 + chrono-tz 0.10.4, uuid 1.29 (v4), tempfile (tes) | tauri 2.13, tauri-build 2.8, CLI/API 2.13.0, Rust edition 2024 (rust-version 1.92) |
| AI | Claude API lewat `npm:@anthropic-ai/sdk@^0` di Edge Function (structured outputs `output_config.format`, effort `low`); model dari secret `AI_MODEL` = `claude-haiku-5-5` (About #133). Logika Coach dibundel dari core dengan Vite library mode (`pnpm coach:bundle`, About #134) | Haiku 5.5; bundle ±256 KB (Zod ikut) |
| AI Asisten | Gemini `gemini-3.5-flash-lite` lebih dulu bila `GEMINI_API_KEY` ada (alamat berformat OpenAI, dibaca 2027-01-01), lalu DeepSeek `deepseek-flash` lewat AriaRouter (`https://router.ariaseta.com/v1`, format OpenAI) dengan `fetch` di Edge Function `assistant` (mode JSON, tanpa mode berpikir, foto sebagai data URL). Logikanya di `packages/core/src/assistant` | API DeepSeek, dibaca 2026-12-31 |
| Testing | Vitest (+ @vitest/coverage-v8), React Testing Library, user-event, jest-dom, jsdom, cargo test; fake-indexeddb, pgTAP; **Playwright** (E2E web, Chromium); JUnit, Robolectric _(bertahap)_ | 5.1.2, 16.3.3, 14.6.13, 8.0.0, 31.0.1, fake-indexeddb 6.2.8, @playwright/test 1.65.2 |
| Tooling | ESLint (flat config) + typescript-eslint + react-hooks + react-refresh, Prettier, GitHub Actions | 10.16.0, 8.74.0, 7.1.1, 0.5.8, Prettier 3.10.1 |

## 2. Struktur File

### 2.1 Yang sudah ada (sampai Fase 7)
```
lazy-breaker/
├── .github/workflows/ci.yml · db.yml · windows.yml   lint → typecheck → test → build web · migration + pgTAP + cek tipe + E2E Playwright ·
│                                        windows-latest: cargo test + clippy + installer NSIS (artifact)
├── eslint.config.js                aturan lapisan (01 §2) + Prettier
├── package.json · pnpm-workspace.yaml · tsconfig.base.json · .editorconfig · .gitattributes · .nvmrc
├── supabase/
│   ├── config.jsonc                konfigurasi lokal (auth, redirect, sandi min 8, konfirmasi email)
│   ├── migrations/                 35 migration (lihat §3)
│   ├── functions/                  _shared/coach-core.js · assistant-core.js (bundle core, jangan diedit) · assistant/index.ts (Asisten) · coach-weekly/index.ts (adaptor Deno) · storage-cleanup/index.ts (pembersih file yatim)
│   ├── tests/                      pgTAP: 000_setup + 26 file (284 tes)
│   └── seed.sql
├── apps/app/
│   ├── index.html                  skrip anti-kilatan tema gelap
│   ├── vite.config.ts · vite-plugin-package-assets.ts (aset pdf.js ke /pdfjs/, font Excalidraw ke /excalidraw-assets/) ·
│   │                           vite-plugin-tauri-csp.ts (CSP Tauri sebagai <meta> untuk test:e2e:csp) · vitest.config.ts
│   │                               · playwright.config.ts · capacitor.config.ts · vercel.json · .env.example
│   ├── brand/                      logo asli pemilik (sumber semua ikon)
│   ├── scripts/generate-icons.js   `pnpm --filter @lazy-breaker/app icons`: favicon, ikon & splash Android, ikon Windows
│   ├── e2e/                        Playwright: books.spec.ts, schedule.spec.ts, global-setup/teardown (akun admin uji, bersih-bersih),
│   │                               support/ (app: masuk/onboarding/keluar, local-supabase: hanya localhost, make-pdf, test-data + Mailpit)
│   ├── android/                    proyek Android (Capacitor): MainActivity.kt, flavor play/sideload, KSP + Room,
│   │                               app/src/main/java/.../guard/ (Lazy Guard, lihat §4 Fase 6), res/ (layout blokir,
│   │                               guard_strings id/en), app/src/test/.../guard/ (JUnit atas fixture bersama)
│   ├── src-tauri/                  Tauri 2: src/{main,lib,tray,scheduler,export}.rs, tauri.conf.json (CSP), capabilities/,
│   │                               icons/; src/guard/ (Lazy Guard Windows, lihat §4 Fase 7)
│   └── src/
│       ├── app/                    AppRoot (layar "Server belum dikonfigurasi"), Providers, router, RequireAuth, FirstSync, PersonalLiveHost (bel Realtime pribadi → sync), layout/nav-items (+ Ruang Tim),
│       │   │                       PlatformProvider + use-platform, RouteErrorFallback
│       │   ├── data/               services (env + Supabase), AuthService, DataProvider (sync terjadwal),
│       │   │                       hooks (useSession, useRepository, useProfile, useSyncStatus), ui-settings, push-soon (kirim 2 detik setelah berubah), device
│       │   ├── layout/             AppShell, Sidebar, BottomNav, MoreSheet, OfflineBanner, nav-items
│       │   ├── stores/ui-store.ts  tema, bahasa (Zustand + persist "lb-ui")
│       │   └── theme/use-theme.ts
│       ├── features/schedule/      routes/ (Subpages: jadwal baru, rincian, ubah; MeetingPages; /schedule dialihkan ke tab Jadwal;
│       │                           PrayerSettingsPage = /settings/prayer), components/ (SchedulePanel = tab Jadwal, PrayerSettings + PrayerTimesSheet + SleepSettings + ReminderSettings = isi Pengaturan, ZoneNote = pertanyaan zona waktu, ReminderCard, TodayFlow = alur hari (Rail + TodayNow + yang berikutnya),
│       │                           TodayNotes, Note, OccurrenceItem, CalendarViews, CalendarNav, ConflictSection, ConflictList,
│       │                           NewSchedule, EditSchedule, DraftEditor + WhenFields = satu formulir, FirstSchedule = contoh jadwal pertama, MarkOccurrence, ScopeSheet),
│       │                           lib/ (hooks, use-today, settings, draft, prefill = isian awal, calendar-address = tampilan & tanggal di alamat, actions, describe, links, time, use-checkin)
│       ├── features/today/         TodayPage menyusun bagian dari fitur lain: schedule (TodayNow + SkyScene/TodayNext/Notes), productivity (AddTaskButton, TrackTime + TrackCard = lingkaran pencatat waktu,
│       │                           TodayProgress, TodayTasks), guard (TodayLeisure), finance (TodayFinance), spaces
│       │                           (TeamPresenceCards) + components/GettingStarted dan lib/use-getting-started (Mulai di sini)
│       ├── features/productivity/  routes/ (FocusPage = tab Jadwal, Tugas, Buku lewat ?view=; TeamPage = /spaces/:id, LogPage = /focus/log, BoardPage = pengalih alamat papan, StatsPage,
│       │                           FocusSettingsPage = /settings/focus), components/ (Waktu: TimerPanel, RunningPanel, TodayFocus, LogPanel, TimeLog, BreakSwitch, TimerHost + TimerBar · Tugas: ClimbHero + MountainScene + TodayCount = pendakian tugas hari ini, TasksPanel, QuickTask, TaskList, SpaceBoard = papan di Produktif dan tim · TeamHome = halaman tim,
│       │                           BoardView, CardTile, CardHost + CardDetail + CardForm = rincian di tempat · FocusSettings, TargetSettings, ActivityTypes, TypeSheet = /settings/focus), lib/ (counting = "dihitung untuk target", timer-store, break-reminders, use-idle-watch, card-draft, use-task-list, board-actions, …)
│       ├── features/books/         routes/ (BookNotesPage = /books/notes, BookDetail, Reader), components/ (ReadingPanel = bacaan di tab Buku, BooksView,
│       │                           CatalogSheet (kelola katalog, admin), AdminPasswordForm, BookCover, AnnotationList, CatalogForm, ReaderLoader,
│       │                           PdfReader, EpubReader, ReaderParts, ReaderToolbar, ReaderSettingsPanel, NotesPanel,
│       │                           OutlinePanel (PDF), TocPanel (EPUB), SearchPanel, SelectionPopup),
│       │                           lib/ (hooks, ui-settings, add-book, admin-confirm, book-file, metadata PDF/EPUB, pdfjs,
│       │                           epub-loader, epub-sanitize, epub-style, reader-search, progress-store,
│       │                           use-reader-progress, use-reading-session, use-reader-chrome), books.test.tsx
│       ├── features/notices/       halaman /notices, panel & lonceng Pemberitahuan (About #264)
│       ├── features/search/        components/SearchSheet (lembar, Ctrl/⌘ K), lib/search (cari di Dexie, tanpa server)
│       ├── features/settings/      routes/ (Settings = daftar bagian, General, Reminders, Account = Akun & data, Permissions, Help), components/ (SectionList, EmailSheet, PasswordSheet,
│       │                           ZoneRow, SignOutRow, RejectedChanges, ExportRow, Question), lib/ (use-section-notes = pilihan yang sedang berlaku per bagian, use-save-state = keadaan penyimpanan, rejected = nama perubahan yang ditolak, use-phone-permissions = 8 izin Android, export-account, appearance)
│       ├── features/landing/       routes/LandingPage (/welcome, hanya web), components/ (HeroScene = bukit, ayunan, dan langit sesuai jam, Features = jalan setapak,
│       │                           Devices = laptop dan HP berisi tampilan asli, LandingSections = unduhan dan penutup, Sketch = gambar dan bingkai goresan),
│       │                           lib/ (sky-path = letak matahari, day-line = sisa hari, use-landing-motion), paper.css = tema kertas, assets/ (art.json, kertas.webp,
│       │                           bintik.webp, huruf: `node apps/app/brand/landing/generate.js`; app-*.webp = tampilan aplikasi: `e2e/landing-shot.spec.ts`)
│       ├── features/notebooks/     buku sendiri: routes/NotebookPage, components/ (BookEditor = layar buku, PageView = satu halaman, TextBox, BoxFrame, InkLayer, BookToolbar,
│       │                           NotebookTile + NotebookCover = buku di rak kayu (shared/Plank, shelf-class), NewNotebook, ShareSheet, PrintBook), lib/ (book-session = simpan + Urungkan, images = gambar offline), notebooks.css
│       ├── features/spaces/        routes/ (SpacesPage = daftar tim, InvitePage, InviteByIdPage), components/ (JoinByLink, TeamPanel = panel anggota + pengaturan, TeamSettings, MemberFaces = foto bertumpuk, MyInvites, SpaceBadge, · **5C:** routes/TrackingPage, components/(SpaceLiveHost, MemberStatus = titik status di baris anggota, TeamReportSection, TeamPresenceCards), lib/live-store
│       │                           CreateSpaceSheet, InviteSection, InviteConsent, TokenInvite, SpaceEventsHost,
│       │                           PendingInviteRedirect, SelectField), lib/ (hooks, team-link, errors, pending-invite, use-join-space)
│       ├── features/team-money/    keuangan tim (About #251): components/ (TeamMoneyPanel, EntrySheet, ProjectSheet), lib/use-team-money; dimuat saat tab Keuangan tim dibuka
│       ├── features/workspace/     routes/ (EditorPage), components/ (WhiteboardTile = papan di rak, NewWhiteboard = buat + buka berkas, WhiteboardEditor, LayersPanel + LayerActions, StylePanel + StyleFields, PenOverlay, NewWhiteboardSheet,
│       │                           RenameSheet, TableSheet, FormulaSheet, SaveIndicator, ExportSheet, WhiteboardThumbnail,
│       │                           FramePicker, FrameCover, BlobImage, DesignPanel), lib/ (design-items, saver, hooks, actions, linked-frame,
│       │                           use-whiteboard-session, use-pending-flush, scene-signature, use-is-dark, template-icons,
│       │                           render: PNG/SVG/thumbnail, export: ekspor & impor, excalidraw-assets,
│       │                           formula-engine: MathLive + MathJax, formula-keys: isi papan ketik), workspace.test.tsx
│       ├── features/finance/       **5D:** routes/ (FinancePage, HistoryPage, ExpensePage, IncomePage, RulesPage = Pembagian uang, GoalsPage, ReportPage,
│       │                           FinanceSettingsPage = /settings/finance), components/ (FinanceSync, TodayFinance, FinancePanel, PocketShelf + MoneyJar = rak toples, PocketSheet, MoveSheet = semua pemindahan uang,
│       │                           HistoryRows, ExpenseForm, IncomeForm, AmountHead + Keypad, SharingForm + PocketRuleSheet, GoalItem + GoalSheet, SpendingBars, MonthBars, SalaryFields, FinanceReminders = di /settings/reminders, …),
│       │                           lib/ (format rupiah, use-finance, pockets, goals, entry-text, actions, rules-draft); data uji di src/test/finance-data.ts
│       ├── features/guard/         routes/ (GuardPage = halaman Alarm & Kunci: AlarmOverview dari wakeup (AlarmHero + AlarmDial = jam beker), LockSection, SilenceSection; GuardStatsPage = Waktu Santai;
│       │                           GuardAppsPage, GuardSetupPage, GuardSettingsPage = /settings/guard), components/ (GuardSync + dialog Fokus dihentikan, GuardSetup, AppsStep,
│       │                           AppRow + AppLimitSheet, WeekStats, AllowanceRows, RuleSection dan bagian pengaturannya, SilenceSheet + SilencePicker, BlockRoot + BlockScreenView = layar blokir
│       │                           Windows di /block), lib/ (sync, use-guard-sync, use-sound-sync, use-guard-data, silence, summary, apps,
│       │                           ui-store, block)
│       ├── features/wakeup/        routes/ (AlarmEditPage = /wakeup/new dan /wakeup/:id, WakeSetupPage = izin alarm, MorningPage = layar pagi), components/ (WakeSync, AlarmOverview,
│       │                           AlarmEditor + AlarmForm, MuteSheet, WakeHistory, WakePermissionNotice, AlarmSettings, WakeSetup, TodayAlarm, TodayMuted),
│       │                           lib/ (hooks, alarm-draft = isian dan nilai awalnya, describe = kalimat "kapan berbunyi", format, sync, use-wake-sync, preview-sound)
│       ├── vendor/foliate-js/      salinan resmi foliate-js (tidak diubah) + stub + .d.ts; README berisi SHA-256
│       ├── features/<modul>/       index.ts (rute) + routes/*Page.tsx: today, schedule, productivity,
│       │                           workspace, books, guard, wakeup, coach, settings,
│       │                           auth (masuk/daftar/lupa/reset), onboarding (selamat datang + 4 langkah)
│       ├── shared/                 LinkRows (sekelompok tautan pengaturan), use-back-to (tujuan tombol Kembali), RowArrow, time-zones + ZoneSelect (zona waktu dengan nama kota), Headline (angka besar di awal halaman), Bar (bilah halus), Fold (baris yang bisa dilipat), Page + PageHeader + PAGE_CLASS (maks. 1280 px), SplitLayout (masuk/daftar/onboarding terbagi di PC), use-string-list (daftar i18n), ChoiceGroup (default/tabs/list), ListControls (ListToolbar, SearchField, SortSelect), SaveBar + use-focus-error (Simpan yang selalu terlihat, isian salah disorot), SheetActions (tombol di kaki lembar), ToggleChip, undo-store (pesan singkat, Urungkan opsional), use-is-dark, PictureHead (judul atau angka di samping gambar) + pictures/ (gambar tiap topik, CabinScene, BalloonScene), SectionPicture, SettingRows (SelectRow, DateRow, TextRow, …), DayColumns (batang per hari dengan bacaannya), SetupStep + use-steps (langkah izin di alamat `?step=`), AskBeforeLeaving (tanya sebelum membuang isian), AppOnlyNotice (yang hanya bekerja di aplikasi), with-current (nilai lama tetap ada di daftar pilihan)
│       │                           ComingSoon, SubPage, FullscreenPage, UnsupportedOnPlatform, ChoiceGroup (varian tabs),
│       │                           useFormField (validasi blur-dulu), useMediaQuery
│       ├── i18n/                   id.json (utama), en.json, index.ts
│       └── test/                   setup, renderApp (auth & server palsu), FakeAuth, fake-books (Storage & katalog palsu)
└── packages/
    ├── core/src/                   time/ (toLocalDay, jam dinding zona waktu: zonedDateTimeToInstant, addDays, …), schedule/ (kejadian, · teamtrack/ (5C: idle, status anggota, laporan, CSV) · finance/ (5D: periode gajian, allocate, saldo pos, penutupan, pengingat, laporan)
    │                               sholat, bentrok + splitConflicts (dekat/nanti), groupSteps, RRULE, rangkaian, edit berulang, rencana notifikasi),
    │                               sky/ (skyAt: letak matahari dan bulan menurut jam), ids/ (newId v7, deterministicId v5), schemas/ (Zod 26 tabel + settings
    │                               + online: book_catalog, app_admins), books/ (lokasi, progres, sesi membaca, rects, pustaka),
    │                               productivity/ (posisi DnD, sesi/pomodoro/pengaman 4 jam, agregat harian/target/CSV, progress = 7 hari + pembandingnya, 12 minggu, jam fokus, skor harian,
    │                               kartu: status tenggat, filter, checklist, completed_at, pengingat tenggat; finishSessionPatch, slug jenis aktivitas, bahan skor dari jadwal, alarm, dan kunci),
    │                               workspace/ (format .blb + cleanScene, gabung per elemen + judul salinan konflik, waktu menyunting, skeleton + 6 template, tabel, lapisan, inspect = ukuran/rata/gaya, vector + path-edit + shapes + combine = pena dan gabung bentuk)
    ├── db/src/                     local/ (Dexie, outbox, table-meta), sync/ (engine, gateway, dead-letter), remote/ (+ whiteboard-remote, spaces-remote), whiteboard/ (penyimpan .blb, images: gambar Storage + cache, frames: sampul kartu dari bingkai),
    │                               (Supabase client & gateway), repo/ (repository, useLiveRows), database.types.ts,
    │                               testing.ts (FakeGateway); test/integration/ (uji Supabase lokal)
    ├── platform/src/               detect, capabilities, create-platform, ports/* (+ book-files, block-screen), adapters/{web,android,desktop}
    │                               (desktop: tauri, guard, idle, block-screen)
    └── ui/src/                     components/{menu (titik tiga),panel,section (Section + ListRow),button,card,badge,sheet (SheetContent `desktop`, SheetHeader),
                                    tooltip,separator,skeleton,empty-state,text-field,choice-dialog,confirm-dialog}, styles/theme.css
```
Paket internal diekspor sebagai **source TypeScript** (`"exports": "./src/index.ts"`), tanpa langkah build.

### 2.2 Rencana lengkap
```
lazy-breaker/
├── AllInThis/            History.md · About.md · Tech.md · Condition.md
├── apps/app/             React app
│   ├── android/          Capacitor Android (Kotlin: guard/, wakeup/)
│   ├── src-tauri/        Tauri (Rust: tray.rs, scheduler.rs, export.rs, guard/ ✅)
│   ├── vite-plugin-offline.ts      service worker web `sw.js` (hanya build produksi, About #159)
│   ├── public/notification-click.js ketukan notifikasi, dipakai sw.js & notification-sw.js
│   ├── public/notification-sw.js   service worker notifikasi untuk Chrome Android (About #145)
│   ├── public/excalidraw-assets/
│   └── src/{app, features/{today,schedule,productivity,workspace,books,guard,wakeup,coach,auth,settings}, i18n}
├── packages/
│   ├── core/             time · schedule · guard · productivity · wakeup · workspace · ids · schemas · fixtures
│   ├── db/               supabase client · dexie · sync · repositories · database.types.ts
│   ├── platform/         ports · adapters/{web,android,desktop}
│   └── ui/               komponen design system gaya Garis Ukur (About #163, aturan di docs/gaya-desain.md; theme.css: palet biru + langit + putih (About #271), warna alam di token `--day-*`, `--night-*`, `--plant-*`, `--petal-*`, `--jar-*`, `--clock-*`, `--mail-*` (About #272), `--peak-*`, `--trail-*`, `--wood*`, `--done` (About #273), token panel `--ink-panel-*` lewat kelas `ink-panel`, garis `--tick*`, warna data `--series-*`, sudut 8 dan 10 px, lencana 4 px (About #165); varian Tailwind `can-hover:` untuk perangkat bermouse, dipakai sidebar)
├── supabase/             config.toml · migrations/ · functions/coach-weekly/ · functions/storage-cleanup/ · tests/ · seed.sql
├── docs/blueprint/       01–12 + sql/
├── docs/manual-tests/    langkah uji manual per fase (fase-3-jadwal.md)
└── .github/workflows/    ci.yml · db.yml · android.yml · desktop.yml
```

## 3. Skema Database (ringkas)
Sumber: [`docs/blueprint/02-database.md`](../docs/blueprint/02-database.md). Setelah Fase 1, bagian ini diringkas dari migration yang sebenarnya.

| Tabel | Kolom penting | Relasi |
|---|---|---|
| `profiles` | timezone, day_start_time, latitude, longitude | 1:1 auth.users |
| `user_settings` | schedule, guard, productivity, wakeup (+ `sickModeUntil`), coach, ui (jsonb; `ui.reader` = pengaturan baca EPUB, `ui.highlightLabels`; bentuk di 02-database §5) | 1:1 auth.users |
| `devices` | platform, name, capabilities, last_seen_at | → guard_apps, app_usage_daily, guard_events, wake_alarms |
| `spaces` | kind (`personal`/`team`), name, color, settings; `user_id` = pembuat | 1 Ruang Pribadi per akun (dibuat trigger pendaftaran); → space_members, boards, whiteboards, activity_sessions |
| `space_members` | space_id, user_id, role (owner/admin/editor/viewer), consented_at, joined_at | unik (space_id, user_id); Ruang Pribadi hanya 1 anggota; RLS isi ruang memakai `is_space_member(space_id, min_role)` |
| `space_invites` | space_id, user_id (pengundang), email (null = tautan), role (admin/editor/viewer), token_hash (SHA-256), expires_at, max_uses, used_count, revoked_at | **5B, tidak disinkronkan** (online saja). Dibuat lewat RPC `create_space_invite`; dibaca & dicabut owner/admin |
| `card_comments` | space_id, card_id, user_id (penulis), body, mentions uuid[] | **5B.** FK (card_id, space_id); semua anggota (termasuk viewer) boleh berkomentar; ubah/hapus hanya penulis |
| `card_attachments` | space_id, card_id, user_id, name, url **atau** file_path, mime_type, size_bytes | **About #249.** FK (card_id, space_id); anggota melihat, editor ke atas menambah/menghapus; tautan hanya http(s); berkas di bucket `card-files` `{space_id}/{card_id}/…` (10 MB) |
| `space_projects` | space_id, user_id (pembuat), name, budget (rupiah, null) | **About #251.** Semua anggota melihat; tulis: admin ke atas |
| `space_money` | space_id, user_id (pencatat), project_id (null = Umum), card_id, kind (in/out), amount, entry_date, note, receipt_path/name/type | **About #251.** FK (project_id, space_id) dan (card_id, space_id), set null; tulis lewat `can_write_space_money`: admin semuanya, editor hanya `in` miliknya; nota di bucket `space-receipts` `{space_id}/{user_id}/…` (10 MB, gambar/PDF) |
| `space_activity` | space_id, user_id (pelaku), kind, ref_table, ref_id, payload | **5B.** Hanya ditambah, ditulis trigger (kartu dibuat/dipindah/selesai/ditugaskan, komentar, anggota masuk/keluar/dikeluarkan/ganti peran); dibaca anggota |
| `events` | kind, start_date, start_time, duration_minutes, rrule, until_date, anchor_event_id, anchor_offset_minutes, priority, guard_mode, reminder_offsets | self (step → anchor), → event_exceptions, checkins, wake_alarms |
| `event_exceptions` | event_id, occurrence_date, action, new_start_time | → events |
| `checkins` | source, event_id, prayer, occurrence_date, status | → events (set null) |
| `activity_types` | slug, name, weight, is_productive | → goals, cards, activity_sessions |
| `goals` | activity_type_id, period, target_minutes | → activity_types |
| `boards` · `board_columns` · `cards` | **space_id**, position, is_done_column, wip_limit, due_at, checklist, labels, linked_* (termasuk `linked_whiteboard_frame_id`), assignee_id | board → kolom → kartu, FK komposit `(…, space_id)`; anggota membaca, editor ke atas menulis |
| `activity_sessions` | **space_id**, activity_type_id, card/book/whiteboard_id, source, started_at, ended_at, paused_seconds, active_seconds, idle_seconds, idle_kept_seconds | 1 sesi berjalan per pengguna; dibaca pemilik atau owner/admin ruang; **5C:** di ruang tim wajib `card_id` (trigger `activity_sessions_z_require_team_card`), mulai/selesai/idle dicatat ke `space_activity` |
| `books` · `reading_progress` · `book_annotations` | format, source (`catalog` saja), **catalog_id**, file_path (`catalog/…`), cover_path, total_pages · location, percent, finished_at, **device_id** · kind, location, color | buku → book_catalog (restrict) & progres/anotasi; progres → devices (set null) |
| `book_catalog` _(online saja)_ | title, author, format, file_path (`catalog/{id}.{format}`), cover_path, file_size_bytes, total_pages, created_by, deleted_at | tabel bersama: semua pengguna login membaca; tulis hanya admin yang baru memasukkan password (`is_confirmed_app_admin()`, ≤ 15 menit) |
| `app_admins` _(online saja)_ | user_id | admin pertama lewat SQL, berikutnya lewat `admin_set_admin()`; dicek `is_app_admin()` |
| `space_meetings` · `space_meeting_replies` | space_id, title, timezone, start_date, start_time, duration_minutes, rrule, until_date, location, link · meeting_id, answer (`yes`/`maybe`/`no`) | Penyunting ke atas mengubah rapat; tiap anggota hanya menulis jawabannya sendiri |
| `notebooks` · `notebook_pages` | space_id, title, template, cover, linked_event_id, linked_meeting_id · notebook_id, chapter, title, position, content (`{boxes}`), plain_text | Anggota membaca, Penyunting ke atas menulis; layar di `features/notebooks` |
| `whiteboards` · `whiteboard_files` | **space_id**, scene_path (`.blb` di Storage), scene (lama), version, thumbnail_path, lock_user_id, lock_expires_at · storage_path | RPC `save_whiteboard_file` (+ `save_whiteboard` lama); trigger pelindung isi; pembuat dan Editor ruang boleh menyimpan |
| `design_components` | name (1–80), content `{width, height, spot?, elements, files}` (paling besar 500.000 byte) | Komponen saya di panel Rancang; pribadi, bukan milik ruang tim |
| `whiteboard_frames` | **space_id**, whiteboard_id, element_id (`*` = seluruh papan), name, width, height, image_path, image_dark_path, content_hash, scene_version, removed_at | bingkai papan yang dipakai kartu; cards → whiteboard_frames (`on delete set null`); anggota membaca, editor ke atas menulis |
| `guard_apps` | device_id, app_id, category, is_limited, daily_cap_minutes | → devices |
| `app_usage_daily` | device_id, usage_date, app_id, foreground_seconds | unik per perangkat+hari+app |
| `quota_ledger` | ledger_date, delta_minutes, reason, ref_id | 1 base/hari |
| `guard_events` | device_id, occurred_at, kind, app_id | log |
| `wake_alarms` · `wake_logs` | time_mode, alarm_time, repeat_days, linked_*, challenges · scheduled_for, dismissed_by | alarm → log |
| `coach_reports` | period_start, period_end, metrics (agregat `coachMetricsSchema` v1), summary (kosong = template), wins, patterns (jsonb array, Fase 9), suggestions (+ `state` applied/dismissed per saran), suggested_base_quota_minutes, status new/accepted/dismissed, model (null = template); unik `(user_id, period_start)` | insert hanya oleh service role (Edge Function) |
| `assistant_limits` | satu baris untuk semua: money_access, plans_access (off/admin/all), photos_per_day, messages_per_day, monthly_budget_micros. Tanpa policy; hanya lewat fungsi |
| `assistant_usage` | (user_id, usage_date) → jumlah foto, pesan, dan biaya (sepersejuta dolar). Tanpa isi percakapan; pemilik hanya bisa membaca |
| `assistant_quotas` | user_id → photos_per_day, messages_per_day; jatah khusus satu orang. Tanpa policy; hanya lewat fungsi |
| `admin_actions` | actor_id, target_id, action, detail; riwayat tindakan admin. Tanpa policy; hanya lewat fungsi |
| `finance_goals` | name, target_amount, due_date, is_done | target tabungan |
| `finance_pockets` | parent_id (maks. 2 tingkat), rule (fixed/percent/remainder), rule_value (rupiah / basis poin), priority, is_daily, due_day, rollover (carry/to_goal/reset), rollover_goal_id, is_archived | pos & sub-pos |
| `finance_incomes` | amount, received_on, period_start, kind (salary/other), allocation (JSON hasil pembagian) | 1 gaji per periode |
| `finance_expenses` | pocket_id, amount, spent_at, note | → pos |
| `finance_transfers` | from/to_pocket_id, to_goal_id, amount, kind (manual/rollover), period_start | 1 penutupan per pos+periode |
| View | `v_daily_productivity`, `v_daily_quota` | security_invoker |

**Storage:** `book-files` (maks 50 MB, PDF/EPUB), `book-covers` (maks 5 MB, JPEG/PNG/WebP): file di folder `catalog/` (baca: semua pengguna login; tulis: admin terkonfirmasi). `whiteboard-files`, `avatars`: privat, path `{user_id}/…`. Whiteboard: `{pengunggah}/{board}/scene-v{n}-{acak}.blb`, `frame-{acak}.png` (sampul kartu), `thumb-v{n}-{acak}.png`, `img-{fileId}.{ext}` (About #88); anggota ruang membaca berdasarkan id papan di folder kedua (About #176).
**Migration** (`supabase/migrations/`, diterapkan berurutan; isinya identik dengan 02-database §6). Migration 1–35 **sudah diterapkan ke project cloud** (2 terakhir pada 2026-12-31, 12 sebelumnya pada 2026-12-29; 1–16 pada 2026-12-06, ruang & whiteboard & ruang tim 2026-12-07, tracking tim 2026-12-10, keuangan 2026-12-14); jangan diedit lagi, ubah skema lewat migration baru:

| File | Isi |
|---|---|
| `20261201000001_core.sql` | `set_updated_at()`, profiles, user_settings, devices |
| `…02_schedule.sql` | events (+ trigger anchor), event_exceptions, checkins (+ trigger, index unik parsial) |
| `…03_productivity_base.sql` | activity_types, goals |
| `…04_books.sql` | books, reading_progress, book_annotations |
| `…05_workspace.sql` | whiteboards, whiteboard_files, RPC `save_whiteboard` |
| `…06_boards_sessions.sql` | boards, board_columns, cards, activity_sessions (+ satu sesi berjalan) |
| `…07_guard.sql` | guard_apps, app_usage_daily, quota_ledger (+ index idempoten), guard_events |
| `…08_wakeup.sql` | wake_alarms (+ trigger alarm yatim), wake_logs |
| `…09_coach.sql` | coach_reports |
| `…10_rls.sql` | RLS + 4 policy per tabel (93 total), trigger updated_at, index `(user_id, updated_at)` |
| `…11_views.sql` | v_daily_productivity, v_daily_quota (security_invoker) |
| `…12_signup.sql` | `handle_new_user()`: profil, settings, 7 jenis aktivitas, Papan Utama + 3 kolom |
| `…13_storage.sql` | 4 bucket privat + policy folder `{user_id}/…` |
| `…14_updated_at_on_insert.sql` | `updated_at` diisi server juga saat INSERT |
| `20261206000001_book_catalog.sql` | app_admins + `is_app_admin()`, book_catalog (RLS 4 policy admin), `reading_progress.device_id` + FK komposit, batas ukuran & MIME bucket buku/sampul |
| `20261207000003_team_spaces.sql` | **Fase 5B (di cloud sejak 2026-12-07, About #99):** skema `private` (fungsi internal), penjaga anggota baru (tepat satu owner, anggota hanya lewat undangan, admin tak bisa menyentuh owner, hapus ruang hanya owner), `space_invites` + RPC `create_space_invite`/`preview_space_invite`/`my_space_invites`/`accept_space_invite`/`accept_space_invite_by_id`/`decline_space_invite`/`leave_space`/`transfer_space_ownership`/`space_member_profiles`, `card_comments`, `space_activity` + trigger riwayat, assignee wajib anggota aktif, mantan anggota tetap melihat baris keanggotaannya |
| `20261210000001_team_tracking.sql` | **Fase 5C (di cloud sejak 2026-12-10, About #103):** trigger sesi ruang tim wajib kartu (`TEAM_SESSION_CARD_REQUIRED`), `log_session_activity` (jenis riwayat `session_started/finished`, `idle_discarded/kept`), `guard_space_settings` (`idleMinutes` bulat 1–30, `SPACE_IDLE_MINUTES_INVALID`), tabel ruang tim (boards, board_columns, cards, card_comments, activity_sessions, space_activity, space_members) masuk publication `supabase_realtime`, `is_space_topic_member(topic)` + 2 policy `realtime.messages` (kanal privat `space:{id}`) |
| `20261214000001_finance.sql` | **Fase 5D (di cloud sejak 2026-12-14):** `user_settings.finance`; finance_goals, finance_pockets (trigger `finance_pockets_one_level`, FK induk komposit), finance_incomes (index unik 1 gaji/periode), finance_expenses, finance_transfers (index unik 1 rollover per pos+periode); RLS 4 policy per tabel |
| `20261207000002_whiteboard_blb.sql` | **Fase 5 (di cloud sejak 2026-12-07):** `whiteboards.scene_path`, RPC `save_whiteboard_file(id, title, scene_path, base_version, thumbnail_path)`, trigger `whiteboards_protect_scene` (scene/scene_path/version/thumbnail hanya lewat RPC, penanda `lb.whiteboard_save`), `save_whiteboard` lama ikut memakai penanda |
| `20261207000001_spaces.sql` | **Fase 4:** spaces, space_members, `space_role()`/`is_space_member()`/`personal_space_id()`, `space_id` di board/kolom/kartu/whiteboard/file/sesi + backfill ke Ruang Pribadi, FK komposit `(…, space_id)`, trigger `fill_space_id` (klien lama tetap bisa menyimpan) & `guard_space_row`, kolom 5B/5C (assignee, kunci whiteboard, idle), RLS keanggotaan, `handle_new_user` baru |
| `20261221000001_coach_cron.sql` | **Fase 9 (BELUM di cloud):** `coach_reports.wins`/`patterns` (+ check array), extension `pg_cron` & `pg_net`, `public.coach_weekly_tick()` (security definer; baca `coach_function_url` & `coach_cron_secret` dari Vault, POST dengan `x-cron-secret`; tidak bisa dipanggil anon/authenticated), job `coach-weekly` `5 * * * *` |
| `20261222000001_catalog_server_delete_time.sql` | **(BELUM di cloud):** trigger `book_catalog_server_deleted_at`: `deleted_at` katalog = `now()` server saat pertama dihapus, tidak bisa ditimpa, `null` memulihkan (About #146) |
| `20261222000002_catalog_files_hidden_when_deleted.sql` | **(BELUM di cloud):** `public.catalog_object_active(name)` (security definer, tanpa anon); policy `lb_catalog_objects_select` = admin atau baris katalog aktif sesuai nama file (About #148) |
| `20261223000001_storage_cleanup.sql` | **(BELUM di cloud):** `public.storage_orphans(grace, limit)` (service role saja), `public.storage_cleanup_tick()` (Vault `storage_cleanup_function_url` / `storage_cleanup_cron_secret`), job `storage-cleanup` `15 3 * * 0` (About #151) |
| `20261224000001_personal_realtime.sql` | **(BELUM di cloud):** 19 tabel pribadi masuk publication `supabase_realtime` (events, event_exceptions, checkins, activity_types, goals, books, reading_progress, book_annotations, whiteboards, finance_* ×5, user_settings, wake_alarms, quota_ledger, coach_reports, profiles); `devices` & log tidak (About #153) |
| `20261225000001_wake_emergency.sql` | **(BELUM di cloud):** `wake_logs.dismissed_by` menerima `emergency` (About #169) |
| `20261225000002_whiteboard_frames.sql` | **(BELUM di cloud, wajib sebelum versi aplikasi ini dipakai dengan cloud):** tabel `whiteboard_frames`, `cards.linked_whiteboard_frame_id`, anggota ruang membaca berkas papan, `save_whiteboard_file` menerima Editor, `storage_orphans` mengenali gambar bingkai (About #176) |
| `20261225000003_profiles.sql` | **(BELUM di cloud, wajib sebelum versi aplikasi ini dipakai dengan cloud):** `profiles.headline/bio/cover/show_stats`, `space_member_profile(space, user)`, `can_see_avatar(path)` + policy `lb_avatars_select_teammate` (About #179) |
| `20261225000004_space_meetings.sql` | **(BELUM di cloud, wajib sebelum versi aplikasi ini dipakai dengan cloud):** `space_meetings`, `space_meeting_replies` + realtime (About #180) |
| `20261225000005_notebooks.sql` | **(BELUM di cloud, wajib sebelum versi aplikasi ini dipakai dengan cloud):** `notebooks`, `notebook_pages` + trigger `notebook_page_before_write` (gabung per kotak, isi `plain_text`), bucket `notebook-files` (5 MB, gambar), `storage_orphans` mengenal bucket itu (About #182) |
| `20261225000006_profile_books.sql` | **(BELUM di cloud, wajib sebelum versi aplikasi ini dipakai dengan cloud):** `space_member_profile` menambah `books_written` (jumlah buku yang ditulis; hanya bila anggota mengizinkan angkanya terlihat) |
| `20261225000007_design_components.sql` | **(BELUM di cloud, wajib sebelum versi aplikasi ini dipakai dengan cloud):** tabel `design_components` (Komponen saya) + RLS pemilik + Realtime (About #192) |
| `20261229000001_card_attachments.sql` | `card_attachments`, bucket `card-files` + `can_use_card_file`, `storage_orphans` mengenal lampiran, realtime |
| `20261229000002_space_money.sql` | `space_projects`, `space_money`, `can_write_space_money`, bucket `space-receipts` + `can_use_space_receipt`, `storage_orphans` mengenal nota, realtime |
| `20261231000001_assistant.sql` | `user_settings.assistant`, `assistant_limits`, `assistant_usage`, fungsi jatah `assistant_reserve`/`assistant_settle` (server), `assistant_status()` (pengguna), `assistant_admin_summary()`/`assistant_set_limits()` (admin) (About #279) |
| `20270101000001_admin_users.sql` | `assistant_quotas`, `admin_actions`, fungsi `admin_users`, `admin_user`, `admin_set_quota`, `admin_set_admin`, `admin_set_disabled` (About #283). |
| `20270102000001_assistant_access.sql` | `assistant_limits.money_access`/`plans_access` menggantikan `enabled`, fungsi `assistant_access` (server), ringkasan admin memuat jatah perorangan, `assistant_set_limits` berparameter baru (About #286). **Belum di cloud** |
| `20261206000002_catalog_admin_upload.sql` | `is_confirmed_app_admin()` (klaim `amr` password ≤ 15 menit); book_catalog berbasis file; books wajib dari katalog (`catalog_id`); policy storage folder `catalog/`; `book-files` 50 MB; trigger `created_by` (selalu pengunggah), batas judul 300 / penulis 200 |

**Tes database:** `supabase/tests/` (pgTAP, 36 file, 451 tes). Helper di `000_setup.test.sql` membuat schema `tests` yang hanya ada di database lokal/CI.

**Tipe:** `packages/db/src/database.types.ts` (hasil `pnpm db:types`). `schema-drift.check.ts` membuat typecheck gagal jika nama tabel/kolom Zod berbeda dari database.

## 4. Kontrak Native
**Sudah ada (Fase 0B):** antarmuka TypeScript kelima port (`NotificationsPort`, `GuardPort`, `WakeAlarmPort`, `IdlePort`, `SecureStoragePort`) di `packages/platform/src/ports`. Adapter web sudah berfungsi; Guard/WakeAlarm di web melempar `PlatformUnsupportedError`. Adapter android/desktop sementara memakai adapter web. Tray Windows: menu "Buka Lazy Breaker" dan "Keluar" (`src-tauri/src/tray.rs`).

**Fase 2:** `BookFilesPort` (`get`, `put`, `remove`, `keys`, `size`, `clear`) untuk file buku yang tersedia offline. Adapter web memakai IndexedDB `lazy-breaker-files` (store `book_blobs`); Android & Windows sementara memakai adapter web yang sama. Dikosongkan saat keluar akun.

**Fase 3 (pengingat):** `NotificationsPort` = `setup(texts)` (channel & label tombol dari i18n), `checkPermission`, `requestPermission`, `checkExactAlarm`, `openExactAlarmSettings`, `replacePlan(items)` (ganti seluruh rencana, idempoten), `cancelAll`, `onAction` (`tap`/`done`/`snooze`/`skip` + `data.key` = kunci kejadian).
- Android: `@capacitor/local-notifications`, channel `jadwal`/`sholat`/`rangkaian`/`uang`/`tugas`/`ruang`/`coach` (importance 4/4/5/4/4/3/3), tipe aksi `lb-reminder` (Selesai, Tunda, Lewati), `lb-task` (Tandai selesai), `lb-bill` (Catat sudah dibayar), `largeIcon` `res/drawable-nodpi/ic_notice_*.png`, `allowWhileIdle`, ikon `res/drawable/ic_stat_lb.xml`. Izin dari manifest plugin: `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`.
- Tauri: `notifications_replace_plan(items: {id, title, body, atMs}[])`, `notifications_cancel_all()`. Rencana disimpan di `<app data>/reminders.json`; thread latar memeriksa tiap 15 detik.

**Pemberitahuan (About #264):** `kv.notices.log` = pengingat yang sudah lewat 14 hari terakhir dan yang direncanakan, `kv.notices.read` = `{before, ids}`; keduanya per perangkat. Kabar tim dibaca langsung dari `space_activity`, saran dari `coach_reports`. Pengingat tugas membawa `data.href`. Pengingat tagihan membawa `data.amount`. `NotificationActionEvent.shown` = judul dan isi yang tampil, dipakai Tunda. Adapter Android memasang satu pendengar native lalu meneruskannya ke semua (About #269).

**Fase 5B (notifikasi ruang tim):** `NotificationsPort.showNow({id, channel, title, body, data})` menampilkan seketika tanpa mengubah rencana; diam bila izin belum diberikan (web). Channel baru `ruang` (Android importance 3). Tauri: `notifications_show_now(title, body)`. Data tap: `kind: 'space'`, `spaceId`, `boardId`, `cardId` (pengingat jadwal mengabaikannya). Batas riwayat yang sudah dinotifikasi disimpan di kv `spaces.notifiedAt`.
- Tundaan (Tunda 5 menit) disimpan di localStorage `lb-reminder-snoozes` dan ikut dipasang ulang bersama rencana.
- Papan tulis: perubahan yang belum jadi draf saat halaman mati dicatat di localStorage `lb:board-draft:{akun}:{papan}` (`packages/core/src/workspace/draft-note.ts`), dipulihkan `saver.open`/`restore`, dan dihapus saat keluar dari akun (About #197).
- Papan terakhir tiap ruang disimpan di localStorage `lb-tasks` (About #243, #257).
- Timer Produktif: status jeda, konfirmasi "masih jalan", dan interaksi terakhir per sesi disimpan di localStorage `lb-timer` (About #76); sesinya sendiri ada di `activity_sessions` sejak mulai.

**Fase 5C (idle & Realtime):**
- `IdlePort` = `getIdleSeconds()`, `lastInputAt()`, `onActivity(cb({at, previous}))`. Web: keydown/pointerdown/pointermove/wheel/touchstart/scroll + `visibilitychange` (saat terlihat), notifikasi maks. 1×/detik. Android (Fase 6) & Windows (`idle_seconds`, Fase 7) mengikuti kontrak yang sama.
- `SpaceRealtime.join(spaceId, handlers)` → `SpaceLive` (`track(status)`, `leave()`): kanal privat `space:{id}`, Presence (`PresencePayload`: kartu, jam mulai, idle/jeda) + `postgres_changes` tabel ruang tim yang hanya memicu `engine.syncNow()`. Tes memakai `FakeSpaceRealtime` (`packages/db/src/testing.ts`).

**Fase 5 (ekspor file):** `FileExportPort.save({name, mimeType, data: Blob})` → `'saved' | 'shared' | 'cancelled'`.
- Web: unduhan lewat `<a download>`.
- Android: `Filesystem.writeFile` ke `Cache/exports/{waktu}/{nama}` lalu `Share.share({files})`; folder `exports` dibersihkan sebelum ekspor berikutnya. Batal di lembar bagikan = `cancelled`.
- Tauri: `save_file_as(name, data: number[]) -> bool` (`src-tauri/src/export.rs`): dialog "Simpan sebagai" dengan filter ekstensi, lalu tulis file pilihan pengguna; `false` = dibatalkan.

**Fase 6 (Lazy Guard Android):**
- `GuardPort` (`packages/platform/src/ports/guard.ts`): `isSupported`, `getPermissionStatus` (`usageAccess`, `overlay`, `notifications`, `ignoringBatteryOptimizations`), `openPermissionSettings(usageAccess|overlay|notifications|battery|appDetails)`, `getDeviceInfo`, `listInstalledApps` (kategori + ikon base64 48 px), `getProtectedApps`, `applyConfig(GuardNativeConfig v1)`, `start`, `stop`, `getStatus`, `pullUsage(since)` → `{usage, events, interruption, cursor}`, `testBlock` (60 detik), `onEvent` (`guardEvent`), `onNavigate` (`guardNavigate`, rute dari layar blokir). Web/desktop: `isSupported() = false`.
- Kontrak konfigurasi: `guardNativeConfigSchema` (`packages/core/src/guard/native-config.ts`), versi 1: aplikasi dilindungi + selalu diizinkan, aplikasi terbatas + batas harian, jendela kunci 48 jam (focus/strict, alasan event/prayer/sleep), Lazy Lock, darurat, peringatan, jatah hari ini & perkiraan besok. Kotlin membacanya di `GuardJson.kt`.
- Native (`.../lazybreaker/guard/`): `GuardPlugin` (jembatan JS), `GuardService` (FGS `specialUse`, tick 1/3 detik), `DecisionEngine` (salinan `decideBlock`), `GuardConfig`/`GuardState`, `UsageTracking` (`ForegroundTracker`, `TickClock`), `UsageDatabase` (Room: `usage_daily`, `guard_event`), `GuardStore` (DataStore), `GuardEvents`, `BlockActivity` + `BlockOverlay` + `BlockTexts`, `GuardNotifications` (channel `guard_status`, `guard_alerts`), `GuardPermissions`, `BootReceiver`, `GuardHealth` (WorkManager 15 menit), `AppCatalog`. Log tag `LazyGuard`.
- Penjelasan tiap file dengan analogi Laravel: README → *Cara kerja Kotlin Lazy Guard*.

**Fase 7 (Lazy Guard Windows):**
- `GuardPort` desktop (`packages/platform/src/adapters/desktop/guard.ts`) memanggil perintah Tauri dengan kontrak yang sama dengan Android. `isSupported()` = true hanya di Windows. Method baru `pickApp()` (Android/web: tidak didukung). Izin selalu `true` (Windows tidak punya izin runtime); `openPermissionSettings` tidak melakukan apa-apa.
- Perintah Tauri (`src-tauri/src/guard/commands.rs`): `guard_get_permission_status`, `guard_get_device_info`, `guard_list_installed_apps` (jendela aktif + pintasan Start Menu, kategori preset game), `guard_get_protected_apps`, `guard_pick_app` (dialog pilih `.exe`; `null` = batal, exe dilindungi ditolak), `guard_apply_config(json)` (GuardNativeConfig v1), `guard_start` (+ autostart on), `guard_stop` (+ autostart off, event `service_stopped`/user), `guard_get_status`, `guard_pull_usage(since)` → `{usage, events, interruption, cursor}` (tumpang tindih 2 menit), `guard_test_block` (60 detik), `guard_block_state`, `guard_block_close`, `guard_emergency_unlock`, `guard_open_route(route)`, `idle_last_input_at` (ms epoch input terakhir seluruh Windows).
- Event Tauri: `guard://event` (GuardEventRecord), `guard://block` (BlockScreen atau `null`), `guard://navigate` (rute untuk jendela utama).
- `BlockScreenPort` (`packages/platform/src/ports/block-screen.ts`): `isSupported`, `current`, `onChange`, `close`, `emergencyUnlock`, `openRoute`. Hanya desktop; web/Android tidak didukung.
- `IdlePort` desktop: baca `idle_last_input_at` tiap 1 detik; di luar Tauri kembali ke idle web.
- Rust `src-tauri/src/guard/`: `decision.rs` (salinan `decideBlock`, fixture bersama), `config.rs` (parse GuardNativeConfig), `model.rs`, `engine.rs` (tick → efek: blokir, minimalkan, tutup paksa, peringatan, tray), `usage.rs` (TickClock 5 detik, ReopenTracker 3×/5 menit), `store.rs` (`<app data>/guard.json`, tulis atomik, simpan 35 hari), `catalog.rs` (exe dilindungi, preset kategori), `os.rs` (trait OS + Noop untuk non-Windows), `win.rs` (Win32, `#[cfg(windows)]`), `service.rs` (thread 1 detik, jendela `block`), `texts.rs` (teks tray/toast/dialog Indonesia).
- Jendela: `main` (tersembunyi saat start; ✕ = sembunyikan ke tray) dan `block` (rute `/block`, layar penuh, selalu di atas). Argumen `--autostart` = mulai tanpa jendela.
- CSP produksi & dev di `tauri.conf.json` (`app.security`); diuji dengan `pnpm test:e2e:csp` (About #122).

- `WakeAlarmPort` (`packages/platform/src/ports/wake-alarm.ts`, About #125): `isSupported`, `getPermissionStatus` → `{exactAlarm, fullScreenIntent, notifications, camera}`, `openPermissionSettings(type)`, `applyConfig(config)` (konfigurasi `WAKE_CONFIG_VERSION = 1` dari `buildWakeNativeConfig`), `getStatus` → `{configGeneratedAt, next}`, `testRing({alarmId?, seconds, sound?, volumePercent?})` (dua yang terakhir untuk tombol Dengarkan), `pullLogs(since)` → `{logs, cursor}` (divalidasi `wakeLogRecordSchema`), event `onDismissed({logId})`. Adapter Android: plugin Capacitor **`WakeAlarm`** (`openPermissionSettings({type})`, `applyConfig({config})`, `pullLogs({since})`, listener `wakeDismissed`). Web/Windows: tidak didukung (daftar alarm tetap bisa diedit).
- `PrintPort.print(title)` (`ports/print.ts`, About #183): web dan Windows `window.print()`, Android plugin `Print` (`.../lazybreaker/print/PrintPlugin.kt`, `PrintManager` + adapter WebView, folio 215 × 330 mm).
- `SoundModePort` (`ports/sound-mode.ts`, About #169, Android saja): `isSupported`, `hasAccess`, `openAccessSettings`, `applyConfig(config)` (`SOUND_CONFIG_VERSION = 1` dari `buildSoundConfig`, 7 hari). Kotlin `.../sound/`: `SoundModePlugin` (nama Capacitor `SoundMode`), `SoundController` (aturan Jangan Ganggu sendiri; mode dering untuk getar), `SoundReceiver` (awal/akhir jadwal, boot), `SoundStore`, `SoundPlan` (keputusan murni, JUnit). Izin `ACCESS_NOTIFICATION_POLICY`. Kunci `kv`: `sound-config-applied`.
- `user_settings.guard.allowedNames` = `{id aplikasi: nama}`, supaya daftar "Selalu boleh dibuka" menulis nama aplikasinya di semua perangkat (tidak dikirim ke AI Coach); `user_settings.guard.autoSilence` = `{enabled, categories, events, allowStarredCalls, allowRepeatCallers}`; `user_settings.wakeup.alarmMute` = `{until, mode}` atau `null`.
- Kunci Dexie `kv` Wake Up: `wake-config-applied` (sidik konfigurasi terakhir), `wake-pull-cursor`.

- Kotlin `android/app/src/main/java/.../wakeup/` (About #130): `WakeAlarmPlugin` (nama Capacitor `WakeAlarm`, izin runtime `camera` & `notifications`), `WakeScheduler` (`setAlarmClock`, aksi `com.oktapratama.lazybreaker.wakeup.RING`, URI `lazybreaker://wake/<id>[/snooze]`), `AlarmReceiver`, `WakeBootReceiver` (boot, `MY_PACKAGE_REPLACED`, `TIMEZONE_CHANGED`, `TIME_SET`, `SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED`), `RingService` (FGS `mediaPlayback`, notifikasi 4310 kanal `wake_ring` dengan full-screen intent), `AlarmActivity` (di atas layar kunci), `WakeStore` (`<files>/wake.json`), logika murni `WakeConfig`, `AlarmPlanner`, `WakeLogBook`, `RingPolicy`, `MathChallenge`, `ChallengePlan`, `ToneSynth`. Tag log: `adb logcat -s LazyWake:*`.

- Tantangan wajah: `CameraChallengeRunner` (CameraX Preview + ImageAnalysis `KEEP_ONLY_LATEST`, kamera depan, ML Kit Face Detection) dengan logika murni `FaceLiveness`, `StallWatch`, `DarkWatch` (`ChallengeGuards.kt`). Frame ditutup setelah dianalisis, tidak disimpan/dikirim. `ChallengePlan` hanya mengenal `face` & `math`; jenis lain → matematika (About #132).

### Edge Function `coach-weekly` (Fase 9)
- `POST` dengan `Authorization: Bearer <JWT pengguna>` → 201 `{status:'created', reportId, source:'ai'|'template'}` · 409 `{status:'exists', reportId}` · 403 `coach_disabled` · 401 · 405.
- `POST` dengan `x-cron-secret` → 200 `{checked, created, failed}` (maks 25 laporan per putaran).
- Aplikasi memanggil lewat `CoachRemote.requestWeeklyReport()` (`packages/db/src/remote/coach-remote.ts`), lalu `engine.syncNow()` untuk menarik laporan.
- Skrip: `pnpm coach:bundle` (root) → `apps/app` `vite build --config vite.coach.config.ts`; hash sumber core di baris ke-2 bundle, dicek `apps/app/src/test/coach-bundle.test.ts`.

### Edge Function `assistant` (13, About #279)
- Secrets: `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL`; opsional `GEMINI_API_KEY`, `GEMINI_FREE`, `GEMINI_MODEL` (About #288).
- Aplikasi versi lama tetap dilayani: tanpa `plans` jawabannya berbentuk lama.
- `POST` dengan JWT pengguna dan `{text, photo, history, pockets, today, locale, money, plans, columns, clock}` → 200 rancangan, pertanyaan, atau tidak terbaca · 401 · 403 belum setuju · 429 jatah habis · 400 bentuk salah · 502 AI gagal (jatah dikembalikan) · 503 kunci belum dipasang.
- Aplikasi memanggil lewat `AssistantRemote` (`packages/db/src/remote/assistant-remote.ts`). Bundlenya ikut dibuat `pnpm coach:bundle`.

### Edge Function `storage-cleanup` (About #151)
- `POST` dengan `x-cron-secret` (pg_cron Minggu 03:15 UTC) → 200 `{dryRun, summary: {<bucket>: {found, removed, failed}}}` · 401 · 405 · 500 `list_failed`.
- Daftar dari RPC `storage_orphans('30 days', 500)`; hapus lewat `storage.from(bucket).remove()` per 100 path. Tanpa `STORAGE_CLEANUP_DRY_RUN=false` hanya mencatat ke log.
- Deploy & uji: `docs/manual-tests/pembersih-file-yatim.md`.

## 5. Variabel Lingkungan
| Nama | Lokasi | Rahasia? |
|---|---|---|
| `VITE_SUPABASE_URL` | apps/app/.env.local | Tidak |
| `VITE_SUPABASE_ANON_KEY` | apps/app/.env.local | Tidak (dilindungi RLS) |
| `VITE_SUPPORT_EMAIL` | apps/app/.env.local / env build web (opsional) | Tidak (tampil ke semua pengguna) |
| `VITE_DOWNLOAD_ANDROID_URL`, `VITE_DOWNLOAD_WINDOWS_URL` | apps/app/.env.local / env build web (opsional) | Tidak (tautan publik; kosong = "Segera hadir") |
| `ANTHROPIC_API_KEY` | Supabase secrets | **Ya** |
| `AI_MODEL` | Supabase secrets | Tidak (`claude-haiku-5-5`) |
| `DEEPSEEK_API_KEY` | Supabase secrets | **Ya** |
| `DEEPSEEK_MODEL`, `DEEPSEEK_BASE_URL` | Supabase secrets (opsional) | Tidak |
| `COACH_CRON_SECRET` | Supabase secrets (Edge Function) + Vault `coach_cron_secret` (nilai sama) | **Ya** |
| `coach_function_url` | Supabase Vault | Tidak (URL fungsi) |
| `STORAGE_CLEANUP_CRON_SECRET` | Supabase secrets (Edge Function) + Vault `storage_cleanup_cron_secret` (nilai sama) | **Ya** |
| `STORAGE_CLEANUP_DRY_RUN` | Supabase secrets | Tidak (hanya `false` yang menghapus; kosong = uji coba) |
| `storage_cleanup_function_url` | Supabase Vault | Tidak (URL fungsi) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Disediakan otomatis di Edge Function | Service role **Ya** (tidak pernah di repo/frontend) |
| `TAURI_SIGNING_PRIVATE_KEY` | Secret CI | **Ya** |
| Keystore Android | Lokal / secret CI | **Ya** |

**Versi aplikasi:** satu sumber di `apps/app/package.json`; dibaca Vite (`VITE_APP_VERSION`), Tauri (`tauri.conf.json`), dan Gradle (`versionName`). `versionCode` Android tetap dinaikkan manual saat rilis.
