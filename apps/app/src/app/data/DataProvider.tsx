import { SyncEngine } from '@lazy-breaker/db';
import { useCallback, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { usePlatform } from '../use-platform';
import { DataContext, type DataContextValue } from './data-context';
import { registerDevice } from './device';
import type { Services } from './services';

/**
 * Menyediakan db lokal, sync engine, dan sesi untuk seluruh aplikasi, serta menjalankan sync:
 * saat masuk, saat kembali online, saat aplikasi kembali ke depan, dan berkala (01-arsitektur §4.3).
 */
export function DataProvider({
  services,
  children,
  syncIntervalMs = 30_000,
}: {
  services: Services;
  children: ReactNode;
  /** 0 = tanpa sync berkala (tes). */
  syncIntervalMs?: number;
}) {
  const platform = usePlatform();
  const { auth, db, gateway, books } = services;
  const engine = useMemo(() => new SyncEngine({ db, gateway, now: Date.now }), [db, gateway]);
  const session = useSyncExternalStore(
    (cb) => auth.subscribe(cb),
    () => auth.current(),
  );
  const userId = session?.userId;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const sync = () => {
      if (!cancelled) void engine.syncNow();
    };
    void registerDevice(db, platform, userId, Date.now()).then(sync);

    const onVisible = () => {
      if (document.visibilityState === 'visible') sync();
    };
    window.addEventListener('online', sync);
    document.addEventListener('visibilitychange', onVisible);
    const timer =
      syncIntervalMs > 0
        ? window.setInterval(() => {
            if (document.visibilityState === 'visible') sync();
          }, syncIntervalMs)
        : undefined;
    return () => {
      cancelled = true;
      window.removeEventListener('online', sync);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, [userId, db, engine, platform, syncIntervalMs]);

  const signOut = useCallback(async () => {
    // Kirim perubahan terakhir selagi sesi masih ada (juga menunggu sync yang sedang berjalan,
    // supaya database tidak dihapus di tengah transaksi). Offline → langsung lanjut.
    await engine.syncNow();
    // Data lokal dihapus walaupun keluar di server gagal (mis. offline): perangkat bisa dipakai bersama.
    try {
      await auth.signOut();
    } finally {
      await db.delete();
      await db.open();
      // File buku yang di-cache juga data pribadi.
      await platform.bookFiles.clear();
      await platform.notifications.cancelAll();
      if (platform.guard.isSupported()) await platform.guard.stop();
      await engine.refreshCounts();
    }
  }, [auth, db, engine, platform]);

  const value = useMemo<DataContextValue>(
    () => ({ auth, db, engine, books, session, signOut }),
    [auth, db, engine, books, session, signOut],
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
