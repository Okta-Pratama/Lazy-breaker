import { cn } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { downloadLinks } from '@/shared/downloads';
import { SECTION_BODY, SECTION_TITLE, WRAP } from '../lib/layout';
import { sketchButton } from '../lib/sketch-button';
import { Devices } from './Devices';
import { Drawing, SketchButton, SketchFrame } from './Sketch';

function Download({ title, body, action }: { title: string; body: string; action: ReactNode }) {
  return (
    <li className="flex flex-col items-start">
      <h3 className="text-[1.6rem] leading-snug">{title}</h3>
      <p className={cn(SECTION_BODY, 'mt-1 mb-4')}>{body}</p>
      {/* Tombolnya sejajar walaupun penjelasannya beda panjang. */}
      <div className="sm:mt-auto">{action}</div>
    </li>
  );
}

export function Downloads({ webAction }: { webAction: ReactNode }) {
  const { t } = useTranslation();
  const links = downloadLinks();
  const apps = (['android', 'windows'] as const).map((key) => {
    const href = links[key];
    return (
      <Download
        key={key}
        title={t(`landing.download.${key}.title`)}
        body={t(`landing.download.${key}.body`)}
        action={
          href ? (
            <a href={href} rel="noopener" download className={sketchButton('paper')}>
              <SketchFrame />
              {t(`landing.download.${key}.action`)}
            </a>
          ) : (
            <SketchButton disabled>{t('landing.download.soon')}</SketchButton>
          )
        }
      />
    );
  });
  return (
    <section aria-labelledby="download-title" className="pt-20 lg:pt-28">
      <div id="download" className={cn(WRAP, 'scroll-mt-24')}>
        <h2 id="download-title" className={SECTION_TITLE}>
          {t('landing.download.title')}
        </h2>
        <p className={cn(SECTION_BODY, 'mt-2')}>{t('landing.download.body')}</p>
        <Devices className="mt-7 lg:mt-10" />
        <ul className="mt-9 grid gap-8 sm:grid-cols-3 lg:mt-12 lg:gap-14">
          <Download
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

/**
 * Penutup: orang yang tidur di pembuka sudah bangun, di depan pondok yang juga ada di halaman daftar.
 * Bukitnya digambar lebih lebar dari layar, jadi letaknya bebas.
 */
export function Closing({ label, onOpen }: { label: string; onOpen: () => void }) {
  const { t } = useTranslation();
  return (
    <section
      aria-labelledby="closing-title"
      className="relative mt-20 overflow-clip lg:mt-16 lg:h-[620px]"
    >
      <div className={cn(WRAP, 'relative z-10 lg:pt-32')}>
        <h2 id="closing-title" className={cn(SECTION_TITLE, 'max-w-[11em]')}>
          {t('landing.closing.title')}
        </h2>
        <p className={cn(SECTION_BODY, 'mt-3 lg:max-w-[22rem]')}>{t('landing.closing.body')}</p>
        <SketchButton tone="ink" className="mt-6" onClick={onOpen}>
          {label}
        </SketchButton>
      </div>
      <Drawing
        name="cabin"
        viewBox="0 0 720 620"
        className="relative left-1/2 w-[min(136vw,40rem)] max-w-none -translate-x-1/2 overflow-visible lg:absolute lg:bottom-0 lg:left-[calc(50%-90px)] lg:w-[600px] lg:translate-x-0 xl:left-[calc(50%-110px)] xl:w-[760px]"
      />
    </section>
  );
}
