/**
 * Data AI Coach di perangkat: pengaturan `user_settings.coach` dan laporan `coach_reports`
 * (dibuat Edge Function, masuk lewat sync; pengguna hanya mengubah status & status saran).
 */
import {
  coachInsightSchema,
  coachMetricsSchema,
  coachSettingsSchema,
  coachSuggestionSchema,
  guardSettingsSchema,
  productivitySettingsSchema,
  type CoachInsight,
  type CoachMetrics,
  type CoachSettings,
  type CoachSuggestion,
  type GuardSettings,
  type ProductivitySettings,
  type RowOf,
} from '@lazy-breaker/core';
import { useLiveRows, type LazyBreakerDb, type Repository } from '@lazy-breaker/db';
import { useMemo } from 'react';
import { z } from 'zod';
import { useData } from '@/app/data/data-context';

function parseOr<S extends z.ZodType>(schema: S, raw: unknown): z.infer<S> {
  const parsed = schema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : schema.parse({});
}

export const parseCoachSettings = (raw: unknown): CoachSettings =>
  parseOr(coachSettingsSchema, raw);
export const parseGuardSettings = (raw: unknown): GuardSettings =>
  parseOr(guardSettingsSchema, raw);
export const parseProductivitySettings = (raw: unknown): ProductivitySettings =>
  parseOr(productivitySettingsSchema, raw);

export interface CoachSettingsBundle {
  coach: CoachSettings;
  guard: GuardSettings;
  productivity: ProductivitySettings;
}

/** `undefined` = memuat. */
export function useCoachSettings(): CoachSettingsBundle | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  const row = useLiveRows(
    async () => (userId ? ((await db.rows('user_settings').get(userId)) ?? null) : null),
    [db, userId],
  );
  return useMemo(
    () =>
      row === undefined
        ? undefined
        : {
            coach: parseCoachSettings(row?.coach),
            guard: parseGuardSettings(row?.guard),
            productivity: parseProductivitySettings(row?.productivity),
          },
    [row],
  );
}

let queue: Promise<void> = Promise.resolve();

/** Ubah `user_settings` dari baris terbaru, diantrekan agar ketukan beruntun tidak saling timpa. */
export function updateSettingsRow(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  patch: (row: RowOf<'user_settings'>) => Partial<RowOf<'user_settings'>>,
): Promise<void> {
  const run = queue.then(async () => {
    const row = await db.rows('user_settings').get(userId);
    if (!row) return;
    await repo.update(userId, patch(row));
  });
  queue = run.catch(() => undefined);
  return run;
}

export function updateCoachSettings(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  patch: Partial<CoachSettings>,
): Promise<void> {
  return updateSettingsRow(db, repo, userId, (row) => ({
    coach: { ...parseCoachSettings(row.coach), ...patch },
  }));
}

/** Status per saran disimpan di dalam `suggestions` (pengguna boleh mengubah laporannya). */
export const suggestionStateSchema = z.enum(['applied', 'dismissed']).nullable().catch(null);
export type SuggestionState = z.infer<typeof suggestionStateSchema>;

const storedSuggestionSchema = coachSuggestionSchema.extend({
  state: suggestionStateSchema.default(null),
});
/** `index` = posisi di kolom `suggestions` (saran rusak dilewati, posisi asli tetap). */
export type StoredSuggestion = CoachSuggestion & { state: SuggestionState; index: number };

export interface CoachReportView {
  id: string;
  periodStart: string;
  periodEnd: string;
  status: 'new' | 'accepted' | 'dismissed';
  /** `null` = laporan template (tanpa AI). */
  model: string | null;
  metrics: CoachMetrics | null;
  summary: string;
  wins: CoachInsight[];
  patterns: CoachInsight[];
  suggestions: StoredSuggestion[];
  suggestedBaseQuotaMinutes: number | null;
  /** Isi asli kolom `suggestions` (untuk menulis ulang status tanpa membuang field lain). */
  rawSuggestions: unknown[];
}

function parseList<S extends z.ZodType>(schema: S, raw: readonly unknown[]): z.infer<S>[] {
  return raw.flatMap((item) => {
    const parsed = schema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

export function toReportView(row: RowOf<'coach_reports'>): CoachReportView {
  const metrics = coachMetricsSchema.safeParse(row.metrics);
  return {
    id: row.id,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    status: row.status,
    model: row.model,
    metrics: metrics.success ? metrics.data : null,
    summary: row.summary,
    wins: parseList(coachInsightSchema, row.wins),
    patterns: parseList(coachInsightSchema, row.patterns),
    suggestions: row.suggestions.flatMap((item, index) => {
      const parsed = storedSuggestionSchema.safeParse(item);
      return parsed.success ? [{ ...parsed.data, index }] : [];
    }),
    suggestedBaseQuotaMinutes: row.suggested_base_quota_minutes,
    rawSuggestions: row.suggestions,
  };
}

/** Laporan milik pengguna, terbaru dulu. `undefined` = memuat. */
export function useCoachReports(): CoachReportView[] | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    if (!userId) return undefined;
    const rows = await db.rows('coach_reports').toArray();
    return rows
      .filter((r) => r.user_id === userId && r.deleted_at === null)
      .sort((a, b) => b.period_start.localeCompare(a.period_start))
      .map(toReportView);
  }, [db, userId]);
}
