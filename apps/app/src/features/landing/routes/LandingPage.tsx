import { defaultUserSettings } from '@lazy-breaker/core';
import { Button, ButtonCap, cn } from '@lazy-breaker/ui';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { Logo } from '@/shared/Logo';
import { DayWalk } from '../components/DayWalk';
import { Closing, Downloads, Privacy } from '../components/LandingSections';
import { TodayLine } from '../components/TodayLine';
import { demoRules } from '../lib/guard-demo';
import { WRAP } from '../lib/layout';
import { useSmoothScroll } from '../lib/use-landing-motion';

const RULES = demoRules(defaultUserSettings().guard);
const NAV_LINK =
  'relative mx-4 hidden h-11 items-center text-sm font-semibold text-muted-foreground transition-colors duration-200 after:absolute after:inset-x-0 after:bottom-2 after:h-0.5 after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-out hover:text-foreground hover:after:scale-x-100 sm:inline-flex';

/** Landing page web (promosi + unduhan + "Coba via web"), sebelum aplikasi web dibuka. */
export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { session } = useData();
  const signedIn = Boolean(session);
  useSmoothScroll();

  // Pengunjung web langsung ke daftar akun: penjelasan "selamat datang" sudah ada di landing.
  const openWeb = () => void navigate(signedIn ? '/' : '/auth/sign-up');
  const webLabel = signedIn ? t('landing.openApp') : t('landing.tryWeb');

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        {t('landing.skip')}
      </a>

      <header className="sticky top-0 z-40 border-b bg-background">
        <nav
          aria-label={t('landing.navLabel')}
          className={cn(WRAP, 'flex h-16 items-center gap-1 sm:gap-2')}
        >
          <a href="#main" className="mr-auto flex min-w-0 items-center">
            {/* Boleh menyusut supaya tombol di kanan tetap muat di HP sempit. */}
            <Logo className="h-6 min-w-0 shrink sm:h-8" />
          </a>
          <a href="#features" className={NAV_LINK}>
            {t('landing.nav.features')}
          </a>
          <a href="#download" className={NAV_LINK}>
            {t('landing.nav.download')}
          </a>
          {signedIn ? null : (
            <Button asChild variant="ghost" size="sm" className="px-3 sm:px-4">
              <Link to="/auth/sign-in">{t('landing.signIn')}</Link>
            </Button>
          )}
          <Button size="sm" variant="outline" className="px-3 sm:px-4" onClick={openWeb}>
            {webLabel}
          </Button>
        </nav>
      </header>

      <main id="main">
        <section>
          <div
            className={cn(
              WRAP,
              // Jaraknya ikut tinggi layar, supaya garis harinya sudah terlihat tanpa menggulir di laptop.
              'grid gap-6 pt-10 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_30rem] lg:gap-14 lg:pt-[min(6rem,11svh)]',
            )}
          >
            <h1 className="max-w-[12em] text-[min(9.4vw,2.5rem)] leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              {t('app.tagline')}
            </h1>
            <div>
              <p className="max-w-[34rem] text-[17px] leading-relaxed text-pretty text-muted-foreground lg:text-lg lg:leading-relaxed">
                {t('landing.hero.body', {
                  focus: RULES.focusMinutes,
                  reward: RULES.rewardMinutes,
                  wait: RULES.waitSeconds,
                  grant: RULES.grantMinutes,
                  cost: RULES.costMinutes,
                })}
              </p>
              {/* Di HP keduanya tidak muat sebaris, jadi selebar layar: tulisan di kiri, ujungnya di kanan. */}
              <div className="mt-7 flex flex-wrap gap-3 max-sm:*:w-full sm:mt-8 sm:gap-4">
                <Button size="lg" onClick={openWeb}>
                  {webLabel}
                  <ButtonCap>
                    <ArrowRight strokeWidth={2} />
                  </ButtonCap>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href="#download">
                    {t('landing.hero.download')}
                    <ButtonCap move="down">
                      <ArrowDown strokeWidth={2} />
                    </ButtonCap>
                  </a>
                </Button>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground">
                {t('landing.hero.soon')}
              </p>
            </div>
          </div>
          <TodayLine className="mt-5 sm:mt-12 lg:mt-[min(5rem,7svh)]" />
        </section>

        <DayWalk />
        <Privacy />
        <Downloads
          webAction={
            <Button size="lg" className="lg:min-w-44" onClick={openWeb}>
              {webLabel}
            </Button>
          }
        />
        <Closing label={webLabel} onOpen={openWeb} />
      </main>

      <footer className="border-t">
        <div
          className={cn(
            WRAP,
            'flex flex-col gap-3 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between',
          )}
        >
          <Logo className="h-6 self-start text-foreground sm:self-auto" />
          <span>{t('landing.footer', { year: 2026 })}</span>
        </div>
      </footer>
    </div>
  );
}
