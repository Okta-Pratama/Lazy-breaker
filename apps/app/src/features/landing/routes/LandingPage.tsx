import { Button } from '@lazy-breaker/ui';
import {
  AlarmClock,
  ArrowRight,
  CalendarClock,
  Download,
  Globe,
  LibraryBig,
  Lock,
  Monitor,
  Shapes,
  ShieldCheck,
  Smartphone,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { DownloadCard, SectionHeading } from '../components/LandingSections';
import { PhonePreview } from '../components/PhonePreview';
import { downloadLinks } from '../lib/downloads';
import { useLandingMotion } from '../lib/use-landing-motion';

/** `badge`: fitur yang belum tersedia / hanya di platform tertentu (teks dari i18n). */
const FEATURES: { key: string; icon: LucideIcon; badge?: boolean }[] = [
  { key: 'schedule', icon: CalendarClock },
  { key: 'focus', icon: Target },
  { key: 'books', icon: LibraryBig },
  { key: 'workspace', icon: Shapes },
  { key: 'guard', icon: ShieldCheck, badge: true },
  { key: 'wakeup', icon: AlarmClock, badge: true },
];

const STEPS = ['plan', 'work', 'relax'] as const;
const PRIVACY = ['camera', 'coach', 'essential'] as const;

/** Landing page web (promosi + unduhan + "Coba via web"), sebelum aplikasi web dibuka. */
export function Component() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const root = useRef<HTMLDivElement>(null);
  useLandingMotion(root, i18n.language);
  const { session } = useData();
  const links = downloadLinks();
  const signedIn = Boolean(session);

  const tryWeb = () => {
    // Pengunjung web langsung ke daftar akun: penjelasan "selamat datang" sudah ada di landing.
    void navigate(signedIn ? '/' : '/auth/sign-up');
  };

  const tryLabel = signedIn ? t('landing.openApp') : t('landing.tryWeb');

  return (
    <div ref={root} className="min-h-dvh bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        {t('landing.skip')}
      </a>

      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur">
        <nav
          aria-label={t('landing.navLabel')}
          className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6"
        >
          <a href="#main" className="mr-auto flex items-center gap-2 font-bold">
            <img src="/favicon.svg" alt="" className="size-8" />
            {t('app.name')}
          </a>
          <a
            href="#features"
            className="hidden rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground sm:inline-block"
          >
            {t('landing.nav.features')}
          </a>
          <a
            href="#download"
            className="hidden rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground sm:inline-block"
          >
            {t('landing.nav.download')}
          </a>
          {signedIn ? null : (
            <Button asChild variant="ghost" size="sm">
              <Link to="/auth/sign-in">{t('landing.signIn')}</Link>
            </Button>
          )}
          <Button size="sm" onClick={tryWeb}>
            {tryLabel}
          </Button>
        </nav>
      </header>

      <main id="main">
        {/* Hero */}
        <section data-hero className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-accent/60 blur-3xl dark:bg-accent/40"
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pb-24 lg:pt-20">
            <div>
              <p
                data-hero-item
                className="inline-flex rounded-full border bg-card px-3 py-1 text-xs font-semibold text-primary"
              >
                {t('landing.hero.eyebrow')}
              </p>
              <h1
                data-hero-title
                className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-balance sm:text-5xl lg:text-6xl"
              >
                {t('app.tagline')}
              </h1>
              <p
                data-hero-item
                className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground"
              >
                {t('landing.hero.body')}
              </p>
              <div data-hero-item className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button size="lg" onClick={tryWeb}>
                  {tryLabel}
                  <ArrowRight aria-hidden="true" strokeWidth={2} />
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href="#download">
                    <Download aria-hidden="true" strokeWidth={2} />
                    {t('landing.hero.download')}
                  </a>
                </Button>
              </div>
              <p data-hero-item className="mt-4 text-sm text-muted-foreground">
                {t('landing.hero.note')}
              </p>
            </div>
            <div data-hero-phone>
              <PhonePreview />
            </div>
          </div>
        </section>

        {/* Fitur */}
        <section id="features" className="scroll-mt-20 border-t bg-card/40">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
            <SectionHeading title={t('landing.features.title')} body={t('landing.features.body')} />
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ key, icon: Icon, badge }) => (
                <li data-reveal key={key} className="rounded-xl border bg-card p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                    </span>
                    <h3 className="font-semibold">{t(`landing.features.items.${key}.title`)}</h3>
                    {badge ? (
                      <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {t(`landing.features.items.${key}.badge`)}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {t(`landing.features.items.${key}.body`)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Cara kerja */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <SectionHeading title={t('landing.steps.title')} body={t('landing.steps.body')} />
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {STEPS.map((key, i) => (
              <li data-reveal key={key} className="relative rounded-xl border bg-card p-5">
                <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold">{t(`landing.steps.items.${key}.title`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t(`landing.steps.items.${key}.body`)}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Privasi */}
        <section className="border-y bg-card/40">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_2fr] lg:items-center">
            <div data-reveal className="flex items-start gap-3">
              <Lock aria-hidden="true" className="mt-1 size-6 shrink-0 text-primary" />
              <h2 className="text-2xl font-bold tracking-tight">{t('landing.privacy.title')}</h2>
            </div>
            <ul className="grid gap-3 sm:grid-cols-3">
              {PRIVACY.map((key) => (
                <li key={key} className="text-sm leading-relaxed text-muted-foreground">
                  <span className="block font-semibold text-foreground">
                    {t(`landing.privacy.items.${key}.title`)}
                  </span>
                  {t(`landing.privacy.items.${key}.body`)}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Unduh */}
        <section id="download" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
            <SectionHeading title={t('landing.download.title')} body={t('landing.download.body')} />
            <ul className="mt-10 grid gap-4 md:grid-cols-3">
              <DownloadCard
                icon={Smartphone}
                title={t('landing.download.android.title')}
                body={t('landing.download.android.body')}
                href={links.android}
                action={t('landing.download.android.action')}
              />
              <DownloadCard
                icon={Monitor}
                title={t('landing.download.windows.title')}
                body={t('landing.download.windows.body')}
                href={links.windows}
                action={t('landing.download.windows.action')}
              />
              <li
                data-reveal
                className="flex flex-col rounded-xl border-2 border-primary/60 bg-card p-5"
              >
                <Globe aria-hidden="true" className="size-7 text-primary" strokeWidth={1.75} />
                <h3 className="mt-4 text-lg font-semibold">{t('landing.download.web.title')}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {t('landing.download.web.body')}
                </p>
                <Button className="mt-5" onClick={tryWeb}>
                  {tryLabel}
                  <ArrowRight aria-hidden="true" strokeWidth={2} />
                </Button>
              </li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="flex items-center gap-2 font-semibold text-foreground">
            <img src="/favicon.svg" alt="" className="size-6" />
            {t('app.name')}
          </span>
          <span>{t('landing.footer', { year: 2026 })}</span>
        </div>
      </footer>
    </div>
  );
}
