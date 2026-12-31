import { cn } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Logo } from './Logo';
import { CabinScene, type CabinDoor } from './pictures/CabinScene';

/**
 * Kerangka layar di luar aplikasi: masuk, daftar, onboarding (About #275). Di HP gambarnya di atas
 * dan isinya di bawah; di layar ≥1024px terbagi, gambar di kiri dan isi di kanan (About #155).
 */
export function SplitLayout({
  door = 'closed',
  short = false,
  children,
  className,
}: {
  /** Keadaan pintu rumahnya, mengikuti halaman yang sedang dibuka. */
  door?: CabinDoor;
  /** Gambar di HP lebih pendek, untuk isian yang panjang. */
  short?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh max-lg:flex-col">
      <aside className="relative shrink-0 overflow-hidden bg-art-sky lg:sticky lg:top-0 lg:h-dvh lg:w-1/2">
        <div className="relative z-10 p-5 pt-[max(1.25rem,env(safe-area-inset-top))] max-lg:absolute max-lg:inset-x-0 max-lg:top-0 lg:p-14">
          <Logo className="h-8 lg:h-12" />
          <p className="mt-8 hidden max-w-xs text-3xl leading-tight font-semibold tracking-tight text-balance lg:block">
            {t('app.tagline')}
          </p>
        </div>
        <CabinScene door={door} className="absolute inset-0 hidden size-full lg:block" />
        {/* Potongan sendiri untuk HP: rumahnya di bawah logo, tidak pernah tertutup tulisan. */}
        <CabinScene
          door={door}
          viewBox={short ? '-20 96 760 440' : '100 110 520 440'}
          className={cn(
            'w-full lg:hidden',
            short ? 'h-[clamp(9rem,30dvh,16.5rem)]' : 'h-[clamp(11rem,37dvh,20rem)]',
          )}
        />
      </aside>
      <div className="flex min-w-0 flex-1 justify-center lg:items-center">
        <div
          className={cn(
            'flex w-full max-w-md flex-col px-6 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] lg:px-6 lg:py-10',
            className,
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
