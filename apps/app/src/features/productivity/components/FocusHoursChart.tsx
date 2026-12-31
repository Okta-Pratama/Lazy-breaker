import { ListRow, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { formatWallClock } from '@/features/schedule';
import { DayColumns } from '@/shared/DayColumns';
import { formatSpent } from '../lib/spent';
import type { Stats } from '../lib/use-stats';

/** Jam yang diberi label; 24 jam sekaligus bertumpuk di HP. */
const LABEL_EVERY = 6;

/** Rata-rata fokus di tiap jam, dan seberapa fokus kerjanya. */
export function FocusHoursChart({ stats }: { stats: Stats }) {
  const { t, i18n } = useTranslation();
  const { hours, rating, breakMinutes } = stats;
  const clock = (hour: number) =>
    formatWallClock(`${String(hour % 24).padStart(2, '0')}:00`, i18n.language);
  const title = t('focus.stats.hoursTitle');
  if (hours.peak === null) {
    return (
      <Section id="focus-hours" title={title}>
        <p className="text-sm text-muted-foreground">{t('focus.stats.hoursNone')}</p>
      </Section>
    );
  }
  return (
    <Section
      id="focus-hours"
      title={title}
      action={<span className="text-sm text-muted-foreground">{t('focus.stats.hoursFrom')}</span>}
    >
      <DayColumns
        label={title}
        initial={hours.peak}
        columns={hours.seconds.map((seconds, hour) => ({
          day: String(hour),
          label: hour % LABEL_EVERY === 0 ? String(hour).padStart(2, '0') : '',
          value: seconds,
          text: t(
            seconds === 0
              ? 'focus.stats.hourNone'
              : hour === hours.peak
                ? 'focus.stats.hourPeak'
                : 'focus.stats.hour',
            { from: clock(hour), to: clock(hour + 1), time: formatSpent(seconds, t) },
          ),
        }))}
      />
      <ul className="mt-2 divide-y text-sm">
        {breakMinutes === null ? null : (
          <ListRow
            column
            title={t('focus.stats.breaks')}
            trailing={
              <span className="text-foreground">
                {breakMinutes === 0
                  ? t('focus.stats.breaksNone')
                  : t('focus.stats.breaksEach', { time: formatSpent(breakMinutes * 60, t) })}
              </span>
            }
          />
        )}
        {rating === null ? null : (
          <ListRow
            column
            title={t('focus.stats.ratingTitle')}
            trailing={
              <span className="text-foreground">
                {t('focus.stats.ratingOf', { rating: rating.toLocaleString(i18n.language) })}
              </span>
            }
          />
        )}
      </ul>
    </Section>
  );
}
