import type { FocusPeriod } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { Headline } from '@/shared/Headline';
import type { StatsPeriod } from '../lib/stats-periods';
import type { Stats } from '../lib/use-stats';
import { StartFocusButton } from './StartFocusButton';

/** Berapa lama fokus di rentang yang dipilih, dibanding sebelumnya. */
export function PeriodSummary({
  stats,
  shown,
  period,
}: {
  stats: Stats;
  shown: StatsPeriod;
  period: FocusPeriod;
}) {
  const { t } = useTranslation();
  const target = formatMinutes(stats.targetMinutes, t);
  const change = period.minutes - (period.before ?? period.minutes);
  const note = [
    period.before === null || (change === 0 && period.minutes === 0)
      ? null
      : t(`focus.stats.compare.${shown}.${change === 0 ? 'same' : change > 0 ? 'more' : 'less'}`, {
          time: formatMinutes(Math.abs(change), t),
        }),
    period.minutes === 0
      ? t(`focus.stats.none.${shown}`)
      : stats.targetMinutes > 0
        ? t('focus.stats.metDays', { count: period.metDays, target })
        : null,
  ];
  // Tanpa waktu fokus, kalimat itu dulu, baru perbandingannya.
  if (period.minutes === 0) note.reverse();
  return (
    <Headline
      id="focus-time"
      label={t('focus.stats.focusTime')}
      title={formatMinutes(period.minutes, t)}
      note={note.filter(Boolean).join(' ')}
    >
      {period.minutes === 0 && shown === 'recent' ? <StartFocusButton /> : null}
    </Headline>
  );
}
