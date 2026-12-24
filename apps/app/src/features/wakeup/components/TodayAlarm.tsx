import { activeMute } from '@lazy-breaker/core';
import { ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useMeetingAlarms } from '@/app/data/meeting-alarms';
import { useNow } from '@/features/schedule';
import { formatRing } from '../lib/format';
import { useNextRings, useWakeAlarms, useWakeSettings } from '../lib/hooks';

/** Alarm terdekat di Hari Ini, termasuk alarm rapat. Hilang bila tidak ada atau sedang dibungkam. */
export function TodayAlarm() {
  const { t, i18n } = useTranslation();
  const now = useNow();
  const alarms = useWakeAlarms();
  const settings = useWakeSettings();
  const rings = useNextRings(alarms, now, useMeetingAlarms());
  if (!rings?.first || !settings || activeMute(settings.alarmMute, now)) return null;
  return (
    <div className="relative flex flex-wrap items-baseline justify-between gap-x-4 py-3 lg:py-2">
      <Link to="/guard" className={`font-medium ${ROW_LINK_CLASS}`}>
        {t('wakeup.nextAlarm')}
      </Link>
      <span className="text-sm text-muted-foreground tabular-nums">
        {formatRing(rings.first, now, rings.timeZone, i18n.language, t)}
      </span>
    </div>
  );
}
