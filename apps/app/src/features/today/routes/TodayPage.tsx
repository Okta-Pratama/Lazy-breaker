import { useTranslation } from 'react-i18next';
import { TodayFinanceCard } from '@/features/finance';
import { AssignedCards, DueCards, TodayProgress } from '@/features/productivity';
import { TodaySchedule } from '@/features/schedule';
import { TeamPresenceCards } from '@/features/spaces';
import { useProfile } from '@/app/data/hooks';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { GettingStarted } from '../components/GettingStarted';

/** Sapaan menurut jam lokal perangkat; cukup kasar (pagi/siang/sore/malam). */
function greetingKey(hour: number): 'morning' | 'afternoon' | 'evening' | 'night' {
  if (hour >= 4 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 15) return 'afternoon';
  if (hour >= 15 && hour < 18) return 'evening';
  return 'night';
}

/**
 * Hari Ini: jadwal & linimasa di kolom utama; progres produktif dan kartu bertenggat di samping
 * pada layar lebar (di HP turun ke bawah).
 */
export function Component() {
  const { t } = useTranslation();
  const name = useProfile()?.display_name?.trim();
  const greeting = t(`today.greeting.${greetingKey(new Date().getHours())}`);
  return (
    <div className={PAGE_CLASS}>
      <p className="text-[15px] text-muted-foreground">
        {name ? t('today.greeting.withName', { greeting, name }) : greeting}
      </p>
      <PageHeader title={t('today.title')} />
      {/* Tanggal & jam dari TodaySchedule tampil tepat di bawah judul, seperti penjelas header. */}
      <div className="mt-1 grid items-start gap-x-10 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_23rem]">
        <TodaySchedule intro={<GettingStarted />} />
        <aside className="lg:sticky lg:top-8 lg:pt-12 lg:[&>section:first-child]:mt-0">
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
