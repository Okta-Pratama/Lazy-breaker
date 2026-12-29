import { defaultUserSettings } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { useRef, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { DayClockContext, useDayScroll, useDayTime } from '../lib/day-clock';
import { clockText, stopRows, type StopRow } from '../lib/day-line';
import { SECTION_BODY, SECTION_TITLE, WRAP } from '../lib/layout';
import { DayExample } from './DayExamples';
import { GuardDemo } from './GuardDemo';
import { SketchFrame } from './Sketch';

const ROWS = stopRows();
const STEP = 10;
const { earn } = defaultUserSettings().guard;

/** Yang belum bisa dipakai di web harus disebut di tempatnya. */
const SOON = { wakeup: 'soonAndroid', guard: 'soonBoth' } as const;

type Topic = StopRow['key'] | 'coach';

/** Tepi kiri garis menempel ke tepi lembarnya, seperti penggaris di pinggir kertas. */
const LINE_LEFT = '-left-5 sm:-left-8 lg:-left-10';
const CONTENT_LEFT = 'pl-[4.25rem] sm:pl-16 lg:pl-32';
/** Jam perhentian dan jam jarum menempati kolom yang sama, jadi jarum menutup jam yang dilewatinya. */
const TIME = 'text-base leading-none lg:text-xl lg:leading-none';
/** Sebaris dengan baris pertama judul, yang titik tengahnya duduk di garis jamnya. */
const ON_LINE = 'relative -top-3.5 lg:-top-[1.1rem]';
const COLUMNS = 'lg:grid lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-14';

function StopText({ stop }: { stop: Topic }) {
  const { t, i18n } = useTranslation();
  const soon = stop === 'wakeup' || stop === 'guard' ? SOON[stop] : null;
  return (
    <div>
      <h3 className="text-2xl leading-[1.25] text-balance">
        {t(`landing.day.stops.${stop}.title`)}
      </h3>
      <p className={cn(SECTION_BODY, 'mt-2')}>
        {t(`landing.day.stops.${stop}.body`, {
          focus: earn.blockMinutes,
          reward: earn.rewardMinutes,
          hours: 7,
          start: clockText(7 * 60, i18n.language),
          lecture: clockText(8 * 60, i18n.language),
        })}
      </p>
      {soon ? <p className="mt-2 text-base text-sky">{t(`landing.day.${soon}`)}</p> : null}
    </div>
  );
}

function Stop({ stop }: { stop: Topic }) {
  const { t } = useTranslation();
  if (stop === 'guard') {
    return (
      <div
        className={cn(
          COLUMNS,
          'relative isolate p-5 sm:p-8 lg:grid-cols-[21rem_minmax(0,1fr)] lg:p-10',
        )}
      >
        <SketchFrame shape="box" />
        <div className="flex flex-col gap-6">
          <StopText stop={stop} />
          <p className="hidden text-base text-muted-foreground lg:mt-auto lg:block">
            {t('landing.demo.rules')}
          </p>
        </div>
        <div className="mt-8 lg:mt-0">
          <GuardDemo />
        </div>
        <p className="mt-6 text-base text-muted-foreground lg:hidden">{t('landing.demo.rules')}</p>
      </div>
    );
  }
  return (
    <div className={cn(ON_LINE, COLUMNS)}>
      <StopText stop={stop} />
      <div aria-hidden="true" className="mt-6 lg:mt-1.5">
        <DayExample stop={stop} />
      </div>
    </div>
  );
}

function RowTicks({ row }: { row: StopRow }) {
  const count = (row.to - row.from) / STEP;
  return (
    <div aria-hidden="true" className={cn('absolute inset-y-0', LINE_LEFT)}>
      {Array.from({ length: count }, (_, i) => {
        const minute = row.from + i * STEP;
        return (
          <span
            key={minute}
            className={cn(
              'absolute left-0 h-0.5 -translate-y-1/2 bg-tick',
              minute % 60 === 0
                ? 'w-6 lg:w-14'
                : minute % 30 === 0
                  ? 'w-4 lg:w-9'
                  : 'w-[9px] lg:w-5',
            )}
            // Miring sedikit, supaya terlihat ditarik tangan satu per satu.
            style={{ top: `${(i / count) * 100}%`, rotate: `${Math.sin(minute * 1.29) * 3.5}deg` }}
          />
        );
      })}
    </div>
  );
}

function NeedleTime() {
  const { i18n } = useTranslation();
  const minute = useDayTime(Math.floor);
  return <>{clockText(minute, i18n.language)}</>;
}

/**
 * Satu hari contoh di sepanjang garis tegak. Jarumnya diam di layar dan garisnya yang bergeser,
 * jadi menggulir terasa seperti memajukan jam: yang sudah lewat tegas, sisanya pudar.
 */
export function DayWalk() {
  const { t, i18n } = useTranslation();
  const track = useRef<HTMLDivElement>(null);
  const needle = useRef<HTMLDivElement>(null);
  const clock = useDayScroll(track, needle);

  return (
    <DayClockContext value={clock}>
      <section aria-labelledby="day-title" className="pt-20 lg:pt-32">
        <div className={WRAP}>
          <h2 id="day-title" className={SECTION_TITLE}>
            {t('landing.day.title')}
          </h2>
          <p className={cn(SECTION_BODY, 'mt-3')}>{t('landing.day.body')}</p>

          <div className="paper-sheet -mx-5 mt-8 px-5 pt-14 pb-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-12 lg:rounded-sm lg:px-10 lg:pt-20 lg:pb-10">
            <div ref={track} className="relative">
              <ol>
                {ROWS.map((row) => (
                  <li
                    key={row.key}
                    data-from={row.from}
                    data-to={row.to}
                    className={cn(
                      CONTENT_LEFT,
                      'relative min-h-[calc(var(--hours)*11rem)] pb-10 lg:min-h-[calc(var(--hours)*10rem)] lg:pb-14',
                    )}
                    style={{ '--hours': (row.to - row.from) / 60 } as CSSProperties}
                  >
                    <RowTicks row={row} />
                    <span
                      className={cn(
                        TIME,
                        'absolute top-0 left-3.5 -translate-y-1/2 text-muted-foreground sm:left-2.5 lg:left-9',
                      )}
                    >
                      {clockText(row.from, i18n.language)}
                    </span>
                    <Stop stop={row.key} />
                  </li>
                ))}
              </ol>

              {/* Selubung di bawah jarum memudarkan garis yang belum dilewati, tanpa menghitung per garis. */}
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-y-0 w-6 overflow-clip lg:w-14',
                  LINE_LEFT,
                )}
              >
                <div className="sticky top-[45vh] -mb-[100vh] h-[100vh] bg-background/72" />
              </div>
              <div
                aria-hidden="true"
                className={cn('pointer-events-none absolute inset-y-0', LINE_LEFT)}
              >
                <div ref={needle} className="sticky top-[45vh] h-0">
                  <span className="absolute left-0 h-[3px] w-6 -translate-y-1/2 bg-sky after:absolute after:top-1/2 after:right-0 after:size-2.5 after:translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:bg-sky lg:w-14 lg:after:size-3" />
                  <span
                    className={cn(
                      TIME,
                      'absolute left-[2.125rem] -translate-y-1/2 bg-background py-1 pr-1 text-sky sm:left-[2.625rem] lg:left-[4.75rem]',
                    )}
                  >
                    <NeedleTime />
                  </span>
                </div>
              </div>
            </div>

            <div className={cn(CONTENT_LEFT, 'pt-14')}>
              <Stop stop="coach" />
            </div>
          </div>
        </div>
      </section>
    </DayClockContext>
  );
}
