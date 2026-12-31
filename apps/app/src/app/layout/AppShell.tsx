import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Outlet, ScrollRestoration, useLocation, useMatches } from 'react-router';
import { NoticeHost } from '@/features/notices';
import { TimerHost } from '@/features/productivity';
import { SearchHost } from '@/features/search';
import { MotionProvider, PageTransition } from '@/shared/motion';
import { BottomNav } from './BottomNav';
import { OfflineBanner } from './OfflineBanner';
import { Sidebar } from './Sidebar';
import { UndoToast } from './UndoToast';

export interface RouteHandle {
  /** Reader dan editor whiteboard tampil tanpa navigasi (09 §3); 'phone' = sidebar tetap ada di PC. */
  fullscreen?: boolean | 'phone';
}

function useFullscreen(): boolean | 'phone' {
  const modes = useMatches().map((m) => (m.handle as RouteHandle | undefined)?.fullscreen);
  return modes.includes(true) || (modes.includes('phone') && 'phone');
}

const MAIN_ID = 'main';
const MAIN_CLASS = 'min-w-0 flex-1 outline-none';

/**
 * Perhentian pertama tombol Tab: melompati sidebar langsung ke isi halaman (T76). Fokusnya dipindah
 * lewat kode, karena alamat `#main` akan dibaca router sebagai pindah halaman.
 */
function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href={`#${MAIN_ID}`}
      className="fixed top-3 left-3 z-50 -translate-y-20 rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground outline-none focus-visible:translate-y-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      onClick={(event) => {
        event.preventDefault();
        document.getElementById(MAIN_ID)?.focus();
      }}
    >
      {t('nav.skip')}
    </a>
  );
}

export function AppShell() {
  const fullscreen = useFullscreen();
  const { pathname } = useLocation();

  if (fullscreen === 'phone') {
    return (
      <MotionProvider>
        <div className="flex min-h-dvh">
          <SkipLink />
          <div className="max-lg:hidden">
            <Sidebar />
          </div>
          <main id={MAIN_ID} tabIndex={-1} className={MAIN_CLASS}>
            <Outlet />
          </main>
          <SearchHost />
          <NoticeHost />
          <UndoToast />
          <ScrollRestoration />
        </div>
      </MotionProvider>
    );
  }
  if (fullscreen) {
    return (
      <>
        <main>
          <Outlet />
          <ScrollRestoration />
        </main>
        <UndoToast />
      </>
    );
  }

  return (
    <MotionProvider>
      <div className="group/shell flex min-h-dvh">
        <SkipLink />
        <Sidebar />
        {/*
        Android 15+ memaksa edge-to-edge: konten digambar di bawah status bar dan bar navigasi.
        pt = tinggi status bar; pb = menu bawah yang melayang (5,75rem) + bar gestur/tombol di HP.
        Formulir ber-`SaveBar` menyembunyikan menu itu dan mengurus jarak bawahnya sendiri.
      */}
        <main
          id={MAIN_ID}
          tabIndex={-1}
          className={cn(
            MAIN_CLASS,
            'pt-[env(safe-area-inset-top)] pb-[calc(4.75rem+env(safe-area-inset-bottom))] sm:pb-[env(safe-area-inset-bottom)] max-lg:group-has-data-save-bar/shell:pb-0',
          )}
        >
          <OfflineBanner />
          <TimerHost />
          <PageTransition id={pathname}>
            <Outlet />
          </PageTransition>
        </main>
        <BottomNav />
        <SearchHost />
        <NoticeHost />
        <UndoToast />
        <ScrollRestoration />
      </div>
    </MotionProvider>
  );
}
