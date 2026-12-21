import { cn } from '@lazy-breaker/ui';
import { CalendarDays, Gamepad2, Timer } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

const LOOP = [
  { key: 'plan', icon: CalendarDays },
  { key: 'work', icon: Timer },
  { key: 'reward', icon: Gamepad2 },
] as const;

/**
 * Kerangka layar di luar aplikasi (masuk, daftar, onboarding). Di HP satu kolom; di layar
 * ≥1024px terbagi: panel merek bermotif di kiri, isi di kanan, supaya PC tidak terasa seperti
 * membuka layar HP di tengah (About #155).
 */
export function SplitLayout({ children, className }: { children: ReactNode; className?: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh">
      <aside className="motif-rings sticky top-0 hidden h-dvh w-[44%] max-w-[640px] shrink-0 flex-col justify-between bg-ink-panel p-12 text-ink-panel-foreground [--motif:rgb(233_220_190/0.09)] lg:flex">
        <div className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="size-9 rounded-lg ring-1 ring-white/25" />
          <span className="text-lg font-bold tracking-tight">{t('app.name')}</span>
        </div>
        <div>
          <p className="max-w-md text-4xl font-bold leading-tight tracking-tight text-balance">
            {t('app.tagline')}
          </p>
          <ul className="mt-10 flex max-w-md flex-col gap-5">
            {LOOP.map(({ key, icon: Icon }) => (
              <li key={key} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-white/10 text-sand">
                  <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="font-semibold">{t(`onboarding.done.loop.${key}.title`)}</p>
                  <p className="mt-0.5 text-sm text-ink-panel-foreground/75">
                    {t(`onboarding.done.loop.${key}.body`)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-ink-panel-foreground/75">{t('landing.hero.note')}</p>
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
