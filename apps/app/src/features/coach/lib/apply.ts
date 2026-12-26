/**
 * Tombol Terapkan/Abaikan (04 §7). AI tidak pernah mengubah apa pun sendiri: perubahan hanya
 * terjadi di sini, setelah pengguna menekan tombol, dan angkanya di-clamp ulang terhadap
 * pengaturan terbaru (bisa sudah berubah sejak laporan dibuat).
 */
import { type CoachAction, type LocalDay, type SyncTableName } from '@lazy-breaker/core';
import type { LazyBreakerDb, Repository } from '@lazy-breaker/db';
import { changeOf } from './changes';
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

/** Tabel yang bisa disentuh satu saran, untuk "Urungkan". */
export const SUGGESTION_TABLES: readonly SyncTableName[] = [
  'user_settings',
  'quota_ledger',
  'coach_reports',
];

/** Jalankan aksi; `add_event` hanya membuka form (ditangani UI), di sini tidak menulis apa pun. */
async function runCoachAction(
  ctx: CoachActionContext,
  reportId: string,
  action: CoachAction,
): Promise<void> {
  if (action.type === 'add_event') return;
  if (action.type === 'bonus_once') {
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
      delta_minutes: action.payload.minutes,
      reason: 'coach_adjust',
      ref_table: 'coach_reports',
      ref_id: reportId,
      note: null,
      created_by: 'coach',
    });
    return;
  }
  await updateSettingsRow(ctx.db, ctx.settings, ctx.userId, (row) => {
    const guard = parseGuardSettings(row.guard);
    const productivity = parseProductivitySettings(row.productivity);
    const { minutes } = changeOf(action, { guard, productivity });
    return action.type === 'adjust_base_quota'
      ? { guard: { ...guard, baseDailyMinutes: minutes } }
      : { productivity: { ...productivity, dailyTargetMinutes: minutes } };
  });
}

function nextStatus(states: SuggestionState[], fallback: CoachReportView['status']) {
  if (states.includes('applied')) return 'accepted' as const;
  if (states.length > 0 && states.every((s) => s === 'dismissed')) return 'dismissed' as const;
  return fallback;
}

/** Simpan jawaban satu saran dan perbarui status laporannya. */
export async function setSuggestionState(
  ctx: Pick<CoachActionContext, 'reports'>,
  report: CoachReportView,
  suggestion: StoredSuggestion,
  state: Exclude<SuggestionState, null>,
): Promise<void> {
  const answered = (item: unknown, index: number) =>
    index === suggestion.index && item !== null && typeof item === 'object'
      ? { ...item, state }
      : item;
  const states = report.suggestions.map((s) => (s.index === suggestion.index ? state : s.state));
  await ctx.reports.update(report.id, {
    suggestions: report.rawSuggestions.map(answered),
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
