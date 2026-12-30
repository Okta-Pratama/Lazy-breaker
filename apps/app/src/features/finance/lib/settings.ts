import { financeSettingsSchema, type FinanceSettings } from '@lazy-breaker/core';
import { useLiveRows, type LazyBreakerDb, type Repository } from '@lazy-breaker/db';
import { useCallback, useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';

export function parseFinance(raw: unknown): FinanceSettings {
  return financeSettingsSchema.parse(raw ?? {});
}

/** `user_settings.finance` dengan default lengkap. `undefined` = memuat. */
export function useFinanceSettings(): FinanceSettings | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  const row = useLiveRows(
    async () => (userId ? ((await db.rows('user_settings').get(userId)) ?? null) : null),
    [db, userId],
  );
  return useMemo(() => (row === undefined ? undefined : parseFinance(row?.finance)), [row]);
}

/** Tanggal gajian dari isian; `null` = bukan tanggal 1 sampai 31. */
export function parsePayday(text: string): number | null {
  const day = Number(text);
  return text !== '' && Number.isInteger(day) && day >= 1 && day <= 31 ? day : null;
}

export type FinanceSettingsPatch = Partial<Omit<FinanceSettings, 'eveningReminder'>> & {
  eveningReminder?: Partial<FinanceSettings['eveningReminder']>;
};

export function mergeFinance(
  current: FinanceSettings,
  patch: FinanceSettingsPatch,
): FinanceSettings {
  return financeSettingsSchema.parse({
    ...current,
    ...patch,
    eveningReminder: { ...current.eveningReminder, ...patch.eveningReminder },
  });
}

let queue: Promise<void> = Promise.resolve();

/** Simpan sebagian `finance` ke baris terbaru (berantre, supaya ketukan beruntun tidak saling timpa). */
export function updateFinanceSettings(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  patch: FinanceSettingsPatch,
): Promise<void> {
  const run = queue.then(async () => {
    const row = await db.rows('user_settings').get(userId);
    if (!row) return;
    await repo.update(userId, { finance: mergeFinance(parseFinance(row.finance), patch) });
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Menyimpan sebagian pengaturan Keuangan milik yang sedang masuk. */
export function useSaveFinance(): (patch: FinanceSettingsPatch) => Promise<void> {
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  return useCallback(
    (patch) =>
      repo && userId ? updateFinanceSettings(db, repo, userId, patch) : Promise.resolve(),
    [db, repo, userId],
  );
}
