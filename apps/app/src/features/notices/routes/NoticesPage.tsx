import { useTranslation } from 'react-i18next';
import { Page } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import { NoticeList } from '../components/NoticeList';
import { ReminderSettingsLink } from '../components/ReminderSettingsLink';

/** Pemberitahuan sehalaman penuh: di HP dari lonceng di Hari Ini. */
export function Component() {
  const { t } = useTranslation();
  const backTo = useBackTo('/');
  return (
    <Page
      title={t('notices.title')}
      backTo={backTo}
      actions={<ReminderSettingsLink back="/notices" />}
    >
      <div className="max-w-2xl">
        <NoticeList back="/notices" />
      </div>
    </Page>
  );
}
