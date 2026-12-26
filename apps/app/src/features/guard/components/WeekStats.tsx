import { ListRow, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { formatDay } from '@/features/schedule';
import { DayColumns } from '@/shared/DayColumns';
import { formatMinutes } from '@/shared/format-minutes';
import type { UsageStats } from '../lib/summary';

/** Tujuh hari terakhir: batang per hari, lalu ringkasannya. */
export function WeekStats({ stats, today }: { stats: UsageStats; today: string }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const weekday = (day: string) =>
    new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(
      new Date(`${day}T00:00:00Z`),
    );
  const columns = stats.days.map(({ day, minutes, granted }) => {
    const name = day === today ? t('guard.stats.today') : weekday(day);
    const used = formatMinutes(minutes, t);
    return {
      day,
      label: formatDay(day, locale, 'weekday'),
      value: minutes,
      limit: granted,
      text:
        granted !== null
          ? t('guard.stats.dayOf', { day: name, used, granted: formatMinutes(granted, t) })
          : t(minutes === 0 ? 'guard.stats.dayNone' : 'guard.stats.day', { day: name, used }),
    };
  });
  // Hari sebelum kuncinya dipasang tidak ikut dirata-rata.
  const counted = stats.days.filter((d) => d.granted !== null || d.minutes > 0);
  const total = counted.reduce((sum, d) => sum + d.minutes, 0);
  const over = stats.days.filter((d) => d.granted !== null && d.minutes > d.granted).length;
  const facts = [
    {
      key: 'average',
      value: formatMinutes(Math.round(total / Math.max(1, counted.length)), t),
      show: counted.length > 0,
    },
    { key: 'overDays', value: t('guard.stats.days', { count: over }), show: over > 0 },
    {
      key: 'blocked',
      value: t('guard.stats.times', { count: stats.blocked }),
      show: stats.blocked > 0,
    },
    {
      key: 'emergencies',
      value: t('guard.stats.times', { count: stats.emergencies }),
      show: stats.emergencies > 0,
    },
    {
      key: 'uptime',
      value: `${(stats.uptimePercent ?? 0).toLocaleString(locale)}%`,
      show: stats.uptimePercent !== null,
    },
  ].filter((fact) => fact.show);

  return (
    <Section id="leisure-week" title={t('guard.stats.week')}>
      <DayColumns label={t('guard.stats.week')} columns={columns} />
      {over > 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">{t('guard.stats.overLegend')}</p>
      ) : null}
      <ul className="mt-4 divide-y border-t text-sm">
        {facts.map(({ key, value }) => (
          <ListRow
            key={key}
            column
            title={t(`guard.stats.${key}`)}
            trailing={<span className="text-foreground">{value}</span>}
          />
        ))}
      </ul>
    </Section>
  );
}
