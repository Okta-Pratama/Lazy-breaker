import { Button, Section } from '@lazy-breaker/ui';
import { Upload } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useCatalogLibrary, useHasAnnotations, useIsCatalogAdmin, useLibrary } from '../lib/hooks';
import { useReplayPendingProgress } from '../lib/pending-progress';
import { BooksView } from './BooksView';
import { CatalogSheet } from './CatalogSheet';

/** Bagian "Bacaan" di tab Buku: katalog dari admin beserta catatan yang dibuat saat membaca. */
export function ReadingPanel() {
  const { t } = useTranslation();
  const library = useLibrary();
  useReplayPendingProgress();
  const catalog = useCatalogLibrary();
  const isAdmin = useIsCatalogAdmin();
  const hasNotes = useHasAnnotations();
  const [managing, setManaging] = useState(false);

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
              variant="outline"
              className="max-sm:w-11 max-sm:px-0"
              aria-label={t('books.catalog.manage')}
              onClick={() => setManaging(true)}
            >
              <Upload aria-hidden="true" strokeWidth={1.75} />
              <span className="max-sm:hidden">{t('books.catalog.manage')}</span>
            </Button>
          ) : null}
        </div>
      }
    >
      <BooksView
        library={library}
        online={catalog.online}
        onManage={isAdmin ? () => setManaging(true) : undefined}
      />
      {isAdmin ? <CatalogSheet open={managing} onOpenChange={setManaging} /> : null}
    </Section>
  );
}
