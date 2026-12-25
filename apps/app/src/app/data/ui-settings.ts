import { uiSettingsSchema, type RowOf, type UiSettings } from '@lazy-breaker/core';
import { useLiveRows, type LazyBreakerDb, type Repository } from '@lazy-breaker/db';
import { useCallback, useMemo } from 'react';
import { useData } from './data-context';
import { useRepository } from './hooks';

/** Field `ui` yang diganti; field lain (milik fitur lain) dibiarkan apa adanya. */
export type UiSettingsUpdate = (current: UiSettings) => Partial<UiSettings>;

let queue: Promise<void> = Promise.resolve();

/**
 * Menulis `user_settings.ui` tanpa *lost update*: tulisan diantrekan satu per satu dan masing-masing
 * membaca baris terbaru dari Dexie dulu. Tanpa ini, klik beruntun (mis. "+" dua kali di pengaturan
 * baca) memakai nilai render yang sama dan saling menimpa.
 */
export function updateUiSettings(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  update: UiSettingsUpdate,
): Promise<void> {
  const run = queue.then(async () => {
    const row = await db.rows('user_settings').get(userId);
    // Baris settings dibuat server saat daftar; sebelum sync pertama belum ada yang bisa diubah.
    if (!row) return;
    const parsed = uiSettingsSchema.safeParse(row.ui);
    const current = parsed.success ? parsed.data : uiSettingsSchema.parse({});
    await repo.update(userId, { ui: { ...row.ui, ...update(current) } });
  });
  // Satu tulisan gagal tidak boleh menghentikan antrean berikutnya.
  queue = run.catch(() => undefined);
  return run;
}

/** Pengaturan UI tersinkron (label highlight, dsb.) dengan default lengkap. */
export function useUiSettings(): { ui: UiSettings; row: RowOf<'user_settings'> | null } {
  const { db, session } = useData();
  const userId = session?.userId;
  const row = useLiveRows(
    async () => (userId ? ((await db.rows('user_settings').get(userId)) ?? null) : null),
    [db, userId],
  );
  // Di-memo per baris: objek baru di setiap render membuat efek yang bergantung pada `ui.reader`
  // berjalan ulang walau nilainya sama.
  const ui = useMemo(() => {
    const parsed = uiSettingsSchema.safeParse(row?.ui ?? {});
    return parsed.success ? parsed.data : uiSettingsSchema.parse({});
  }, [row]);
  return { ui, row: row ?? null };
}

/** Mengubah `user_settings.ui` lewat antrean (lihat `updateUiSettings`); aman untuk klik beruntun. */
export function useUpdateUiSettings(): (update: UiSettingsUpdate) => void {
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  return useCallback(
    (update: UiSettingsUpdate) => {
      if (!repo || !userId) return;
      updateUiSettings(db, repo, userId, update).catch((error: unknown) => {
        console.warn('Pengaturan gagal disimpan', error);
      });
    },
    [db, repo, userId],
  );
}
