import { Button, EmptyState, Skeleton } from '@lazy-breaker/ui';
import { NotebookPen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { useMySpace } from '@/features/spaces';
import { BookEditor } from '../components/BookEditor';
import { useNotebook, usePages } from '../lib/hooks';
import { usePagesRestored } from '../lib/page-rescue';
import { useDeviceKey } from '../lib/use-device-key';

export function Component() {
  const { t } = useTranslation();
  const { id = '' } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const book = useNotebook(id);
  const rows = usePages(id);
  // Hasil kueri buku sebelumnya masih terpakai sesaat setelah pindah ke salinannya.
  const pages = rows?.filter((p) => p.notebook_id === id);
  const space = useMySpace(book?.space_id);
  const repo = useRepository('notebook_pages');
  const device = useDeviceKey();
  const restored = usePagesRestored();

  if (book === null || (book && space === null)) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-4">
        <EmptyState
          icon={NotebookPen}
          title={t('notebooks.notFound')}
          description={t('notebooks.notFoundText')}
        >
          <Button asChild variant="outline">
            <Link to="/focus?view=books">{t('notebooks.backToList')}</Link>
          </Button>
        </EmptyState>
      </div>
    );
  }
  // Halaman pertama bisa tiba sesaat setelah bukunya saat sinkron.
  if (book?.id !== id || !pages?.length || !space || !repo || !device || !restored) {
    return (
      <div className="p-4" aria-busy="true">
        <Skeleton className="mx-auto h-[70dvh] max-w-lg" />
      </div>
    );
  }
  return (
    <BookEditor
      key={book.id}
      book={book}
      pages={pages}
      space={space}
      device={device}
      repo={repo}
      openPage={params.get('page')}
      openToday={params.has('today')}
    />
  );
}
