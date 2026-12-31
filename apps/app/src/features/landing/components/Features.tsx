import { cn } from '@lazy-breaker/ui';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { SECTION_TITLE, WRAP } from '../lib/layout';
import { useTrail } from '../lib/use-landing-motion';
import { Drawing } from './Sketch';

const PICTURE = '0 0 200 134';

const STOPS = [
  { key: 'schedule', art: 'trail' },
  { key: 'tasks', art: 'tent' },
  { key: 'money', art: 'savings' },
  { key: 'alarm', art: 'alarm' },
] as const;

const MORE = [
  { key: 'notes', art: 'notes' },
  { key: 'books', art: 'book' },
  { key: 'timer', art: 'hourglass' },
  { key: 'lock', art: 'padlock' },
] as const;

/** Satu ruas jalan setapak. Kotaknya melar mengikuti isi, sedangkan tebal garisnya tetap. */
function Trail({ d, className }: { d: string; className: string }) {
  return (
    <svg
      data-trail
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn('pointer-events-none absolute -z-10 overflow-visible', className)}
    >
      <path
        d={d}
        fill="none"
        strokeWidth="5"
        strokeDasharray="13 14"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="stroke-art-gold"
      />
    </svg>
  );
}

const TO_LEFT = 'M100 0C100 50 0 50 0 100';
/** Dua ruas pertama disambung miring, supaya jalannya tidak berlekuk di tengah. */
const START = 'M100 0C100 45 40 70 0 100';
const ARRIVE = 'M100 0C72 32 0 50 0 100';
const TO_RIGHT = 'M0 0C0 50 100 50 100 100';

/** Letak titik berhenti di PC: 110 px di kiri atau kanan garis tengah. */
const SIDE = {
  left: {
    dot: 'lg:left-[calc(50%-110px)]',
    picture: 'lg:right-[calc(50%+170px)]',
    text: 'lg:ml-[calc(50%-40px)]',
  },
  right: {
    dot: 'lg:left-[calc(50%+110px)]',
    picture: 'lg:left-[calc(50%+170px)]',
    text: 'lg:ml-[calc(50%-348px)]',
  },
} as const;

function Stop({ stop, index }: { stop: (typeof STOPS)[number]; index: number }) {
  const { t } = useTranslation();
  const onLeft = index % 2 === 0;
  const side = SIDE[onLeft ? 'left' : 'right'];
  const last = index === STOPS.length - 1;
  return (
    <li className="relative isolate pl-[42px] lg:flex lg:min-h-[285px] lg:items-center lg:pl-0">
      {index === 0 ? (
        <Trail
          d={ARRIVE}
          className="bottom-1/2 left-[calc(50%-110px)] hidden h-1/2 w-[110px] lg:block"
        />
      ) : null}
      <Trail
        d={onLeft ? TO_RIGHT : TO_LEFT}
        className={cn(
          'top-1/2 hidden lg:block',
          last ? 'left-1/2 h-1/2 w-[110px]' : 'left-[calc(50%-110px)] h-full w-[220px]',
        )}
      />
      <Drawing
        name={stop.art}
        viewBox={PICTURE}
        className={cn('w-60 lg:absolute lg:w-[min(400px,calc(50%-170px))]', side.picture)}
      />
      <Drawing
        name="stop"
        viewBox="-22 -22 44 44"
        className={cn('absolute top-1/2 hidden size-11 -translate-1/2 lg:block', side.dot)}
      />
      <div className={cn('relative mt-3 max-w-[24.5rem] lg:mt-0', side.text)}>
        <Drawing
          name="stop"
          viewBox="-22 -22 44 44"
          className="absolute top-0 -left-[26px] size-8 -translate-x-1/2 lg:hidden"
        />
        <h3 className="text-[1.6rem] leading-tight text-balance lg:text-[1.8rem]">
          {t(`landing.features.items.${stop.key}.title`)}
        </h3>
        <p className="mt-2 text-lg leading-normal text-pretty text-muted-foreground">
          {t(`landing.features.items.${stop.key}.body`)}
        </p>
        {stop.key === 'alarm' ? (
          <p className="mt-1.5 text-base text-sky">{t('landing.features.soonAndroid')}</p>
        ) : null}
      </div>
    </li>
  );
}

/** Fitur utama di sepanjang jalan setapak dari gambar pembuka, lalu yang lain sebaris di bawahnya. */
export function Features() {
  const { t } = useTranslation();
  const trail = useRef<HTMLDivElement>(null);
  useTrail(trail);
  return (
    <section aria-labelledby="features-title">
      <div className={WRAP}>
        <div ref={trail} className="relative isolate pt-12 lg:pt-0">
          <Trail
            d="M50 0C0 20 100 40 50 60S0 85 50 100"
            className="-top-2 left-[11px] h-[calc(100%-1rem)] w-2.5 lg:hidden"
          />
          <div id="features" className="relative scroll-mt-20 pl-[42px] lg:py-16 lg:pl-0">
            <Trail
              d={START}
              className="top-[-14px] left-1/2 hidden h-[calc(100%+14px)] w-[102px] lg:block xl:w-[118px]"
            />
            <h2
              id="features-title"
              className={cn(SECTION_TITLE, 'lg:max-w-[calc(50%-1rem)] lg:text-[2.75rem]')}
            >
              {t('landing.features.title')}
            </h2>
          </div>
          <ul className="mt-9 grid gap-11 lg:mt-0 lg:auto-rows-fr lg:gap-0">
            {STOPS.map((stop, i) => (
              <Stop key={stop.key} stop={stop} index={i} />
            ))}
          </ul>
        </div>

        <h2 className="mt-16 text-[1.7rem] leading-tight lg:mt-14 lg:text-[2.1rem]">
          {t('landing.features.moreTitle')}
        </h2>
        <ul className="mt-6 grid gap-x-11 gap-y-7 sm:grid-cols-2 lg:mt-8 lg:grid-cols-4">
          {MORE.map(({ key, art }) => (
            <li
              key={key}
              className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-4 lg:block"
            >
              <Drawing name={art} viewBox={PICTURE} className="w-full lg:w-[150px]" />
              <div className="lg:mt-3">
                <h3 className="text-[1.45rem] leading-snug">
                  {t(`landing.features.more.${key}.title`)}
                </h3>
                <p className="mt-0.5 text-[1.0625rem] leading-normal text-pretty text-muted-foreground">
                  {t(`landing.features.more.${key}.body`)}
                </p>
                {key === 'lock' ? (
                  <p className="mt-0.5 text-base text-sky">{t('landing.features.soonBoth')}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
