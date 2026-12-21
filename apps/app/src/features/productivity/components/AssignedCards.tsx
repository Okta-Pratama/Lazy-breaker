import { UserCheck } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useAllCards, useBoards } from '../lib/hooks';

const LIMIT = 5;

/** Kartu ruang tim yang ditugaskan ke saya dan belum selesai (11 §4). Kosong = tidak tampil. */
export function AssignedCards() {
  const { t } = useTranslation();
  const { session } = useData();
  const cards = useAllCards();
  const boards = useBoards();
  const me = session?.userId;

  const mine = useMemo(() => {
    if (!cards || !boards || !me) return [];
    const active = new Map(boards.filter((b) => !b.is_archived).map((b) => [b.id, b]));
    return (
      cards
        .filter((c) => c.assignee_id === me && c.completed_at === null && active.has(c.board_id))
        // Bertenggat lebih dulu (paling dekat), lalu yang tanpa tenggat.
        .sort((a, b) => (a.due_at ?? '9999').localeCompare(b.due_at ?? '9999'))
        .map((card) => ({ card, board: active.get(card.board_id) }))
    );
  }, [cards, boards, me]);

  if (mine.length === 0) return null;

  return (
    <section aria-labelledby="assigned-cards-title" className="mt-6">
      <h2 id="assigned-cards-title" className="text-[17px] font-semibold tracking-tight">
        {t('spaces.assignee.mine')}
      </h2>
      <ul className="mt-2 flex flex-col gap-2">
        {mine.slice(0, LIMIT).map(({ card, board }) => (
          <li key={card.id}>
            <Link
              to={`/focus/boards/${card.board_id}?card=${card.id}`}
              className="flex min-h-11 items-center gap-3 rounded-lg border bg-card px-3 py-2 text-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              <UserCheck
                aria-hidden="true"
                className="size-4 shrink-0 text-primary"
                strokeWidth={1.75}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{card.title}</span>
                <span className="text-xs text-muted-foreground">{board?.title}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
