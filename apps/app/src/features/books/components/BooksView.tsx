import { shelfBooks, type LibrarySort, type Shelf } from '@lazy-breaker/core';
import { Button, EmptyState, Skeleton, TextField } from '@lazy-breaker/ui';
import { BookOpen, Library } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { BookCard } from './BookCard';
import { BookCover, ProgressBar } from './BookCover';
import type { LibraryData } from '../lib/hooks';

/** Tab "Buku" di Pustaka: lanjutkan membaca, rak, cari, urutkan, dan grid buku. */
export function BooksView({
  library,
  online,
  onManage,
}: {
  library: LibraryData | undefined;
  online: boolean;
  /** Hanya untuk admin: membuka Kelola katalog. */
  onManage?: () => void;
}) {
  const { t } = useTranslation();
  const [shelf, setShelf] = useState<Shelf>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<LibrarySort>('recent');

  const visible = useMemo(
    () => (library ? shelfBooks(library.items, { shelf, query, sort }) : []),
    [library, shelf, query, sort],
  );
  const current = useMemo(
    () =>
      library
        ? shelfBooks(library.items, { shelf: 'reading', query: '', sort: 'recent' })[0]
        : undefined,
    [library],
  );

  if (library === undefined) {
    return (
      <div
        aria-busy="true"
        aria-label={t('books.loadingLabel')}
        className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5"
      >
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="aspect-[2/3] w-full" />
        ))}
      </div>
    );
  }

  if (library.items.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title={t('books.emptyTitle')}
        description={t(
          onManage ? 'books.emptyAdmin' : online ? 'books.emptyDescription' : 'books.emptyOffline',
        )}
        action={onManage ? { label: t('books.action'), onClick: onManage } : undefined}
      />
    );
  }

  const currentBook = current ? library.books.get(current.id) : undefined;

  return (
    <div className="flex flex-col gap-6">
      {current && currentBook ? (
        <section
          aria-labelledby="continue-reading"
          className="flex items-center gap-4 rounded-xl border bg-card p-4"
        >
          <BookCover
            title={current.title}
            coverPath={currentBook.cover_path}
            className="w-16 shrink-0"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h2
              id="continue-reading"
              className="text-xs font-semibold text-muted-foreground uppercase"
            >
              {t('books.continue.title')}
            </h2>
            <p className="truncate font-semibold">{current.title}</p>
            <ProgressBar
              percent={current.percent}
              label={t('books.continue.percent', { percent: Math.round(current.percent) })}
            />
            <p className="text-xs text-muted-foreground">
              {t('books.continue.percent', { percent: Math.round(current.percent) })}
            </p>
          </div>
          <Button asChild>
            <Link to={`/books/${current.id}/read`}>{t('books.continue.open')}</Link>
          </Button>
        </section>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <ChoiceGroup<Shelf>
          name="books-shelf"
          legend={t('books.shelves.label')}
          value={shelf}
          onChange={setShelf}
          options={[
            { value: 'reading', labelKey: 'books.shelves.reading' },
            { value: 'finished', labelKey: 'books.shelves.finished' },
            { value: 'all', labelKey: 'books.shelves.all' },
          ]}
        />
        <div className="flex flex-wrap items-end gap-3">
          <TextField
            label={t('books.search.label')}
            placeholder={t('books.search.placeholder')}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full sm:w-56"
          />
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t('books.sort.label')}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as LibrarySort)}
              className="h-11 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="recent">{t('books.sort.recent')}</option>
              <option value="title">{t('books.sort.title')}</option>
              <option value="progress">{t('books.sort.progress')}</option>
            </select>
          </label>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Library}
          title={query.trim() ? t('books.noResults') : t(`books.shelfEmpty.${shelf}`)}
        />
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
          {visible.map((item) => {
            const book = library.books.get(item.id);
            return book ? <BookCard key={item.id} item={item} book={book} /> : null;
          })}
        </ul>
      )}
    </div>
  );
}
