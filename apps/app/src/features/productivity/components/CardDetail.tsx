import type { RowOf } from '@lazy-breaker/core';
import type { UpdatePatch } from '@lazy-breaker/db';
import { Sheet, SheetContent, SheetDescription, SheetHeader } from '@lazy-breaker/ui';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { CardComments, useMySpace, useTeamContext } from '@/features/spaces';
import { useBackState } from '@/shared/use-back-to';
import { useUndoable, useUndoableAction } from '@/shared/use-undoable';
import { moveCard } from '../lib/board-actions';
import {
  useActivityTypes,
  useAllCards,
  useBoardData,
  useBoardRepos,
  useBooks,
  useDayOptions,
  useSpaceWhiteboards,
} from '../lib/hooks';
import { useTimerStore } from '../lib/timer-store';
import { useMySessions } from '../lib/use-stats';
import { useRunningSession } from '../lib/use-timer';
import { CardForm } from './CardForm';

type Card = RowOf<'cards'>;

/**
 * Detail satu tugas di panel kanan (di HP selebar layar), bisa dibuka dari papan, tab Tugas, dan Hari
 * Ini. Semua datanya dimuat di sini, jadi halamannya cukup tahu id tugasnya.
 */
export function CardDetail({
  cardId,
  onBoard,
  onClose,
}: {
  cardId: string | null;
  /** Dibuka di papannya sendiri: tautan ke papan itu tidak perlu. */
  onBoard: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  // Isinya bertahan selama panelnya bergerak keluar; perubahannya baru disimpan sesudah itu.
  const [shownId, setShownId] = useState(cardId);
  if (cardId !== null && cardId !== shownId) setShownId(cardId);
  const allCards = useAllCards();
  const card = allCards?.find((c) => c.id === shownId) ?? null;
  const data = useBoardData(card?.board_id);
  const repos = useBoardRepos();
  const options = useDayOptions();
  const types = useActivityTypes();
  const books = useBooks();
  const whiteboards = useSpaceWhiteboards(card?.space_id);
  const team = useTeamContext(card?.space_id);
  const mine = useMySpace(card?.space_id);
  const sessions = useMySessions();
  const running = useRunningSession();
  const requestStart = useTimerStore((s) => s.requestStart);
  const undoable = useUndoableAction();
  const undoableDelete = useUndoable();
  const labels = useMemo(() => [...new Set((data?.cards ?? []).flatMap((c) => c.labels))], [data]);

  const { pathname, search } = useLocation();
  const origin = useBackState();

  // Papan tugas sebelumnya masih terpakai sesaat setelah tugas lain dibuka.
  const shown =
    card && data?.board.id === card.board_id && options ? { card, options, ...data } : null;
  const backHere = () => {
    const rest = new URLSearchParams(search);
    rest.delete('card');
    return rest.size > 0 ? `${pathname}?${rest.toString()}` : pathname;
  };

  const save = async (row: Card, patch: UpdatePatch<'cards'>, columnId: string) => {
    if (!repos || !data) return;
    const target = data.columns.find((c) => c.id === columnId && c.id !== row.column_id);
    if (Object.keys(patch).length === 0 && !target) return;
    await undoable(t('undo.saved', { name: patch.title ?? row.title }), ['cards'], async () => {
      if (Object.keys(patch).length > 0) await repos.cards.update(row.id, patch);
      if (target) {
        const last = data.cards.filter((c) => c.column_id === target.id).length;
        await moveCard(repos, { ...row, ...patch }, target, last, data.cards, new Date());
      }
    });
  };

  return (
    <Sheet
      open={cardId !== null && shown !== null}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      {/* `pb-0`: bilah Simpan menempel di tepi bawah, bukan mengambang di atas jarak panel. */}
      <SheetContent
        side="right"
        className="w-full overflow-y-auto pb-0 sm:w-[30rem] sm:max-w-[30rem] sm:pb-0"
      >
        <SheetHeader closeLabel={t('common.close')}>{t('focus.card.details')}</SheetHeader>
        <SheetDescription className={onBoard ? 'sr-only' : '-mt-2'}>
          {onBoard || !shown ? (
            shown?.card.title
          ) : (
            <Link
              to={`/focus/boards/${shown.board.id}`}
              state={{ back: backHere(), origin }}
              className="underline underline-offset-4 hover:text-foreground"
            >
              {mine?.kind === 'team' ? mine.space.name : shown.board.title}
            </Link>
          )}
        </SheetDescription>
        {shown ? (
          <CardForm
            key={shown.card.id}
            card={shown.card}
            columns={shown.columns}
            knownLabels={labels}
            types={types ?? []}
            books={books ?? []}
            whiteboards={whiteboards ?? []}
            options={shown.options}
            sessions={(sessions ?? []).filter((s) => s.card_id === shown.card.id)}
            running={running?.card_id === shown.card.id}
            team={team}
            onSave={save}
            onClose={onClose}
            onStart={(activityTypeId) => {
              onClose();
              requestStart({
                cardId: shown.card.id,
                activityTypeId,
                spaceId: shown.card.space_id,
                immediate: activityTypeId !== null,
              });
            }}
            onDelete={async () => {
              if (!repos) return;
              await undoableDelete(shown.card.title, ['cards'], () =>
                repos.cards.softDelete(shown.card.id),
              );
              onClose();
            }}
          />
        ) : null}
        {shown && team ? (
          <div className="pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            <CardComments
              key={`c-${shown.card.id}`}
              cardId={shown.card.id}
              spaceId={team.spaceId}
            />
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
