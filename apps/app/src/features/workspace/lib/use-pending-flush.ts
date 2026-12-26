import { useEffect } from 'react';
import { useData } from '@/app/data/data-context';
import { useWhiteboardSaver } from './hooks';

const RETRY_MS = 30_000;

/**
 * Kirim draf whiteboard yang tertunda (disunting saat offline, tertinggal saat halaman mati, atau
 * papan baru yang belum terkirim sync) saat daftar dibuka, saat kembali online, dan berkala.
 * Penyimpan mengantre per papan, jadi aman berjalan bersamaan dengan editor.
 */
export function usePendingDraftFlush(): void {
  const { db } = useData();
  const saver = useWhiteboardSaver();

  useEffect(() => {
    if (!saver) return;
    let running = false;
    const flushAll = async () => {
      if (running) return;
      running = true;
      try {
        // Juga saat offline: papannya langsung ditandai belum terkirim.
        await saver.restore();
        if (!navigator.onLine) return;
        for (const id of await db.whiteboard_drafts.toCollection().primaryKeys()) {
          const result = await saver.flush(id);
          if (result.status === 'offline') break;
        }
      } catch (error) {
        console.error('Gagal mengirim draf whiteboard', error);
      } finally {
        running = false;
      }
    };
    void flushAll();
    const onOnline = () => void flushAll();
    window.addEventListener('online', onOnline);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void flushAll();
    }, RETRY_MS);
    return () => {
      window.removeEventListener('online', onOnline);
      window.clearInterval(timer);
    };
  }, [db, saver]);
}
