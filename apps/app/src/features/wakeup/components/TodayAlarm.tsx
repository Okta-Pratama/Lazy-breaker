import { activeMute } from '@lazy-breaker/core';
import { ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useNow } from '@/features/schedule';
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
  return (
    <div className="relative flex flex-wrap items-baseline justify-between gap-x-4 py-3 lg:py-2">
      <Link to="/guard" className={`font-medium ${ROW_LINK_CLASS}`}>
        {t('wakeup.nextAlarm')}
      </Link>
      <span className="text-sm text-muted-foreground tabular-nums">
        {next.at ? formatRing(next.at, { now, timeZone, locale: i18n.language, t }) : null}
      </span>
    </div>
  );
}
