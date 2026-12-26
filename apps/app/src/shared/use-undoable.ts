import type { SyncTableName } from '@lazy-breaker/core';
import { runUndoable } from '@lazy-breaker/db';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useUndoStore } from './undo-store';

type Undoable = (
  text: string,
  /** Tabel yang disentuh aksi. */
  tables: readonly SyncTableName[],
  action: () => Promise<void>,
  onExpire?: () => void,
) => Promise<void>;

/** Jalankan aksi, lalu tampilkan pesannya beserta "Urungkan". */
export function useUndoableAction(): Undoable {
  const { db } = useData();
  const show = useUndoStore((s) => s.show);
  return useCallback(
    async (message, tables, action, onExpire) => {
      const undo = await runUndoable(db, tables, Date.now, action);
      show({ message, undo, onExpire });
    },
    [db, show],
  );
}

/** Untuk menghapus: cukup beri nama yang dihapus, pesannya "… dihapus". */
export function useUndoable(): Undoable {
  const { t } = useTranslation();
  const run = useUndoableAction();
  return useCallback((name, ...rest) => run(t('undo.deleted', { name }), ...rest), [run, t]);
}
