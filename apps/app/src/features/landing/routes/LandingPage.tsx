import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { Logo } from '@/shared/Logo';
import { HeroScene } from '../components/HeroScene';
import { Features } from '../components/Features';
import { Closing, Downloads } from '../components/LandingSections';
import { SketchButton, SketchFrame } from '../components/Sketch';
import { useNow } from '@/features/schedule';
import { formatMinutes } from '@/shared/format-minutes';
import { clockText, leftToday } from '../lib/day-line';
import { WRAP } from '../lib/layout';
import { sketchButton } from '../lib/sketch-button';
import { useSmoothScroll } from '../lib/use-landing-motion';
import '../paper.css';

const NAV_LINK =
  'relative mx-4 hidden h-11 items-center text-lg text-foreground transition-colors duration-200 after:absolute after:inset-x-0 after:bottom-2 after:h-0.5 after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-out hover:after:scale-x-100 sm:inline-flex';

/** Landing page web (promosi + unduhan + "Coba gratis"), sebelum aplikasi web dibuka. */
export function Component() {
  const { t, i18n } = useTranslation();
  const { t: tLanding } = useTranslation('translation', { keyPrefix: 'landing' });
  const navigate = useNavigate();
  const { session } = useData();
  const signedIn = Boolean(session);
  const now = useNow(5_000);
  const { minutes, left } = leftToday(now, Intl.DateTimeFormat().resolvedOptions().timeZone);
  useSmoothScroll();

  // Pengunjung web langsung ke daftar akun: penjelasan "selamat datang" sudah ada di landing.
  const openWeb = () => void navigate(signedIn ? '/' : '/auth/sign-up');
  const webLabel = signedIn ? t('landing.openApp') : t('landing.tryWeb');

  return (
    <div className="paper min-h-dvh text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        {t('landing.skip')}
      </a>

      <header className="sticky top-0 z-40 bg-background/92">
        <nav
          aria-label={t('landing.navLabel')}
          className={cn(WRAP, 'flex h-16 items-center gap-1 sm:gap-2')}
        >
          <a href="#main" className="mr-auto flex min-w-0 items-center">
            {/* Boleh menyusut supaya tombol di kanan tetap muat di HP sempit. */}
            <Logo className="h-7 min-w-0 shrink sm:h-9" />
          </a>
          <a href="#features" className={NAV_LINK}>
            {t('landing.nav.features')}
          </a>
          <a href="#download" className={NAV_LINK}>
            {t('landing.nav.download')}
          </a>
          {signedIn ? null : (
            <Link
              to="/auth/sign-in"
              className="inline-flex min-h-11 items-center px-3 text-base sm:mr-2 sm:px-4 sm:text-lg"
            >
              {t('landing.signIn')}
            </Link>
          )}
          <SketchButton
            className="min-h-11 px-3 text-base whitespace-nowrap sm:px-5 sm:text-lg"
            onClick={openWeb}
          >
            {webLabel}
          </SketchButton>
        </nav>
      </header>
      <div aria-hidden="true" className="paper-specks" />

      <main id="main">
        <section className="relative overflow-clip lg:h-[660px] xl:h-[690px]">
          <HeroScene minutes={minutes} className="absolute inset-0 -z-10" />
          <div className={cn(WRAP, 'pt-5 pb-[min(124vw,670px)] lg:pt-11 lg:pb-0')}>
            <h1 className="max-w-[12em] text-[2.3rem] leading-[1.18] text-balance sm:text-5xl sm:leading-[1.18] lg:text-[3.1rem] lg:leading-[1.16] xl:text-[3.6rem]">
              {t('app.tagline')}
            </h1>
            <p className="mt-3 max-w-[36rem] text-lg leading-normal text-pretty text-muted-foreground lg:mt-4 lg:max-w-[25rem] xl:max-w-[30rem] xl:text-xl xl:leading-normal">
              {t('landing.hero.body')}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <SketchButton tone="ink" onClick={openWeb}>
                {webLabel}
              </SketchButton>
              <a href="#download" className={sketchButton('paper')}>
                <SketchFrame />
                {t('landing.hero.download')}
              </a>
            </div>
            <p className="mt-6 text-lg leading-snug">
              <span>{t('landing.now.clock', { time: clockText(minutes, i18n.language) })} </span>
              <span>{t('landing.now.left', { left: formatMinutes(left, tLanding) })}</span>
            </p>
          </div>
        </section>

        <Features />
        <Downloads
          webAction={
            <SketchButton tone="ink" onClick={openWeb}>
              {webLabel}
            </SketchButton>
          }
        />
        <Closing label={webLabel} onOpen={openWeb} />
      </main>

      <footer className="relative bg-card">
        <div
          className={cn(
            WRAP,
            'flex flex-col gap-3 py-8 text-base text-muted-foreground sm:flex-row sm:items-center sm:justify-between',
          )}
        >
          <Logo className="h-7 self-start text-foreground sm:self-auto" />
          <span>{t('landing.footer', { year: 2026 })}</span>
        </div>
      </footer>
    </div>
  );
}
