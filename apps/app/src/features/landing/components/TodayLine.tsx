import { cn } from '@lazy-breaker/ui';
import { useRef, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { useNow } from '@/features/schedule';
import { formatMinutes } from '@/shared/format-minutes';
import { clockText, DAY_MINUTES, DAY_STEP, leftToday, measureFrom } from '../lib/day-line';
import { WRAP } from '../lib/layout';
import { useDayRuler } from '../lib/use-landing-motion';
import { Drawing } from './Sketch';

const TICKS = Array.from({ length: DAY_MINUTES / DAY_STEP }, (_, i) => i * DAY_STEP);
/** Tengah malam tidak ditulis: letaknya persis di kedua tepi layar. */
const HOURS = [3, 6, 9, 12, 15, 18, 21];
/** Dua angka jam yang lebih dekat dari ini saling menimpa. */
const LABEL_PX = 170;

const tickClass = (minute: number) => {
  if (minute % 60 === 0) return 'h-[70%]';
  // Di HP satu garis = 20 menit, karena 144 garis akan menempel jadi satu bidang.
  if (minute % 20 !== 0) return cn('hidden sm:block', minute % 30 === 0 ? 'h-[46%]' : 'h-[28%]');
  return 'h-[28%]';
};

/** Miring dan panjang sebelahnya sedikit, supaya terlihat ditarik tangan satu per satu. */
const wobble = (minute: number) => Math.sin(minute * 1.29);

/** Jarum jam dinding di gambar kamar, supaya jamnya sama dengan jam di garis hari. */
function WallClock({ minutes }: { minutes: number }) {
  return (
    <g transform="translate(740 130)" className="stroke-foreground" strokeLinecap="round">
      <path d="M0 0L1 -20" strokeWidth="3" transform={`rotate(${minutes / 2})`} />
      <path d="M0 0L-1 -30" strokeWidth="2.2" transform={`rotate(${minutes * 6})`} />
    </g>
  );
}

/**
 * Kamar yang lantainya hari pengunjung sendiri: yang sudah lewat tegas, sisanya pudar. Garisnya bisa
 * dipakai mengukur: tunjuk satu jam, dan jaraknya dari sekarang tertulis di bawahnya.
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
    <div className={cn(WRAP, className)}>
      <div className="paper-sheet overflow-clip rounded-sm">
        <Drawing name="room" viewBox="0 20 1328 456" className="-mb-1 hidden sm:block">
          <WallClock minutes={minutes} />
        </Drawing>
        {/* Di HP hanya sofanya yang diperbesar, supaya orangnya tetap kelihatan. */}
        <Drawing name="room" viewBox="558 60 578 416" className="-mb-0.5 sm:hidden">
          <WallClock minutes={minutes} />
        </Drawing>
        <div
          ref={line}
          aria-hidden="true"
          className="group/line cursor-crosshair touch-pan-y select-none"
          style={{ '--at': minutes / DAY_MINUTES, '--probe': 0 } as CSSProperties}
        >
          <div className="relative h-14 lg:h-16">
            {TICKS.map((minute) => (
              <span
                key={minute}
                data-tick={minute}
                className={cn(
                  'absolute top-0 w-0.5 origin-top rounded-full bg-tick',
                  tickClass(minute),
                )}
                style={{
                  left: `${(minute / DAY_MINUTES) * 100}%`,
                  rotate: `${wobble(minute) * 3}deg`,
                }}
              />
            ))}
            <span className="absolute inset-y-0 right-0 left-[calc(var(--at)*100%)] bg-background/72" />
            <span className="absolute -top-4 bottom-0 left-[calc(var(--at)*(100%-3px))] w-[3px] rounded-full bg-sky before:absolute before:top-0 before:left-1/2 before:size-3.5 before:-translate-1/2 before:rounded-full before:bg-sky" />
            <span className="absolute inset-y-0 left-[calc(var(--probe)*(100%-2px))] w-0.5 bg-foreground opacity-0 transition-opacity duration-200 group-data-probe/line:opacity-100" />
          </div>
          <div className="relative mt-1 h-6 text-base leading-6 text-muted-foreground">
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
          {/* Digeser sebanding letaknya, jadi tidak pernah keluar dari tepi lembar. */}
          <div className="relative mt-1 h-8 text-2xl leading-8 whitespace-nowrap">
            <span
              ref={nowText}
              className="absolute top-0 left-[calc(var(--at)*100%)] translate-x-[calc(var(--at)*-100%)] px-2 text-sky transition-opacity duration-200 group-data-probe-near/line:opacity-0"
            >
              {clockText(minutes, locale)}
            </span>
            <span className="absolute top-0 left-[calc(var(--probe)*100%)] flex translate-x-[calc(var(--probe)*-100%)] items-baseline gap-2 px-2 opacity-0 transition-opacity duration-200 group-data-probe/line:opacity-100">
              <span ref={probeTime} />
              <span ref={probeAway} className="text-base text-muted-foreground" />
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 px-4 pt-2 pb-5 sm:px-6">
          <p className="text-xl leading-snug lg:text-2xl">
            <span className="sr-only">
              {t('landing.now.clock', { time: clockText(minutes, locale) })}{' '}
            </span>
            {t('landing.now.left', { left: formatMinutes(left, tLanding) })}
          </p>
          <p aria-hidden="true" className="text-base text-muted-foreground">
            <span className="sm:hidden">{t('landing.now.scale', { count: 20 })}</span>
            <span className="hidden sm:inline">{t('landing.now.scale', { count: DAY_STEP })}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
