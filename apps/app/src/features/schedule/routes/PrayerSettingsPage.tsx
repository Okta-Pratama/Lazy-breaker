import { Skeleton } from '@lazy-breaker/ui';
import { SettingsPage } from '@/shared/SettingsPage';
import { useBackState, type BackState } from '@/shared/use-back-to';
import { PrayerSettings } from '../components/PrayerSettings';
import { SleepSettings } from '../components/SleepSettings';
import { useScheduleContext, useScheduleRows } from '../lib/hooks';
import { usePrayerNote } from '../lib/use-settings-note';

/** Pengaturan › Sholat & tidur (03 §4–5). */
export function Component() {
  const note = usePrayerNote();
  const origin = useBackState();
  const ctx = useScheduleContext();
  const rows = useScheduleRows();
  const back: BackState = { back: '/settings/prayer', ...(origin ? { origin } : {}) };
  return (
    <SettingsPage section="prayer" status={note}>
      {/* Ditunggu keduanya, supaya tidak ada bagian yang bergeser setelah halamannya tampil. */}
      {ctx && rows ? (
        <>
          <PrayerSettings ctx={ctx} back={back} />
          <SleepSettings ctx={ctx} rows={rows} back={back} />
        </>
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </SettingsPage>
  );
}
