import { shelfBooks, type LibraryItem, type LibrarySort, type Shelf } from '@lazy-breaker/core';
import { Button, ListRow, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Fold } from '@/shared/Fold';
import { SearchField } from '@/shared/ListControls';
import { SelectField } from '@/shared/SelectField';
import type { BackState } from '@/shared/use-back-to';
import type { LibraryData } from '../lib/hooks';
import { BookCover, ProgressBar } from './BookCover';

/** Cari dan rak baru berguna setelah bukunya lebih dari satu layar. */
const TOOLS_FROM = 7;
/** Berbagi halaman dengan buku sendiri dan papan tulis; sisanya dibuka dengan satu ketukan. */
const SHORT_LIST = 5;
const SHELVES: readonly Shelf[] = ['all', 'reading', 'finished'];
const BACK: BackState = { back: '/focus?view=books' };

/** Bacaan yang sedang dibaca di atas, lalu bacaan lainnya. */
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
  // Yang sedang dibaca sudah tampil di atas; ia baru ikut lagi saat memang dicari.
  const others = useMemo(
    () =>
      shelfBooks(library.items, { shelf, query, sort }).filter(
        (item) => filtering || item.id !== current?.id,
      ),
    [library, shelf, query, sort, filtering, current],
  );
  // Menyembunyikan satu buku saja tidak menghemat tempat: tombolnya sendiri sudah satu baris.
  const open = showAll || filtering || others.length <= SHORT_LIST + 1;

  return (
    <div>
      {current ? <Continue item={current} library={library} /> : null}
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
      {others.length === 0 && filtering ? (
        <p className="py-3 text-sm text-muted-foreground">
          {query.trim() || shelf === 'all' ? t('books.noResults') : t(`books.shelfEmpty.${shelf}`)}
        </p>
      ) : others.length === 0 ? null : (
        <ul className="divide-y">
          {(open ? others : others.slice(0, SHORT_LIST)).map((item) => (
            <ListRow
              key={item.id}
              align="center"
              lead={<Cover item={item} library={library} className="w-10" />}
              title={
                <Link to={`/books/${item.id}`} state={BACK} className={ROW_LINK_CLASS}>
                  {item.title}
                </Link>
              }
              note={item.author}
              trailing={
                item.finishedAt
                  ? t('books.card.finished')
                  : item.lastReadAt
                    ? t('books.card.percent', { percent: Math.round(item.percent) })
                    : undefined
              }
            />
          ))}
        </ul>
      )}
      {open ? null : (
        <Fold open={false} onToggle={() => setShowAll(true)}>
          {t('books.showMore', { count: others.length - SHORT_LIST })}
        </Fold>
      )}
    </div>
  );
}

function Cover({
  item,
  library,
  className,
}: {
  item: LibraryItem;
  library: LibraryData;
  className: string;
}) {
  return (
    <BookCover
      title={item.title}
      coverPath={library.books.get(item.id)?.cover_path ?? null}
      className={className}
    />
  );
}

function Continue({ item, library }: { item: LibraryItem; library: LibraryData }) {
  const { t } = useTranslation();
  const label = t('books.card.progress', { percent: Math.round(item.percent) });
  return (
    <section
      aria-label={t('books.continue.title')}
      className="flex flex-wrap gap-4 border-b pt-2 pb-6"
    >
      <Cover item={item} library={library} className="w-16 self-start" />
      <div className="flex min-w-0 flex-[1_1_10rem] flex-col items-start gap-2">
        <Link
          to={`/books/${item.id}`}
          state={BACK}
          className="rounded-md leading-snug font-medium text-pretty wrap-break-word outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          {item.title}
        </Link>
        <span className="w-full text-sm text-muted-foreground tabular-nums">
          {label}
          <span className="mt-2 block">
            <ProgressBar percent={item.percent} label={label} />
          </span>
        </span>
        <Button asChild className="mt-2">
          <Link to={`/books/${item.id}/read`} state={BACK}>
            {t('books.continue.open')}
          </Link>
        </Button>
      </div>
    </section>
  );
}
