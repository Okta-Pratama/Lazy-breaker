import { activeMute } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { useNow } from '@/features/schedule';
import { SummaryRow } from '@/shared/SummaryRow';
import { formatRing } from '../lib/format';
import { useAlarms, useWakeSettings } from '../lib/hooks';

/** Alarm terdekat di Hari Ini, termasuk alarm rapat. Hilang bila tidak ada atau sedang dibungkam. */
export function TodayAlarm() {
  const { t, i18n } = useTranslation();
  const now = useNow();
  const alarms = useAlarms(now);
  const settings = useWakeSettings();
  if (!alarms?.next?.at || !settings || activeMute(settings.alarmMute, now)) return null;
  const { next, timeZone } = alarms;
  if (!next.at) return null;
  return (
    <SummaryRow
      to="/guard"
      label={t('wakeup.nextAlarm')}
      value={formatRing(next.at, { now, timeZone, locale: i18n.language, t })}
    />
  );
}
