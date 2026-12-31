import { callName } from '@lazy-breaker/core';
import { Button, Skeleton } from '@lazy-breaker/ui';
import { Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { TodayReading } from '@/features/books';
import { AddExpenseButton, TodayFinance } from '@/features/finance';
import { TodayLeisure } from '@/features/guard';
import { OpenNotesButton, RecentNotebook, useNotebooks } from '@/features/notebooks';
import { NoticeBell } from '@/features/notices';
import {
  AddTaskButton,
  isTracked,
  TodayProgress,
  TodayTasks,
  TrackTime,
  useTrackSchedule,
} from '@/features/productivity';
import { formatDay, TodayNext, TodayNotes, TodayNow, useTodaySchedule } from '@/features/schedule';
import { openSearch } from '@/features/search';
import { TeamPresenceCards } from '@/features/spaces';
import { TodayAlarm, TodayMuted } from '@/features/wakeup';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { TODAY_CARD } from '@/shared/today-card';
import type { BackState } from '@/shared/use-back-to';
import { useMediaQuery } from '@/shared/use-media-query';
import { GettingStarted } from '../components/GettingStarted';
import { useGettingStarted } from '../lib/use-getting-started';

const BACK: BackState = { back: '/' };

/** Sapaan menurut jam lokal perangkat; cukup kasar (pagi/siang/sore/malam). */
function greetingKey(hour: number): 'morning' | 'afternoon' | 'evening' | 'night' {
  if (hour >= 4 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 15) return 'afternoon';
  if (hour >= 15 && hour < 18) return 'evening';
  return 'night';
}

/**
 * Hari Ini (About #262): kegiatan sekarang di atas pemandangan langit, lalu yang berikutnya, tugas,
 * dan ringkasan dalam kartu putih. Di PC jadwal di kiri dan sisanya di kanan. Yang belum memakai apa pun cukup melihat langkah pertamanya.
 */
export function Component() {
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const name = profile?.display_name?.trim();
  const written = useNotebooks({ writtenBy: useData().session?.userId })?.[0];
  const today = useTodaySchedule();
  // Spasi yang tidak boleh dipisah: bila panjang, yang turun baris namanya, bukan "malam".
  const greeting = t(`today.greeting.${greetingKey(new Date().getHours())}`).replace(
    / /g,
    '\u00a0',
  );
  const main = today?.main ?? null;
  const guide = useGettingStarted();
  const track = useTrackSchedule();
  // Rapat dari tim bisa sudah ada sebelum pengguna membuat apa pun.
  const fresh = guide?.fresh === true && !today?.todays.some((o) => o.meeting);
  // Satu tempat saja yang dirender: di PC di kepala halaman, di HP di bawah salam.
  const wide = useMediaQuery('(min-width: 64rem)');
  const quickAdd = (
    <>
      <Button asChild variant="outline" size="lg" className="bg-card [&_svg]:text-sky">
        <Link to="/schedule/new" state={BACK} aria-label={t('schedule.add')}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('schedule.title')}
        </Link>
      </Button>
      <AddTaskButton />
      <AddExpenseButton />
    </>
  );
  // Di HP setelah tugas dan ringkasan; di PC mengisi kolom kiri yang lebih pendek.
  const reading = <TodayReading writing={written ? <RecentNotebook item={written} /> : null} />;
  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        above={today ? formatDay(today.day, i18n.language) : '\u00a0'}
        title={
          <>
            {/* Nama halaman untuk pembaca layar; yang terlihat cukup sapaannya. */}
            <span className="sr-only">{t('today.title')}. </span>
            {name ? t('today.greeting.withName', { greeting, name: callName(name) }) : greeting}
          </>
        }
        documentTitle={t('today.title')}
        compact
        actions={
          <>
            {/* Di layar lebih lebar Cari dan profil ada di sidebar. */}
            <Button
              variant="ghost"
              size="icon"
              className="sm:hidden"
              aria-label={t('nav.search')}
              onClick={openSearch}
            >
              <Search aria-hidden="true" strokeWidth={1.75} />
            </Button>
            <NoticeBell />
            <Link
              to="/profile"
              aria-label={t('profile.title')}
              className="-m-1 rounded-full p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
            >
              <ProfilePhoto
                path={profile?.avatar_path ?? null}
                name={name ?? ''}
                className="size-9 text-xs"
              />
            </Link>
            {wide ? <div className="flex gap-2.5">{quickAdd}</div> : null}
          </>
        }
      />
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-6">
        <div className="flex min-w-0 flex-col gap-5">
          {today && !fresh ? (
            <TodayNow
              today={today}
              action={<OpenNotesButton occurrence={main} />}
              tracker={
                main?.kind === 'sleep' || main?.meeting ? null : (
                  <TrackTime key={main?.key ?? 'free'} occurrence={main} />
                )
              }
              onTrack={
                main && main.kind !== 'sleep' && !main.meeting && !isTracked(main)
                  ? () => track(main)
                  : undefined
              }
            />
          ) : null}
          {wide ? null : (
            <div className="flex gap-2 *:min-w-0 *:flex-auto *:px-3 max-[23rem]:[&_svg]:hidden">
              {quickAdd}
            </div>
          )}
          <TodayMuted />
          {today ? <TodayNotes today={today} /> : null}
          {fresh ? (
            <GettingStarted guide={guide} />
          ) : today ? (
            <TodayNext today={today} />
          ) : (
            <Skeleton className="h-96 w-full rounded-xl" />
          )}
          {wide ? reading : null}
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          {guide && !fresh ? <GettingStarted guide={guide} /> : null}
          <TodayTasks hideEmpty={fresh} />
          {fresh ? null : (
            <section aria-labelledby="summary-title" className={TODAY_CARD}>
              <h2 id="summary-title" className="sr-only">
                {t('today.summary')}
              </h2>
              <ul className="divide-y">
                <TodayFinance />
                <TodayProgress />
                <TodayLeisure />
                <TodayAlarm />
              </ul>
            </section>
          )}
          {wide ? null : reading}
          <TeamPresenceCards />
        </div>
      </div>
    </div>
  );
}
