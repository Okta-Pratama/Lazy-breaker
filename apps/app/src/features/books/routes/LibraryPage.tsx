import { BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ComingSoon, Page } from '@/shared/Page';

export function Component() {
  const { t } = useTranslation();
  return (
    <Page title={t('books.title')}>
      <ComingSoon
        icon={BookOpen}
        title={t('books.emptyTitle')}
        description={t('books.emptyDescription')}
        actionLabel={t('books.action')}
        phase={2}
      />
    </Page>
  );
}
