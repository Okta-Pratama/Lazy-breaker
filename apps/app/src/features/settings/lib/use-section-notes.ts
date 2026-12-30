import { useTranslation } from 'react-i18next';
import { useGuardSettings } from '@/app/data/guard-settings';
import { useUiStore } from '@/app/stores/ui-store';
import { useCoachSettings } from '@/features/coach';
import { useFinanceSettings } from '@/features/finance';
import {
  describeReminderChoice,
  formatWallClock,
  useReminderStatus,
  useScheduleContext,
  useScheduleRows,
} from '@/features/schedule';
import { formatMinutesLong } from '@/shared/format-minutes';
import type { SettingsSection } from '@/shared/settings-sections';
import { LANGUAGE_OPTIONS, THEME_OPTIONS } from './appearance';
import { useSaveState } from './use-save-state';

/** Pilihan yang sedang berlaku di tiap bagian, supaya terbaca tanpa membuka halamannya. */
export function useSectionNotes(): Record<SettingsSection, string | undefined> {
  const { t, i18n } = useTranslation();
  const theme = useUiStore((s) => s.theme);
  const language = useUiStore((s) => s.language);
  const schedule = useScheduleContext();
  const events = useScheduleRows()?.events;
  const { status } = useReminderStatus();
  const finance = useFinanceSettings();
  const guard = useGuardSettings();
  const coach = useCoachSettings()?.coach;
  const saved = useSaveState();

  const nameOf = (options: readonly { value: string; labelKey?: string }[], value: string) => {
    const key = options.find((option) => option.value === value)?.labelKey;
    return key ? t(key) : '';
  };
  const bedtime = events?.find((e) => e.kind === 'sleep' && e.is_active)?.start_time;
  const long = (minutes: number) => formatMinutesLong(minutes, t);

  return {
    general: `${nameOf(THEME_OPTIONS, theme)}, ${nameOf(LANGUAGE_OPTIONS, language)}`,
    reminders:
      status.state === 'prompt' || status.state === 'denied'
        ? t(`schedule.reminders.settings.${status.state}`)
        : schedule &&
          describeReminderChoice(schedule.settings.defaultReminderOffsets, i18n.language, t),
    prayer:
      schedule &&
      events &&
      [
        !schedule.settings.prayer.enabled
          ? t('settings.notes.prayerOff')
          : schedule.location
            ? (schedule.city ?? t('location.gps'))
            : t('settings.notes.noCity'),
        bedtime
          ? t('settings.notes.bedtime', { time: formatWallClock(bedtime, i18n.language) })
          : t('settings.notes.noBedtime'),
      ].join(', '),
    focus:
      schedule &&
      t('settings.notes.focus', {
        focus: long(schedule.productivity.pomodoro.focus),
        target: long(schedule.productivity.dailyTargetMinutes),
      }),
    finance:
      finance &&
      (finance.incomeType === 'fixed'
        ? t('settings.notes.payday', { day: finance.payday })
        : t('settings.notes.irregular')),
    guard: guard && t('settings.notes.leisure', { time: long(guard.baseDailyMinutes) }),
    coach:
      coach &&
      (coach.enabled
        ? t('settings.notes.weekly', { day: t(`coach.days.${String(coach.weeklyDay)}`) })
        : t('settings.notes.off')),
    // Yang ditolak server didahulukan karena perlu ditangani sendiri.
    account:
      saved.rejected > 0
        ? t('settings.sync.rejected', { count: saved.rejected })
        : t(`settings.sync.${saved.state}`, { when: saved.when }),
    help: t('help.note'),
  };
}
