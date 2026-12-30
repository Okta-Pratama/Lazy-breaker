import { cn } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNow } from '@/features/schedule';
import { downloadLinks } from '@/shared/downloads';
import { formatMinutes } from '@/shared/format-minutes';
import { leftToday } from '../lib/day-line';
import { SECTION_BODY, SECTION_TITLE, WRAP } from '../lib/layout';
import { sketchButton } from '../lib/sketch-button';
import { Drawing, SketchButton, SketchFrame, SketchLine } from './Sketch';

const SECTION = 'pt-20 lg:pt-32';

function DownloadRow({ title, body, action }: { title: string; body: string; action: ReactNode }) {
  return (
    <li className="relative pt-6 pb-7 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-x-10 lg:py-8">
      <SketchLine className="absolute inset-x-0 top-0" />
      <div>
        <h3 className="text-2xl leading-snug">{title}</h3>
        <p className={cn(SECTION_BODY, 'mt-1.5')}>{body}</p>
      </div>
      <div className="mt-5 sm:mt-0">{action}</div>
    </li>
  );
}

export function Downloads({ webAction }: { webAction: ReactNode }) {
  const { t } = useTranslation();
  const links = downloadLinks();
  const apps = (['android', 'windows'] as const).map((key) => {
    const href = links[key];
    return (
      <DownloadRow
        key={key}
        title={t(`landing.download.${key}.title`)}
        body={t(`landing.download.${key}.body`)}
        action={
          href ? (
            <a href={href} rel="noopener" download className={sketchButton('paper', 'sm:min-w-44')}>
              <SketchFrame />
              {t(`landing.download.${key}.action`)}
            </a>
          ) : (
            <SketchButton className="sm:min-w-44" disabled>
              {t('landing.download.soon')}
            </SketchButton>
          )
        }
      />
    );
  });
  return (
    <section aria-labelledby="download-title" className={SECTION}>
      <div
        id="download"
        className={cn(
          WRAP,
          'scroll-mt-28 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-20',
        )}
      >
        <div>
          <h2 id="download-title" className={SECTION_TITLE}>
            {t('landing.download.title')}
          </h2>
          <p className={cn(SECTION_BODY, 'mt-3')}>{t('landing.download.body')}</p>
          <Drawing name="devices" viewBox="-2 14 598 284" className="mt-8 max-w-[36rem] lg:mt-12" />
        </div>
        <ul className="mt-8 lg:mt-0">
          <DownloadRow
            title={t('landing.download.web.title')}
            body={t('landing.download.web.body')}
            action={webAction}
          />
          {apps}
        </ul>
      </div>
    </section>
  );
}

/** Penutup: orang yang tidur di pembuka sudah bangun. Lantainya garis di atas kaki halaman. */
export function Closing({ label, onOpen }: { label: string; onOpen: () => void }) {
  const { t } = useTranslation();
  const { t: tLanding } = useTranslation('translation', { keyPrefix: 'landing' });
  const now = useNow(30_000);
  const { left } = leftToday(now, Intl.DateTimeFormat().resolvedOptions().timeZone);
  return (
    <section aria-labelledby="closing-title" className={SECTION}>
      <div
        className={cn(
          WRAP,
          'lg:grid lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:items-end lg:gap-10',
        )}
      >
        <div className="lg:pb-24">
          <h2 id="closing-title" className={SECTION_TITLE}>
            {t('landing.closing.title', { left: formatMinutes(left, tLanding) })}
          </h2>
          <p className={cn(SECTION_BODY, 'mt-3')}>{t('landing.closing.body')}</p>
          <SketchButton tone="ink" className="mt-7" onClick={onOpen}>
            {label}
          </SketchButton>
        </div>
        {/* Di HP sofanya dipotong, supaya orangnya tetap besar. */}
        <Drawing name="awake" viewBox="36 34 986 368" className="mt-10 hidden sm:block lg:mt-0" />
        <Drawing name="awake" viewBox="256 34 480 368" className="mt-10 sm:hidden" />
      </div>
    </section>
  );
}
