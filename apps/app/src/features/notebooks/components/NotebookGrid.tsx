import { cn } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import type { NotebookItem } from '../lib/hooks';
import { NotebookCover } from './NotebookCover';

export function NotebookGrid({
  items,
  back,
  menu,
  className,
}: {
  items: readonly NotebookItem[];
  /** Halaman ini, supaya Kembali dari buku pulang ke sini. */
  back: string;
  menu?: (item: NotebookItem) => ReactNode;
  className?: string;
}) {
  const { t } = useTranslation();
  const state: BackState = { back };
  return (
    <ul aria-label={t('notebooks.mine')} className={cn('grid gap-x-4 gap-y-5', className)}>
      {items.map((item) => (
        <li key={item.row.id} className="relative min-w-0">
          <Link
            to={`/notebooks/${item.row.id}`}
            state={state}
            className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <NotebookCover cover={item.row.cover} title={item.row.title} />
            <span className="mt-2 flex min-h-6 items-center pr-10 text-xs text-muted-foreground">
              {t('notebooks.pageCount', { count: item.pageCount })}
            </span>
          </Link>
          {menu ? <div className="absolute -right-1 -bottom-2.5">{menu(item)}</div> : null}
        </li>
      ))}
    </ul>
  );
}
