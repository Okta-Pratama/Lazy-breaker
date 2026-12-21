import { Button } from '@lazy-breaker/ui';
import { Upload } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { AnnotationList } from '../components/AnnotationList';
import { BooksView } from '../components/BooksView';
import { CatalogSheet } from '../components/CatalogSheet';
import { useCatalogLibrary, useIsCatalogAdmin, useLibrary } from '../lib/hooks';
import { useReplayPendingProgress } from '../lib/pending-progress';

type View = 'books' | 'note' | 'highlight' | 'bookmark';
const views: View[] = ['books', 'note', 'highlight', 'bookmark'];

export function Component() {
  const { t } = useTranslation();
  const library = useLibrary();
  useReplayPendingProgress();
  const catalog = useCatalogLibrary();
  const isAdmin = useIsCatalogAdmin();
  const [params, setParams] = useSearchParams();
  const view = views.find((v) => v === params.get('view')) ?? 'books';
  const [managing, setManaging] = useState(false);

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={t('books.title')}
        description={t('books.subtitle')}
        actions={
          // Pembaca tidak menambah buku sendiri: katalog langsung tampil di sini (About #66).
          isAdmin ? (
            <Button onClick={() => setManaging(true)}>
              <Upload aria-hidden="true" strokeWidth={1.75} />
              {t('books.catalog.manage')}
            </Button>
          ) : null
        }
      />

      <div className="mt-5">
        <ChoiceGroup<View>
          name="books-view"
          legend={t('books.views.label')}
          variant="tabs"
          value={view}
          onChange={(next) => setParams(next === 'books' ? {} : { view: next }, { replace: true })}
          options={views.map((v) => ({ value: v, labelKey: `books.views.${v}` }))}
        />
      </div>

      <div className="mt-5">
        {view === 'books' ? (
          <BooksView
            library={library}
            online={catalog.online}
            onManage={isAdmin ? () => setManaging(true) : undefined}
          />
        ) : (
          <AnnotationList kind={view} />
        )}
      </div>

      {isAdmin ? <CatalogSheet open={managing} onOpenChange={setManaging} /> : null}
    </div>
  );
}
