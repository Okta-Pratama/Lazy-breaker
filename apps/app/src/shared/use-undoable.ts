import type { SyncTableName } from '@lazy-breaker/core';
import { runUndoable } from '@lazy-breaker/db';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useUndoStore } from './undo-store';

/** Jalankan aksi hapus lalu tawarkan "Urungkan". `tables` = tabel yang disentuh aksi. */
export function useUndoable() {
  const { t } = useTranslation();
  const { db } = useData();
  const show = useUndoStore((s) => s.show);
  return useCallback(
    async (
      name: string,
      tables: readonly SyncTableName[],
      action: () => Promise<void>,
      onExpire?: () => void,
    ) => {
      const undo = await runUndoable(db, tables, Date.now, action);
      show({ message: t('undo.deleted', { name }), undo, onExpire });
    },
    [db, show, t],
  );
}
