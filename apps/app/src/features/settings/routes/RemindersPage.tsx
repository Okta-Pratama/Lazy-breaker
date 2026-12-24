import { Skeleton } from '@lazy-breaker/ui';
import { CalendarClock, ChartColumn, MoonStar, Wallet } from 'lucide-react';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { ReminderCard } from '@/features/schedule';
import { LinkRows } from '@/shared/LinkRows';
import { Page } from '@/shared/Page';

/** Pengaturan › Pengingat: izinnya, lalu tempat mengatur tiap jenis pengingat. */
export function Component() {
  const { t } = useTranslation();
  const row = (key: string) => ({
    title: t(`settings.reminders.items.${key}.title`),
    note: t(`settings.reminders.items.${key}.note`),
  });
  return (
    <Page title={t('settings.reminders.title')} backTo="/settings">
      <div className="flex max-w-2xl flex-col gap-8">
        <Suspense fallback={<Skeleton className="h-24 w-full" />}>
          <ReminderCard />
        </Suspense>
        <LinkRows
          id="reminder-places"
          title={t('settings.reminders.places')}
          back="/settings/reminders"
          items={[
            { to: '/schedule', icon: CalendarClock, ...row('schedule') },
            { to: '/settings/schedule', icon: MoonStar, ...row('prayer') },
            { to: '/settings/finance', icon: Wallet, ...row('finance') },
            { to: '/settings/coach', icon: ChartColumn, ...row('report') },
          ]}
        />
      </div>
    </Page>
  );
}
