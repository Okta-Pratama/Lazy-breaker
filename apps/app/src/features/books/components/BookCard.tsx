import type { LibraryItem, RowOf } from '@lazy-breaker/core';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { BookCover, ProgressBar } from './BookCover';

/** Di HP sebaris: sampul kecil, judul, dan kemajuannya. Mulai 640px menjadi kartu bersampul besar. */
export function BookCard({ item, book }: { item: LibraryItem; book: RowOf<'books'> }) {
  const { t } = useTranslation();
  const percent = Math.round(item.percent);
  const status = item.finishedAt
    ? t('books.card.finished')
    : item.lastReadAt
      ? t('books.card.progress', { percent })
      : t('books.card.unread');
  return (
    <li>
      <Link
        to={`/books/${item.id}`}
        className="group flex items-center gap-3.5 px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:flex-col sm:items-stretch sm:gap-2 sm:rounded-lg sm:p-1 sm:focus-visible:ring-offset-0"
      >
        <BookCover
          title={item.title}
          coverPath={book.cover_path}
          className="shrink-0 transition-transform duration-150 max-sm:w-10 max-sm:shadow-none sm:group-hover:-translate-y-0.5"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="line-clamp-2 text-sm leading-snug font-medium">{item.title}</span>
          <span className="line-clamp-1 text-xs text-muted-foreground">
            {item.author ?? t('books.card.noAuthor')}
          </span>
          <div className="max-sm:hidden">
            <ProgressBar percent={item.finishedAt ? 100 : item.percent} label={status} />
          </div>
          <span className="text-xs text-muted-foreground">{status}</span>
        </div>
        <ChevronRight
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground sm:hidden"
          strokeWidth={1.75}
        />
      </Link>
    </li>
  );
}
