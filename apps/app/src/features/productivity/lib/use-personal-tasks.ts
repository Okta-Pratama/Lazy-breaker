import type { RowOf } from '@lazy-breaker/core';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useMySpaces } from '@/features/spaces';
import { addQuickTask, type NewTask } from './add-quick-task';
import { useAllColumns, useBoardRepos, useBoards } from './hooks';
import { useTaskViewStore } from './task-view-store';

export interface PersonalTasks {
  /** Kolom papan pribadi yang sedang dipakai, tanpa kolom selesai. Kosong bila papannya belum ada. */
  columns: Pick<RowOf<'board_columns'>, 'id' | 'title'>[];
  add: (task: NewTask, columnId?: string | null) => Promise<void>;
}

/** Menambah tugas ke papan pribadi yang terakhir dibuka, dari halaman mana pun. */
export function usePersonalTasks(): PersonalTasks | undefined {
  const { t } = useTranslation();
  const spaceId = useMySpaces()?.find((s) => s.kind === 'personal')?.space.id;
  const all = useBoards();
  const allColumns = useAllColumns();
  const chosenId = useTaskViewStore((s) => (spaceId ? s.boards[spaceId] : undefined));
  const repos = useBoardRepos();
  const boards = useMemo(() => all?.filter((b) => b.space_id === spaceId), [all, spaceId]);
  const active = boards?.filter((b) => !b.is_archived);
  const board = active?.find((b) => b.id === chosenId) ?? active?.[0];
  const columns = useMemo(
    () =>
      allColumns
        ?.filter((c) => c.board_id === board?.id && !c.is_done_column)
        .sort((a, b) => a.position - b.position),
    [allColumns, board?.id],
  );
  const add = useCallback(
    async (task: NewTask, columnId: string | null = null) => {
      if (!repos || !spaceId || !boards) throw new Error('ruang pribadi belum siap');
      // Dibaca lagi: dua tugas berturut-turut di akun baru tidak boleh membuat dua papan.
      const existing = await repos.boards.list((b) => b.space_id === spaceId);
      const target = board ?? existing.find((b) => !b.is_archived);
      await addQuickTask(repos, task, { board: target, spaceId, existing, columnId }, t);
    },
    [board, boards, repos, spaceId, t],
  );
  return useMemo(
    () => (repos && spaceId && boards && columns ? { columns, add } : undefined),
    [add, boards, columns, repos, spaceId],
  );
}
