import { ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useAllCards, useBoards } from '../lib/hooks';
import { useDueCards } from '../lib/use-due-cards';

const LIMIT = 5;

/**
 * Kartu ruang tim yang ditugaskan ke saya dan belum selesai (11 §4), selain yang sudah tampil di
 * "Tugas bertenggat". Kosong = tidak tampil.
 */
export function AssignedCards() {
  const { t } = useTranslation();
  const { session } = useData();
  const cards = useAllCards();
  const boards = useBoards();
  const due = useDueCards();
  const me = session?.userId;

  const mine = useMemo(() => {
    if (!cards || !boards || !due || !me) return [];
    const shown = new Set(due.map((x) => x.card.id));
    const active = new Map(boards.filter((b) => !b.is_archived).map((b) => [b.id, b]));
    return (
      cards
        .filter(
          (c) =>
            c.assignee_id === me &&
            c.completed_at === null &&
            active.has(c.board_id) &&
            !shown.has(c.id),
        )
        // Bertenggat lebih dulu (paling dekat), lalu yang tanpa tenggat.
        .sort((a, b) => (a.due_at ?? '9999').localeCompare(b.due_at ?? '9999'))
        .map((card) => ({ card, board: active.get(card.board_id) }))
    );
  }, [cards, boards, due, me]);

  if (mine.length === 0) return null;

  return (
    <Section id="assigned-cards-title" title={t('spaces.assignee.mine')}>
      <ul className="divide-y">
        {mine.slice(0, LIMIT).map(({ card, board }) => (
          <ListRow
            key={card.id}
            title={
              <Link
                to={`/focus/boards/${card.board_id}?card=${card.id}`}
                className={ROW_LINK_CLASS}
              >
                {card.title}
              </Link>
            }
            note={board?.title}
          />
        ))}
      </ul>
    </Section>
  );
}
