import {
  clampBaseQuota,
  clampDailyGoal,
  type CoachAction,
  type GuardSettings,
  type ProductivitySettings,
} from '@lazy-breaker/core';
import type { CoachReportView, StoredSuggestion } from './data';

export interface CurrentSettings {
  guard: GuardSettings;
  productivity: ProductivitySettings;
}

/** Saran yang mengganti satu pengaturan. */
export type SettingAction = Extract<CoachAction, { type: 'adjust_base_quota' | 'set_goal' }>;

/**
 * Nilai yang akan tersimpan bila sarannya diterapkan sekarang, dan yang berlaku saat ini. Dibatasi
 * terhadap pengaturan terbaru, jadi angka yang ditulis selalu sama dengan yang tersimpan.
 */
export function changeOf(
  action: SettingAction,
  { guard, productivity }: CurrentSettings,
): { minutes: number; current: number } {
  if (action.type === 'adjust_base_quota') {
    return {
      minutes: clampBaseQuota(action.payload.minutes, guard),
      current: guard.baseDailyMinutes,
    };
  }
  const current = productivity.dailyTargetMinutes;
  return { minutes: clampDailyGoal(action.payload.dailyTargetMinutes, current), current };
}

/** Nilainya memang sudah begitu, jadi menerapkannya tidak mengubah apa-apa. */
export function isSame({ action }: StoredSuggestion, settings: CurrentSettings): boolean {
  if (action?.type !== 'adjust_base_quota' && action?.type !== 'set_goal') return false;
  const { minutes, current } = changeOf(action, settings);
  return minutes === current;
}

/** Saran yang ditampilkan: jatah dari server yang ternyata sama dengan sekarang tidak perlu dibaca. */
export function visibleSuggestions(
  report: CoachReportView,
  settings: CurrentSettings,
): StoredSuggestion[] {
  return report.suggestions.filter(
    (s) => s.key !== 'baseQuota' || s.state !== null || !isSame(s, settings),
  );
}
