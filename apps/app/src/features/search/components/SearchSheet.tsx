import { useLiveRows } from '@lazy-breaker/db';
import {
  Button,
  Card,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@lazy-breaker/ui';
import {
  BookOpen,
  CalendarDays,
  Kanban,
  NotebookPen,
  Shapes,
  SquareCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useDeferredValue, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { formatRupiah } from '@/features/finance';
import { describeWhen } from '@/features/schedule';
import { SearchField } from '@/shared/ListControls';
import { MIN_QUERY, searchAll, type SearchKind } from '../lib/search';
import { useSearchStore } from '../lib/search-store';

const KINDS: { kind: SearchKind; icon: LucideIcon }[] = [
  { kind: 'schedule', icon: CalendarDays },
  { kind: 'meeting', icon: Users },
  { kind: 'card', icon: SquareCheck },
  { kind: 'board', icon: Kanban },
  { kind: 'whiteboard', icon: Shapes },
  { kind: 'notebook', icon: NotebookPen },
  { kind: 'book', icon: BookOpen },
  { kind: 'finance', icon: Wallet },
];

/** Panah atas/bawah berpindah antara kolom cari dan hasilnya; Enter membuka hasil teratas. */
function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
  const stops = [...e.currentTarget.querySelectorAll<HTMLElement>('input, [data-hit]')];
  const at = stops.indexOf(e.target as HTMLElement);
  if (at === -1) return;
  if (e.key === 'Enter' && at === 0) stops[1]?.click();
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  stops[at + (e.key === 'ArrowDown' ? 1 : -1)]?.focus();
}

/** Cari di semua fitur, di atas halaman yang sedang dibuka (About #172). Di HP selayar penuh. */
export function SearchSheet() {
  const { t, i18n } = useTranslation();
  const { db } = useData();
  const text = useSearchStore((s) => s.query);
  const setQuery = useSearchStore((s) => s.setQuery);
  const query = useDeferredValue(text ?? '');
  const ready = query.trim().length >= MIN_QUERY;
  const hits = useLiveRows(
    () =>
      searchAll(db, query, {
        formatAmount: formatRupiah,
        describeEvent: (event) => describeWhen(event, i18n.language, t),
      }),
    [db, query, i18n.language, t],
  );
  const close = () => setQuery(null);

  return (
    <Sheet open={text !== null} onOpenChange={(open) => (open ? undefined : close())}>
      <SheetContent
        aria-describedby={undefined}
        onKeyDown={onKeyDown}
        className="max-sm:top-0 max-sm:max-h-none max-sm:rounded-none max-sm:border-0 sm:top-[12vh] sm:max-h-[76vh] sm:max-w-xl sm:translate-y-0"
      >
        <SheetTitle className="sr-only">{t('search.title')}</SheetTitle>
        <div
          data-slot="sheet-header"
          className="sticky top-0 z-10 -mx-5 -mb-4 flex items-center gap-1 bg-popover pt-[max(1rem,env(safe-area-inset-top))] pr-2 pb-2 pl-5 sm:-mx-6 sm:pr-3 sm:pl-6"
        >
          <SearchField autoFocus label={t('search.label')} value={text ?? ''} onChange={setQuery} />
          <SheetClose asChild>
            <Button variant="ghost" className="px-3">
              {t('search.cancel')}
            </Button>
          </SheetClose>
        </div>
        {!ready ? (
          <SheetDescription className="mt-0">{t('search.hint')}</SheetDescription>
        ) : hits?.length === 0 ? (
          <div role="status">
            <p className="font-medium">{t('search.emptyTitle', { query })}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t('search.emptyDescription')}</p>
          </div>
        ) : null}
        {ready && hits
          ? KINDS.map(({ kind, icon: Icon }) => {
              const items = hits.filter((hit) => hit.kind === kind);
              if (items.length === 0) return null;
              return (
                <section key={kind} aria-labelledby={`search-${kind}`}>
                  <h3 id={`search-${kind}`} className="mb-2 text-sm text-muted-foreground">
                    {t(`search.kinds.${kind}`)}
                  </h3>
                  <Card className="overflow-hidden">
                    <ul className="divide-y">
                      {items.map((hit) => (
                        <li key={hit.key}>
                          <Link
                            to={hit.href}
                            data-hit
                            onClick={close}
                            className="flex min-h-14 items-center gap-4 px-5 py-3 outline-none hover:bg-secondary focus-visible:bg-secondary"
                          >
                            <Icon
                              aria-hidden="true"
                              className="size-5 shrink-0"
                              strokeWidth={1.75}
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block leading-snug font-medium text-pretty">
                                {hit.title}
                              </span>
                              {hit.detail ? (
                                <span className="block text-sm text-muted-foreground">
                                  {hit.detail}
                                </span>
                              ) : null}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </section>
              );
            })
          : null}
      </SheetContent>
    </Sheet>
  );
}
