import {
  productivitySettingsSchema,
  scheduleSettingsSchema,
  type ProductivitySettings,
  type ScheduleSettings,
} from '@lazy-breaker/core';
import type { LazyBreakerDb, Repository } from '@lazy-breaker/db';

export type ScheduleSettingsUpdate = (current: ScheduleSettings) => Partial<ScheduleSettings>;

let queue: Promise<void> = Promise.resolve();

export function parseScheduleSettings(raw: unknown): ScheduleSettings {
  const parsed = scheduleSettingsSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : scheduleSettingsSchema.parse({});
}

export function parseProductivitySettings(raw: unknown): ProductivitySettings {
  const parsed = productivitySettingsSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : productivitySettingsSchema.parse({});
}

/**
 * Menulis `user_settings.schedule` lewat antrean, membaca baris terbaru dulu, sama seperti pengaturan
 * baca di modul Buku, supaya ketukan beruntun tidak saling menimpa.
 */
export function updateScheduleSettings(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  update: ScheduleSettingsUpdate,
): Promise<void> {
  const run = queue.then(async () => {
    const row = await db.rows('user_settings').get(userId);
    if (!row) return;
    const current = parseScheduleSettings(row.schedule);
    await repo.update(userId, { schedule: { ...row.schedule, ...update(current) } });
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Hanya `productivity.prayerCheckins` yang diubah dari modul Jadwal. */
export function updatePrayerCheckins(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  enabled: boolean,
): Promise<void> {
  const run = queue.then(async () => {
    const row = await db.rows('user_settings').get(userId);
    if (!row) return;
    await repo.update(userId, { productivity: { ...row.productivity, prayerCheckins: enabled } });
  });
  queue = run.catch(() => undefined);
  return run;
}
