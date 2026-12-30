import { Skeleton } from '@lazy-breaker/ui';
import { Suspense } from 'react';
import { FinanceReminders } from '@/features/finance';
import { ReminderStatus, ReminderTimes } from '@/features/schedule';
import { SettingsPage } from '@/shared/SettingsPage';
import { useBackState } from '@/shared/use-back-to';

/** Pengaturan › Pengingat: sudah bisa berbunyi atau belum, lalu semua yang mengingatkan (03 §6). */
export function Component() {
  const origin = useBackState();
  return (
    <SettingsPage section="reminders">
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <ReminderStatus />
        <ReminderTimes back={{ back: '/settings/reminders', ...(origin ? { origin } : {}) }} />
        <FinanceReminders />
      </Suspense>
    </SettingsPage>
  );
}
