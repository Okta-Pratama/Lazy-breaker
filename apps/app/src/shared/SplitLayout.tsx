import { cn } from '@lazy-breaker/ui';
import { CalendarDays, Gamepad2, Timer } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Logo } from './Logo';

const LOOP = [
  { key: 'plan', icon: CalendarDays },
  { key: 'work', icon: Timer },
  { key: 'reward', icon: Gamepad2 },
] as const;

/**
 * Kerangka layar di luar aplikasi (masuk, daftar, onboarding). Di HP satu kolom; di layar
 * ≥1024px terbagi: panel merek di kiri, isi di kanan, supaya PC tidak terasa seperti
 * membuka layar HP di tengah (About #155).
 */
export function SplitLayout({ children, className }: { children: ReactNode; className?: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh">
      <aside className="ink-panel sticky top-0 hidden h-dvh w-[44%] max-w-[640px] shrink-0 flex-col justify-between p-14 lg:flex">
        <Logo className="h-10 self-start" />
        <div>
          <p className="max-w-md text-3xl font-semibold leading-tight tracking-tight text-balance">
            {t('app.tagline')}
          </p>
          <ul className="mt-10 flex max-w-md flex-col gap-5">
            {LOOP.map(({ key, icon: Icon }) => (
              <li key={key} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary">
                  <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="font-medium">{t(`onboarding.done.loop.${key}.title`)}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t(`onboarding.done.loop.${key}.body`)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-muted-foreground">{t('landing.hero.note')}</p>
      </aside>
      <div className="flex min-w-0 flex-1 justify-center lg:items-center">
        <div
          className={cn(
            'flex w-full max-w-md flex-col px-5 py-10 pt-[max(2.5rem,env(safe-area-inset-top))] lg:min-h-0 lg:px-0',
            className,
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
