import { guardSettingsSchema, type GuardSettings } from '@lazy-breaker/core';
import { useLiveRows, type LazyBreakerDb, type Repository } from '@lazy-breaker/db';
import { useCallback, useMemo } from 'react';
import { useData } from './data-context';
import { useRepository } from './hooks';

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

/** Simpan `guard` hasil ubahan [change] dari baris terbaru; ketukan beruntun tidak saling timpa. */
function enqueue(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  change: (current: GuardSettings) => GuardSettingsPatch,
): Promise<void> {
  const run = queue.then(async () => {
    const row = await db.rows('user_settings').get(userId);
    if (!row) return;
    const current = parseGuard(row.guard);
    await repo.update(userId, { guard: mergeGuard(current, change(current)) });
  });
  queue = run.catch(() => undefined);
  return run;
}

export function updateGuardSettings(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  patch: GuardSettingsPatch,
): Promise<void> {
  return enqueue(db, repo, userId, () => patch);
}

/** Suara HP untuk satu jadwal; `auto` = ikut kategorinya. */
export type EventSound = 'auto' | GuardSettings['autoSilence']['events'][string];

export function updateEventSound(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  eventIds: readonly string[],
  sound: EventSound,
): Promise<void> {
  return enqueue(db, repo, userId, ({ autoSilence }) => {
    const kept = Object.entries(autoSilence.events).filter(([id]) => !eventIds.includes(id));
    const added = sound === 'auto' ? [] : eventIds.map((id) => [id, sound] as const);
    return { autoSilence: { events: Object.fromEntries([...kept, ...added]) } };
  });
}

/** Simpan suara HP untuk jadwal tertentu (formulir jadwal). */
export function useSaveEventSound(): (
  eventIds: readonly string[],
  sound: EventSound,
) => Promise<void> {
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  return useCallback(
    async (eventIds, sound) => {
      if (repo && userId) await updateEventSound(db, repo, userId, eventIds, sound);
    },
    [db, repo, userId],
  );
}
