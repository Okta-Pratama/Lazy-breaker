import { guardSettingsSchema, type GuardSettings } from '@lazy-breaker/core';
import { useLiveRows, type LazyBreakerDb, type Repository } from '@lazy-breaker/db';
import { useMemo } from 'react';
import { useData } from '@/app/data/data-context';

export function parseGuard(raw: unknown): GuardSettings {
  const parsed = guardSettingsSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : guardSettingsSchema.parse({});
}

/** `user_settings.guard` dengan default lengkap. `undefined` = memuat. */
export function useGuardSettings(): GuardSettings | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  const row = useLiveRows(
    async () => (userId ? ((await db.rows('user_settings').get(userId)) ?? null) : null),
    [db, userId],
  );
  return useMemo(() => (row === undefined ? undefined : parseGuard(row?.guard)), [row]);
}

export type GuardSettingsPatch = {
  [K in keyof GuardSettings]?: GuardSettings[K] extends readonly unknown[]
    ? GuardSettings[K]
    : GuardSettings[K] extends object
      ? Partial<GuardSettings[K]>
      : GuardSettings[K];
};

/** Gabung bertingkat satu level (earn, bonus, penalty, …); array diganti utuh. */
export function mergeGuard(current: GuardSettings, patch: GuardSettingsPatch): GuardSettings {
  const next: Record<string, unknown> = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    const old = (current as Record<string, unknown>)[key];
    next[key] =
      typeof value === 'object' && !Array.isArray(value) && typeof old === 'object'
        ? { ...(old as object), ...value }
        : value;
  }
  return guardSettingsSchema.parse(next);
}

let queue: Promise<void> = Promise.resolve();

/** Simpan sebagian `guard` ke baris terbaru (antrean, supaya ketukan beruntun tidak saling timpa). */
export function updateGuardSettings(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  patch: GuardSettingsPatch,
): Promise<void> {
  const run = queue.then(async () => {
    const row = await db.rows('user_settings').get(userId);
    if (!row) return;
    await repo.update(userId, { guard: mergeGuard(parseGuard(row.guard), patch) });
  });
  queue = run.catch(() => undefined);
  return run;
}
