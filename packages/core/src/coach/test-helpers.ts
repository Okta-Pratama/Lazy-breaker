import { defaultUserSettings, type UserSettings } from '../schemas';
import type { CoachMetrics } from './metrics';

export const WIB = { timeZone: 'Asia/Jakarta', dayStart: '04:00:00' };

/** Jam WIB → instan. */
export function wib(day: string, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  return new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h - 7, m));
}

export function settingsWith(patch: {
  guard?: Partial<UserSettings['guard']>;
  coach?: Partial<UserSettings['coach']>;
  productivity?: Partial<UserSettings['productivity']>;
}): UserSettings {
  const base = defaultUserSettings();
  return {
    ...base,
    guard: { ...base.guard, ...patch.guard },
    coach: { ...base.coach, ...patch.coach },
    productivity: { ...base.productivity, ...patch.productivity },
  };
}

const counts = (done = 0, late = 0, missed = 0, skipped = 0) => ({ done, late, missed, skipped });

/** Metrik minggu Senin 7 – Minggu 13 Desember 2026, siap diubah per tes. */
export function makeMetrics(patch: Partial<CoachMetrics> = {}): CoachMetrics {
  return {
    version: 1,
    periodStart: '2026-12-07',
    periodEnd: '2026-12-13',
    daysCovered: 7,
    productivity: {
      totalMinutes: 900,
      weightedMinutes: 950,
      dailyTargetMinutes: 120,
      daysTargetMet: 4,
      byDay: [],
      byType: [{ name: 'Ngoding', minutes: 600 }],
      byHour: Array.from({ length: 24 }, (_, h) => (h === 9 ? 300 : h === 20 ? 200 : 0)),
      streakCurrent: 2,
      streakBest: 4,
      averageFocusRating: 3.8,
    },
    guard: {
      enabled: true,
      baseDailyMinutes: 60,
      minDailyMinutes: 0,
      maxDailyMinutes: 180,
      grantedMinutes: 420,
      usedMinutes: 380,
      byCategory: [{ category: 'game', minutes: 300 }],
      byApp: null,
      lazyLocks: 1,
      emergencyUnlocks: 0,
      quotaExhaustedDays: 2,
    },
    checkins: {
      total: counts(10, 2, 1, 0),
      bySource: { event: counts(6), prayer: counts(4, 1), sleep: counts(0, 1, 1), wake: counts() },
    },
    wake: { total: 5, onTime: 4, averageSecondsToWake: 140 },
    finance: null,
    ...patch,
  };
}
