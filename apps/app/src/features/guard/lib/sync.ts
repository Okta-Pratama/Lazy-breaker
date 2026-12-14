import {
  addDays,
  buildGuardNativeConfig,
  buildQuotaInput,
  computeBase,
  deterministicId,
  computeDailyLedger,
  grantedMinutesOn,
  parseClock,
  guardSettingsSchema,
  productiveDay,
  productivitySettingsSchema,
  usedMinutesOn,
  zonedDateTimeToInstant,
  type GuardHistory,
  type GuardSettings,
  type GuardNativeConfig,
  type LedgerEntry,
  type LocalDay,
  type Occurrence,
  type RowOf,
  type UserSettings,
} from '@lazy-breaker/core';
import type { LazyBreakerDb, Repository } from '@lazy-breaker/db';
import type { GuardInterruption, GuardPort } from '@lazy-breaker/platform';

/** Kunci Dexie `kv`. */
export const GUARD_CURSOR_KEY = 'guard-pull-cursor';
export const GUARD_APPLIED_KEY = 'guard-config-applied';

export interface GuardRepos {
  usage: Repository<'app_usage_daily'>;
  events: Repository<'guard_events'>;
  ledger: Repository<'quota_ledger'>;
}

export interface GuardSyncContext {
  db: LazyBreakerDb;
  guard: GuardPort;
  repos: GuardRepos;
  userId: string;
  deviceId: string;
  now: Date;
  timeZone: string;
  dayStart: string;
  settings: UserSettings;
  /** Kejadian jadwal + sholat dalam rentang (dari `computeAll` fitur jadwal). */
  occurrences: (range: { start: Date; end: Date }) => Occurrence[];
}

export interface GuardSyncResult {
  config: GuardNativeConfig;
  /** false = konfigurasi sama dengan yang terakhir dikirim, tidak dikirim ulang. */
  applied: boolean;
  interruption: GuardInterruption | null;
}

/**
 * Tarik pemakaian & event dari native lalu simpan lewat repository (ikut tersinkron).
 * Id baris deterministik (pemakaian: perangkat+hari+aplikasi; event: UUID native), jadi tarik ulang
 * atau sync berulang tidak pernah menggandakan (Fokus Review #2).
 */
export async function pullFromNative(
  ctx: Pick<GuardSyncContext, 'db' | 'guard' | 'repos' | 'deviceId'>,
): Promise<GuardInterruption | null> {
  const cursor = (await ctx.db.kv.get(GUARD_CURSOR_KEY))?.value;
  const result = await ctx.guard.pullUsage(typeof cursor === 'string' ? cursor : null);
  // Native menarik ulang jendela 2 menit terakhir; baris yang sama tidak ditulis lagi supaya
  // tidak memicu sinkron ulang (GuardSync mengamati tabel ini) dan antrean server.
  for (const u of result.usage) {
    const row = {
      device_id: ctx.deviceId,
      usage_date: u.day,
      app_id: u.appId,
      foreground_seconds: Math.min(86_400, Math.max(0, Math.round(u.seconds))),
      launches: Math.max(0, u.launches),
      blocked_count: Math.max(0, u.blocked),
      is_limited: true,
    };
    const existing = await ctx.db
      .rows('app_usage_daily')
      .get(deterministicId(['app_usage_daily', ctx.deviceId, u.day, u.appId]));
    if (
      existing &&
      existing.foreground_seconds === row.foreground_seconds &&
      existing.launches === row.launches &&
      existing.blocked_count === row.blocked_count &&
      existing.is_limited === row.is_limited
    ) {
      continue;
    }
    await ctx.repos.usage.create(row);
  }
  for (const e of result.events) {
    if (e.kind === 'session_interrupted') continue;
    // Event tidak pernah berubah: yang sudah tersimpan dilewati.
    if (await ctx.db.rows('guard_events').get(e.id)) continue;
    await ctx.repos.events.create(
      {
        device_id: ctx.deviceId,
        occurred_at: e.at,
        kind: e.kind,
        app_id: e.appId,
        details: e.details,
      },
      { id: e.id },
    );
  }
  await ctx.db.kv.put({ key: GUARD_CURSOR_KEY, value: result.cursor });
  return result.interruption;
}

/** Tulis baris ledger mesin yang berubah saja (hindari antrean sync yang tidak perlu). */
export async function upsertLedger(
  db: LazyBreakerDb,
  repo: Repository<'quota_ledger'>,
  rows: readonly LedgerEntry[],
): Promise<void> {
  for (const row of rows) {
    const existing = await db.rows('quota_ledger').get(row.id);
    if (
      existing?.deleted_at === null &&
      existing.delta_minutes === row.delta_minutes &&
      existing.note === row.note
    ) {
      continue;
    }
    await repo.create({
      ledger_date: row.ledger_date,
      delta_minutes: row.delta_minutes,
      reason: row.reason,
      note: row.note,
      ref_table: row.ref_table,
      ref_id: row.ref_id,
      created_by: row.created_by,
    });
  }
}

async function loadHistory(db: LazyBreakerDb, userId: string) {
  const [sessions, types, ledger, usage, guardEvents, checkins, events, wakeLogs, guardApps] =
    await Promise.all([
      db.rows('activity_sessions').toArray(),
      db.rows('activity_types').toArray(),
      db.rows('quota_ledger').toArray(),
      db.rows('app_usage_daily').toArray(),
      db.rows('guard_events').toArray(),
      db.rows('checkins').toArray(),
      db.rows('events').toArray(),
      db.rows('wake_logs').toArray(),
      db.rows('guard_apps').toArray(),
    ]);
  // Ruang tim menyimpan sesi anggota lain di perangkat ini; kuota hanya dari sesi sendiri.
  const mine = sessions.filter((s) => s.user_id === userId && s.deleted_at === null);
  const history: GuardHistory = {
    sessions: mine,
    types,
    ledger,
    usage,
    guardEvents,
    checkins,
    hardEventIds: new Set(events.filter((e) => e.priority === 1).map((e) => e.id)),
    wakeLogs,
  };
  return { history, mine, types, guardApps };
}

/** Sesi ≥ syarat yang selesai setelah jam cek hari ini membuka Lazy Lock (04 §2.5). */
/** Kapan Lazy Lock dibuka hari ini: sesi produktif ≥ syarat yang selesai setelah jam cek (04 §2.5). */
export function lazyLockClearedAt(
  sessions: readonly RowOf<'activity_sessions'>[],
  types: readonly RowOf<'activity_types'>[],
  ctx: { timeZone: string; dayStart: string; lock: GuardSettings['lazyLock'] },
  day: LocalDay,
): string | null {
  const productive = new Set(types.filter((t) => t.is_productive).map((t) => t.id));
  const { lock } = ctx;
  // Jam cek sebelum awal hari (mis. 02:00, hari mulai 04:00) jatuh di tanggal kalender berikutnya.
  const checkDay = parseClock(lock.checkTime) < parseClock(ctx.dayStart) ? addDays(day, 1) : day;
  const checkAt = zonedDateTimeToInstant(checkDay, lock.checkTime, ctx.timeZone).getTime();
  const ends = sessions
    .filter(
      (s) =>
        s.ended_at !== null &&
        productive.has(s.activity_type_id) &&
        (s.active_seconds ?? 0) >= lock.unlockSessionMinutes * 60 &&
        Date.parse(s.ended_at) >= checkAt &&
        productiveDay(s.ended_at, { timeZone: ctx.timeZone, dayStart: ctx.dayStart }) === day,
    )
    .map((s) => s.ended_at as string)
    .sort();
  return ends[0] ?? null;
}

/**
 * Satu putaran Guard (04 §3): tarik data native → hitung ledger hari ini → susun konfigurasi →
 * kirim ke native bila berubah. Dipanggil saat app dibuka, setelah sync, saat data berubah, dan
 * berkala. Semua langkah idempoten, jadi aman dipanggil sesering apa pun.
 */
export async function runGuardSync(ctx: GuardSyncContext): Promise<GuardSyncResult> {
  const interruption = await pullFromNative(ctx);
  const dayOptions = { timeZone: ctx.timeZone, dayStart: ctx.dayStart };
  const today = productiveDay(ctx.now, dayOptions);
  const { history, mine, types, guardApps } = await loadHistory(ctx.db, ctx.userId);
  const quotaArgs = { userId: ctx.userId, settings: ctx.settings, ...dayOptions, history };

  const todayInput = buildQuotaInput({ ...quotaArgs, day: today });
  const ledgerRows = computeDailyLedger(todayInput);
  await upsertLedger(ctx.db, ctx.repos.ledger, ledgerRows);
  const ledger = await ctx.db.rows('quota_ledger').toArray();

  const tomorrow = buildQuotaInput({ ...quotaArgs, day: addDays(today, 1) });
  const running = mine.find((s) => s.ended_at === null);
  const typeName = new Map(types.map((t) => [t.id, t.name]));
  const emergencyToday = history.guardEvents.filter(
    (e) =>
      e.kind === 'emergency_unlock' &&
      e.device_id === ctx.deviceId &&
      productiveDay(e.occurred_at, dayOptions) === today,
  ).length;

  const config = buildGuardNativeConfig({
    now: ctx.now,
    deviceId: ctx.deviceId,
    timezone: ctx.timeZone,
    dayStartTime: ctx.dayStart,
    guard: ctx.settings.guard,
    dailyTargetMinutes: ctx.settings.productivity.dailyTargetMinutes,
    limitedApps: guardApps
      .filter((a) => a.device_id === ctx.deviceId && a.is_limited && a.deleted_at === null)
      .map((a) => ({
        appId: a.app_id,
        name: a.display_name,
        category: a.category,
        dailyCapMinutes: a.daily_cap_minutes,
      })),
    protectedApps: await ctx.guard.getProtectedApps(),
    quota: {
      date: today,
      grantedMinutes: Math.min(1440, grantedMinutesOn(ledger, today)),
      usedMinutesOtherDevices: usedMinutesOn(history.usage, today, ctx.deviceId),
    },
    nextDayBaseEstimate: computeBase(tomorrow.lastWeek, ctx.settings.guard).minutes,
    occurrences: ctx.occurrences({
      start: ctx.now,
      end: new Date(ctx.now.getTime() + 48 * 3_600_000),
    }),
    productiveMinutesSoFar: todayInput.today.weightedProductiveMinutes,
    lazyLockClearedAt: lazyLockClearedAt(
      mine,
      types,
      { timeZone: ctx.timeZone, dayStart: ctx.dayStart, lock: ctx.settings.guard.lazyLock },
      today,
    ),
    emergencyUsedToday: emergencyToday,
    activeSession: running
      ? {
          activityName: typeName.get(running.activity_type_id) ?? '',
          startedAt: new Date(running.started_at).toISOString(),
          focusLock: ctx.settings.productivity.focusLockDuringSession,
        }
      : null,
  });

  const fingerprint = JSON.stringify({ ...config, generatedAt: null });
  const last = (await ctx.db.kv.get(GUARD_APPLIED_KEY))?.value;
  const applied = last !== fingerprint;
  if (applied) {
    await ctx.guard.applyConfig(config);
    await ctx.db.kv.put({ key: GUARD_APPLIED_KEY, value: fingerprint });
  }
  return { config, applied, interruption };
}

/** `user_settings` mentah → pengaturan lengkap dengan default (guard & produktif). */
export function guardUserSettings(
  base: UserSettings,
  row: Pick<RowOf<'user_settings'>, 'guard' | 'productivity'> | null | undefined,
): UserSettings {
  const guard = guardSettingsSchema.safeParse(row?.guard ?? {});
  const productivity = productivitySettingsSchema.safeParse(row?.productivity ?? {});
  return {
    ...base,
    guard: guard.success ? guard.data : base.guard,
    productivity: productivity.success ? productivity.data : base.productivity,
  };
}
