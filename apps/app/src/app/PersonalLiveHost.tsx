import { useEffect } from 'react';
import { useOnline } from '@/shared/use-online';
import { useData } from './data/data-context';

/** Banyak bel berturut-turut (mis. satu simpan menulis beberapa tabel) cukup satu sync. */
const SYNC_DEBOUNCE_MS = 1_000;

/**
 * Realtime Ruang Pribadi (01 §4.5, About #153): saat baris milik pengguna berubah di server
 * (dari perangkat lain), jalankan sync saat itu juga, tidak menunggu putaran 30 detik. Datanya
 * tetap lewat sync engine (About #101). Bel untuk kiriman perangkat ini sendiri diabaikan (#199).
 * Tanpa koneksi / Realtime putus, sync 30 detik tetap jalan.
 * Dipasang sekali di RequireAuth.
 */
export function PersonalLiveHost() {
  const { realtime, engine, session } = useData();
  const online = useOnline();
  const userId = session?.userId;

  useEffect(() => {
    if (!userId || !online) return;
    let pending: number | undefined;
    const watch = realtime.watchOwn(userId, {
      onChange: (row) => {
        if (row && engine.justSent(row.table, row.id)) return;
        window.clearTimeout(pending);
        pending = window.setTimeout(() => void engine.syncNow(), SYNC_DEBOUNCE_MS);
      },
    });
    return () => {
      window.clearTimeout(pending);
      watch.close();
    };
  }, [userId, online, realtime, engine]);

  return null;
}
