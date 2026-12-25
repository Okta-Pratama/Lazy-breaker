import type { RowOf } from '@lazy-breaker/core';
import { Button, ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Fold } from '@/shared/Fold';
import { formatSpent } from '../lib/spent';
import { useNow } from '../lib/use-now';

interface BoardStats {
  total: number;
  done: number;
  late: number;
  seconds: number;
}

/** Papan di ruang aktif: nama dan sejauh mana isinya. Yang diarsipkan terlipat di bawah. */
export function BoardList({
  boards,
  cards,
  cardSeconds,
  onCreate,
}: {
  boards: RowOf<'boards'>[];
  cards: RowOf<'cards'>[];
  cardSeconds: Map<string, number>;
  /** Tidak ada = hanya boleh melihat. */
  onCreate?: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const now = useNow();
  const archivedId = useId();
  const [showArchived, setShowArchived] = useState(false);

  const stats = useMemo(() => {
    const byBoard = new Map<string, BoardStats>();
    for (const card of cards) {
      const entry = byBoard.get(card.board_id) ?? { total: 0, done: 0, late: 0, seconds: 0 };
      entry.total += 1;
      if (card.completed_at !== null) entry.done += 1;
      else if (card.due_at && Date.parse(card.due_at) < now.getTime()) entry.late += 1;
      entry.seconds += cardSeconds.get(card.id) ?? 0;
      byBoard.set(card.board_id, entry);
    }
    return byBoard;
  }, [cards, cardSeconds, now]);

  const row = (board: RowOf<'boards'>) => {
    const s = stats.get(board.id);
    return (
      <ListRow
        key={board.id}
        title={
          <Link to={`/focus/boards/${board.id}`} className={ROW_LINK_CLASS}>
            {board.title}
          </Link>
        }
        note={
          s ? (
            <>
              <span className="block">
                {t('focus.boardRow.progress', { done: s.done, total: s.total })}
                {s.late > 0 ? (
                  <>
                    {', '}
                    <span className="font-medium text-destructive">
                      {t('focus.boardRow.late', { count: s.late })}
                    </span>
                  </>
                ) : null}
              </span>
              {s.seconds >= 60 ? (
                <span className="mt-1 block tabular-nums">
                  {t('focus.log.boardTime', { time: formatSpent(s.seconds, t) })}
                </span>
              ) : null}
            </>
          ) : (
            t('focus.boardRow.noCards')
          )
        }
      />
    );
  };

  const open = boards.filter((b) => !b.is_archived);
  const archived = boards.filter((b) => b.is_archived);

  return (
    <Section
      id="boards-title"
      title={t('focus.boards')}
      action={
        onCreate ? (
          <Button variant="link" size="link" onClick={onCreate}>
            {t('focus.newBoard')}
          </Button>
        ) : null
      }
    >
      {open.length > 0 ? (
        <ul className="divide-y">{open.map(row)}</ul>
      ) : (
        <p className="py-3 text-sm text-pretty text-muted-foreground">{t('focus.boardsEmpty')}</p>
      )}
      {archived.length > 0 ? (
        <>
          <Fold
            open={showArchived}
            controls={archivedId}
            onToggle={() => setShowArchived((v) => !v)}
            className="border-t"
          >
            {t('focus.archivedBoards', { count: archived.length })}
          </Fold>
          <ul id={archivedId} hidden={!showArchived} className="divide-y border-t">
            {archived.map(row)}
          </ul>
        </>
      ) : null}
    </Section>
  );
}
