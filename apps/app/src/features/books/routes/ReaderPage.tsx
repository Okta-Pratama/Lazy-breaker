import { useTranslation } from 'react-i18next';
import { FullscreenPage } from '@/shared/Page';

export function Component() {
  const { t } = useTranslation();
  return <FullscreenPage title={t('books.readerTitle')} backTo="/books" phase={2} />;
}
