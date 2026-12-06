import { type BookCatalogRow } from '@lazy-breaker/core';
import { Button, ConfirmDialog, EmptyState } from '@lazy-breaker/ui';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Library, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useOnline } from '@/shared/use-online';
import { CatalogForm } from '../components/CatalogForm';
import { emptyDraft, type Draft } from '../lib/catalog-draft';
import { useCatalog, useIsCatalogAdmin } from '../lib/hooks';

/** Admin katalog bersama: pengganti email admin yang di-hardcode di Insbook (audit §8.6 #3). */
export function Component() {
  const { t } = useTranslation();
  const online = useOnline();
  const isAdmin = useIsCatalogAdmin();
  const catalog = useCatalog(online && isAdmin);
  const { books } = useData();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft } | null>(null);
  const [deleting, setDeleting] = useState<BookCatalogRow | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['book-catalog'] });

  const header = (
    <>
      <Button asChild variant="ghost" className="-ml-3 mb-2">
        <Link to="/books">
          <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
          {t('books.detail.backToLibrary')}
        </Link>
      </Button>
      <h1 className="text-2xl font-bold tracking-tight">{t('books.catalog.title')}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t('books.catalog.description')}</p>
    </>
  );

  if (!online) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6">
        {header}
        <EmptyState icon={Library} title={t('books.catalog.offline')} />
      </div>
    );
  }
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6">
        {header}
        <EmptyState icon={ShieldAlert} title={t('books.catalog.forbidden')} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      {header}
      <div className="mt-4">
        {editing ? (
          <CatalogForm
            initial={editing.draft}
            onCancel={() => setEditing(null)}
            onSave={async (input) => {
              if (editing.id) await books.catalog.update(editing.id, input);
              else await books.catalog.create(input);
              setEditing(null);
              await refresh();
            }}
          />
        ) : (
          <Button onClick={() => setEditing({ id: null, draft: emptyDraft })}>
            {t('books.catalog.add')}
          </Button>
        )}
      </div>

      <ul className="mt-6 flex flex-col divide-y">
        {catalog.data?.length === 0 ? (
          <li className="py-4 text-sm text-muted-foreground">{t('books.catalog.empty')}</li>
        ) : null}
        {catalog.data?.map((row) => (
          <li key={row.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="truncate font-semibold">{row.title}</p>
              <p className="truncate text-xs text-muted-foreground">
                {row.author ?? t('books.card.noAuthor')} · {row.format.toUpperCase()} ·{' '}
                {row.external_url}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setEditing({
                    id: row.id,
                    draft: {
                      title: row.title,
                      author: row.author ?? '',
                      external_url: row.external_url,
                      format: row.format,
                    },
                  })
                }
              >
                {t('books.catalog.edit')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                onClick={() => setDeleting(row)}
              >
                {t('books.catalog.delete')}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={t('books.catalog.deleteTitle', { title: deleting?.title ?? '' })}
        description={t('books.catalog.deleteDescription')}
        confirmLabel={t('books.catalog.deleteYes')}
        cancelLabel={t('books.catalog.cancel')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          void books.catalog.remove(deleting.id).then(refresh);
          setDeleting(null);
        }}
      />
    </div>
  );
}
