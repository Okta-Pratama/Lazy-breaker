import { type RowOf } from '@lazy-breaker/core';
import { EmptyState, Skeleton } from '@lazy-breaker/ui';
import { Bookmark, Highlighter, NotebookPen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { readerHref, useLocationLabel } from '../lib/annotation-labels';
import { useAllAnnotations } from '../lib/hooks';

type Kind = RowOf<'book_annotations'>['kind'];

const icons = { note: NotebookPen, highlight: Highlighter, bookmark: Bookmark } as const;

/** Semua catatan, sorotan, atau penanda dari semua buku, dikelompokkan per buku. */
export function AnnotationList({ kind }: { kind: Kind }) {
  const { t } = useTranslation();
  const groups = useAllAnnotations(kind);
  const label = useLocationLabel();

  if (groups === undefined) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }
  if (groups.length === 0) {
    return (
      <EmptyState
        icon={icons[kind]}
        title={t(`books.annotations.empty.${kind}`)}
        description={t(`books.annotations.emptyHint.${kind}`)}
      />
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {groups.map(({ book, items }) => (
        <section key={book.id} aria-labelledby={`ann-${book.id}`}>
          <h2 id={`ann-${book.id}`} className="mb-2 text-base font-semibold">
            {book.title}
          </h2>
          <ul className="divide-y">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  to={readerHref(book.id, item.location)}
                  className="-mx-3 flex gap-3 rounded-md px-3 py-3 text-sm transition-colors duration-150 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {item.color ? (
                    <span
                      aria-hidden="true"
                      className="mt-1 size-3 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                  ) : null}
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="text-xs font-medium text-muted-foreground">
                      {label(item.location)}
                    </span>
                    {item.excerpt ? (
                      <span className="line-clamp-3 italic">“{item.excerpt}”</span>
                    ) : null}
                    {item.note ? (
                      <span className="line-clamp-4 whitespace-pre-wrap">{item.note}</span>
                    ) : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
