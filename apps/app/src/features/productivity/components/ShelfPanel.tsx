import { can } from '@lazy-breaker/core';
import {
  Button,
  cn,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Skeleton,
} from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { NewNotebook, NotebookTile, useNotebooks } from '@/features/notebooks';
import { booksHome, type MySpace } from '@/features/spaces';
import { NewWhiteboard, useWhiteboards, WhiteboardTile } from '@/features/workspace';
import { Fold } from '@/shared/Fold';
import { Plank } from '@/shared/Plank';
import { SHELF_CLASS } from '@/shared/shelf-class';
import { ListToolbar, SearchField, SortSelect } from '@/shared/ListControls';
import { SHELF_SORTS, searchShelf, shelfEntries, type ShelfSort } from '../lib/shelf';

/** Cari dan urutkan baru berguna setelah isinya lebih dari satu layar. */
const TOOLS_FROM = 7;
/** Sisanya dibuka dengan satu ketukan, supaya bacaan di bawahnya tidak jauh. */
const SHORT_LIST = 8;

/** Gambar kecil di menu Tambah: bentuknya sama dengan benda di rak. */
const BOOK_ICON = (
  <span
    aria-hidden="true"
    className="relative mx-1.5 h-[34px] w-[26px] shrink-0 overflow-hidden rounded-l-[2px] rounded-r-sm bg-[#6f7c86] before:absolute before:inset-y-0 before:left-0 before:w-[5px] before:bg-black/25 after:absolute after:top-1.5 after:right-1 after:left-[9px] after:h-[9px] after:rounded-[1px] after:bg-white"
  />
);
const BOARD_ICON = (
  <span
    aria-hidden="true"
    className="flex h-7 w-[38px] shrink-0 items-center justify-center rounded-sm border-[1.5px] border-muted-foreground text-muted-foreground"
  >
    <svg viewBox="0 0 24 14" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6">
      <path d="M2 11C6 1 9 13 13 6S20 4 22 3" />
    </svg>
  </span>
);

/** Rak satu ruang: buku dan papan tulis bersama, dibedakan oleh bentuknya (About #247). */
export function ShelfPanel({ mine }: { mine: MySpace }) {
  const { t, i18n } = useTranslation();
  const spaceId = mine.space.id;
  const back = booksHome(mine.kind === 'team' ? spaceId : null);
  const books = useNotebooks({ spaceId });
  const boards = useWhiteboards(spaceId);
  const [creating, setCreating] = useState<'book' | 'board' | null>(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<ShelfSort>('updated');
  const [showAll, setShowAll] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const entries = useMemo(
    () =>
      books && boards
        ? shelfEntries(
            // Hasil kueri ruang sebelumnya masih terpakai sesaat setelah berganti ruang: saring lagi.
            books.filter((b) => b.row.space_id === spaceId),
            boards.filter((b) => b.space_id === spaceId),
            sort,
            i18n.language,
          )
        : undefined,
    [books, boards, spaceId, sort, i18n.language],
  );
  if (!entries) return <Skeleton className="h-40 w-full" aria-busy="true" />;

  const canWrite = can(mine.role, 'edit_content', mine.kind);
  const tools = entries.length >= TOOLS_FROM;
  const found = tools ? searchShelf(entries, query, i18n.language) : entries;
  // Menyembunyikan satu saja tidak menghemat tempat: tombolnya sendiri sudah satu baris.
  const open = showAll || query.trim() !== '' || found.length <= SHORT_LIST + 1;
  const visible = open ? found : found.slice(0, SHORT_LIST);

  return (
    <section aria-labelledby="shelf-title" className="@container min-w-0">
      <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="shelf-title" className="text-base font-semibold tracking-tight">
          {t('focus.shelf.title')}
        </h2>
        {canWrite ? (
          <Menu>
            <MenuTrigger asChild>
              <Button variant="outline" className="max-sm:px-3">
                <Plus aria-hidden="true" strokeWidth={1.75} />
                {t('focus.shelf.add')}
              </Button>
            </MenuTrigger>
            <MenuContent className="w-80 max-w-[calc(100vw-1.5rem)]">
              <AddChoice
                icon={BOOK_ICON}
                name={t('focus.shelf.book')}
                about={t('focus.shelf.bookAbout')}
                onSelect={() => setCreating('book')}
              />
              <AddChoice
                icon={BOARD_ICON}
                name={t('focus.shelf.board')}
                about={t('focus.shelf.boardAbout')}
                onSelect={() => setCreating('board')}
              />
              <MenuSeparator />
              <MenuItem
                className="text-muted-foreground"
                onSelect={() => fileInput.current?.click()}
              >
                {t('workspace.importFile.label')}
              </MenuItem>
            </MenuContent>
          </Menu>
        ) : null}
      </div>
      {canWrite ? (
        <>
          <NewNotebook
            mine={mine}
            open={creating === 'book'}
            onClose={() => setCreating(null)}
            back={back}
          />
          <NewWhiteboard
            spaceId={spaceId}
            open={creating === 'board'}
            onClose={() => setCreating(null)}
            fileInput={fileInput}
          />
        </>
      ) : (
        <p role="note" className="mb-4 rounded-md bg-secondary px-3 py-2 text-sm">
          {t('spaces.readOnly')}
        </p>
      )}
      {tools ? (
        <ListToolbar className="mb-5 sm:max-w-md">
          <SearchField label={t('focus.shelf.search')} value={query} onChange={setQuery} />
          <SortSelect
            label={t('workspace.sortLabel')}
            value={sort}
            onChange={setSort}
            options={SHELF_SORTS.map((v) => ({ value: v, label: t(`workspace.sort.${v}`) }))}
          />
        </ListToolbar>
      ) : null}
      {entries.length === 0 ? (
        canWrite ? (
          <div className={cn(SHELF_CLASS, GRID, 'pb-1')}>
            <FirstItem
              name={t('focus.shelf.firstBook')}
              about={t('focus.shelf.firstBookAbout')}
              className="aspect-[1/1.28] pl-[12%] before:absolute before:inset-y-0 before:left-0 before:w-[12%] before:border-r before:border-dashed before:border-input"
              onClick={() => setCreating('book')}
            />
            <FirstItem
              name={t('focus.shelf.firstBoard')}
              about={t('focus.shelf.firstBoardAbout')}
              holder="col-span-2"
              className="aspect-[1.9/1] bg-[radial-gradient(var(--border)_1px,transparent_1.2px)] bg-size-[14px_14px]"
              onClick={() => setCreating('board')}
            />
          </div>
        ) : (
          <p className="py-3 text-sm text-muted-foreground">{t('focus.shelf.emptyReader')}</p>
        )
      ) : visible.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">{t('focus.shelf.noResults')}</p>
      ) : (
        <ul aria-label={t('focus.shelf.title')} className={cn(SHELF_CLASS, GRID)}>
          {visible.map((entry) =>
            entry.kind === 'book' ? (
              <li key={entry.id} className="min-w-0">
                <NotebookTile item={entry.item} mine={mine} canWrite={canWrite} back={back} />
              </li>
            ) : (
              <li key={entry.id} className="col-span-2 min-w-0">
                <WhiteboardTile row={entry.row} canWrite={canWrite} />
              </li>
            ),
          )}
          <Pot used={visible.reduce((sum, e) => sum + (e.kind === 'book' ? 1 : 2), 0)} />
        </ul>
      )}
      {open ? null : (
        <div className="mt-4">
          <Fold open={false} onToggle={() => setShowAll(true)}>
            {t('focus.shelf.showMore', { count: found.length - SHORT_LIST })}
          </Fold>
        </div>
      )}
    </section>
  );
}

/** Kolomnya mengikuti lebar rak, bukan layar: di Produktif rak berbagi baris dengan Bacaan. */
const GRID =
  'grid-flow-dense grid-cols-3 gap-x-3.5 gap-y-3 @md:grid-cols-4 @2xl:grid-cols-6 @2xl:gap-x-5 @5xl:grid-cols-8';
/** Potnya hanya tampil bila baris terakhir masih punya tempat; kalau tidak, ia membuat rak baru. */
const POT = [
  { columns: 3, show: 'flex', hide: 'hidden' },
  { columns: 4, show: '@md:flex', hide: '@md:hidden' },
  { columns: 6, show: '@2xl:flex', hide: '@2xl:hidden' },
  { columns: 8, show: '@5xl:flex', hide: '@5xl:hidden' },
];

/** Pot kecil pengisi rak yang belum penuh. */
function Pot({ used }: { used: number }) {
  return (
    <li
      aria-hidden="true"
      className={cn(
        'flex-col items-end justify-end pb-14',
        POT.map(({ columns, show, hide }) => (used % columns === 0 ? hide : show)),
      )}
    >
      <svg viewBox="0 0 46 74" className="w-10">
        <path
          d="M23 48V20M23 38C10 38 6 28 7 20 18 20 23 28 23 38ZM23 30C34 30 40 22 39 12 28 12 23 20 23 30Z"
          className="fill-plant-leaf stroke-plant-stem"
          strokeWidth="3"
        />
        <path d="M8 46H38L34 74H12Z" className="fill-peak-tent" />
        <path d="M6 44H40V52H6Z" className="fill-peak-tent-dark" />
      </svg>
    </li>
  );
}

function AddChoice({
  icon,
  name,
  about,
  onSelect,
}: {
  icon: ReactNode;
  name: string;
  about: string;
  onSelect: () => void;
}) {
  return (
    <MenuItem className="gap-3.5 py-2.5" onSelect={onSelect}>
      {icon}
      <span className="min-w-0">
        <span className="block font-medium">{name}</span>
        <span className="block text-xs text-muted-foreground">{about}</span>
      </span>
    </MenuItem>
  );
}

/** Bayangan benda pertama: bentuknya sudah terlihat, dan mengetuknya langsung membuatnya. */
function FirstItem({
  name,
  about,
  className,
  holder,
  onClick,
}: {
  name: string;
  about: string;
  className: string;
  holder?: string;
  onClick: () => void;
}) {
  return (
    <div className={cn('flex min-w-0 flex-col justify-end', holder)}>
      <button
        type="button"
        onClick={onClick}
        className={`relative flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-t-md border border-b-0 border-dashed border-input text-center text-sm transition-colors duration-200 outline-none hover:border-muted-foreground focus-visible:ring-2 focus-visible:ring-ring ${className}`}
      >
        <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
        <span className="px-2 font-medium">{name}</span>
        <span className="px-2 text-xs text-muted-foreground max-sm:hidden">{about}</span>
      </button>
      <Plank />
    </div>
  );
}
