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
 * Isi satu tugas dalam jendela lebar dua kolom ala Trello (di HP selayar penuh, About #249), bisa
 * dibuka dari papan, tab Tugas, dan Hari Ini. Semua datanya dimuat di sini, jadi halamannya cukup tahu id tugasnya.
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
      <SheetContent className="pb-0 max-sm:top-0 max-sm:max-h-none max-sm:rounded-none max-sm:border-0 max-sm:pb-0 sm:max-w-2xl sm:pb-0 lg:max-w-5xl">
        <SheetHeader closeLabel={t('common.close')} quiet>
          {t('focus.card.details')}
        </SheetHeader>
        <SheetDescription className="sr-only">{shown?.card.title}</SheetDescription>
        {shown ? (
          <CardForm
            key={shown.card.id}
            card={shown.card}
            place={
              onBoard ? (
                shown.board.title
              ) : (
                <Link
                  to={`/focus/boards/${shown.board.id}`}
                  state={{ back: backHere(), origin }}
                  className="underline-offset-4 hover:text-foreground hover:underline"
                >
                  {mine?.kind === 'team' ? mine.space.name : shown.board.title}
                </Link>
              )
            }
            columns={shown.columns}
            knownLabels={labels}
            types={types ?? []}
            books={books ?? []}
            whiteboards={whiteboards ?? []}
            options={shown.options}
            sessions={(sessions ?? []).filter((s) => s.card_id === shown.card.id)}
            running={running?.card_id === shown.card.id}
            team={team}
            comments={team ? <CardComments cardId={shown.card.id} spaceId={team.spaceId} /> : null}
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
      </SheetContent>
    </Sheet>
  );
}
