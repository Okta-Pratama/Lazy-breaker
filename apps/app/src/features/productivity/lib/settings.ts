import { productivitySettingsSchema, type ProductivitySettings } from '@lazy-breaker/core';
import type { LazyBreakerDb, Repository } from '@lazy-breaker/db';
import { useLiveRows } from '@lazy-breaker/db';
import { useCallback, useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';

export function parseProductivity(raw: unknown): ProductivitySettings {
  const parsed = productivitySettingsSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : productivitySettingsSchema.parse({});
}

/** `user_settings.productivity` dengan default lengkap. `undefined` = memuat. */
export function useProductivitySettings(): ProductivitySettings | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  const row = useLiveRows(
    async () => (userId ? ((await db.rows('user_settings').get(userId)) ?? null) : null),
    [db, userId],
  );
  return useMemo(
    () => (row === undefined ? undefined : parseProductivity(row?.productivity)),
    [row],
  );
}

let queue: Promise<void> = Promise.resolve();

/** Gabung sebagian `productivity` ke baris terbaru (antrean, supaya ketukan beruntun tidak saling timpa). */
export function updateProductivitySettings(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  patch: Partial<ProductivitySettings>,
): Promise<void> {
  const run = queue.then(async () => {
    const row = await db.rows('user_settings').get(userId);
    if (!row) return;
    await repo.update(userId, { productivity: { ...row.productivity, ...patch } });
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Untuk pilihan yang langsung tersimpan di halaman pengaturan. */
export function useSaveProductivity(): (patch: Partial<ProductivitySettings>) => void {
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  return useCallback(
    (patch) => {
      if (!repo || !userId) return;
      updateProductivitySettings(db, repo, userId, patch).catch((error: unknown) => {
        console.warn('Pengaturan Produktif gagal disimpan', error);
      });
    },
    [db, repo, userId],
  );
}
