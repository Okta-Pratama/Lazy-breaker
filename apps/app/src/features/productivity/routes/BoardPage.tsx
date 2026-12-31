import { EmptyState, Skeleton } from '@lazy-breaker/ui';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useMySpace } from '@/features/spaces';
import { Page, PAGE_CLASS } from '@/shared/Page';
import { TentPicture } from '@/shared/pictures/TentPicture';
import { useBoardData } from '../lib/hooks';
import { useTaskViewStore } from '../lib/task-view-store';

const MY_TASKS = '/focus?view=boards';

/**
 * `/focus/boards/:id`: alamat papan di tautan, notifikasi, dan pencarian. Papannya sendiri tampil di
 * tab Tugas milik ruangnya, jadi dipilihkan di sana (About #244).
 */
export function Component() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const cardId = params.get('card');
  const data = useBoardData(id);
  const board = data?.board.id === id ? data?.board : undefined;
  const mine = useMySpace(board?.space_id);
  const setBoard = useTaskViewStore((s) => s.setBoard);
  const missing = data === null || (board !== undefined && mine === null);

  useEffect(() => {
    if (!board || !mine) return;
    setBoard(board.space_id, board.id);
    const query = new URLSearchParams(mine.kind === 'personal' ? { view: 'boards' } : {});
    if (cardId) query.set('card', cardId);
    void navigate(
      {
        pathname: mine.kind === 'team' ? `/spaces/${board.space_id}` : '/focus',
        search: query.toString(),
      },
      { replace: true },
    );
  }, [board, mine, cardId, setBoard, navigate]);

  if (missing) {
    return (
      <Page picture={<TentPicture />} title={t('focus.boardTitle')} backTo={MY_TASKS}>
        <EmptyState
          title={t('focus.board.notFoundTitle')}
          description={t('focus.board.notFoundDescription')}
          action={{ label: t('focus.board.back'), onClick: () => void navigate(MY_TASKS) }}
        />
      </Page>
    );
  }
  return (
    <div className={PAGE_CLASS} aria-busy="true">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  );
}
