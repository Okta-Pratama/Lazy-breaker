import { useTranslation } from 'react-i18next';
import { Page } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import { MarkAllRead } from '../components/MarkAllRead';
import { NoticeList } from '../components/NoticeList';

/** Pemberitahuan sehalaman penuh: di HP dari lonceng di Hari Ini. */
export function Component() {
  const { t } = useTranslation();
  return (
    <Page title={t('notices.title')} backTo={useBackTo('/')} actions={<MarkAllRead />}>
      <div className="max-w-2xl">
        <NoticeList back="/notices" />
      </div>
    </Page>
  );
}
