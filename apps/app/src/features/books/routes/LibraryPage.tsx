import { Button } from '@lazy-breaker/ui';
import { Upload } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { AnnotationList } from '../components/AnnotationList';
import { BooksView } from '../components/BooksView';
import { CatalogSheet } from '../components/CatalogSheet';
import { useCatalogLibrary, useIsCatalogAdmin, useLibrary } from '../lib/hooks';

type View = 'books' | 'note' | 'highlight' | 'bookmark';
const views: View[] = ['books', 'note', 'highlight', 'bookmark'];

export function Component() {
  const { t } = useTranslation();
  const library = useLibrary();
  const catalog = useCatalogLibrary();
  const isAdmin = useIsCatalogAdmin();
  const [params, setParams] = useSearchParams();
  const view = views.find((v) => v === params.get('view')) ?? 'books';
  const [managing, setManaging] = useState(false);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{t('books.title')}</h1>
        {/* Pembaca tidak menambah buku sendiri: katalog langsung tampil di sini (About #66). */}
        {isAdmin ? (
          <Button onClick={() => setManaging(true)}>
            <Upload aria-hidden="true" strokeWidth={1.75} />
            {t('books.catalog.manage')}
          </Button>
        ) : null}
      </div>

      <div className="mt-4">
        <ChoiceGroup<View>
          name="books-view"
          legend={t('books.views.label')}
          value={view}
          onChange={(next) => setParams(next === 'books' ? {} : { view: next }, { replace: true })}
          options={views.map((v) => ({ value: v, labelKey: `books.views.${v}` }))}
        />
      </div>

      <div className="mt-6">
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
