import { useCallback } from 'react';
import { useData } from '@/app/data/data-context';
import { updateGuardSettings, type GuardSettingsPatch } from '@/app/data/guard-settings';
import { useRepository } from '@/app/data/hooks';
import { notifyGuardChanged } from './use-guard-sync';

/** Simpan sebagian pengaturan kunci, lalu kirim ke perangkat ini tanpa menunggu giliran sinkron. */
export function useSaveGuard(): (patch: GuardSettingsPatch) => Promise<void> {
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  return useCallback(
    async (patch) => {
      if (!repo || !userId) return;
      await updateGuardSettings(db, repo, userId, patch);
      notifyGuardChanged();
    },
    [db, repo, userId],
  );
}
