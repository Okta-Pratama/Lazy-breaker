import { newId, type RowOf, type SyncTableName } from '@lazy-breaker/core';
import { createRepository, useLiveRows, type Repository, type SyncStatus } from '@lazy-breaker/db';
import { useMemo, useSyncExternalStore } from 'react';
import { useData } from './data-context';

export function useSession() {
  return useData().session;
}

/** Repository tabel untuk pengguna yang sedang masuk (null jika belum masuk). */
export function useRepository<T extends SyncTableName>(table: T): Repository<T> | null {
  const { db, session } = useData();
  const userId = session?.userId;
  return useMemo(
    () =>
      userId ? createRepository(db, table, { now: Date.now, newId, userId: () => userId }) : null,
    [db, table, userId],
  );
}

/** Profil lokal pengguna. `undefined` = belum ada di perangkat (menunggu sync pertama). */
export function useProfile(): RowOf<'profiles'> | null | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  const row = useLiveRows(
    async () => (userId ? ((await db.rows('profiles').get(userId)) ?? null) : null),
    [db, userId],
  );
  return row;
}

export function useSyncStatus(): SyncStatus {
  const { engine } = useData();
  return useSyncExternalStore(
    (cb) => engine.subscribe(cb),
    () => engine.getStatus(),
  );
}
