import { Skeleton } from '@lazy-breaker/ui';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import {
  PrayerSettings,
  SleepSettings,
  useScheduleContext,
  useScheduleRows,
} from '@/features/schedule';
import { Page } from '@/shared/Page';
import { useBackState, type BackState } from '@/shared/use-back-to';
import { ActivityTypes } from '../components/ActivityTypes';
import { FocusSettings } from '../components/FocusSettings';
import { useAllTypes } from '../lib/hooks';
import { useProductivitySettings } from '../lib/settings';

/**
 * Pengaturan Produktif: sholat dan tidur (03 §4–5), cara timer menghitung, dan jenis kegiatan
 * (05 §4). Semuanya dipilih dari daftar dan langsung tersimpan. Targetnya di Pengaturan
 * Perkembangan.
 */
export function Component() {
  const { t } = useTranslation();
  const origin = useBackState();
  const { hash } = useLocation();
  const all = useAllTypes();
  const settings = useProductivitySettings();
  // Ditunggu semuanya, supaya tidak ada bagian yang bergeser setelah halamannya tampil.
  const schedule = useScheduleContext();
  const rows = useScheduleRows();
  const ready = Boolean(all && settings && schedule && rows);
  const back: BackState = { back: '/settings/productivity', ...(origin ? { origin } : {}) };

  useEffect(() => {
    // Dibuka dari tab Fokus: di HP bagiannya ada di bawah Sholat dan Tidur.
    if (ready && hash) document.getElementById(hash.slice(1))?.closest('section')?.scrollIntoView();
  }, [ready, hash]);

  return (
    <Page
      title={t('focus.settings.title')}
      backTo={origin?.back ?? '/settings'}
      backState={origin?.origin}
    >
      {all && settings && schedule && rows ? (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-2 lg:gap-x-14">
          <div className="flex min-w-0 flex-col gap-10">
            <PrayerSettings ctx={schedule} back={back} />
            <SleepSettings ctx={schedule} rows={rows} back={back} />
          </div>
          <div className="flex min-w-0 flex-col gap-10">
            <FocusSettings
              settings={settings}
              types={all.filter((type) => type.deleted_at === null)}
            />
            <ActivityTypes types={all.filter((type) => type.deleted_at === null)} all={all} />
          </div>
        </div>
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </Page>
  );
}
