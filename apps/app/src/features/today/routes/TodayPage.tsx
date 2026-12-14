import { useTranslation } from 'react-i18next';
import { TodayFinanceCard } from '@/features/finance';
import { AssignedCards, DueCards, TodayProgress } from '@/features/productivity';
import { TodaySchedule } from '@/features/schedule';
import { TeamPresenceCards } from '@/features/spaces';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';

/**
 * Hari Ini: jadwal & linimasa di kolom utama; progres produktif dan kartu bertenggat di samping
 * pada layar lebar (di HP turun ke bawah).
 */
export function Component() {
  const { t } = useTranslation();
  return (
    <div className={PAGE_CLASS}>
      <PageHeader title={t('today.title')} />
      {/* Tanggal & jam dari TodaySchedule tampil tepat di bawah judul, seperti penjelas header. */}
      <div className="mt-0.5 grid items-start gap-x-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <TodaySchedule />
        <aside className="lg:sticky lg:top-6 lg:pt-11 lg:[&>section:first-child]:mt-0">
          <TodayProgress />
          <TodayFinanceCard />
          <DueCards />
          <AssignedCards />
          <TeamPresenceCards />
        </aside>
      </div>
    </div>
  );
}
