import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { SHELF_CLASS } from '@/shared/shelf-class';
import { ShelfItem } from '@/shared/ShelfItem';
import type { NotebookItem } from '../lib/hooks';
import { NotebookCover } from './NotebookCover';

/** Deretan buku tanpa menu, dipakai di profil. */
export function NotebookGrid({
  items,
  back,
  className,
}: {
  items: readonly NotebookItem[];
  /** Halaman ini, supaya Kembali dari buku pulang ke sini. */
  back: string;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <ul aria-label={t('notebooks.mine')} className={cn(SHELF_CLASS, 'gap-x-4 gap-y-3', className)}>
      {items.map(({ row, pageCount }) => (
        <li key={row.id} className="min-w-0">
          <ShelfItem
            to={`/notebooks/${row.id}`}
            state={{ back }}
            face={<NotebookCover cover={row.cover} title={row.title} />}
            note={t('notebooks.pageCount', { count: pageCount })}
          />
        </li>
      ))}
    </ul>
  );
}
