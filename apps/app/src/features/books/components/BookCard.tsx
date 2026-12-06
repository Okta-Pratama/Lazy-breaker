import type { LibraryItem, RowOf } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { BookCover, ProgressBar } from './BookCover';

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
        className="group flex flex-col gap-2 rounded-lg p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <BookCover
          title={item.title}
          coverPath={book.cover_path}
          className="transition-transform duration-150 group-hover:-translate-y-0.5"
        />
        <div className="flex flex-col gap-1">
          <span className="line-clamp-2 text-sm leading-snug font-semibold">{item.title}</span>
          <span className="line-clamp-1 text-xs text-muted-foreground">
            {item.author ?? t('books.card.noAuthor')}
          </span>
          <ProgressBar percent={item.finishedAt ? 100 : item.percent} label={status} />
          <span className="text-xs text-muted-foreground">{status}</span>
        </div>
      </Link>
    </li>
  );
}
