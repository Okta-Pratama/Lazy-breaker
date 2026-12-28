import { useTranslation } from 'react-i18next';
import { Page } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import { LogPanel } from '../components/LogPanel';

/** `/focus/log`: semua waktu yang tercatat, tempat mengubah dan mencatat manual. */
export function Component() {
  const { t } = useTranslation();
  return (
    <Page
      title={t('focus.log.title')}
      description={t('focus.log.ownOnly')}
      backTo={useBackTo('/focus?view=boards')}
    >
      <LogPanel />
    </Page>
  );
}
