import { useTranslation } from 'react-i18next';
import { SubPage } from '@/shared/Page';

export function Component() {
  const { t } = useTranslation();
  return <SubPage title={t('focus.boardTitle')} phase={4} />;
}
