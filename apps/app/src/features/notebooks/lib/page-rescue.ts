import { decodePageNote, encodePageNote } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '@lazy-breaker/db';
import { useEffect, useMemo, useState } from 'react';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { rescueStore } from '@/app/data/rescue-store';
import { restorePages, type PageRescue } from './book-session';

/** Catatan darurat halaman buku yang belum tersimpan (About #204). */
export function pageRescue(userId: string): PageRescue {
  const store = rescueStore('page', userId);
  return {
    write(pageId, note) {
      try {
        store.set(pageId, encodePageNote(note));
      } catch (error) {
        console.error('Halaman buku tidak sempat dicatat', error);
      }
    },
    read(pageId) {
      const body = store.get(pageId);
      return body ? decodePageNote(body) : null;
    },
    remove: store.remove,
    ids: store.ids,
  };
}

/** Sekali per akun selama aplikasinya terbuka: sesudah itu catatannya diurus bukunya sendiri. */
const started = new WeakMap<LazyBreakerDb, { userId: string; run: Promise<void> }>();

/**
 * `true` setelah tulisan yang tertinggal digabung. Bukunya baru dibuka sesudah itu: mengetik di
 * kotak yang belum digabung akan memberi nomor versi yang sama pada dua isi yang berbeda.
 */
export function usePagesRestored(): boolean {
  const { db, session } = useData();
  const repo = useRepository('notebook_pages');
  const userId = session?.userId;
  const [done, setDone] = useState<string | null>(null);
  const none = useMemo(() => !userId || pageRescue(userId).ids().length === 0, [userId]);

  useEffect(() => {
    if (!repo || !userId) return;
    let current = started.get(db);
    if (current?.userId !== userId) {
      const run = restorePages(db, repo, pageRescue(userId)).catch((error: unknown) =>
        console.error('Tulisan yang tertinggal gagal digabung', error),
      );
      started.set(db, (current = { userId, run }));
    }
    let gone = false;
    void current.run.then(() => {
      if (!gone) setDone(userId);
    });
    return () => {
      gone = true;
    };
  }, [db, repo, userId]);

  return none || done === userId;
}
