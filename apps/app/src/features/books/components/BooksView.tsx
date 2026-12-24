import { shelfBooks, type LibrarySort, type Shelf } from '@lazy-breaker/core';
import { Button, EmptyState, Skeleton } from '@lazy-breaker/ui';
import { BookOpen, Library } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { ListToolbar, SearchField, SortSelect } from '@/shared/ListControls';
import { BookCard } from './BookCard';
import { BookCover, ProgressBar } from './BookCover';
import type { LibraryData } from '../lib/hooks';
import { useStringList } from '@/shared/use-string-list';

/** Rak, cari, dan urutkan baru berguna setelah bukunya lebih dari satu layar. */
const TOOLS_FROM = 7;

/** Isi bagian Bacaan: lanjutkan membaca, lalu semua bukunya. */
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
  const emptyHighlights = useStringList('books.emptyHighlights');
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
        className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6"
      >
        {Array.from({ length: 4 }, (_, i) => (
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
        highlights={emptyHighlights}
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
            <h3 id="continue-reading" className="text-sm text-muted-foreground">
              {t('books.continue.title')}
            </h3>
            <p className="truncate font-medium">{current.title}</p>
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

      {library.items.length < TOOLS_FROM ? null : (
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <ChoiceGroup<Shelf>
            name="books-shelf"
            legend={t('books.shelves.label')}
            variant="tabs"
            value={shelf}
            onChange={setShelf}
            options={[
              { value: 'reading', labelKey: 'books.shelves.reading' },
              { value: 'finished', labelKey: 'books.shelves.finished' },
              { value: 'all', labelKey: 'books.shelves.all' },
            ]}
          />
          <ListToolbar className="md:w-[26rem]">
            <SearchField
              label={t('books.search.label')}
              placeholder={t('books.search.placeholder')}
              value={query}
              onChange={setQuery}
            />
            <SortSelect<LibrarySort>
              label={t('books.sort.label')}
              value={sort}
              onChange={setSort}
              options={(['recent', 'title', 'progress'] as const).map((v) => ({
                value: v,
                label: t(`books.sort.${v}`),
              }))}
            />
          </ListToolbar>
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState
          icon={Library}
          title={query.trim() ? t('books.noResults') : t(`books.shelfEmpty.${shelf}`)}
        />
      ) : (
        <ul className="divide-y overflow-hidden rounded-lg border bg-card sm:grid sm:grid-cols-4 sm:gap-4 sm:divide-y-0 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent lg:grid-cols-6">
          {visible.map((item) => {
            const book = library.books.get(item.id);
            return book ? <BookCard key={item.id} item={item} book={book} /> : null;
          })}
        </ul>
      )}
    </div>
  );
}
