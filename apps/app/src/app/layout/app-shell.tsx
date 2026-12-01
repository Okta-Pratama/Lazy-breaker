import { Outlet, ScrollRestoration, useMatches } from 'react-router';
import { BottomNav } from './bottom-nav';
import { Sidebar } from './sidebar';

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
      {/* pb-20: ruang untuk bottom nav di HP */}
      <main className="min-w-0 flex-1 pb-20 sm:pb-0">
        <Outlet />
      </main>
      <BottomNav />
      <ScrollRestoration />
    </div>
  );
}
