import { useLiveRows } from '@lazy-breaker/db';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useSyncStatus } from '@/app/data/hooks';
import type { MySpace } from '@/features/spaces';
import { ensureTeamBoard } from './board-actions';
import { useBoardRepos, useBoards } from './hooks';

/**
 * Setiap tim punya satu papan yang langsung ada (About #246). Yang membuatnya hanya pemilik, supaya
 * dua anggota yang membuka halamannya bersamaan tidak sama-sama membuat.
 */
export function useTeamBoard({ space, role }: MySpace): void {
  const { t } = useTranslation();
  const { db } = useData();
  const repos = useBoardRepos();
  const { fresh } = useSyncStatus();
  const boards = useBoards(space.id);
  // Tim yang belum terkirim pasti baru dibuat di sini. Selain itu, tunggu unduhan selesai: papannya
  // mungkin sudah ada di server.
  const unsent = useLiveRows(
    () => db.outbox.where('[table+rowId]').equals(['spaces', space.id]).count(),
    [db, space.id],
  );
  const missing = role === 'owner' && boards?.length === 0 && (fresh || (unsent ?? 0) > 0);
  useEffect(() => {
    if (!missing || !repos) return;
    ensureTeamBoard(repos, space.id, t('focus.defaultBoard'), [
      t('focus.defaultColumns.todo'),
      t('focus.defaultColumns.doing'),
      t('focus.defaultColumns.done'),
    ]).catch((error: unknown) => console.error('Papan tim gagal dibuat', error));
  }, [missing, repos, space.id, t]);
}
