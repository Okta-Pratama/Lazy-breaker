import { Button } from '@lazy-breaker/ui';
import { ShieldCheck, Target, TrendingDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { SplitLayout } from '@/shared/SplitLayout';

/** Langkah 1: selamat datang — masalah → cara kerja → janji privasi (09-ui-ux §5). */
export function Component() {
  const { t } = useTranslation();
  const { session } = useData();
  const profile = useProfile();
  const { kind } = usePlatform();

  if (session === undefined) return null;
  // Di web peran layar ini dipegang landing page.
  if (!session && kind === 'web') return <Navigate to="/welcome" replace />;
  if (session) {
    if (profile === undefined) return null;
    return <Navigate to={profile?.onboarding_completed ? '/' : '/onboarding/continue'} replace />;
  }

  const slides = [
    { icon: TrendingDown, key: 'problem' },
    { icon: Target, key: 'how' },
    { icon: ShieldCheck, key: 'privacy' },
  ] as const;

  return (
    <SplitLayout className="min-h-dvh lg:min-h-[min(720px,100dvh)]">
      <div className="flex items-center gap-2 lg:hidden">
        <img src="/favicon.svg" alt="" className="size-9" />
        <span className="text-lg font-bold">{t('app.name')}</span>
      </div>
      <h1 className="mt-8 text-3xl font-bold tracking-tight lg:mt-0">{t('app.tagline')}</h1>
      <ul className="mt-8 flex flex-col gap-4">
        {slides.map(({ icon: Icon, key }) => (
          <li key={key} className="flex gap-3.5 rounded-lg border bg-card p-5">
            <Icon
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-primary"
              strokeWidth={1.75}
            />
            <div>
              <h2 className="font-semibold">{t(`onboarding.welcome.${key}.title`)}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t(`onboarding.welcome.${key}.body`)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-3 pt-8">
        <Button asChild size="lg">
          <Link to="/auth/sign-up">{t('onboarding.welcome.signUp')}</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/auth/sign-in">{t('auth.signIn.submit')}</Link>
        </Button>
      </div>
    </SplitLayout>
  );
}
