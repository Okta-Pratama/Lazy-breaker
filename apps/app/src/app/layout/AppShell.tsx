import { Outlet, ScrollRestoration, useMatches } from 'react-router';
import { TimerHost } from '@/features/productivity';
import { BottomNav } from './BottomNav';
import { OfflineBanner } from './OfflineBanner';
import { Sidebar } from './Sidebar';

export interface RouteHandle {
  /** Reader dan editor whiteboard tampil tanpa navigasi (09 §3). */
  fullscreen?: boolean;
}

function useIsFullscreen(): boolean {
  return useMatches().some((m) => (m.handle as RouteHandle | undefined)?.fullscreen === true);
}

export function AppShell() {
  const fullscreen = useIsFullscreen();

  if (fullscreen) {
    return (
      <main>
        <Outlet />
        <ScrollRestoration />
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      {/*
        Android 15+ memaksa edge-to-edge: konten digambar di bawah status bar dan bar navigasi.
        pt = tinggi status bar; pb = bottom nav (5rem) + bar gestur/tombol di HP.
      */}
      <main className="min-w-0 flex-1 pt-[env(safe-area-inset-top)] pb-[calc(5rem+env(safe-area-inset-bottom))] sm:pb-[env(safe-area-inset-bottom)]">
        <OfflineBanner />
        <TimerHost />
        <Outlet />
      </main>
      <BottomNav />
      <ScrollRestoration />
    </div>
  );
}
