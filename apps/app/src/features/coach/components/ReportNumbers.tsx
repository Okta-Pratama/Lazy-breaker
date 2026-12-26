import type { CoachMetrics } from '@lazy-breaker/core';
import { ListRow, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';

interface NumberRow {
  key: string;
  value: string;
  note?: string;
}

/** Angka yang dibaca AI, dihitung aplikasi. Yang tidak dipakai minggu itu tidak ditulis. */
export function ReportNumbers({ metrics }: { metrics: CoachMetrics }) {
  const { t, i18n } = useTranslation();
  const { productivity: p, guard: g, checkins, wake, daysCovered: days } = metrics;
  const { done, late, missed, skipped } = checkins.total;
  const marked = done + late + missed + skipped;
  const of = (count: number, total: number) => t('coach.numbers.of', { count, total });
  const rows: NumberRow[] = [
    { key: 'focus', value: formatMinutes(p.totalMinutes, t) },
    { key: 'targetDays', value: t('coach.numbers.ofDays', { count: p.daysTargetMet, days }) },
  ];
  if (p.averageFocusRating !== null) {
    const rating = p.averageFocusRating.toLocaleString(i18n.language);
    rows.push({ key: 'rating', value: t('focus.stats.ratingOf', { rating }) });
  }
  if (g.enabled) {
    rows.push({
      key: 'leisure',
      value: formatMinutes(g.usedMinutes, t),
      note: t('coach.numbers.leisureOf', { granted: formatMinutes(g.grantedMinutes, t) }),
    });
  }
  if (marked > 0) rows.push({ key: 'checkins', value: of(done, marked) });
  if (wake.total > 0) rows.push({ key: 'wake', value: of(wake.onTime, wake.total) });
  return (
    <Section id="coach-numbers" title={t('coach.numbers.title')}>
      <ul className="divide-y border-t text-sm">
        {rows.map(({ key, value, note }) => (
          <ListRow
            key={key}
            column
            title={t(`coach.numbers.${key}`)}
            note={note}
            trailing={<span className="text-foreground">{value}</span>}
          />
        ))}
      </ul>
    </Section>
  );
}
