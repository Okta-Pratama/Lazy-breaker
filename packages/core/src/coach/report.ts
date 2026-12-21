/**
 * Isi laporan AI Coach (04 §7) dan pengamannya. AI **tidak pernah** mengubah apa pun: saran hanya
 * berlaku setelah pengguna menekan "Terapkan", dan angkanya di-clamp di sini (lalu sekali lagi di
 * aplikasi saat diterapkan). Balasan AI yang rusak → `null` → laporan template deterministik.
 *
 * Teks template tidak disimpan sebagai kalimat: hanya `key` + `params`, kalimatnya dibuat UI lewat
 * i18n (`coach.template.*`), sehingga laporan cadangan tetap ikut bahasa aplikasi.
 */
import { z } from 'zod';
import type { GuardSettings, UserSettings } from '../schemas';
import type { CoachMetrics } from './metrics';

/** Hadiah satu kali dibatasi kecil: ini bonus, bukan cara memutihkan kuota. */
export const BONUS_MAX_MINUTES = 15;

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const params = z.record(z.string(), z.union([z.number(), z.string()]));

export const coachActionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('adjust_base_quota'),
    payload: z.object({ minutes: z.number().int().min(0).max(1440) }),
  }),
  z.object({
    type: z.literal('set_goal'),
    payload: z.object({ dailyTargetMinutes: z.number().int().min(0).max(1440) }),
  }),
  z.object({
    type: z.literal('bonus_once'),
    payload: z.object({ minutes: z.number().int().min(1).max(BONUS_MAX_MINUTES) }),
  }),
  z.object({
    type: z.literal('add_event'),
    payload: z.object({
      title: z.string().min(1).max(60),
      startTime: clock,
      durationMinutes: z.number().int().min(5).max(240),
    }),
  }),
]);
export type CoachAction = z.infer<typeof coachActionSchema>;

export const coachInsightSchema = z.object({
  text: z.string().max(200),
  key: z.string().nullable(),
  params,
});
export type CoachInsight = z.infer<typeof coachInsightSchema>;

export const coachSuggestionSchema = z.object({
  title: z.string().max(120),
  detail: z.string().max(400),
  key: z.string().nullable(),
  params,
  action: coachActionSchema.nullable(),
});
export type CoachSuggestion = z.infer<typeof coachSuggestionSchema>;

export const coachReportContentSchema = z.object({
  /** Kosong = laporan template (ringkasan dibuat UI dari metrik). */
  summary: z.string().max(2000),
  wins: z.array(coachInsightSchema).max(4),
  patterns: z.array(coachInsightSchema).max(4),
  suggestions: z.array(coachSuggestionSchema).max(3),
  suggestedBaseQuotaMinutes: z.number().int().min(0).max(1440).nullable(),
});
export type CoachReportContent = z.infer<typeof coachReportContentSchema>;

export const SUMMARY_MAX_WORDS = 150;

/** ±20% dari jatah dasar saat ini dan di dalam `[min, max]` Guard. */
export function clampBaseQuota(minutes: number, guard: GuardSettings): number {
  const base = guard.baseDailyMinutes;
  const low = Math.max(guard.minDailyMinutes, Math.round(base * 0.8));
  const high = Math.min(guard.maxDailyMinutes, Math.round(base * 1.2));
  if (low > high) return Math.min(Math.max(base, guard.minDailyMinutes), guard.maxDailyMinutes);
  return Math.min(high, Math.max(low, Math.round(minutes)));
}

/** Target harian juga dibatasi ±20% agar saran tidak drastis; minimal 15 menit. */
export function clampDailyGoal(minutes: number, current: number): number {
  const low = Math.max(15, Math.round(current * 0.8));
  const high = Math.max(low, Math.min(720, Math.round(current * 1.2)));
  return Math.min(high, Math.max(low, Math.round(minutes)));
}

const insight = (key: string, p: Record<string, number | string> = {}): CoachInsight => ({
  text: '',
  key,
  params: p,
});

const suggestion = (
  key: string,
  action: CoachAction | null,
  p: Record<string, number | string> = {},
): CoachSuggestion => ({ title: '', detail: '', key, params: p, action });

function peakHour(byHour: readonly number[]): number | null {
  let best = -1;
  let hour: number | null = null;
  byHour.forEach((minutes, h) => {
    if (minutes > best && minutes > 0) {
      best = minutes;
      hour = h;
    }
  });
  return hour;
}

/** Laporan tanpa AI: dipakai saat kunci API tidak ada, AI gagal, atau balasannya tidak valid. */
export function templateReport(metrics: CoachMetrics, settings: UserSettings): CoachReportContent {
  const { productivity: p, guard: g, wake } = metrics;
  const wins: CoachInsight[] = [];
  const patterns: CoachInsight[] = [];
  const suggestions: CoachSuggestion[] = [];

  if (p.daysTargetMet > 0)
    wins.push(insight('targetDays', { count: p.daysTargetMet, days: metrics.daysCovered }));
  if (p.streakCurrent >= 2) wins.push(insight('streak', { count: p.streakCurrent }));
  if (wake.total > 0 && wake.onTime > 0)
    wins.push(insight('wakeOnTime', { count: wake.onTime, total: wake.total }));

  const hour = peakHour(p.byHour);
  if (hour !== null) patterns.push(insight('peakHour', { hour }));
  const topType = p.byType[0];
  if (topType) patterns.push(insight('topType', { name: topType.name, minutes: topType.minutes }));
  if (g.enabled && g.quotaExhaustedDays > 0)
    patterns.push(insight('quotaExhausted', { count: g.quotaExhaustedDays }));

  const ratio = metrics.daysCovered > 0 ? p.daysTargetMet / metrics.daysCovered : 0;
  let suggestedBase: number | null = null;
  if (g.enabled && metrics.daysCovered >= 3 && ratio >= 0.7) {
    const next = clampBaseQuota(g.baseDailyMinutes * 1.1, settings.guard);
    if (next !== g.baseDailyMinutes) {
      suggestedBase = next;
      suggestions.push(
        suggestion(
          'quotaUp',
          { type: 'adjust_base_quota', payload: { minutes: next } },
          { minutes: next },
        ),
      );
    }
  } else if (p.totalMinutes === 0) {
    // Belum ada catatan sama sekali: menurunkan target tidak bermakna, ajak mulai mencatat.
    suggestions.push(suggestion('startTracking', null));
  } else if (p.dailyTargetMinutes > 0 && metrics.daysCovered >= 3 && ratio <= 0.3) {
    const goal = clampDailyGoal(p.dailyTargetMinutes * 0.8, p.dailyTargetMinutes);
    suggestions.push(
      suggestion(
        'goalDown',
        { type: 'set_goal', payload: { dailyTargetMinutes: goal } },
        { minutes: goal },
      ),
    );
  }
  if (wake.total >= 3 && wake.onTime / wake.total < 0.5)
    suggestions.push(suggestion('wakeLate', null));
  if (g.emergencyUnlocks >= 3)
    suggestions.push(suggestion('emergency', null, { count: g.emergencyUnlocks }));
  if (suggestions.length === 0) suggestions.push(suggestion('keepGoing', null));

  return coachReportContentSchema.parse({
    summary: '',
    wins: wins.slice(0, 4),
    patterns: patterns.slice(0, 4),
    suggestions: suggestions.slice(0, 3),
    suggestedBaseQuotaMinutes: suggestedBase,
  });
}

// Bentuk balasan AI sebelum dibersihkan: angka boleh pecahan, daftar boleh kepanjangan.
const aiActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('adjust_base_quota'), payload: z.object({ minutes: z.number() }) }),
  z.object({ type: z.literal('set_goal'), payload: z.object({ dailyTargetMinutes: z.number() }) }),
  z.object({ type: z.literal('bonus_once'), payload: z.object({ minutes: z.number() }) }),
  z.object({
    type: z.literal('add_event'),
    payload: z.object({ title: z.string(), startTime: clock, durationMinutes: z.number() }),
  }),
]);

const aiReplySchema = z.object({
  summary: z
    .string()
    .trim()
    .min(1)
    .refine((s) => s.split(/\s+/).length <= SUMMARY_MAX_WORDS),
  wins: z.array(z.string()),
  patterns: z.array(z.string()),
  suggestions: z.array(
    z.object({
      title: z.string().trim().min(1),
      detail: z.string(),
      action: z.unknown().optional(),
    }),
  ),
  suggestedBaseQuotaMinutes: z.number().nullable(),
});

function sanitizeAction(
  raw: unknown,
  metrics: CoachMetrics,
  settings: UserSettings,
): CoachAction | null {
  if (raw === null || raw === undefined) return null;
  const parsed = aiActionSchema.safeParse(raw);
  if (!parsed.success) return null;
  const action = parsed.data;
  switch (action.type) {
    case 'adjust_base_quota':
      return settings.guard.enabled
        ? {
            type: action.type,
            payload: { minutes: clampBaseQuota(action.payload.minutes, settings.guard) },
          }
        : null;
    case 'bonus_once':
      return settings.guard.enabled
        ? {
            type: action.type,
            payload: {
              minutes: Math.min(BONUS_MAX_MINUTES, Math.max(1, Math.round(action.payload.minutes))),
            },
          }
        : null;
    case 'set_goal':
      return {
        type: action.type,
        payload: {
          dailyTargetMinutes: clampDailyGoal(
            action.payload.dailyTargetMinutes,
            metrics.productivity.dailyTargetMinutes,
          ),
        },
      };
    case 'add_event': {
      const title = action.payload.title.trim().slice(0, 60);
      if (title === '') return null;
      const duration = Math.min(240, Math.max(5, Math.round(action.payload.durationMinutes)));
      return {
        type: action.type,
        payload: { title, startTime: action.payload.startTime, durationMinutes: duration },
      };
    }
  }
}

const text = (s: string, max: number): CoachInsight => ({
  text: s.trim().slice(0, max),
  key: null,
  params: {},
});

/** Balasan AI → isi laporan yang aman, atau `null` bila bentuknya tidak bisa dipercaya. */
export function normalizeAiReport(
  raw: unknown,
  metrics: CoachMetrics,
  settings: UserSettings,
): CoachReportContent | null {
  const parsed = aiReplySchema.safeParse(raw);
  if (!parsed.success) return null;
  const reply = parsed.data;
  const content: CoachReportContent = {
    summary: reply.summary.slice(0, 2000),
    wins: reply.wins
      .filter((w) => w.trim() !== '')
      .slice(0, 4)
      .map((w) => text(w, 200)),
    patterns: reply.patterns
      .filter((w) => w.trim() !== '')
      .slice(0, 4)
      .map((w) => text(w, 200)),
    suggestions: reply.suggestions.slice(0, 3).map((s) => ({
      title: s.title.slice(0, 120),
      detail: s.detail.trim().slice(0, 400),
      key: null,
      params: {},
      action: sanitizeAction(s.action, metrics, settings),
    })),
    suggestedBaseQuotaMinutes:
      settings.guard.enabled && reply.suggestedBaseQuotaMinutes !== null
        ? clampBaseQuota(reply.suggestedBaseQuotaMinutes, settings.guard)
        : null,
  };
  const checked = coachReportContentSchema.safeParse(content);
  return checked.success ? checked.data : null;
}
