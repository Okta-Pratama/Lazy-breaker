import { Button, Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';

interface SearchHit {
  page: number;
  before: string;
  match: string;
  after: string;
}

type SearchState =
  | { status: 'idle' }
  | { status: 'searching'; done: number }
  | { status: 'done'; hits: SearchHit[] };

const MAX_HITS = 200;
const CONTEXT = 40;

/** Teks satu halaman, disatukan dan dirapikan spasinya agar kata yang terpotong span tetap ketemu. */
async function pageText(pdf: PDFDocumentProxy, pageNumber: number): Promise<string> {
  const page = await pdf.getPage(pageNumber);
  const content = await page.getTextContent();
  return content.items
    .map((item) => ('str' in item ? item.str : ''))
    .join(' ')
    .replace(/\s+/g, ' ');
}

/**
 * Cari di dalam buku: per halaman, berurutan, bisa dibatalkan dengan pencarian baru.
 * Teks halaman disimpan di memori selama reader terbuka supaya pencarian kedua cepat.
 */
export function SearchPanel({
  open,
  onOpenChange,
  pdf,
  onJump,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pdf: PDFDocumentProxy;
  onJump: (page: number) => void;
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  const runRef = useRef(0);
  const cache = useRef(new Map<number, string>());

  useEffect(
    () => () => {
      runRef.current += 1; // batalkan pencarian yang masih berjalan saat reader ditutup
    },
    [],
  );

  async function search(event: SyntheticEvent) {
    event.preventDefault();
    const needle = query.trim().toLocaleLowerCase('id');
    if (!needle) return;
    const run = ++runRef.current;
    const hits: SearchHit[] = [];
    setState({ status: 'searching', done: 0 });
    for (let n = 1; n <= pdf.numPages && hits.length < MAX_HITS; n += 1) {
      let text = cache.current.get(n);
      if (text === undefined) {
        try {
          text = await pageText(pdf, n);
        } catch {
          text = '';
        }
        cache.current.set(n, text);
      }
      if (runRef.current !== run) return;
      const index = text.toLocaleLowerCase('id').indexOf(needle);
      if (index >= 0) {
        hits.push({
          page: n,
          before: text.slice(Math.max(0, index - CONTEXT), index),
          match: text.slice(index, index + needle.length),
          after: text.slice(index + needle.length, index + needle.length + CONTEXT * 2),
        });
      }
      if (n % 10 === 0) setState({ status: 'searching', done: n });
    }
    setState({ status: 'done', hits });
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
            className="h-11 flex-1 rounded-md border bg-background px-3 text-sm"
          />
          <Button type="submit" disabled={!query.trim()}>
            {t('books.reader.search')}
          </Button>
        </form>

        <div aria-live="polite" className="text-sm text-muted-foreground">
          {state.status === 'searching'
            ? `${t('books.reader.searching')} ${String(state.done)}/${String(pdf.numPages)}`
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
              <li key={hit.page}>
                <button
                  type="button"
                  className="flex w-full flex-col gap-1 rounded-md p-2 text-left text-sm hover:bg-secondary"
                  onClick={() => {
                    onJump(hit.page);
                    onOpenChange(false);
                  }}
                >
                  <span className="text-xs font-medium text-muted-foreground">
                    {t('books.reader.pageLabel', { page: hit.page })}
                  </span>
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
