import { Button, Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { SearchEngine, SearchHit } from '../lib/reader-search';
import { formatPercent } from '../lib/number-format';

type SearchState =
  | { status: 'idle' }
  | { status: 'searching'; fraction: number }
  | { status: 'done'; hits: SearchHit[] };

/** Cari di dalam buku: berurutan, bisa dibatalkan dengan pencarian baru. */
export function SearchPanel({
  open,
  onOpenChange,
  engine,
  onJump,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  engine: SearchEngine;
  onJump: (target: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  const runRef = useRef(0);

  useEffect(
    () => () => {
      runRef.current += 1; // batalkan pencarian yang masih berjalan saat reader ditutup
    },
    [],
  );

  async function search(event: SyntheticEvent) {
    event.preventDefault();
    const needle = query.trim();
    if (!needle) return;
    const run = ++runRef.current;
    setState({ status: 'searching', fraction: 0 });
    const hits = await engine(
      needle,
      (fraction) => {
        if (runRef.current === run) setState({ status: 'searching', fraction });
      },
      () => runRef.current !== run,
    ).catch((): SearchHit[] => []);
    if (runRef.current === run) setState({ status: 'done', hits });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-[min(24rem,100vw)] overflow-y-auto pt-[max(1rem,env(safe-area-inset-top))]"
      >
        <SheetTitle>{t('books.reader.search')}</SheetTitle>
        <SheetDescription className="sr-only">{t('books.reader.search')}</SheetDescription>
        <form role="search" onSubmit={(e) => void search(e)} className="flex gap-2">
          <label htmlFor="reader-search" className="sr-only">
            {t('books.reader.searchPlaceholder')}
          </label>
          <input
            id="reader-search"
            type="search"
            value={query}
            placeholder={t('books.reader.searchPlaceholder')}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 flex-1 rounded-md border border-input bg-card px-3 text-sm"
          />
          <Button type="submit" disabled={!query.trim()}>
            {t('books.reader.search')}
          </Button>
        </form>

        <div aria-live="polite" className="text-sm text-muted-foreground">
          {state.status === 'searching'
            ? `${t('books.reader.searching')} ${formatPercent(state.fraction * 100, i18n.language)}`
            : null}
          {state.status === 'done'
            ? state.hits.length === 0
              ? t('books.reader.searchNone')
              : t('books.reader.searchResults', { count: state.hits.length })
            : null}
        </div>

        {state.status === 'done' && state.hits.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {state.hits.map((hit) => (
              <li key={hit.key}>
                <button
                  type="button"
                  className="flex w-full flex-col gap-1 rounded-md p-2 text-left text-sm hover:bg-secondary"
                  onClick={() => {
                    onJump(hit.target);
                    onOpenChange(false);
                  }}
                >
                  <span className="text-xs font-medium text-muted-foreground">{hit.label}</span>
                  <span className="line-clamp-3">
                    …{hit.before}
                    <mark className="rounded-sm bg-yellow-200 px-0.5 text-neutral-900">
                      {hit.match}
                    </mark>
                    {hit.after}…
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
