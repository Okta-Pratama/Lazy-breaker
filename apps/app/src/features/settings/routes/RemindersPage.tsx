import { ListRow, ROW_LINK_CLASS, Skeleton } from '@lazy-breaker/ui';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ReminderStatus, ReminderTimes } from '@/features/schedule';
import { Page } from '@/shared/Page';
import { RowArrow } from '@/shared/RowArrow';
import { useBackState, type BackState } from '@/shared/use-back-to';

/** Pengingat milik fitur lain diatur di halaman fiturnya, karena menyangkut isiannya juga. */
const ELSEWHERE = [
  { key: 'finance', to: '/settings/finance' },
  { key: 'report', to: '/settings/coach' },
] as const;

/** Pengaturan › Pengingat: sudah bisa berbunyi atau belum, lalu kapan mengingatkannya (03 §6). */
export function Component() {
  const { t } = useTranslation();
  const origin = useBackState();
  const back: BackState = { back: '/settings/reminders', ...(origin ? { origin } : {}) };
  return (
    <Page
      title={t('settings.reminders.title')}
      backTo={origin?.back ?? '/settings'}
      backState={origin?.origin}
    >
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-2 lg:gap-x-14">
          <ReminderStatus />
          <ReminderTimes back={back}>
            {ELSEWHERE.map(({ key, to }) => (
              <ListRow
                key={key}
                title={
                  <Link to={to} state={back} className={ROW_LINK_CLASS}>
                    {t(`settings.reminders.items.${key}.title`)}
                  </Link>
                }
                note={t(`settings.reminders.items.${key}.note`)}
                control={<RowArrow />}
              />
            ))}
          </ReminderTimes>
        </div>
      </Suspense>
    </Page>
  );
}
