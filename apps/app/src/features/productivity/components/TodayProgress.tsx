import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { SummaryRow } from '@/shared/SummaryRow';
import { useStats } from '../lib/use-stats';

/** Waktu fokus hari ini di Ringkasan. Skornya ada di Perkembangan (About #261). */
export function TodayProgress() {
  const { t } = useTranslation();
  const stats = useStats();
  if (!stats) return null;
  const streak = stats.streak.current;
  return (
    <SummaryRow
      to="/focus/stats"
      label={t('focus.stats.focusToday')}
      note={
        <>
          {t('focus.stats.targetNote', { time: formatMinutes(stats.targetMinutes, t) })}
          {streak > 0 ? `, ${t('focus.stats.todayStreak', { count: streak })}` : null}
        </>
      }
      value={formatMinutes(stats.todayMinutes, t)}
    />
  );
}
