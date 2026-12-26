/**
 * Alur Edge Function `coach-weekly` tanpa Supabase/Deno: penyimpanan (`CoachStore`) dan model
 * (`generate`) disuntikkan, jadi seluruh keputusan (opt-in, maks 1 laporan per minggu, jadwal cron,
 * validasi data) dites di Vitest. Edge Function hanya mengisi dependensi ini lalu memanggil
 * `handleCoachRequest` (analogi Laravel: controller tipis, logika di service class).
 */
import { z } from 'zod';
import { alignToPayday, periodBalances } from '../finance/balance';
import { periodPayday } from '../finance/irregular';
import { periodOf } from '../finance/period';
import type { DayOptions } from '../productivity/aggregate';
import {
  activitySessionsRowSchema,
  activityTypesRowSchema,
  appUsageDailyRowSchema,
  checkinsRowSchema,
  financeExpensesRowSchema,
  financeIncomesRowSchema,
  financePocketsRowSchema,
  financeTransfersRowSchema,
  guardAppsRowSchema,
  guardEventsRowSchema,
  profilesRowSchema,
  quotaLedgerRowSchema,
  userSettingsSchema,
  wakeLogsRowSchema,
  type UserSettings,
} from '../schemas';
import { addDays, zonedDateTimeToInstant, type LocalDay } from '../time';
import { computeCoachMetrics, type CoachFinancePocket } from './metrics';
import { coachPeriod, isCoachDue } from './period';
import { buildCoachReport, coachReportInsert, type CoachGenerate } from './run';

/** Riwayat sesi untuk streak (hari berturut-turut bisa melewati awal minggu). */
export const COACH_STREAK_LOOKBACK_DAYS = 120;
/** Batas pengguna per putaran cron agar satu panggilan tidak melewati batas waktu Edge Function. */
export const COACH_CRON_BATCH = 25;

export const coachProfileSchema = profilesRowSchema.pick({
  timezone: true,
  locale: true,
  day_start_time: true,
});

/** Kolom pengaturan dari `user_settings`; bagian yang rusak jatuh ke nilai bawaan. */
export function settingsFromRow(row: Record<string, unknown> | null | undefined): UserSettings {
  const shape = userSettingsSchema.shape;
  const cleaned = Object.fromEntries(
    (Object.keys(shape) as (keyof typeof shape)[]).map((key) => {
      const value = row?.[key] ?? {};
      return [key, shape[key].safeParse(value).success ? value : {}];
    }),
  );
  return userSettingsSchema.parse(cleaned);
}

const rowSchemas = {
  types: activityTypesRowSchema.pick({ id: true, is_productive: true, weight: true, name: true }),
  sessions: activitySessionsRowSchema.pick({
    id: true,
    activity_type_id: true,
    source: true,
    started_at: true,
    ended_at: true,
    paused_seconds: true,
    active_seconds: true,
    idle_seconds: true,
    idle_kept_seconds: true,
    focus_rating: true,
    deleted_at: true,
  }),
  ledger: quotaLedgerRowSchema.pick({ ledger_date: true, delta_minutes: true, deleted_at: true }),
  usage: appUsageDailyRowSchema.pick({
    device_id: true,
    usage_date: true,
    app_id: true,
    foreground_seconds: true,
    is_limited: true,
  }),
  apps: guardAppsRowSchema.pick({
    app_id: true,
    display_name: true,
    category: true,
    deleted_at: true,
  }),
  guardEvents: guardEventsRowSchema.pick({ occurred_at: true, kind: true }),
  checkins: checkinsRowSchema.pick({
    source: true,
    occurrence_date: true,
    status: true,
    deleted_at: true,
  }),
  wakeLogs: wakeLogsRowSchema,
};

const financeSchemas = {
  pockets: financePocketsRowSchema.pick({
    id: true,
    parent_id: true,
    name: true,
    is_archived: true,
    deleted_at: true,
  }),
  incomes: financeIncomesRowSchema.pick({
    amount: true,
    allocation: true,
    period_start: true,
    deleted_at: true,
  }),
  expenses: financeExpensesRowSchema.pick({
    pocket_id: true,
    amount: true,
    spent_at: true,
    deleted_at: true,
  }),
  transfers: financeTransfersRowSchema.pick({
    from_pocket_id: true,
    to_pocket_id: true,
    to_goal_id: true,
    amount: true,
    kind: true,
    period_start: true,
    deleted_at: true,
  }),
};

/** Baris yang gagal validasi dilewati (bukan menggagalkan laporan satu minggu penuh). */
function parseRows<S extends z.ZodType>(schema: S, rows: readonly unknown[]): z.infer<S>[] {
  return rows.flatMap((row) => {
    const parsed = schema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Rentang data yang perlu diambil penyimpanan untuk satu laporan. */
export interface CoachQuery {
  userId: string;
  /** Hari lokal pertama minggu laporan (untuk kolom `date`). */
  fromDay: LocalDay;
  /** Awal minggu laporan sebagai instan ISO (untuk kolom `timestamptz`). */
  fromInstant: string;
  /** Awal riwayat sesi untuk streak (ISO). */
  sessionsSince: string;
  /** Hanya bila `includeFinance`: periode Keuangan berjalan. */
  finance: { periodStart: LocalDay; fromInstant: string } | null;
}

export interface CoachRawRows {
  types: readonly unknown[];
  sessions: readonly unknown[];
  ledger: readonly unknown[];
  usage: readonly unknown[];
  apps: readonly unknown[];
  guardEvents: readonly unknown[];
  checkins: readonly unknown[];
  wakeLogs: readonly unknown[];
  finance: {
    pockets: readonly unknown[];
    incomes: readonly unknown[];
    expenses: readonly unknown[];
    transfers: readonly unknown[];
  } | null;
}

export type CoachReportRow = ReturnType<typeof coachReportInsert>;

export interface CoachStore {
  /** `null` bila profil tidak ada. */
  loadUser(userId: string): Promise<{ profile: unknown; settings: unknown } | null>;
  findReportId(userId: string, periodStart: LocalDay): Promise<string | null>;
  loadRows(query: CoachQuery): Promise<CoachRawRows>;
  /** `duplicate: true` bila bentrok unik `(user_id, period_start)` (permintaan ganda). */
  insertReport(row: CoachReportRow): Promise<{ id: string | null; duplicate: boolean }>;
  /** Pengguna yang mengaktifkan Coach. */
  listCoachUserIds(): Promise<string[]>;
}

export interface CoachJobDeps {
  store: CoachStore;
  now: Date;
  /** `null` = kunci API belum diatur → laporan template. */
  generate: CoachGenerate | null;
  model: string | null;
  /** Untuk log server; tidak pernah menerima data pengguna selain id. */
  log?: (message: string) => void;
}

export type CoachRunResult =
  | { status: 'created'; reportId: string | null; source: 'ai' | 'template' }
  | { status: 'exists'; reportId: string | null }
  | { status: 'disabled' }
  | { status: 'not_due' }
  | { status: 'no_profile' };

function financePockets(
  raw: NonNullable<CoachRawRows['finance']>,
  settings: UserSettings,
  today: LocalDay,
  timeZone: string,
): CoachFinancePocket[] {
  const pockets = parseRows(financeSchemas.pockets, raw.pockets);
  const data = alignToPayday(
    {
      pockets,
      incomes: parseRows(financeSchemas.incomes, raw.incomes),
      expenses: parseRows(financeSchemas.expenses, raw.expenses),
      transfers: parseRows(financeSchemas.transfers, raw.transfers),
    },
    periodPayday(settings.finance),
  );
  const balances = periodBalances(data, periodOf(today, periodPayday(settings.finance)), timeZone);
  const names = new Map(pockets.map((p) => [p.id, p.name]));
  return Object.values(balances.pockets).map((b) => ({
    name: names.get(b.id) ?? '?',
    plan: b.allocated + b.carried + b.transferIn - b.transferOut,
    spent: b.spent,
  }));
}

/** Satu pengguna: tombol "Buat laporan minggu ini" (`manual`) atau putaran cron (`cron`). */
export async function runCoachForUser(
  userId: string,
  trigger: 'manual' | 'cron',
  deps: CoachJobDeps,
): Promise<CoachRunResult> {
  const user = await deps.store.loadUser(userId);
  const profile = coachProfileSchema.safeParse(user?.profile);
  if (!user || !profile.success) return { status: 'no_profile' };
  const settings = settingsFromRow(
    user.settings !== null && typeof user.settings === 'object'
      ? (user.settings as Record<string, unknown>)
      : null,
  );
  // Opt-in (04 §7): tanpa persetujuan, tidak ada data yang dibaca apalagi dikirim.
  if (!settings.coach.enabled) return { status: 'disabled' };

  const options: DayOptions = {
    timeZone: profile.data.timezone,
    dayStart: profile.data.day_start_time,
  };
  const period = coachPeriod(deps.now, options);
  const existing = await deps.store.findReportId(userId, period.start);
  if (existing !== null) return { status: 'exists', reportId: existing };
  if (trigger === 'cron' && !isCoachDue(settings.coach, deps.now, options, false)) {
    return { status: 'not_due' };
  }

  const instant = (day: LocalDay) =>
    zonedDateTimeToInstant(day, options.dayStart, options.timeZone).toISOString();
  const financePeriod = settings.coach.includeFinance
    ? periodOf(period.lastDay, periodPayday(settings.finance))
    : null;
  const raw = await deps.store.loadRows({
    userId,
    fromDay: period.start,
    fromInstant: instant(period.start),
    sessionsSince: instant(addDays(period.start, -COACH_STREAK_LOOKBACK_DAYS)),
    finance: financePeriod
      ? {
          periodStart: financePeriod.start,
          fromInstant: zonedDateTimeToInstant(
            financePeriod.start,
            '00:00',
            options.timeZone,
          ).toISOString(),
        }
      : null,
  });

  const metrics = computeCoachMetrics({
    ...options,
    now: deps.now,
    settings,
    types: parseRows(rowSchemas.types, raw.types),
    sessions: parseRows(rowSchemas.sessions, raw.sessions).map((s) => ({ ...s, note: null })),
    ledger: parseRows(rowSchemas.ledger, raw.ledger),
    usage: parseRows(rowSchemas.usage, raw.usage),
    apps: parseRows(rowSchemas.apps, raw.apps),
    guardEvents: parseRows(rowSchemas.guardEvents, raw.guardEvents),
    checkins: parseRows(rowSchemas.checkins, raw.checkins),
    wakeLogs: parseRows(rowSchemas.wakeLogs, raw.wakeLogs),
    financePockets:
      settings.coach.includeFinance && raw.finance
        ? financePockets(raw.finance, settings, period.lastDay, options.timeZone)
        : null,
  });

  const built = await buildCoachReport({
    metrics,
    settings,
    locale: profile.data.locale,
    generate: deps.generate,
    model: deps.model,
  });
  if (built.error !== null) deps.log?.(`coach: user ${userId} memakai template (${built.error})`);
  const inserted = await deps.store.insertReport(coachReportInsert(userId, metrics, built));
  if (inserted.duplicate) {
    return { status: 'exists', reportId: await deps.store.findReportId(userId, period.start) };
  }
  return { status: 'created', reportId: inserted.id, source: built.source };
}

export interface CoachCronSummary {
  checked: number;
  created: number;
  failed: number;
}

/** Putaran cron per jam: buat laporan untuk pengguna yang jadwalnya sudah tiba. */
export async function runCoachCron(deps: CoachJobDeps): Promise<CoachCronSummary> {
  const summary: CoachCronSummary = { checked: 0, created: 0, failed: 0 };
  for (const userId of await deps.store.listCoachUserIds()) {
    if (summary.created >= COACH_CRON_BATCH) break; // sisanya diambil putaran jam berikutnya
    summary.checked += 1;
    try {
      const result = await runCoachForUser(userId, 'cron', deps);
      if (result.status === 'created') summary.created += 1;
    } catch (error) {
      summary.failed += 1;
      deps.log?.(
        `coach: user ${userId} gagal (${error instanceof Error ? error.message : String(error)})`,
      );
    }
  }
  return summary;
}

export interface CoachHttpRequest {
  method: string;
  /** Header `Authorization` (JWT pengguna) dan `x-cron-secret`. */
  authorization: string | null;
  cronSecret: string | null;
}

export interface CoachHttpDeps extends CoachJobDeps {
  /** Rahasia cron dari Supabase secrets; kosong = mode cron dimatikan. */
  expectedCronSecret: string | null;
  /** JWT → id pengguna (lewat Supabase Auth), `null` bila tidak sah. */
  verifyUser(token: string): Promise<string | null>;
}

/** Balasan Edge Function yang dibaca aplikasi (tombol "Buat laporan minggu ini"). */
export const coachFunctionReplySchema = z.object({
  reportId: z.string().nullable().catch(null),
});

export interface CoachHttpResponse {
  status: number;
  body: Record<string, unknown>;
}

/** Perbandingan waktu-konstan agar rahasia tidak bisa ditebak dari lama respons. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function handleCoachRequest(
  request: CoachHttpRequest,
  deps: CoachHttpDeps,
): Promise<CoachHttpResponse> {
  if (request.method !== 'POST') return { status: 405, body: { error: 'method_not_allowed' } };

  if (request.cronSecret !== null) {
    if (!deps.expectedCronSecret || !safeEqual(request.cronSecret, deps.expectedCronSecret)) {
      return { status: 401, body: { error: 'unauthorized' } };
    }
    return { status: 200, body: { ...(await runCoachCron(deps)) } };
  }

  const token = /^Bearer\s+(.+)$/i.exec(request.authorization ?? '')?.[1];
  const userId = token ? await deps.verifyUser(token) : null;
  if (!userId) return { status: 401, body: { error: 'unauthorized' } };

  const result = await runCoachForUser(userId, 'manual', deps);
  switch (result.status) {
    case 'created':
      return { status: 201, body: result };
    case 'exists':
      return { status: 409, body: result };
    case 'disabled':
      return { status: 403, body: { error: 'coach_disabled' } };
    default:
      return { status: 404, body: { error: result.status } };
  }
}
