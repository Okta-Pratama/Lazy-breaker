import { workingColumn } from '@lazy-breaker/core';
import { useCallback } from 'react';
import { useData } from '@/app/data/data-context';
import { moveCard } from './board-actions';
import { useBoardRepos } from './hooks';

/**
 * Timer dimulai dari sebuah kartu: kartunya ikut pindah ke kolom "sedang dikerjakan" (About #243),
 * di urutan teratas supaya langsung terlihat.
 */
export function useTakeUp(): (cardId: string | null) => Promise<void> {
  const { db } = useData();
  const repos = useBoardRepos();
  return useCallback(
    async (cardId) => {
      const card = cardId ? await db.rows('cards').get(cardId) : undefined;
      if (!repos || !card || card.deleted_at !== null) return;
      const [columns, cards] = await Promise.all([
        db.rows('board_columns').where('space_id').equals(card.space_id).toArray(),
        db.rows('cards').where('space_id').equals(card.space_id).toArray(),
      ]);
      const target = workingColumn(
        columns
          .filter((c) => c.board_id === card.board_id && c.deleted_at === null)
          .sort((a, b) => a.position - b.position),
        card.column_id,
      );
      if (!target) return;
      const alive = cards.filter((c) => c.deleted_at === null);
      await moveCard(repos, card, target, 0, alive, new Date());
    },
    [db, repos],
  );
}
