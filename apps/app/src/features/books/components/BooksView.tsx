import { shelfBooks, type LibraryItem, type LibrarySort, type Shelf } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Fold } from '@/shared/Fold';
import { SearchField } from '@/shared/ListControls';
import { SHELF_CLASS } from '@/shared/shelf-class';
import { ShelfItem } from '@/shared/ShelfItem';
import { SelectField } from '@/shared/SelectField';
import type { BackState } from '@/shared/use-back-to';
import type { LibraryData } from '../lib/hooks';
import { BookCover } from './BookCover';

/** Cari dan rak baru berguna setelah bukunya lebih dari satu layar. */
const TOOLS_FROM = 7;
/** Berbagi halaman dengan buku sendiri dan papan tulis; sisanya dibuka dengan satu ketukan. */
const SHORT_LIST = 6;
const SHELVES: readonly Shelf[] = ['all', 'reading', 'finished'];
const BACK: BackState = { back: '/focus?view=books' };

/** Rak bacaan, dengan yang sedang dibaca paling depan dan tombol untuk melanjutkannya. */
export function BooksView({ library, sort }: { library: LibraryData; sort: LibrarySort }) {
  const { t } = useTranslation();
  const [shelf, setShelf] = useState<Shelf>('all');
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const current = useMemo(
    () => shelfBooks(library.items, { shelf: 'reading', query: '', sort: 'recent' })[0],
    [library],
  );
  const filtering = shelf !== 'all' || query.trim() !== '';
  const found = useMemo(() => {
    const books = shelfBooks(library.items, { shelf, query, sort });
    return filtering || !current
      ? books
      : [current, ...books.filter((item) => item.id !== current.id)];
  }, [library, shelf, query, sort, filtering, current]);
  // Menyembunyikan satu buku saja tidak menghemat tempat: tombolnya sendiri sudah satu baris.
  const open = showAll || filtering || found.length <= SHORT_LIST + 1;

  return (
    <div>
      {library.items.length < TOOLS_FROM ? null : (
        <div className="flex gap-2 py-2">
          <SearchField
            label={t('books.search.label')}
            placeholder={t('books.search.placeholder')}
            value={query}
            onChange={setQuery}
          />
          <SelectField
            hideLabel
            label={t('books.shelves.label')}
            value={shelf}
            onChange={(value) => setShelf(SHELVES.find((s) => s === value) ?? 'all')}
            className="shrink-0"
          >
            {SHELVES.map((s) => (
              <option key={s} value={s}>
                {t(`books.shelves.${s}`)}
              </option>
            ))}
          </SelectField>
        </div>
      )}
      {found.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">
          {query.trim() || shelf === 'all' ? t('books.noResults') : t(`books.shelfEmpty.${shelf}`)}
        </p>
      ) : (
        <ul className={cn(SHELF_CLASS, 'grid-cols-3 gap-x-3.5 gap-y-3 sm:max-lg:grid-cols-6')}>
          {(open ? found : found.slice(0, SHORT_LIST)).map((item) => (
            <li key={item.id} className="min-w-0">
              <ShelfItem
                to={`/books/${item.id}`}
                state={BACK}
                face={
                  <>
                    <BookCover
                      title={item.title}
                      coverPath={library.books.get(item.id)?.cover_path ?? null}
                      titled
                      className="w-full rounded-t-md rounded-b-none rounded-tl-[3px] border-0"
                    />
                    <span className="sr-only">{item.title}</span>
                  </>
                }
                note={
                  <span className="min-w-0 truncate">
                    {item.finishedAt
                      ? t('books.card.finished')
                      : item.lastReadAt
                        ? t('books.card.progress', { percent: Math.round(item.percent) })
                        : t('books.card.unread')}
                  </span>
                }
              />
            </li>
          ))}
        </ul>
      )}
      {current && !filtering ? <Continue item={current} /> : null}
      {open ? null : (
        <Fold open={false} onToggle={() => setShowAll(true)}>
          {t('books.showMore', { count: found.length - SHORT_LIST })}
        </Fold>
      )}
    </div>
  );
}

/** Satu ketukan kembali ke halaman terakhir, tanpa lewat halaman bukunya. */
function Continue({ item }: { item: LibraryItem }) {
  const { t } = useTranslation();
  return (
    <section
      aria-label={t('books.continue.title')}
      className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
    >
      <p className="min-w-0 flex-[1_1_8rem] text-sm font-medium text-pretty wrap-break-word">
        {item.title}
      </p>
      <Button asChild variant="outline">
        <Link to={`/books/${item.id}/read`} state={BACK}>
          {t('books.continue.open')}
        </Link>
      </Button>
    </section>
  );
}
