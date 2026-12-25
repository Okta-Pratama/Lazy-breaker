import { Outlet, ScrollRestoration, useLocation, useMatches } from 'react-router';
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

export function AppShell() {
  const fullscreen = useFullscreen();
  const { pathname } = useLocation();

  if (fullscreen === 'phone') {
    return (
      <MotionProvider>
        <div className="flex min-h-dvh">
          <div className="max-lg:hidden">
            <Sidebar />
          </div>
          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
          <SearchHost />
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
      <div className="flex min-h-dvh">
        <Sidebar />
        {/*
        Android 15+ memaksa edge-to-edge: konten digambar di bawah status bar dan bar navigasi.
        pt = tinggi status bar; pb = menu bawah yang melayang (5,75rem) + bar gestur/tombol di HP.
      */}
        <main className="min-w-0 flex-1 pt-[env(safe-area-inset-top)] pb-[calc(4.75rem+env(safe-area-inset-bottom))] sm:pb-[env(safe-area-inset-bottom)]">
          <OfflineBanner />
          <TimerHost />
          <PageTransition id={pathname}>
            <Outlet />
          </PageTransition>
        </main>
        <BottomNav />
        <SearchHost />
        <UndoToast />
        <ScrollRestoration />
      </div>
    </MotionProvider>
  );
}
