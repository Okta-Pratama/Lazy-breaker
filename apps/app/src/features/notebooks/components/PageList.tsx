import { chapterGroups } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { PageRow } from '../lib/book-session';

/** Bab dan halamannya. */
export function PageList({
  pages,
  shown,
  onOpen,
  onAdd,
}: {
  pages: PageRow[];
  /** Halaman yang sedang tampil (dua di laptop). */
  shown: ReadonlySet<string>;
  onOpen: (id: string) => void;
  onAdd?: () => void;
}) {
  const { t } = useTranslation();
  const number = new Map(pages.map((p, i) => [p.id, i + 1]));
  return (
    <nav aria-label={t('notebooks.pages')} className="flex flex-col gap-4">
      {chapterGroups(pages).map((group) => (
        <div key={group.pages[0]?.id}>
          {group.chapter ? (
            <h3 className="mb-1 px-3 text-sm font-medium wrap-break-word">{group.chapter}</h3>
          ) : null}
          <ul className="flex flex-col gap-0.5">
            {group.pages.map((page) => (
              <li key={page.id}>
                <button
                  type="button"
                  aria-current={shown.has(page.id) ? 'page' : undefined}
                  onClick={() => onOpen(page.id)}
                  className={cn(
                    'flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring lg:min-h-9',
                    group.chapter && 'pl-5',
                    shown.has(page.id)
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:bg-secondary',
                  )}
                >
                  <span className="min-w-0 truncate">
                    {page.title ?? t('notebooks.pageLabel', { number: number.get(page.id) })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {onAdd ? (
        <Button
          variant="ghost"
          className="justify-start px-3 text-muted-foreground"
          onClick={onAdd}
        >
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('notebooks.newPage')}
        </Button>
      ) : null}
    </nav>
  );
}
