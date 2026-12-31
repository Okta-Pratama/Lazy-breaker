import type { LibrarySort } from '@lazy-breaker/core';
import {
  Button,
  Menu,
  MenuContent,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
  Section,
  Skeleton,
} from '@lazy-breaker/ui';
import { Ellipsis } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useIsAppAdmin } from '@/app/data/use-app-admin';
import { useCatalogLibrary, useHasAnnotations, useLibrary } from '../lib/hooks';
import { useReplayPendingProgress } from '../lib/pending-progress';
import { BooksView } from './BooksView';
import { CatalogSheet } from './CatalogSheet';

const SORTS: readonly LibrarySort[] = ['recent', 'title', 'progress'];

/** Bagian "Bacaan" di tab Buku: katalog dari admin beserta catatan yang dibuat saat membaca. */
export function ReadingPanel() {
  const { t } = useTranslation();
  const library = useLibrary();
  useReplayPendingProgress();
  const catalog = useCatalogLibrary();
  const isAdmin = useIsAppAdmin();
  const hasNotes = useHasAnnotations();
  const [managing, setManaging] = useState(false);
  const [sort, setSort] = useState<LibrarySort>('recent');
  const count = library?.items.length ?? 0;

  return (
    <Section
      id="reading-title"
      title={t('books.reading')}
      headerClassName="min-h-11"
      action={
        <div className="flex items-center gap-4">
          {hasNotes ? (
            <Button asChild variant="link" size="link">
              <Link to="/books/notes">{t('books.notes.open')}</Link>
            </Button>
          ) : null}
          {/* Pembaca tidak menambah bacaan sendiri: katalog langsung tampil di sini (About #66). */}
          {isAdmin ? (
            <Button
              variant="link"
              size="link"
              aria-label={t('books.catalog.manage')}
              onClick={() => setManaging(true)}
            >
              {t('books.catalog.open')}
            </Button>
          ) : null}
          {count > 2 ? (
            <Menu>
              <MenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="-mr-3 -ml-2"
                  aria-label={t('books.sort.label')}
                >
                  <Ellipsis aria-hidden="true" strokeWidth={1.75} />
                </Button>
              </MenuTrigger>
              <MenuContent>
                <MenuLabel>{t('books.sort.label')}</MenuLabel>
                <MenuRadioGroup
                  value={sort}
                  onValueChange={(value) => setSort(SORTS.find((s) => s === value) ?? 'recent')}
                >
                  {SORTS.map((value) => (
                    <MenuRadioItem key={value} value={value}>
                      {t(`books.sort.${value}`)}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
          ) : null}
        </div>
      }
    >
      {library === undefined ? (
        <Skeleton aria-busy="true" aria-label={t('books.loadingLabel')} className="h-40 w-full" />
      ) : count === 0 ? (
        <div className="py-3 text-sm text-muted-foreground">
          <p>
            {t(
              isAdmin ? 'books.emptyAdmin' : catalog.online ? 'books.empty' : 'books.emptyOffline',
            )}
          </p>
          {isAdmin ? (
            <Button className="mt-4" onClick={() => setManaging(true)}>
              {t('books.action')}
            </Button>
          ) : null}
        </div>
      ) : (
        <BooksView library={library} sort={sort} />
      )}
      {isAdmin ? <CatalogSheet open={managing} onOpenChange={setManaging} /> : null}
    </Section>
  );
}
