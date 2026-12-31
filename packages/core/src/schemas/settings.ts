import { z } from 'zod';

/**
 * Bentuk JSON kolom `user_settings.*` (02-database §5).
 * Setiap field punya default, sehingga baris baru berisi `{}` langsung menjadi pengaturan lengkap.
 * `.prefault({})` (bukan `.default`) supaya objek kosong tetap di-parse dan default di dalamnya terisi.
 */

const minutes = (max = 1440) => z.number().int().min(0).max(max);
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format jam HH:MM');

export const prayerNameSchema = z.enum(['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']);
export type PrayerName = z.infer<typeof prayerNameSchema>;

export const guardModeSchema = z.enum(['none', 'focus', 'strict']);

const prayerSchema = z
  .object({
    enabled: z.boolean().default(true),
    // Parameter Kemenag: subuh 20°, isya 18°, mazhab Syafi'i — verifikasi dengan jadwal resmi.
    method: z.literal('kemenag').default('kemenag'),
    ihtiyatMinutes: z.number().int().min(0).max(10).default(2),
    adjustments: z
      .object({
        subuh: z.number().int().min(-30).max(30).default(0),
        dzuhur: z.number().int().min(-30).max(30).default(0),
        ashar: z.number().int().min(-30).max(30).default(0),
        maghrib: z.number().int().min(-30).max(30).default(0),
        isya: z.number().int().min(-30).max(30).default(0),
      })
      .prefault({}),
    durationMinutes: minutes(120).default(15),
    enabledPrayers: z
      .array(prayerNameSchema)
      .default(['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']),
    reminderOffsets: z.array(minutes(240)).default([10, 0]),
    guardMode: guardModeSchema.default('focus'),
    adhanSound: z.string().min(1).default('builtin:adzan_1'),
  })
  .prefault({});

export const scheduleSettingsSchema = z
  .object({
    prayer: prayerSchema,
    sleep: z
      .object({
        targetMinutes: minutes().default(480),
        minHealthyMinutes: minutes().default(420),
        windDownMinutes: minutes(240).default(30),
      })
      .prefault({}),
    defaultReminderOffsets: z.array(minutes(10080)).default([10]),
    conflictLookaheadDays: z.number().int().min(1).max(365).default(90),
    notificationHorizonDays: z.number().int().min(1).max(60).default(14),
  })
  .prefault({});

/** Suara HP saat jadwal berlangsung (About #167). */
export const quietModeSchema = z.enum(['vibrate', 'silent']);
export type QuietMode = z.infer<typeof quietModeSchema>;
/** Kategori yang ikut senyap begitu fiturnya dinyalakan; pengguna bebas mengubahnya. */
const QUIET_CATEGORIES: Record<string, QuietMode> = {
  kuliah: 'silent',
  kerja: 'vibrate',
  sholat: 'silent',
  tidur: 'silent',
};

const autoSilenceSchema = z
  .object({
    /** Mati sampai pengguna memberi izin Jangan Ganggu. */
    enabled: z.boolean().default(false),
    categories: z.record(z.string(), quietModeSchema).default(QUIET_CATEGORIES),
    /**
     * Pilihan per jadwal (id event). Disimpan di sini, bukan kolom baru di `events`, supaya jadwal
     * tetap bisa disimpan ke server yang belum menerima migration.
     */
    events: z.record(z.string(), z.enum(['normal', 'vibrate', 'silent'])).default({}),
    allowStarredCalls: z.boolean().default(true),
    allowRepeatCallers: z.boolean().default(true),
  })
  .prefault({});

/** Selalu dilindungi native walau tidak disebut; bukan pilihan pengguna. */
export const DEFAULT_ALLOWED_APPS = ['com.android.dialer', 'com.google.android.apps.maps'] as const;

export const guardSettingsSchema = z
  .object({
    enabled: z.boolean().default(true),
    baseDailyMinutes: minutes().default(60),
    minDailyMinutes: minutes().default(0),
    maxDailyMinutes: minutes().default(180),
    adaptiveWeekly: z.boolean().default(true),
    earn: z
      .object({
        blockMinutes: minutes().default(30),
        rewardMinutes: minutes().default(10),
        maxPerDay: minutes().default(60),
        manualCountCapMinutes: minutes().default(120),
      })
      .prefault({}),
    bonus: z
      .object({
        wakeOnTime: minutes().default(5),
        sleepOnTime: minutes().default(10),
        streakPercent: z.number().int().min(0).max(100).default(10),
      })
      .prefault({}),
    penalty: z
      .object({
        sleepViolationMultiplier: z.number().min(0).max(10).default(2),
        missedHardEvent: minutes().default(10),
        emergencyMultiplier: z.number().min(0).max(10).default(2),
        guardOff: minutes().default(30),
      })
      .prefault({}),
    lazyLock: z
      .object({
        enabled: z.boolean().default(true),
        checkTime: clock.default('20:00'),
        minProgressPercent: z.number().int().min(0).max(100).default(30),
        unlockSessionMinutes: minutes(240).default(25),
      })
      .prefault({}),
    emergency: z
      .object({
        enabled: z.boolean().default(true),
        grantMinutes: minutes(60).default(5),
        maxPerDay: z.number().int().min(0).max(10).default(2),
        waitSeconds: z.number().int().min(0).max(600).default(30),
      })
      .prefault({}),
    warnBeforeMinutes: z.array(minutes(60)).default([5, 1]),
    rollover: z
      .object({
        enabled: z.boolean().default(false),
        maxMinutes: minutes().default(30),
      })
      .prefault({}),
    autoSilence: autoSilenceSchema,
    alwaysAllowed: z.array(z.string().min(1)).default([...DEFAULT_ALLOWED_APPS]),
    /** Nama aplikasi di `alwaysAllowed`, supaya perangkat lain tidak menampilkan id paketnya. */
    allowedNames: z.record(z.string(), z.string()).default({}),
  })
  .prefault({});

export const productivitySettingsSchema = z
  .object({
    dailyTargetMinutes: minutes().default(180),
    pomodoro: z
      .object({
        focus: z.number().int().min(1).max(180).default(25),
        shortBreak: z.number().int().min(1).max(60).default(5),
        longBreak: z.number().int().min(1).max(120).default(15),
        every: z.number().int().min(1).max(12).default(4),
      })
      .prefault({}),
    focusLockDuringSession: z.boolean().default(true),
    idleAutoPauseMinutes: minutes(120).default(5),
    maxSessionHours: z.number().int().min(1).max(24).default(4),
    /** Slug activity_type untuk sesi Workspace; null = tidak dihitung. */
    workspaceCountsAs: z.string().nullable().default(null),
    readerIdlePauseMinutes: minutes(120).default(3),
    prayerCheckins: z.boolean().default(true),
  })
  .prefault({});

/**
 * Tantangan alarm. Pose, dance, dan cari benda dihapus 2026-12-21 (About #132): data lama yang
 * masih memuatnya tidak ditolak, entrinya dibuang lewat {@link isKnownChallengeType}.
 */
export const challengeTypeSchema = z.enum(['face', 'math']);

export function isKnownChallengeType(value: unknown): boolean {
  return challengeTypeSchema.safeParse(value).success;
}

export const wakeupSettingsSchema = z
  .object({
    defaultChallenges: z
      .preprocess(
        (v) => (Array.isArray(v) ? v.filter(isKnownChallengeType) : v),
        z.array(challengeTypeSchema),
      )
      .default(['face', 'math']),
    headphoneVolumeCapPercent: z.number().int().min(10).max(100).default(40),
    morningScreen: z.boolean().default(true),
    /** Mode Sakit (08 §4): sampai kapan tantangan kamera diganti matematika; null = mati. */
    sickModeUntil: z.iso.datetime({ offset: true }).nullable().catch(null).default(null),
    /** Semua alarm dibungkam (About #167); `until: null` = sampai dinyalakan lagi. */
    alarmMute: z
      .object({ until: z.iso.datetime({ offset: true }).nullable(), mode: quietModeSchema })
      .nullable()
      .catch(null)
      .default(null),
    /**
     * Alarm rapat tim: id rapat → menit sebelum mulai (About #180). Di sini, bukan di baris
     * rapatnya, karena pilihan ini pribadi dan tidak boleh terlihat tim.
     */
    meetingAlarms: z.record(z.string(), minutes(120)).catch({}).default({}),
  })
  .prefault({});

export const coachSettingsSchema = z
  .object({
    enabled: z.boolean().default(false),
    shareAppNames: z.boolean().default(false),
    /** Opt-in terpisah (12 §7): persen terpakai per pos Keuangan ikut dikirim. */
    includeFinance: z.boolean().default(false),
    /** ISO: 1 = Senin … 7 = Minggu */
    weeklyDay: z.number().int().min(1).max(7).default(7),
    weeklyTime: clock.default('19:00'),
  })
  .prefault({});

/** Asisten AI (13). Mati sampai pengguna menyetujui layar penjelasannya. */
export const assistantSettingsSchema = z
  .object({
    enabled: z.boolean().catch(false).default(false),
    /**
     * Setuju nama kolom papannya ikut dikirim, supaya tugas, jadwal, dan alarm bisa dicatat.
     * `null` = belum ditanya; `false` = tetap untuk uang saja.
     */
    plans: z.boolean().nullable().catch(null).default(null),
    /** Setuju isinya juga dikirim ke Google Gemini. Yang setuju sebelum itu tetap `false`. */
    google: z.boolean().catch(false).default(false),
  })
  .prefault({});

/** Keuangan pribadi (12 §8). `enabled` = wizard awal sudah selesai. */
export const FINANCE_ROUND_OPTIONS = [100, 500, 1000] as const;
/** Berapa hari uang yang ada harus cukup, untuk penghasilan tidak tetap (12 §12). */
export const FINANCE_COVER_DAYS = [7, 14, 30] as const;

export const financeSettingsSchema = z
  .object({
    enabled: z.boolean().catch(false).default(false),
    currency: z.literal('IDR').catch('IDR').default('IDR'),
    payday: z.number().int().min(1).max(31).catch(25).default(25),
    incomeType: z.enum(['fixed', 'irregular']).catch('fixed').default('fixed'),
    coverDays: z
      .union(FINANCE_COVER_DAYS.map((n) => z.literal(n)))
      .catch(30)
      .default(30),
    /** Pos "Simpanan bulan sepi". */
    bufferPocketId: z.string().nullable().catch(null).default(null),
    salaryAmount: z.number().int().positive().nullable().catch(null).default(null),
    eveningReminder: z
      .object({ enabled: z.boolean().default(false), time: clock.default('21:00') })
      .catch({ enabled: false, time: '21:00' })
      .prefault({}),
    paydayReminder: z.boolean().catch(true).default(true),
    billReminders: z.boolean().catch(true).default(true),
    dailyRoundTo: z
      .union(FINANCE_ROUND_OPTIONS.map((n) => z.literal(n)))
      .catch(500)
      .default(500),
  })
  .prefault({});

export const READER_FONT_SIZE = { min: 80, max: 200, step: 10 } as const;
export const READER_LINE_HEIGHT = { min: 1.2, max: 2.2 } as const;

/** Nilai bawaan pengaturan baca; juga dipakai saat nilai tersimpan rusak. */
const READER_DEFAULTS = {
  fontSize: 100,
  fontFamily: 'publisher',
  lineHeight: 1.5,
  margin: 'normal',
  theme: 'auto',
  flow: 'paginated',
} as const;

/**
 * Pengaturan baca EPUB (07 §3.2). Ikut tersinkron antarperangkat, jadi setiap field memakai
 * `.catch`: nilai rusak/asing kembali ke default tanpa membatalkan seluruh `ui` (yang juga
 * membawa label highlight).
 */
export const readerSettingsSchema = z
  .object({
    /** Persen dari ukuran huruf buku. */
    fontSize: z
      .number()
      .int()
      .min(READER_FONT_SIZE.min)
      .max(READER_FONT_SIZE.max)
      .default(READER_DEFAULTS.fontSize)
      .catch(READER_DEFAULTS.fontSize),
    /** `publisher` = font bawaan buku. */
    fontFamily: z
      .enum(['publisher', 'serif', 'sans'])
      .default(READER_DEFAULTS.fontFamily)
      .catch(READER_DEFAULTS.fontFamily),
    lineHeight: z
      .number()
      .min(READER_LINE_HEIGHT.min)
      .max(READER_LINE_HEIGHT.max)
      .default(READER_DEFAULTS.lineHeight)
      .catch(READER_DEFAULTS.lineHeight),
    margin: z
      .enum(['narrow', 'normal', 'wide'])
      .default(READER_DEFAULTS.margin)
      .catch(READER_DEFAULTS.margin),
    /** `auto` = ikut tema aplikasi, sampai pembaca memilih sendiri. */
    theme: z
      .enum(['auto', 'light', 'sepia', 'dark'])
      .default(READER_DEFAULTS.theme)
      .catch(READER_DEFAULTS.theme),
    /** Mode halaman (kolom) atau gulir. */
    flow: z
      .enum(['paginated', 'scrolled'])
      .default(READER_DEFAULTS.flow)
      .catch(READER_DEFAULTS.flow),
  })
  .prefault({})
  .catch(() => ({ ...READER_DEFAULTS }));

export type ReaderSettings = z.infer<typeof readerSettingsSchema>;

export const uiSettingsSchema = z
  .object({
    /** Label per warna highlight (dibawa dari Insbook, dulu di localStorage). */
    highlightLabels: z.record(z.string(), z.string().max(40)).default({}),
    reader: readerSettingsSchema,
    /** Urutan & visibilitas kartu Hari Ini (09 §4); kosong = urutan bawaan. */
    todayCards: z.array(z.string()).default([]),
    /** Petunjuk di Hari Ini yang sudah ditutup pengguna. */
    gettingStartedDismissed: z.boolean().default(false),
    prayerHintDismissed: z.boolean().default(false),
    /** Draf onboarding: jam tidur/bangun sebelum event `sleep` dibuat di Fase 3. */
    onboardingDraft: z
      .object({ sleepTime: clock.optional(), wakeTime: clock.optional() })
      .default({}),
  })
  .prefault({});

export const userSettingsSchema = z.object({
  schedule: scheduleSettingsSchema,
  guard: guardSettingsSchema,
  productivity: productivitySettingsSchema,
  wakeup: wakeupSettingsSchema,
  coach: coachSettingsSchema,
  ui: uiSettingsSchema,
  finance: financeSettingsSchema,
  assistant: assistantSettingsSchema,
});

export type UserSettings = z.infer<typeof userSettingsSchema>;
export type ScheduleSettings = z.infer<typeof scheduleSettingsSchema>;
export type GuardSettings = z.infer<typeof guardSettingsSchema>;
export type ProductivitySettings = z.infer<typeof productivitySettingsSchema>;
export type WakeupSettings = z.infer<typeof wakeupSettingsSchema>;
export type CoachSettings = z.infer<typeof coachSettingsSchema>;
export type AssistantSettings = z.infer<typeof assistantSettingsSchema>;
export type FinanceSettings = z.infer<typeof financeSettingsSchema>;
export type UiSettings = z.infer<typeof uiSettingsSchema>;

export function defaultUserSettings(): UserSettings {
  return userSettingsSchema.parse({});
}
