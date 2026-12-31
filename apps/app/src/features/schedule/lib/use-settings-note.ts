import { useTranslation } from 'react-i18next';
import { describeReminderChoice } from './describe';
import { useScheduleContext, useScheduleRows } from './hooks';
import { formatWallClock } from './time';
import { useReminderStatus } from './use-reminders';

/** Kota dan jam tidur yang sedang berlaku, untuk Pengaturan › Sholat & tidur. */
export function usePrayerNote(): string | undefined {
  const { t, i18n } = useTranslation();
  const schedule = useScheduleContext();
  const events = useScheduleRows()?.events;
  if (!schedule || !events) return undefined;
  const bedtime = events.find((e) => e.kind === 'sleep' && e.is_active)?.start_time;
  const place = !schedule.settings.prayer.enabled
    ? t('settings.notes.prayerOff')
    : schedule.location
      ? (schedule.city ?? t('location.gps'))
      : t('settings.notes.noCity');
  const sleep = bedtime
    ? t('settings.notes.bedtime', { time: formatWallClock(bedtime, i18n.language) })
    : t('settings.notes.noBedtime');
  return `${place}, ${sleep}`;
}

/** Izin yang belum diberikan, atau kapan jadwal diingatkan. */
export function useReminderNote(): string | undefined {
  const { t, i18n } = useTranslation();
  const schedule = useScheduleContext();
  const { status } = useReminderStatus();
  if (status.state === 'prompt' || status.state === 'denied') {
    return t(`schedule.reminders.settings.${status.state}`);
  }
  return schedule
    ? describeReminderChoice(schedule.settings.defaultReminderOffsets, i18n.language, t)
    : undefined;
}
