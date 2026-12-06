import { uiSettingsSchema, type UiSettings } from '@lazy-breaker/core';
import type { LazyBreakerDb, Repository } from '@lazy-breaker/db';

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
