import { cn } from '@lazy-breaker/ui';
import { useCallback, useRef, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { useNow } from '@/features/schedule';
import { formatMinutes } from '@/shared/format-minutes';
import { clockText, DAY_MINUTES, leftToday } from '../lib/day-line';
import { WRAP } from '../lib/layout';
import { useSweep } from '../lib/use-landing-motion';

const STEP = 10;
const TICKS = Array.from({ length: DAY_MINUTES / STEP }, (_, i) => i * STEP);
/** Tengah malam tidak ditulis: letaknya persis di kedua tepi layar. */
const HOURS = [3, 6, 9, 12, 15, 18, 21];

const tickClass = (minute: number) => {
  if (minute % 60 === 0) return 'h-full';
  // Di HP satu garis = 20 menit, karena 144 garis akan menempel jadi satu bidang.
  if (minute % 20 !== 0) return cn('hidden sm:block', minute % 30 === 0 ? 'h-[64%]' : 'h-[40%]');
  return 'h-[40%]';
};

/** Hari pengunjung sendiri, selebar layar: yang sudah lewat tegas, sisanya pudar. */
export function TodayLine({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const { t: tLanding } = useTranslation('translation', { keyPrefix: 'landing' });
  const line = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const now = useNow(5_000);
  const { minutes, left } = leftToday(now, Intl.DateTimeFormat().resolvedOptions().timeZone);
  const locale = i18n.language;

  const show = useCallback(
    (minute: number) => {
      line.current?.style.setProperty('--at', String(minute / DAY_MINUTES));
      if (label.current) label.current.textContent = clockText(minute, locale);
    },
    [locale],
  );
  useSweep(line, minutes, show);

  return (
    <div className={cn('overflow-x-clip', className)}>
      <div
        ref={line}
        aria-hidden="true"
        className="pt-14 select-none"
        style={{ '--at': minutes / DAY_MINUTES } as CSSProperties}
      >
        <div className="relative h-24 sm:h-28 lg:h-36">
          {TICKS.map((minute) => (
            <span
              key={minute}
              className={cn('absolute bottom-0 w-0.5 bg-tick', tickClass(minute))}
              style={{ left: `${(minute / DAY_MINUTES) * 100}%` }}
            />
          ))}
          <span className="absolute inset-y-0 right-0 left-[calc(var(--at)*100%)] bg-background/72" />
          <span className="absolute -top-4 bottom-0 left-[calc(var(--at)*(100%-3px))] w-[3px] bg-sky before:absolute before:top-0 before:left-1/2 before:size-3 before:-translate-1/2 before:rounded-full before:bg-sky">
            {/* Digeser sebanding letaknya, jadi tidak pernah keluar dari tepi layar. */}
            <span
              ref={label}
              className="absolute bottom-[calc(100%+0.75rem)] left-0 translate-x-[calc(var(--at)*-100%)] px-1 text-2xl leading-none font-bold text-sky tabular-nums"
            >
              {clockText(minutes, locale)}
            </span>
          </span>
        </div>
        <div className="relative mt-3 h-5 text-sm leading-5 text-muted-foreground tabular-nums">
          {HOURS.map((hour) => (
            <span
              key={hour}
              className="absolute -translate-x-1/2"
              style={{ left: `calc(${(hour / 24) * 100}% + 1px)` }}
            >
              {hour}
            </span>
          ))}
        </div>
      </div>
      <div
        className={cn(WRAP, 'mt-6 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1')}
      >
        <p className="text-2xl leading-snug font-bold tracking-tight lg:text-[2rem]">
          <span className="sr-only">
            {t('landing.now.clock', { time: clockText(minutes, locale) })}{' '}
          </span>
          {t('landing.now.left', { left: formatMinutes(left, tLanding) })}
        </p>
        <p aria-hidden="true" className="text-sm text-muted-foreground">
          <span className="sm:hidden">{t('landing.now.scale', { count: 20 })}</span>
          <span className="hidden sm:inline">{t('landing.now.scale', { count: STEP })}</span>
        </p>
      </div>
    </div>
  );
}
