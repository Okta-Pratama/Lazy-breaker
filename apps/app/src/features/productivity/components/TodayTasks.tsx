import { Button, cn, ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { DoneToggle } from '@/shared/DoneToggle';
import { Fold } from '@/shared/Fold';
import type { BackState } from '@/shared/use-back-to';
import { useUndoableAction } from '@/shared/use-undoable';
import { moveCard } from '../lib/board-actions';
import { dueLabel } from '../lib/due-label';
import { useAllCards, useBoardRepos, useDayOptions } from '../lib/hooks';
import { useMyTasks, type MyTask } from '../lib/use-my-tasks';
import { useNow } from '../lib/use-now';

/** Daftar pendek dulu; sisanya dibuka dengan satu ketukan (gaya-desain §1). */
const SHORT_LIST = 5;
/** Cukup lama untuk melihat tandanya, cukup singkat supaya daftarnya tidak terasa menunggu. */
const LEAVE_MS = 700;
const BACK: BackState = { back: '/' };

/**
 * Tugasku di Hari Ini (05 §2, 11 §4): yang terlambat, bertenggat sampai pekan ini, dan yang
 * ditugaskan ke saya. Lingkarannya menyelesaikan tugas tanpa perlu membuka papannya.
 */
export function TodayTasks() {
  const { t, i18n } = useTranslation();
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(new Set());
  const [showAll, setShowAll] = useState(false);
  const [failed, setFailed] = useState(false);
  const tasks = useMyTasks(leaving);
  const cards = useAllCards();
  const repos = useBoardRepos();
  const options = useDayOptions();
  const now = useNow();
  const undoable = useUndoableAction();

  if (!tasks || !options) return null;
  // Menyembunyikan satu baris saja tidak menghemat tempat: tombolnya sendiri sudah satu baris.
  const hidden = showAll || tasks.length <= SHORT_LIST + 1 ? 0 : tasks.length - SHORT_LIST;

  const complete = ({ card, doneColumn }: MyTask) => {
    if (!repos || !cards || !doneColumn) return;
    setFailed(false);
    setLeaving((ids) => new Set(ids).add(card.id));
    const last = cards.filter((c) => c.column_id === doneColumn.id).length;
    undoable(t('undo.completed', { name: card.title }), ['cards'], () =>
      moveCard(repos, card, doneColumn, last, cards, new Date()),
    ).catch((error: unknown) => {
      console.error('Tugas gagal diselesaikan', error);
      setFailed(true);
    });
    setTimeout(
      () => setLeaving((ids) => new Set([...ids].filter((id) => id !== card.id))),
      LEAVE_MS,
    );
  };

  return (
    <Section
      id="tasks-title"
      title={t('focus.tasks.title')}
      // Di PC kolomnya tetap ada supaya susunan halaman tidak bergeser; di HP cukup hilang.
      className={tasks.length === 0 ? 'max-lg:hidden' : undefined}
      action={
        <Button asChild variant="link" size="link">
          <Link to="/focus?view=boards" aria-label={t('focus.boards')}>
            {t('focus.tasks.boards')}
          </Link>
        </Button>
      }
    >
      {tasks.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">{t('focus.tasks.none')}</p>
      ) : (
        <ul className="divide-y">
          {tasks.slice(0, tasks.length - hidden).map((task) => {
            const { card, board, status, doneColumn } = task;
            const done = card.completed_at !== null;
            return (
              <ListRow
                key={card.id}
                align="start"
                lead={
                  doneColumn ? (
                    <DoneToggle
                      done={done}
                      label={t('focus.tasks.complete', { title: card.title })}
                      onToggle={() => {
                        if (!done) complete(task);
                      }}
                    />
                  ) : (
                    ''
                  )
                }
                title={
                  <Link
                    to={`/focus/boards/${card.board_id}?card=${card.id}`}
                    state={BACK}
                    aria-label={`${card.title}, ${t('focus.tasks.openBoard', { board: board.title })}`}
                    className={cn(ROW_LINK_CLASS, done && 'text-muted-foreground line-through')}
                  >
                    {card.title}
                  </Link>
                }
                note={
                  card.due_at === null ? (
                    board.title
                  ) : (
                    <span
                      className={cn(
                        status === 'overdue' && !done && 'font-medium text-destructive',
                      )}
                    >
                      {dueLabel(card.due_at, now, options, i18n.language, t)}
                    </span>
                  )
                }
              />
            );
          })}
        </ul>
      )}
      {hidden > 0 ? (
        <Fold open={false} onToggle={() => setShowAll(true)} className="border-t">
          {t('today.showMore', { count: hidden })}
        </Fold>
      ) : null}
      {failed ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {t('focus.tasks.failed')}
        </p>
      ) : null}
    </Section>
  );
}
