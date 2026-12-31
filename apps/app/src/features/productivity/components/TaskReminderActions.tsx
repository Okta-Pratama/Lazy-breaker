import { can } from '@lazy-breaker/core';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { useMySpaces } from '@/features/spaces';
import { useUndoableAction } from '@/shared/use-undoable';
import { moveCard } from '../lib/board-actions';
import { useAllCards, useBoardRepos, useDoneColumns } from '../lib/hooks';

interface Asked {
  cardId: string;
  href: string;
}

/** Tombol "Tandai selesai" di notifikasi tugas. Dipasang sekali di bawah rute terlindungi. */
export function TaskReminderActions() {
  const { notifications } = usePlatform();
  const [asked, setAsked] = useState<Asked | null>(null);
  useEffect(
    () =>
      notifications.onAction(({ action, data }) => {
        if (action !== 'finish' || !data.key?.startsWith('card:')) return;
        const href = data.href?.startsWith('/') ? data.href : '/focus?view=boards';
        setAsked({ cardId: data.key.slice('card:'.length), href });
      }),
    [notifications],
  );
  return asked ? <FinishTask key={asked.cardId} {...asked} onDone={() => setAsked(null)} /> : null;
}

/** Menunggu datanya termuat: tombolnya bisa ditekan saat aplikasinya masih tertutup. */
function FinishTask({ cardId, href, onDone }: Asked & { onDone: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const repos = useBoardRepos();
  const cards = useAllCards();
  const doneColumns = useDoneColumns();
  const spaces = useMySpaces();
  const undoable = useUndoableAction();
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !repos || !cards || !doneColumns || !spaces) return;
    started.current = true;
    const finish = async () => {
      const card = cards.find((c) => c.id === cardId);
      if (!card || card.completed_at !== null) return;
      const space = spaces.find((s) => s.space.id === card.space_id);
      const column = doneColumns.get(card.board_id);
      if (!space || !column || !can(space.role, 'edit_content', space.kind)) {
        // Tidak bisa ditandai dari sini: tampilkan tugasnya, jangan diam saja.
        void navigate(href);
        return;
      }
      const last = cards.filter((c) => c.column_id === column.id).length;
      await undoable(t('undo.completed', { name: card.title }), ['cards'], () =>
        moveCard(repos, card, column, last, cards, new Date()),
      );
    };
    finish()
      .catch((error: unknown) => console.error('Tugas gagal diselesaikan dari notifikasi', error))
      .finally(onDone);
  }, [repos, cards, doneColumns, spaces, cardId, href, navigate, undoable, t, onDone]);
  return null;
}
