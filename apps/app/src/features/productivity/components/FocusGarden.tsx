import { plantScale, type FocusDay, type FocusPeriod } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { useMediaQuery } from '@/shared/use-media-query';
import { PLANT_BASE, PLANT_ROOM } from '../lib/plant-size';
import { dayText, weekdayLabel } from '../lib/stats-format';
import type { Stats } from '../lib/use-stats';
import { Plant } from './Plant';

const CELL = 'relative flex min-w-0 flex-col items-center text-center';

/**
 * Kebun fokus (About #268): satu tanaman per hari. Di layar lebar lamanya tertulis di bawah tiap
 * tanaman; di HP tidak muat, jadi harinya radio yang diketuk dan satu baris membacakannya.
 */
export function FocusGarden({ stats, period }: { stats: Stats; period: FocusPeriod }) {
  const { t, i18n } = useTranslation();
  const wide = useMediaQuery('(min-width: 64rem)');
  const name = useId();
  const { days } = period;
  const [picked, setPicked] = useState(days.length - 1);
  const { today, targetMinutes } = stats;
  const { heights, target } = plantScale(days, targetMinutes);
  const shown = days[picked];
  const text = (day: FocusDay) =>
    dayText(
      day,
      day.day === today ? t('focus.log.today') : weekdayLabel(day.day, i18n.language, 'long'),
      targetMinutes,
      t,
    );
  // Bunga di tepi kanan menutupi tulisannya, jadi pindah ke kiri, atau hilang bila keduanya mekar:
  // targetnya tetap tertulis di bawah angka besarnya.
  const labelSide = !days.at(-1)?.met ? 'right-0' : !days[0]?.met ? 'left-0' : null;

  return (
    <section aria-label={t('focus.stats.days')}>
      <div
        className="relative grid grid-cols-7"
        {...(wide ? { role: 'list' } : { role: 'radiogroup', 'aria-label': t('focus.stats.days') })}
      >
        {target === null ? null : (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 border-t-2 border-dotted border-plant-stem/75"
            style={{ top: PLANT_BASE - target * PLANT_ROOM - 1 }}
          >
            {wide && labelSide ? (
              <span className={cn('absolute bottom-1 text-xs text-sky', labelSide)}>
                {t('focus.stats.targetNote', { time: formatMinutes(targetMinutes, t) })}
              </span>
            ) : null}
          </div>
        )}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 h-[3px] bg-plant-soil"
          style={{ top: PLANT_BASE - 1.5 }}
        />
        {days.map((day, i) => {
          const plant = <Plant height={heights[i] ?? 0} bloom={day.met} wide={wide} index={i} />;
          const isToday = day.day === today;
          return wide ? (
            <div key={day.day} role="listitem" className={CELL}>
              {plant}
              <span className="sr-only">{text(day)}</span>
              <span aria-hidden="true" className={cn('mt-3 font-medium', isToday && 'text-sky')}>
                {isToday ? t('focus.log.today') : weekdayLabel(day.day, i18n.language)}
              </span>
              <span aria-hidden="true" className="text-sm text-muted-foreground tabular-nums">
                {day.minutes === 0 ? t('focus.stats.map.empty') : formatMinutes(day.minutes, t)}
                {day.minutes === day.counted ? null : (
                  <span className="block text-xs">
                    {t('focus.stats.countedAs', { time: formatMinutes(day.counted, t) })}
                  </span>
                )}
              </span>
            </div>
          ) : (
            <label
              key={day.day}
              className={cn(
                CELL,
                'cursor-pointer rounded-md has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              )}
            >
              <input
                type="radio"
                name={name}
                aria-label={text(day)}
                checked={i === picked}
                onChange={() => setPicked(i)}
                className="sr-only"
              />
              {plant}
              <span
                aria-hidden="true"
                className={cn(
                  'mt-2 rounded-md px-1.5 py-1 text-sm',
                  i === picked ? 'bg-sky-soft font-medium' : 'text-muted-foreground',
                  isToday && 'text-sky',
                )}
              >
                {weekdayLabel(day.day, i18n.language)}
              </span>
            </label>
          );
        })}
      </div>
      {wide || !shown ? null : (
        <p className="mt-2 min-h-10 text-sm text-pretty tabular-nums">{text(shown)}</p>
      )}
    </section>
  );
}
