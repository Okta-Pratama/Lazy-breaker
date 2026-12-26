import type { RowOf } from '@lazy-breaker/core';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useUndoableAction } from '@/shared/use-undoable';
import { moveCard } from './board-actions';
import { useAllCards, useBoardRepos } from './hooks';

/**
 * Lingkaran di kartu dan di daftar tugas: pindah ke ujung kolom selesai (atau kembali ke kolom lain),
 * dengan pesan yang menyebut akibatnya dan bisa diurungkan.
 */
export function useMoveTo(): (
  card: RowOf<'cards'>,
  column: RowOf<'board_columns'>,
) => Promise<void> {
  const { t } = useTranslation();
  const repos = useBoardRepos();
  const cards = useAllCards();
  const undoable = useUndoableAction();
  return useCallback(
    async (card, column) => {
      if (!repos || !cards) return;
      const last = cards.filter((c) => c.column_id === column.id).length;
      const message = column.is_done_column
        ? t('undo.completed', { name: card.title })
        : t('undo.reopened', { name: card.title, column: column.title });
      await undoable(message, ['cards'], () =>
        moveCard(repos, card, column, last, cards, new Date()),
      );
    },
    [repos, cards, undoable, t],
  );
}
