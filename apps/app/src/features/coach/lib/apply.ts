/**
 * Tombol Terapkan/Abaikan (04 §7). AI tidak pernah mengubah apa pun sendiri: perubahan hanya
 * terjadi di sini, setelah pengguna menekan tombol, dan angkanya di-clamp ulang terhadap
 * pengaturan terbaru (bisa sudah berubah sejak laporan dibuat).
 */
import {
  BONUS_MAX_MINUTES,
  clampBaseQuota,
  clampDailyGoal,
  type CoachAction,
  type LocalDay,
} from '@lazy-breaker/core';
import type { LazyBreakerDb, Repository } from '@lazy-breaker/db';
import {
  parseGuardSettings,
  parseProductivitySettings,
  updateSettingsRow,
  type CoachReportView,
  type StoredSuggestion,
  type SuggestionState,
} from './data';

export interface CoachActionContext {
  db: LazyBreakerDb;
  userId: string;
  settings: Repository<'user_settings'>;
  ledger: Repository<'quota_ledger'>;
  reports: Repository<'coach_reports'>;
  /** Hari produktif lokal (untuk bonus satu kali). */
  today: LocalDay;
}

/** Jalankan aksi; `add_event` hanya membuka form (ditangani UI), di sini tidak menulis apa pun. */
export async function runCoachAction(
  ctx: CoachActionContext,
  reportId: string,
  action: CoachAction,
): Promise<void> {
  switch (action.type) {
    case 'adjust_base_quota':
      await updateSettingsRow(ctx.db, ctx.settings, ctx.userId, (row) => {
        const guard = parseGuardSettings(row.guard);
        return {
          guard: { ...guard, baseDailyMinutes: clampBaseQuota(action.payload.minutes, guard) },
        };
      });
      return;
    case 'set_goal':
      await updateSettingsRow(ctx.db, ctx.settings, ctx.userId, (row) => {
        const productivity = parseProductivitySettings(row.productivity);
        return {
          productivity: {
            ...productivity,
            dailyTargetMinutes: clampDailyGoal(
              action.payload.dailyTargetMinutes,
              productivity.dailyTargetMinutes,
            ),
          },
        };
      });
      return;
    case 'bonus_once': {
      // Satu bonus per laporan (indeks unik user_id+reason+ref_id di server juga menjaga ini).
      const existing = await ctx.db.rows('quota_ledger').toArray();
      if (
        existing.some(
          (r) => r.reason === 'coach_adjust' && r.ref_id === reportId && r.deleted_at === null,
        )
      ) {
        return;
      }
      await ctx.ledger.create({
        ledger_date: ctx.today,
        delta_minutes: Math.min(BONUS_MAX_MINUTES, Math.max(1, action.payload.minutes)),
        reason: 'coach_adjust',
        ref_table: 'coach_reports',
        ref_id: reportId,
        note: null,
        created_by: 'coach',
      });
      return;
    }
    case 'add_event':
      return;
  }
}

function nextStatus(states: SuggestionState[], fallback: CoachReportView['status']) {
  if (states.includes('applied')) return 'accepted' as const;
  if (states.length > 0 && states.every((s) => s === 'dismissed')) return 'dismissed' as const;
  return fallback;
}

/** Simpan status satu saran dan perbarui status laporan. */
export async function setSuggestionState(
  ctx: CoachActionContext,
  report: CoachReportView,
  suggestion: StoredSuggestion,
  state: Exclude<SuggestionState, null>,
): Promise<void> {
  const raw = report.rawSuggestions.map((item, index) =>
    index === suggestion.index && item !== null && typeof item === 'object'
      ? { ...item, state }
      : item,
  );
  const states = report.suggestions.map((s) => (s.index === suggestion.index ? state : s.state));
  await ctx.reports.update(report.id, {
    suggestions: raw,
    status: nextStatus(states, report.status),
  });
}

export async function applySuggestion(
  ctx: CoachActionContext,
  report: CoachReportView,
  suggestion: StoredSuggestion,
): Promise<void> {
  if (suggestion.action) await runCoachAction(ctx, report.id, suggestion.action);
  await setSuggestionState(ctx, report, suggestion, 'applied');
}

/** Kartu "jatah dasar disarankan" (bila tidak ada saran adjust_base_quota). */
export async function applySuggestedBase(
  ctx: CoachActionContext,
  report: CoachReportView,
  minutes: number,
): Promise<void> {
  await runCoachAction(ctx, report.id, { type: 'adjust_base_quota', payload: { minutes } });
  await ctx.reports.update(report.id, { status: 'accepted' });
}

export async function dismissReport(
  ctx: CoachActionContext,
  report: CoachReportView,
): Promise<void> {
  await ctx.reports.update(report.id, { status: 'dismissed' });
}
