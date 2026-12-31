import { onLocalChange, SyncEngine } from '@lazy-breaker/db';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { usePlatform } from '../use-platform';
import { DataContext, type DataContextValue } from './data-context';
import { registerDevice } from './device';
import { claimLocalData, clearLocalData } from './local-data';
import { createPushSoon } from './push-soon';
import type { Services } from './services';

/**
 * Menyediakan db lokal, sync engine, dan sesi untuk seluruh aplikasi, serta menjalankan sync:
 * saat masuk, saat kembali online, saat aplikasi kembali ke depan, dan berkala. Perubahan pengguna
 * dikirim sesaat setelah dibuat dan saat aplikasi ditinggalkan (01-arsitektur §4.3).
 */
export function DataProvider({
  services,
  children,
  syncIntervalMs = 30_000,
}: {
  services: Services;
  children: ReactNode;
  /** 0 = tanpa sync berkala dan tanpa kiriman otomatis setelah perubahan (tes). */
  syncIntervalMs?: number;
}) {
  const platform = usePlatform();
  const {
    auth,
    db,
    gateway,
    books,
    whiteboards,
    spaces,
    realtime,
    coach,
    assistant,
    admin,
    avatars,
    notebookFiles,
    cardFiles,
    receipts,
  } = services;
  const engine = useMemo(
    () =>
      new SyncEngine({ db, gateway, now: Date.now, userId: () => auth.current()?.userId ?? null }),
    [db, gateway, auth],
  );
  const authSession = useSyncExternalStore(
    (cb) => auth.subscribe(cb),
    () => auth.current(),
  );
  const userId = authSession?.userId;
  // Pengguna yang data lokalnya sudah dipastikan miliknya (lihat claimLocalData).
  const [claimedUser, setClaimedUser] = useState<string | null>(null);
  // Sampai pemilik data lokal dipastikan, sesi dianggap masih dibaca: layar menunggu dan tidak
  // sempat menampilkan data akun sebelumnya.
  const session = authSession && authSession.userId !== claimedUser ? undefined : authSession;

  useEffect(() => {
    if (!userId) return;
    // Objek + fungsi: analisis alur TS tidak melihat perubahan dari fungsi cleanup.
    const run = { cancelled: false, claimed: false };
    const cancelled = () => run.cancelled;
    // Sync baru boleh jalan setelah data lokal dipastikan milik pengguna ini; kalau tidak, antrean
    // akun lama terkirim dengan sesi akun baru dan data akun baru tertarik ke database lama.
    const sync = () => {
      if (run.claimed && !run.cancelled) void engine.syncNow();
    };
    void (async () => {
      const clear = async () => {
        // Jangan menghapus database di tengah transaksi sync yang masih berjalan.
        await engine.idle();
        await clearLocalData(db, platform, engine);
      };
      try {
        await claimLocalData(db, userId, clear);
      } catch (error) {
        // Tidak bisa memastikan pemilik → hapus saja; lebih baik mengunduh ulang daripada bocor.
        console.error('Gagal memeriksa pemilik data lokal', error);
        try {
          await clear();
        } catch (clearError) {
          // Data akun lain mungkin masih ada: layar tetap menunggu dan sync tidak jalan.
          // Memuat ulang aplikasi mencoba lagi dari awal.
          console.error('Gagal menghapus data lokal', clearError);
          return;
        }
      }
      if (cancelled()) return;
      run.claimed = true;
      setClaimedUser(userId);
      await registerDevice(db, platform, userId, Date.now());
      sync();
    })();

    const soon = createPushSoon(() => {
      if (run.claimed && !run.cancelled) void engine.pushNow();
    });
    const stopListening = syncIntervalMs > 0 ? onLocalChange(db, soon.changed) : undefined;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') sync();
      else soon.flush();
    };
    window.addEventListener('online', sync);
    window.addEventListener('pagehide', soon.flush);
    document.addEventListener('visibilitychange', onVisibility);
    const timer =
      syncIntervalMs > 0
        ? window.setInterval(() => {
            if (document.visibilityState === 'visible') sync();
          }, syncIntervalMs)
        : undefined;
    return () => {
      run.cancelled = true;
      soon.stop();
      stopListening?.();
      window.removeEventListener('online', sync);
      window.removeEventListener('pagehide', soon.flush);
      document.removeEventListener('visibilitychange', onVisibility);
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
      await clearLocalData(db, platform, engine);
    }
  }, [auth, db, engine, platform]);

  const value = useMemo<DataContextValue>(
    () => ({
      auth,
      db,
      engine,
      books,
      whiteboards,
      spaces,
      realtime,
      coach,
      assistant,
      admin,
      avatars,
      notebookFiles,
      cardFiles,
      receipts,
      session,
      signOut,
    }),
    [
      auth,
      db,
      engine,
      books,
      whiteboards,
      spaces,
      realtime,
      coach,
      assistant,
      admin,
      avatars,
      notebookFiles,
      cardFiles,
      receipts,
      session,
      signOut,
    ],
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
