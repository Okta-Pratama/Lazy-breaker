import { Button, EmptyState } from '@lazy-breaker/ui';
import { Shapes } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { useDocumentTitle } from '@/shared/use-document-title';
import { WhiteboardEditor } from '../components/WhiteboardEditor';
import { useWhiteboard } from '../lib/hooks';

export function Component() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const row = useWhiteboard(id);
  useDocumentTitle(row?.title);
  if (row === undefined) {
    return (
      <p className="p-4 text-sm text-muted-foreground" aria-busy="true">
        {t('workspace.editor.loading')}
      </p>
    );
  }
  if (row === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-4">
        <EmptyState
          icon={Shapes}
          title={t('workspace.editor.notFound')}
          description={t('workspace.editor.notFoundDescription')}
        >
          <Button asChild variant="outline">
            <Link to="/focus?view=books">{t('workspace.editor.back')}</Link>
          </Button>
        </EmptyState>
      </div>
    );
  }
  // key: pindah ke papan lain (mis. "Buka salinan") memasang editor baru.
  return <WhiteboardEditor key={row.id} row={row} />;
}
