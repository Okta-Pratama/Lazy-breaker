import { ListRow, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import type { NotebookItem } from '../lib/hooks';

/** Baris buku yang terakhir kutulis, untuk "Lanjutkan" di Hari Ini. */
export function RecentNotebook({ item }: { item: NotebookItem }) {
  const { t } = useTranslation();
  const state: BackState = { back: '/' };
  return (
    <ListRow
      title={
        <Link to={`/notebooks/${item.row.id}`} state={state} className={ROW_LINK_CLASS}>
          {item.row.title}
        </Link>
      }
      note={t('notebooks.pageCount', { count: item.pageCount })}
    />
  );
}
