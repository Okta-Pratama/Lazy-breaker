import { useLiveRows } from '@lazy-breaker/db';
import { EmptyState, TextField } from '@lazy-breaker/ui';
import {
  BookOpen,
  CalendarDays,
  Kanban,
  SearchX,
  Shapes,
  SquareCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useDeferredValue } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { formatRupiah } from '@/features/finance';
import { Page } from '@/shared/Page';
import { MIN_QUERY, searchAll, type SearchKind } from '../lib/search';

const KINDS: { kind: SearchKind; icon: LucideIcon }[] = [
  { kind: 'schedule', icon: CalendarDays },
  { kind: 'card', icon: SquareCheck },
  { kind: 'board', icon: Kanban },
  { kind: 'whiteboard', icon: Shapes },
  { kind: 'book', icon: BookOpen },
  { kind: 'finance', icon: Wallet },
];

/** Cari di semua fitur sekaligus. Kata kunci ada di URL supaya tombol kembali membukanya lagi. */
export function Component() {
  const { t } = useTranslation();
  const { db } = useData();
  const [params, setParams] = useSearchParams();
  const text = params.get('q') ?? '';
  const query = useDeferredValue(text);
  const ready = query.trim().length >= MIN_QUERY;
  const hits = useLiveRows(() => searchAll(db, query, { formatAmount: formatRupiah }), [db, query]);

  return (
    <Page title={t('search.title')}>
      <div className="max-w-3xl">
        <TextField
          label={t('search.label')}
          hint={ready ? undefined : t('search.hint')}
          type="search"
          autoFocus
          value={text}
          onChange={(e) =>
            setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })
          }
        />
        {ready && hits?.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={t('search.emptyTitle', { query })}
            description={t('search.emptyDescription')}
          />
        ) : null}
        <div className="mt-6 flex flex-col gap-6">
          {ready && hits
            ? KINDS.map(({ kind, icon: Icon }) => {
                const items = hits.filter((hit) => hit.kind === kind);
                if (items.length === 0) return null;
                return (
                  <section key={kind} aria-labelledby={`search-${kind}`}>
                    <h2
                      id={`search-${kind}`}
                      className="mb-2 px-1 text-[13px] font-semibold text-muted-foreground"
                    >
                      {t(`search.kinds.${kind}`)}
                    </h2>
                    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
                      {items.map((hit) => (
                        <li key={hit.key}>
                          <Link
                            to={hit.href}
                            className="flex min-h-14 items-center gap-3 px-4 py-2.5 text-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                          >
                            <Icon
                              aria-hidden="true"
                              className="size-4.5 shrink-0 text-muted-foreground"
                              strokeWidth={1.75}
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-medium">{hit.title}</span>
                              {hit.detail ? (
                                <span className="block truncate text-[13px] text-muted-foreground">
                                  {hit.detail}
                                </span>
                              ) : null}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })
            : null}
        </div>
      </div>
    </Page>
  );
}
