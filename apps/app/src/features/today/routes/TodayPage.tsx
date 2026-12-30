import { callName } from '@lazy-breaker/core';
import { Button, Section, Skeleton } from '@lazy-breaker/ui';
import { Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { TodayReading } from '@/features/books';
import { AddExpenseButton, TodayFinance } from '@/features/finance';
import { TodayLeisure } from '@/features/guard';
import { OpenNotesButton, RecentNotebook, useNotebooks } from '@/features/notebooks';
import {
  AddTaskButton,
  isTracked,
  TodayProgress,
  TodayTasks,
  TrackTime,
  useTrackSchedule,
} from '@/features/productivity';
import { formatDay, TodayFlow, TodayNotes, useTodaySchedule } from '@/features/schedule';
import { openSearch } from '@/features/search';
import { TeamPresenceCards } from '@/features/spaces';
import { TodayAlarm, TodayMuted } from '@/features/wakeup';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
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
 * Hari Ini (About #261): alur hari dari atas ke bawah, lalu tugas dan ringkasan. Di PC alurnya di
 * kiri dan sisanya di kanan. Yang belum memakai apa pun cukup melihat langkah pertamanya.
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
      <Button asChild variant="outline" size="lg">
        <Link to="/schedule/new" state={BACK} aria-label={t('schedule.add')}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('schedule.title')}
        </Link>
      </Button>
      <AddTaskButton />
      <AddExpenseButton />
    </>
  );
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
      <div className="mt-6 grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_25rem] xl:gap-x-[4.5rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {wide ? null : (
            <div className="flex gap-2.5 *:min-w-0 *:flex-auto *:px-3">{quickAdd}</div>
          )}
          <TodayMuted />
          {today ? <TodayNotes today={today} /> : null}
          {fresh ? (
            <GettingStarted guide={guide} />
          ) : today ? (
            <TodayFlow
              today={today}
              action={
                <>
                  <OpenNotesButton occurrence={main} />
                  {main?.kind === 'sleep' || main?.meeting ? null : (
                    <TrackTime key={main?.key ?? 'free'} occurrence={main} />
                  )}
                </>
              }
              onTrack={
                main && main.kind !== 'sleep' && !main.meeting && !isTracked(main)
                  ? () => track(main)
                  : undefined
              }
            />
          ) : (
            <Skeleton className="h-96 w-full rounded-xl" />
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-10">
          {guide && !fresh ? <GettingStarted guide={guide} /> : null}
          <TodayTasks hideEmpty={fresh} />
          {fresh ? null : (
            <Section
              id="summary-title"
              title={t('today.summary')}
              action={
                <Button asChild variant="link" size="link">
                  <Link to="/focus/stats">{t('nav.stats')}</Link>
                </Button>
              }
            >
              <ul className="divide-y">
                <TodayFinance />
                <TodayProgress />
                <TodayLeisure />
                <TodayAlarm />
              </ul>
            </Section>
          )}
          <TodayReading writing={written ? <RecentNotebook item={written} /> : null} />
          <TeamPresenceCards />
        </div>
      </div>
    </div>
  );
}
