import { addDays, type LocalDay } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDay, formatDayRange, formatMonth, mondayOf, shiftMonth } from '../lib/time';

/** Penggeser tanggal: `‹ Kamis, 24 Desember ›`, sepekan, atau sebulan. */
export function CalendarNav({
  unit,
  focusDay,
  onNavigate,
  className,
}: {
  unit: 'day' | 'week' | 'month';
  focusDay: LocalDay;
  onNavigate: (day: LocalDay) => void;
  className?: string;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const shift = (delta: 1 | -1) =>
    onNavigate(
      unit === 'month'
        ? shiftMonth(focusDay, delta)
        : addDays(focusDay, unit === 'week' ? delta * 7 : delta),
    );
  const monday = mondayOf(focusDay);
  const label = {
    day: () => formatDay(focusDay, locale),
    week: () => formatDayRange(monday, addDays(monday, 6), locale),
    month: () => formatMonth(focusDay, locale),
  }[unit]();

  return (
    <div className={cn('flex items-center justify-between', className)}>
      <Button
        variant="ghost"
        size="icon"
        className="-ml-3"
        aria-label={t(`schedule.prev.${unit}`)}
        onClick={() => shift(-1)}
      >
        <ChevronLeft aria-hidden="true" className="size-[22px]" strokeWidth={1.75} />
      </Button>
      <p className="px-1 text-center font-semibold" aria-live="polite">
        {label}
      </p>
      <Button
        variant="ghost"
        size="icon"
        className="-mr-3"
        aria-label={t(`schedule.nextUnit.${unit}`)}
        onClick={() => shift(1)}
      >
        <ChevronRight aria-hidden="true" className="size-[22px]" strokeWidth={1.75} />
      </Button>
    </div>
  );
}
