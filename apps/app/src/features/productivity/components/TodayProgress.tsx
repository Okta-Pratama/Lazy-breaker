import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { SummaryNumber } from '@/shared/SummaryNumber';
import { useStats } from '../lib/use-stats';

/** Waktu fokus hari ini di Ringkasan. Skornya ada di Perkembangan (About #261). */
export function TodayProgress() {
  const { t } = useTranslation();
  const stats = useStats();
  if (!stats) return null;
  const { todayMinutes, targetMinutes } = stats;
  const short = targetMinutes - todayMinutes;
  return (
    <SummaryNumber
      to="/focus/stats"
      label={t('focus.stats.focusToday')}
      place={t('nav.stats')}
      value={formatMinutes(todayMinutes, t)}
      part={todayMinutes / Math.max(1, targetMinutes)}
      left={t('focus.stats.targetNote', { time: formatMinutes(targetMinutes, t) })}
      right={
        short > 0
          ? t('focus.stats.short', { time: formatMinutes(short, t) })
          : t('focus.stats.map.reached')
      }
    />
  );
}
