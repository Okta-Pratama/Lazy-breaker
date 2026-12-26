import type { HeatmapCell } from '@lazy-breaker/core';
import { cn, ListRow, Section } from '@lazy-breaker/ui';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { dayText, longDateLabel, monthLabel, weekdayLabel } from '../lib/stats-format';
import type { Stats } from '../lib/use-stats';

const LEVEL_CLASS: Record<HeatmapCell['level'], string> = {
  0: 'bg-secondary',
  1: 'bg-primary/30',
  2: 'bg-primary/50',
  3: 'bg-primary/80',
  4: 'bg-primary',
};

const LEGEND = [
  { key: 'empty', levels: [0] },
  { key: 'below', levels: [1, 2] },
  { key: 'reached', levels: [3, 4] },
] as const;

/**
 * Peta 12 minggu ala GitHub: kolom = minggu, baris = Senin sampai Minggu. Tiap kotak radio asli,
 * jadi bisa diketuk di HP dan dipindah dengan panah, dan papan ketik cukup berhenti sekali.
 */
export function FocusMap({ stats }: { stats: Stats }) {
  const { t, i18n } = useTranslation();
  const name = useId();
  const [picked, setPicked] = useState(stats.today);
  const [pointed, setPointed] = useState<string | null>(null);
  const locale = i18n.language;
  const weeks = stats.heatmap;
  const cells = weeks.flat().filter((cell) => cell !== null);
  const text = (cell: HeatmapCell) =>
    dayText(
      cell,
      cell.day === stats.today ? t('focus.log.today') : longDateLabel(cell.day, locale),
      stats.targetMinutes,
      t,
    );
  const shown = cells.find((cell) => cell.day === (pointed ?? picked)) ?? cells.at(-1);
  const facts = [
    ['reachedDays', cells.filter((cell) => cell.met).length],
    ['streak', stats.streak.current],
    ['bestStreak', stats.streak.best],
  ] as const;

  return (
    <Section id="focus-map" title={t('focus.stats.mapTitle')}>
      <p className="min-h-10 text-sm font-medium text-pretty tabular-nums sm:min-h-5">
        {shown ? text(shown) : null}
      </p>
      <div
        role="radiogroup"
        aria-label={t('focus.stats.mapTitle')}
        className="mt-3 grid max-w-96 grid-cols-[auto_repeat(12,minmax(0,1fr))] gap-[3px] text-xs text-muted-foreground"
      >
        {weeks.map((week, w) => {
          const start = week[0]?.day ?? '';
          const before = weeks[w - 1]?.[0]?.day;
          // Nama bulan di minggu pertamanya; yang terlalu dekat dengan tepi kanan tidak muat.
          const month = before?.slice(0, 7) !== start.slice(0, 7) && w < weeks.length - 1;
          return month ? (
            <span
              key={start}
              aria-hidden="true"
              className="w-0 whitespace-nowrap"
              style={{ gridColumn: w + 2, gridRow: 1 }}
            >
              {monthLabel(start, locale)}
            </span>
          ) : null;
        })}
        {(weeks[0] ?? []).map((cell, d) =>
          cell && d % 2 === 0 ? (
            <span
              key={cell.day}
              aria-hidden="true"
              className="self-center pr-1.5 leading-none"
              style={{ gridColumn: 1, gridRow: d + 2 }}
            >
              {weekdayLabel(cell.day, locale)}
            </span>
          ) : null,
        )}
        {weeks.map((week, w) =>
          week.map((cell, d) =>
            cell ? (
              <label
                key={cell.day}
                onPointerEnter={(e) =>
                  e.pointerType === 'mouse' ? setPointed(cell.day) : undefined
                }
                onPointerLeave={() => setPointed(null)}
                className={cn(
                  'relative aspect-square cursor-pointer rounded-xs has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-background',
                  LEVEL_CLASS[cell.level],
                  cell === shown && 'outline-2 outline-offset-1 outline-foreground',
                )}
                style={{ gridColumn: w + 2, gridRow: d + 2 }}
              >
                <input
                  type="radio"
                  name={name}
                  aria-label={text(cell)}
                  checked={cell.day === picked}
                  onChange={() => setPicked(cell.day)}
                  className="sr-only"
                />
              </label>
            ) : null,
          ),
        )}
      </div>
      <ul
        aria-hidden="true"
        className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
      >
        {LEGEND.map(({ key, levels }) => (
          <li key={key} className="flex items-center gap-1.5">
            <span className="flex gap-0.5">
              {levels.map((level) => (
                <span key={level} className={cn('size-3 rounded-xs', LEVEL_CLASS[level])} />
              ))}
            </span>
            {t(`focus.stats.map.${key}`)}
          </li>
        ))}
      </ul>
      <ul className="mt-4 divide-y border-t text-sm">
        {facts.map(([key, count]) => (
          <ListRow
            key={key}
            column
            title={t(`focus.stats.${key}`)}
            trailing={
              <span className="text-foreground">{t('focus.stats.dayCount', { count })}</span>
            }
          />
        ))}
      </ul>
    </Section>
  );
}
