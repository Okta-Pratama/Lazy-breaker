/**
 * Merangkai satu laporan mingguan: metrik → (AI bila tersedia) → isi laporan aman. Pemanggilan
 * model disuntikkan (`generate`) agar logika ini bisa dites tanpa jaringan dan dipakai bersama oleh
 * Edge Function `coach-weekly` (lewat bundle) maupun tes.
 */
import type { UserSettings } from '../schemas';
import type { CoachMetrics } from './metrics';
import { COACH_REPORT_JSON_SCHEMA, coachSystemPrompt, coachUserPrompt } from './prompt';
import { normalizeAiReport, templateReport, type CoachReportContent } from './report';

export interface CoachGenerateRequest {
  system: string;
  user: string;
  schema: Record<string, unknown>;
}

/** Memanggil model; mengembalikan objek JSON hasil structured output. */
export type CoachGenerate = (request: CoachGenerateRequest) => Promise<unknown>;

export interface BuildCoachReportArgs {
  metrics: CoachMetrics;
  settings: UserSettings;
  locale: 'id' | 'en';
  /** `null`/tidak ada = tanpa AI (mis. kunci API belum diatur). */
  generate?: CoachGenerate | null;
  model?: string | null;
}

export interface BuiltCoachReport {
  content: CoachReportContent;
  /** Model yang benar-benar menghasilkan teks; `null` = template. */
  model: string | null;
  source: 'ai' | 'template';
  /** Alasan jatuh ke template (untuk log), tanpa data pengguna. */
  error: string | null;
}

export async function buildCoachReport(args: BuildCoachReportArgs): Promise<BuiltCoachReport> {
  const template = (error: string | null): BuiltCoachReport => ({
    content: templateReport(args.metrics, args.settings),
    model: null,
    source: 'template',
    error,
  });
  if (!args.generate) return template(null);
  try {
    const raw = await args.generate({
      system: coachSystemPrompt(args.locale),
      user: coachUserPrompt(args.metrics),
      schema: COACH_REPORT_JSON_SCHEMA,
    });
    const content = normalizeAiReport(raw, args.metrics, args.settings);
    if (!content) return template('invalid_reply');
    return { content, model: args.model ?? null, source: 'ai', error: null };
  } catch (error) {
    return template(error instanceof Error ? error.message : String(error));
  }
}

/** Baris untuk `insert into coach_reports` (service role; pengguna tidak punya policy INSERT). */
export function coachReportInsert(userId: string, metrics: CoachMetrics, built: BuiltCoachReport) {
  return {
    user_id: userId,
    period_start: metrics.periodStart,
    period_end: metrics.periodEnd,
    metrics,
    summary: built.content.summary,
    wins: built.content.wins,
    patterns: built.content.patterns,
    suggestions: built.content.suggestions,
    suggested_base_quota_minutes: built.content.suggestedBaseQuotaMinutes,
    model: built.model,
  };
}
