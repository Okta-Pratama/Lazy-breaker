import { addDays, type LocalDay } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDay, formatDayRange, formatMonth, mondayOf, shiftMonth } from '../lib/time';

/**
 * Penggeser tanggal: `‹ Kamis, 24 Des ›`, sepekan, atau sebulan. Agenda tidak digeser, jadi di sana
 * hanya tampil jalan pulang ke hari ini. Di HP jalan pulangnya di bawah tanggal supaya sebaris
 * dengan tombol di kanannya.
 */
export function CalendarNav({
  unit,
  focusDay,
  onNavigate,
  onToday,
  wide,
}: {
  unit: 'day' | 'week' | 'month' | 'agenda';
  focusDay: LocalDay;
  onNavigate: (day: LocalDay) => void;
  /** Kosong bila hari ini sudah tampil. */
  onToday: (() => void) | undefined;
  wide: boolean;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const back = onToday ? (
    <Button variant="link" size="link" onClick={onToday}>
      {t('schedule.todayButton')}
    </Button>
  ) : null;
  if (unit === 'agenda') return <div>{back}</div>;

  const shift = (delta: 1 | -1) =>
    onNavigate(
      unit === 'month'
        ? shiftMonth(focusDay, delta)
        : addDays(focusDay, unit === 'week' ? delta * 7 : delta),
    );
  const monday = mondayOf(focusDay);
  // Yang pendek untuk layar di bawah 375px.
  const [label, short] = {
    day: () => [formatDay(focusDay, locale, 'medium'), formatDay(focusDay, locale, 'short')],
    week: () => [formatDayRange(monday, addDays(monday, 6), locale), null],
    month: () => [formatMonth(focusDay, locale), formatMonth(focusDay, locale, 'short')],
  }[unit]();

  return (
    <div className="flex min-w-0 items-center">
      <Button
        variant="ghost"
        size="icon"
        className="-ml-3 max-lg:w-9"
        aria-label={t(`schedule.prev.${unit}`)}
        onClick={() => shift(-1)}
      >
        <ChevronLeft aria-hidden="true" className="size-[22px]" strokeWidth={1.75} />
      </Button>
      <div className="relative flex flex-col items-center px-1">
        <p className="font-medium whitespace-nowrap max-lg:text-sm" aria-live="polite">
          <span className={short ? 'max-[374px]:hidden' : undefined}>{label}</span>
          {short && short !== label ? <span className="min-[375px]:hidden">{short}</span> : null}
        </p>
        {wide || !onToday ? null : (
          // Bidang sentuhnya meliputi tanggal di atasnya.
          <button
            type="button"
            onClick={onToday}
            className="text-xs text-muted-foreground underline underline-offset-2 outline-none after:absolute after:inset-x-0 after:-inset-y-1 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {t('schedule.todayButton')}
          </button>
        )}
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="max-lg:w-9"
        aria-label={t(`schedule.nextUnit.${unit}`)}
        onClick={() => shift(1)}
      >
        <ChevronRight aria-hidden="true" className="size-[22px]" strokeWidth={1.75} />
      </Button>
      {wide && back ? <div className="ml-4">{back}</div> : null}
    </div>
  );
}
