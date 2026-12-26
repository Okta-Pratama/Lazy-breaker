import type { FocusPeriod } from '@lazy-breaker/core';
import { cn, ListRow, Section } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { DayColumns } from '@/shared/DayColumns';
import { formatMinutes } from '@/shared/format-minutes';
import { MainPanel } from '@/shared/MainPanel';
import { activityColor } from '../lib/activity-color';
import { dayText, stackOrder, weekdayLabel } from '../lib/stats-format';
import type { Stats } from '../lib/use-stats';
import { StartFocusButton } from './StartFocusButton';

const PERIODS = ['recent', 'lastWeek'] as const;
type Period = (typeof PERIODS)[number];

/** Berapa lama fokus, dibanding sebelumnya, lalu tiap harinya dan tiap jenisnya. */
export function PeriodSummary({ stats }: { stats: Stats }) {
  const { t } = useTranslation();
  const [shown, setShown] = useState<Period>('recent');
  const period = stats[shown];
  const target = formatMinutes(stats.targetMinutes, t);
  const change = period.minutes - (period.before ?? period.minutes);
  const note = [
    period.minutes === 0
      ? t(`focus.stats.none.${shown}`)
      : stats.targetMinutes > 0
        ? t('focus.stats.metDays', { count: period.metDays, target })
        : null,
    period.before === null || (change === 0 && period.minutes === 0)
      ? null
      : t(`focus.stats.compare.${shown}.${change === 0 ? 'same' : change > 0 ? 'more' : 'less'}`, {
          time: formatMinutes(Math.abs(change), t),
        }),
  ];
  return (
    <>
      <div className="flex flex-col gap-4">
        <ChoiceGroup
          variant="tabs"
          name="stats-period"
          legend={t('focus.stats.period')}
          options={PERIODS.map((value) => ({ value, labelKey: `focus.stats.${value}` }))}
          value={shown}
          onChange={setShown}
        />
        <MainPanel
          id="focus-time"
          label={t('focus.stats.focusTime')}
          title={formatMinutes(period.minutes, t)}
          note={note.filter(Boolean).join(' ')}
        >
          {period.minutes === 0 && shown === 'recent' ? (
            <StartFocusButton note={null} variant="default" />
          ) : null}
        </MainPanel>
      </div>
      {period.byType.length > 0 ? <Days key={shown} stats={stats} period={period} /> : null}
    </>
  );
}

function Days({ stats, period }: { stats: Stats; period: FocusPeriod }) {
  const { t, i18n } = useTranslation();
  const { today, targetMinutes, types } = stats;
  const name = (day: string) =>
    day === today ? t('focus.log.today') : weekdayLabel(day, i18n.language, 'long');
  const stack = stackOrder(types).filter((type) => type.is_productive);
  const typeOf = new Map(types.map((type) => [type.id, type]));
  return (
    <Section id="focus-days" title={t('focus.stats.days')}>
      <DayColumns
        label={t('focus.stats.days')}
        columns={period.days.map((day) => ({
          day: day.day,
          label: weekdayLabel(day.day, i18n.language),
          // Tingginya menit yang dihitung, supaya menyentuh garis selalu berarti tercapai.
          value: day.counted,
          parts: stack.flatMap((type) => {
            const value = (day.byType[type.id] ?? 0) * type.weight;
            return value > 0 ? [{ key: type.id, value, color: activityColor(type.color) }] : [];
          }),
          text: dayText(day, name(day.day), targetMinutes, t),
        }))}
        {...(targetMinutes > 0
          ? {
              line: {
                value: targetMinutes,
                label: t('focus.stats.targetLine', { time: formatMinutes(targetMinutes, t) }),
              },
            }
          : {})}
      />
      <ul aria-label={t('focus.stats.byType')} className="mt-4 divide-y border-t text-sm">
        {period.byType.map(({ typeId, minutes }) => {
          const type = typeOf.get(typeId);
          const counted = type?.is_productive ?? false;
          const weight = type?.weight ?? 0;
          return (
            <ListRow
              key={typeId}
              column
              title={
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={cn('size-3 shrink-0 rounded-xs', !counted && 'border border-input')}
                    style={counted ? { background: activityColor(type?.color) } : undefined}
                  />
                  <span className="min-w-0 wrap-break-word">
                    {type?.name ?? t('focus.log.untitled')}
                  </span>
                </span>
              }
              note={
                counted && weight === 1 ? null : (
                  <span className="ml-5 block">
                    {counted
                      ? t('focus.stats.weight', {
                          percent: Math.round(weight * 100).toLocaleString(i18n.language),
                        })
                      : t('focus.stats.notCounted')}
                  </span>
                )
              }
              trailing={<span className="text-foreground">{formatMinutes(minutes, t)}</span>}
            />
          );
        })}
      </ul>
    </Section>
  );
}
