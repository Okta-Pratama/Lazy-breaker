import { cn } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNow } from '@/features/schedule';
import { downloadLinks } from '@/shared/downloads';
import { formatMinutes } from '@/shared/format-minutes';
import { leftToday } from '../lib/day-line';
import { SECTION_BODY, SECTION_TITLE, WRAP } from '../lib/layout';
import { sketchButton } from '../lib/sketch-button';
import { SketchButton, SketchFrame, SketchLine } from './Sketch';

const SECTION = 'pt-20 lg:pt-32';
const ROW = 'pt-6 pb-7 lg:grid lg:gap-14 lg:pt-8 lg:pb-9';
const ROW_TITLE = 'text-2xl leading-snug';
const PRIVACY = ['camera', 'coach', 'essential'] as const;

export function Privacy() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="privacy-title" className={SECTION}>
      <div className={WRAP}>
        <h2 id="privacy-title" className={SECTION_TITLE}>
          {t('landing.privacy.title')}
        </h2>
        <dl className="mt-8 lg:mt-12">
          {PRIVACY.map((key) => (
            <div key={key} className={cn(ROW, 'relative lg:grid-cols-2 lg:items-baseline')}>
              <dt className={ROW_TITLE}>
                <SketchLine className="absolute inset-x-0 top-0" />
                {t(`landing.privacy.items.${key}.title`)}
              </dt>
              <dd className={cn(SECTION_BODY, 'mt-2 lg:mt-0')}>
                {t(`landing.privacy.items.${key}.body`)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function DownloadRow({ title, body, action }: { title: string; body: string; action: ReactNode }) {
  return (
    <li className={cn(ROW, 'relative lg:grid-cols-[14rem_minmax(0,1fr)_auto] lg:items-center')}>
      <SketchLine className="absolute inset-x-0 top-0" />
      <h3 className={ROW_TITLE}>{title}</h3>
      <p className={cn(SECTION_BODY, 'mt-2 lg:mt-0')}>{body}</p>
      <div className="mt-5 lg:mt-0">{action}</div>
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
            <a href={href} rel="noopener" download className={sketchButton('paper', 'lg:min-w-48')}>
              <SketchFrame />
              {t(`landing.download.${key}.action`)}
            </a>
          ) : (
            <SketchButton className="lg:min-w-48" disabled>
              {t('landing.download.soon')}
            </SketchButton>
          )
        }
      />
    );
  });
  return (
    <section aria-labelledby="download-title" className={SECTION}>
      <div id="download" className={cn(WRAP, 'scroll-mt-28')}>
        <h2 id="download-title" className={SECTION_TITLE}>
          {t('landing.download.title')}
        </h2>
        <p className={cn(SECTION_BODY, 'mt-3')}>{t('landing.download.body')}</p>
        <ul className="mt-8 lg:mt-12">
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

/** Penutup: sisa hari pengunjung, dan ajakan memakainya untuk satu hal dulu. */
export function Closing({ label, onOpen }: { label: string; onOpen: () => void }) {
  const { t } = useTranslation();
  const { t: tLanding } = useTranslation('translation', { keyPrefix: 'landing' });
  const now = useNow(30_000);
  const { left } = leftToday(now, Intl.DateTimeFormat().resolvedOptions().timeZone);
  return (
    <section aria-labelledby="closing-title" className={cn(SECTION, 'pb-20 lg:pb-32')}>
      <div className={WRAP}>
        <h2 id="closing-title" className={SECTION_TITLE}>
          {t('landing.closing.title', { left: formatMinutes(left, tLanding) })}
        </h2>
        <p className={cn(SECTION_BODY, 'mt-3')}>{t('landing.closing.body')}</p>
        <SketchButton tone="ink" className="mt-7" onClick={onOpen}>
          {label}
        </SketchButton>
      </div>
    </section>
  );
}
