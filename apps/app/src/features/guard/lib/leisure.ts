import type { GuardSettings } from '@lazy-breaker/core';
import type { GuardSettingsPatch } from '@/app/data/guard-settings';
import { withCurrent } from '@/shared/with-current';

/** Jatah Waktu Santai per hari yang bisa dipilih. */
export const baseChoices = (current: number) =>
  withCurrent([15, 30, 45, 60, 90, 120, 180], current);

/**
 * Jatah harian yang dipilih selalu benar-benar berlaku: batas penyesuaian mingguan ikut bergeser
 * bila jatahnya di luar batas itu (kuota dijepit ke sana, `core/guard/quota`).
 */
export function basePatch(
  settings: Pick<GuardSettings, 'minDailyMinutes' | 'maxDailyMinutes'>,
  minutes: number,
): GuardSettingsPatch {
  return {
    baseDailyMinutes: minutes,
    minDailyMinutes: Math.min(settings.minDailyMinutes, minutes),
    maxDailyMinutes: Math.max(settings.maxDailyMinutes, minutes),
  };
}
