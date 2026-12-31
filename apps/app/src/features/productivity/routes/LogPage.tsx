import { groupTimeLog, productiveDay } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { Page } from '@/shared/Page';
import { HourglassPicture } from '@/shared/pictures/HourglassPicture';
import { useBackTo } from '@/shared/use-back-to';
import { LogPanel } from '../components/LogPanel';
import { useDayOptions } from '../lib/hooks';
import { formatSpent } from '../lib/spent';
import { useNow } from '../lib/use-now';
import { useMySessions } from '../lib/use-stats';

/** `/focus/log`: semua waktu yang tercatat, tempat mengubah dan mencatat manual. */
export function Component() {
  const { t } = useTranslation();
  const sessions = useMySessions();
  const options = useDayOptions();
  const now = useNow();
  const today = options ? productiveDay(now, options) : null;
  const seconds =
    sessions && options
      ? (groupTimeLog(sessions, options, now).find((d) => d.day === today)?.seconds ?? 0)
      : 0;
  return (
    <Page
      picture={<HourglassPicture />}
      {...(seconds >= 60
        ? { title: t('focus.log.todayHead'), figure: formatSpent(seconds, t) }
        : { title: t('focus.log.title') })}
      description={t('focus.log.ownOnly')}
      backTo={useBackTo('/focus?view=boards')}
    >
      <LogPanel />
    </Page>
  );
}
