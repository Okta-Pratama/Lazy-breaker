import { Button } from '@lazy-breaker/ui';
import { Plus, Settings2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { AddBookSheet } from '../components/AddBookSheet';
import { AnnotationList } from '../components/AnnotationList';
import { BooksView } from '../components/BooksView';
import { useIsCatalogAdmin, useLibrary } from '../lib/hooks';

type View = 'books' | 'note' | 'highlight' | 'bookmark';
const views: View[] = ['books', 'note', 'highlight', 'bookmark'];

export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const library = useLibrary();
  const isAdmin = useIsCatalogAdmin();
  const [params, setParams] = useSearchParams();
  const view = views.find((v) => v === params.get('view')) ?? 'books';
  const [adding, setAdding] = useState(false);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{t('books.title')}</h1>
        <div className="flex gap-2">
          {isAdmin ? (
            <Button asChild variant="ghost">
              <Link to="/books/catalog">
                <Settings2 aria-hidden="true" strokeWidth={1.75} />
                {t('books.manageCatalog')}
              </Link>
            </Button>
          ) : null}
          <Button onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('books.add.title')}
          </Button>
        </div>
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
          <BooksView library={library} onAdd={() => setAdding(true)} />
        ) : (
          <AnnotationList kind={view} />
        )}
      </div>

      <AddBookSheet
        open={adding}
        onOpenChange={setAdding}
        onAdded={(book) => {
          setAdding(false);
          void navigate(`/books/${book.id}`);
        }}
      />
    </div>
  );
}
