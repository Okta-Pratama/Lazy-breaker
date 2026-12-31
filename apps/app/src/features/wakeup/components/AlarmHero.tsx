import type { SleepSpan } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { MoonStar, Sun, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatClock } from '@/features/schedule';
import { formatMinutes } from '@/shared/format-minutes';
import { AlarmDial } from './AlarmDial';

/** Kartu utama Alarm & Kunci: tulisannya di kiri, jam beker di kanan, waktu tidur di bawah. */
export function AlarmHero({
  label,
  title,
  figure = false,
  note,
  dial,
  timeZone,
  sleep = null,
  children,
}: {
  label?: string;
  title: string;
  /** Judulnya jam, jadi ditulis besar. */
  figure?: boolean;
  note: ReactNode;
  /** Yang ditunjuk jarumnya. */
  dial: Date;
  timeZone: string;
  sleep?: SleepSpan | null;
  /** Tombolnya. */
  children?: ReactNode;
}) {
  return (
    <section
      aria-labelledby={label ? 'alarm-label alarm-now' : 'alarm-now'}
      className="@container rounded-xl bg-sky-soft"
    >
      <div className="p-5 @2xl:px-7 @2xl:py-6">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-41 flex-1">
            {label ? (
              <p id="alarm-label" className="text-sm text-muted-foreground">
                {label}
              </p>
            ) : null}
            <h2
              id="alarm-now"
              className={cn(
                'font-semibold tracking-tight',
                figure
                  ? 'text-[2.75rem] leading-[1.15] tabular-nums @xs:text-[3.25rem]'
                  : 'mb-1 text-2xl leading-tight text-balance',
              )}
            >
              {title}
            </h2>
            <div className="max-w-[48ch] text-sm text-muted-foreground">{note}</div>
            <div className="mt-3.5 flex flex-wrap gap-2 empty:hidden">{children}</div>
          </div>
          <AlarmDial
            at={dial}
            timeZone={timeZone}
            sleepMinutes={sleep?.minutes ?? 0}
            className="w-[37cqi] max-w-50 min-w-14 shrink @2xl:mr-9"
          />
        </div>
        {sleep ? <SleepRow sleep={sleep} wake={dial} timeZone={timeZone} /> : null}
      </div>
    </section>
  );
}

/** "22.30 Tidur, 6 jam 30 mnt, 05.00 Bangun": angka dari lengkung di muka jamnya. */
function SleepRow({ sleep, wake, timeZone }: { sleep: SleepSpan; wake: Date; timeZone: string }) {
  const { t, i18n } = useTranslation();
  const clock = (at: Date) => formatClock(at, timeZone, i18n.language);
  const line = (
    <span
      aria-hidden="true"
      className="hidden h-0.5 min-w-2 flex-1 rounded-full bg-sky/35 @xs:block"
    />
  );
  return (
    <dl
      aria-label={t('wakeup.sleep.title')}
      className="mt-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-2 border-t border-sky/20 pt-3.5 @xs:gap-x-3"
    >
      <Moment icon={MoonStar} name={t('wakeup.sleep.start')} time={clock(sleep.start)} />
      <div className="flex flex-1 items-center justify-center gap-2 text-sm @2xl:gap-3">
        {line}
        <dt className="sr-only">{t('wakeup.sleep.length')}</dt>
        <dd className="whitespace-nowrap">{formatMinutes(sleep.minutes, t)}</dd>
        {line}
      </div>
      <Moment icon={Sun} name={t('wakeup.sleep.end')} time={clock(wake)} />
    </dl>
  );
}

function Moment({ icon: Icon, name, time }: { icon: LucideIcon; name: string; time: string }) {
  return (
    <div className="flex items-start gap-1.5 @2xl:items-center @2xl:gap-2">
      <Icon
        aria-hidden="true"
        className="mt-0.5 hidden size-[18px] text-sky @xs:block @2xl:mt-0"
        strokeWidth={1.75}
      />
      <div className="flex flex-col-reverse @2xl:flex-row-reverse @2xl:items-baseline @2xl:gap-2">
        <dt className="text-sm text-muted-foreground">{name}</dt>
        <dd className="font-semibold tabular-nums">{time}</dd>
      </div>
    </div>
  );
}
