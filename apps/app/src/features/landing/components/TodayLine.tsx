import { cn } from '@lazy-breaker/ui';
import { useRef, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { useNow } from '@/features/schedule';
import { formatMinutes } from '@/shared/format-minutes';
import { clockText, DAY_MINUTES, DAY_STEP, leftToday, measureFrom } from '../lib/day-line';
import { WRAP } from '../lib/layout';
import { useDayRuler } from '../lib/use-landing-motion';

const TICKS = Array.from({ length: DAY_MINUTES / DAY_STEP }, (_, i) => i * DAY_STEP);
/** Tengah malam tidak ditulis: letaknya persis di kedua tepi layar. */
const HOURS = [3, 6, 9, 12, 15, 18, 21];
/** Dua angka jam yang lebih dekat dari ini saling menimpa. */
const LABEL_PX = 170;

/** Garis terpanjang hanya 58%, supaya jarumnya menjulang dan garis di bawah kursor bisa terangkat. */
const tickClass = (minute: number) => {
  if (minute % 60 === 0) return 'h-[58%]';
  // Di HP satu garis = 20 menit, karena 144 garis akan menempel jadi satu bidang.
  if (minute % 20 !== 0) return cn('hidden sm:block', minute % 30 === 0 ? 'h-[38%]' : 'h-[25%]');
  return 'h-[25%]';
};

/**
 * Hari pengunjung sendiri, selebar layar: yang sudah lewat tegas, sisanya pudar. Garisnya bisa
 * dipakai mengukur: tunjuk satu jam, dan jaraknya dari sekarang tertulis di atasnya.
 */
export function TodayLine({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const { t: tLanding } = useTranslation('translation', { keyPrefix: 'landing' });
  const line = useRef<HTMLDivElement>(null);
  const nowText = useRef<HTMLSpanElement>(null);
  const probeTime = useRef<HTMLSpanElement>(null);
  const probeAway = useRef<HTMLSpanElement>(null);
  const now = useNow(5_000);
  const { minutes, left } = leftToday(now, Intl.DateTimeFormat().resolvedOptions().timeZone);
  const locale = i18n.language;

  // Ditulis langsung ke elemen: keduanya berubah di tiap gerak kursor.
  useDayRuler(line, minutes, {
    now: (minute) => {
      line.current?.style.setProperty('--at', String(minute / DAY_MINUTES));
      if (nowText.current) nowText.current.textContent = clockText(minute, locale);
    },
    probe: (at, width) => {
      const box = line.current;
      if (!box) return;
      box.toggleAttribute('data-probe', at !== null);
      if (at === null) {
        box.removeAttribute('data-probe-near');
        return;
      }
      const point = measureFrom(at * DAY_MINUTES, minutes);
      const place = point.at / DAY_MINUTES;
      const span = formatMinutes(Math.abs(point.away), tLanding);
      box.style.setProperty('--probe', String(place));
      box.toggleAttribute(
        'data-probe-near',
        Math.abs(place - minutes / DAY_MINUTES) * width < LABEL_PX,
      );
      if (probeTime.current) probeTime.current.textContent = clockText(point.at, locale);
      if (probeAway.current) {
        probeAway.current.textContent =
          point.away === 0
            ? t('landing.now.same')
            : t(point.away > 0 ? 'landing.now.ahead' : 'landing.now.ago', { span });
      }
    },
  });

  return (
    <div className={cn('overflow-x-clip', className)}>
      <div
        ref={line}
        aria-hidden="true"
        className="group/line cursor-crosshair touch-pan-y pt-12 select-none"
        style={{ '--at': minutes / DAY_MINUTES, '--probe': 0 } as CSSProperties}
      >
        <div className="relative h-32 sm:h-36 lg:h-44">
          {TICKS.map((minute) => (
            <span
              key={minute}
              data-tick={minute}
              className={cn('absolute bottom-0 w-0.5 origin-bottom bg-tick', tickClass(minute))}
              style={{ left: `${(minute / DAY_MINUTES) * 100}%` }}
            />
          ))}
          <span className="absolute inset-y-0 right-0 left-[calc(var(--at)*100%)] bg-background/72" />
          <span className="absolute inset-y-0 left-[calc(var(--at)*(100%-3px))] w-[3px] bg-sky before:absolute before:top-0 before:left-1/2 before:size-3 before:-translate-1/2 before:rounded-full before:bg-sky">
            {/* Digeser sebanding letaknya, jadi tidak pernah keluar dari tepi layar. */}
            <span
              ref={nowText}
              className="absolute bottom-[calc(100%+0.75rem)] left-0 translate-x-[calc(var(--at)*-100%)] px-1 text-2xl leading-none font-bold text-sky tabular-nums transition-opacity duration-200 group-data-probe-near/line:opacity-0"
            >
              {clockText(minutes, locale)}
            </span>
          </span>
          <span className="absolute inset-y-0 left-[calc(var(--probe)*(100%-2px))] w-0.5 bg-foreground opacity-0 transition-opacity duration-200 group-data-probe/line:opacity-100">
            <span className="absolute bottom-[calc(100%+0.75rem)] left-0 flex translate-x-[calc(var(--probe)*-100%)] items-baseline gap-2 bg-background px-1 leading-none whitespace-nowrap">
              <span ref={probeTime} className="text-2xl leading-none font-bold tabular-nums" />
              <span ref={probeAway} className="text-sm leading-none text-muted-foreground" />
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
        <p className="text-xl leading-snug font-bold tracking-tight lg:text-2xl">
          <span className="sr-only">
            {t('landing.now.clock', { time: clockText(minutes, locale) })}{' '}
          </span>
          {t('landing.now.left', { left: formatMinutes(left, tLanding) })}
        </p>
        <p aria-hidden="true" className="text-sm text-muted-foreground">
          <span className="sm:hidden">{t('landing.now.scale', { count: 20 })}</span>
          <span className="hidden sm:inline">{t('landing.now.scale', { count: DAY_STEP })}</span>
        </p>
      </div>
    </div>
  );
}
