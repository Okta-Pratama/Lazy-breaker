import { Button, ButtonCap, cn } from '@lazy-breaker/ui';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNow } from '@/features/schedule';
import { downloadLinks } from '@/shared/downloads';
import { formatMinutes } from '@/shared/format-minutes';
import { leftToday } from '../lib/day-line';
import { SECTION_TITLE, WRAP } from '../lib/layout';

const SECTION = 'pt-24 lg:pt-40';
const PRIVACY = ['camera', 'coach', 'essential'] as const;

export function Privacy() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="privacy-title" className={SECTION}>
      <div className={WRAP}>
        <h2 id="privacy-title" className={SECTION_TITLE}>
          {t('landing.privacy.title')}
        </h2>
        <dl className="mt-10 divide-y border-y lg:mt-14">
          {PRIVACY.map((key) => (
            <div
              key={key}
              className="py-6 lg:grid lg:grid-cols-2 lg:items-baseline lg:gap-14 lg:py-8"
            >
              <dt className="text-xl leading-snug font-bold lg:text-2xl">
                {t(`landing.privacy.items.${key}.title`)}
              </dt>
              <dd className="mt-2 max-w-[34rem] leading-relaxed text-pretty text-muted-foreground lg:mt-0 lg:text-[17px]">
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
    <li className="py-6 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)_auto] lg:items-center lg:gap-14 lg:py-8">
      <h3 className="text-xl leading-snug font-bold lg:text-2xl">{title}</h3>
      <p className="mt-2 max-w-[34rem] leading-relaxed text-pretty text-muted-foreground lg:mt-0 lg:text-[17px]">
        {body}
      </p>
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
            <Button asChild size="lg" variant="outline" className="lg:min-w-44">
              <a href={href} rel="noopener" download>
                {t(`landing.download.${key}.action`)}
                <ButtonCap move="down">
                  <ArrowDown strokeWidth={2} />
                </ButtonCap>
              </a>
            </Button>
          ) : (
            <Button size="lg" variant="outline" className="lg:min-w-44" disabled>
              {t('landing.download.soon')}
            </Button>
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
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          {t('landing.download.body')}
        </p>
        <ul className="mt-10 divide-y border-y lg:mt-14">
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

const MINUTE = 60_000;

/** Penutup yang menagih: sisa hari pengunjung, dan waktu yang habis untuk membaca halaman ini. */
export function Closing({ label, onOpen }: { label: string; onOpen: () => void }) {
  const { t } = useTranslation();
  const { t: tLanding } = useTranslation('translation', { keyPrefix: 'landing' });
  const now = useNow(5_000);
  const [opened] = useState(now);
  const { left } = leftToday(now, Intl.DateTimeFormat().resolvedOptions().timeZone);
  const read = Math.floor((now.getTime() - opened.getTime()) / MINUTE);
  return (
    <section aria-labelledby="closing-title" className={cn(SECTION, 'pb-24 lg:pb-40')}>
      <div className={WRAP}>
        <h2
          id="closing-title"
          className="text-[2rem] leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]"
        >
          {t('landing.closing.title', { left: formatMinutes(left, tLanding) })}
        </h2>
        <p className="mt-4 text-[17px] text-muted-foreground lg:mt-5 lg:text-lg">
          {t('landing.closing.body', { count: read })}
        </p>
        <Button size="lg" className="mt-8 max-sm:w-full" onClick={onOpen}>
          {label}
          <ButtonCap>
            <ArrowRight strokeWidth={2} />
          </ButtonCap>
        </Button>
      </div>
    </section>
  );
}
