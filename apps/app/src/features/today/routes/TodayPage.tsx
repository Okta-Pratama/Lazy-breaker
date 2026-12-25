import { Button, Section, Skeleton } from '@lazy-breaker/ui';
import { Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { TodayReading } from '@/features/books';
import { TodayFinance } from '@/features/finance';
import { TodayLeisure } from '@/features/guard';
import { OpenNotesButton, RecentNotebook, useNotebooks } from '@/features/notebooks';
import { AssignedCards, DueCards, StartFocusButton, TodayProgress } from '@/features/productivity';
import { formatDay, TodayNext, TodayNotes, TodayNow, useTodaySchedule } from '@/features/schedule';
import { openSearch } from '@/features/search';
import { TeamPresenceCards } from '@/features/spaces';
import { TodayAlarm, TodayMuted } from '@/features/wakeup';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { GettingStarted } from '../components/GettingStarted';

/** Sapaan menurut jam lokal perangkat; cukup kasar (pagi/siang/sore/malam). */
function greetingKey(hour: number): 'morning' | 'afternoon' | 'evening' | 'night' {
  if (hour >= 4 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 15) return 'afternoon';
  if (hour >= 15 && hour < 18) return 'evening';
  return 'night';
}

/**
 * Hari Ini: panel "sekarang", lalu yang berikutnya, tugas bertenggat, dan takaran hari ini. Di HP
 * berurutan ke bawah, di PC berdampingan (gaya-desain, contoh "Hari Ini").
 */
export function Component() {
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const name = profile?.display_name?.trim();
  const written = useNotebooks({ writtenBy: useData().session?.userId })?.[0];
  const today = useTodaySchedule();
  const greeting = t(`today.greeting.${greetingKey(new Date().getHours())}`);
  const main = today?.main ?? null;
  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        above={today ? formatDay(today.day, i18n.language) : '\u00a0'}
        title={
          <>
            {/* Nama halaman untuk pembaca layar; yang terlihat cukup sapaannya. */}
            <span className="sr-only">{t('today.title')}. </span>
            {name ? t('today.greeting.withName', { greeting, name }) : greeting}
          </>
        }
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
            <Button asChild variant="outline" size="lg" className="max-lg:hidden">
              <Link to="/schedule/new">
                <Plus aria-hidden="true" strokeWidth={1.75} />
                {t('schedule.add')}
              </Link>
            </Button>
          </>
        }
      />
      <div className="mt-6 flex flex-col gap-10">
        <GettingStarted />
        <TodayMuted />
        {today ? (
          <TodayNow
            today={today}
            action={
              main?.kind === 'sleep' ? null : (
                <>
                  <OpenNotesButton occurrence={main} />
                  <StartFocusButton
                    note={main?.title ?? null}
                    variant={main ? 'outline' : 'default'}
                  />
                </>
              )
            }
          />
        ) : (
          <Skeleton className="h-72 w-full rounded-xl" />
        )}
        {today ? <TodayNotes today={today} /> : null}
        {/* Di HP pembungkus kolomnya dilebur supaya bagian yang kosong tidak menyisakan jarak. */}
        <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_290px]">
          {today ? <TodayNext today={today} /> : null}
          <div className="flex flex-col gap-10 max-lg:contents">
            <TodayReading writing={written ? <RecentNotebook item={written} /> : null} />
            <DueCards />
            <AssignedCards />
          </div>
          <div className="flex flex-col gap-10 max-lg:contents lg:max-xl:col-span-2">
            <TeamPresenceCards />
            <Section
              id="so-far-title"
              title={t('today.soFar')}
              action={
                <Button asChild variant="link" size="link">
                  <Link to="/focus/stats">{t('nav.stats')}</Link>
                </Button>
              }
            >
              <div className="grid gap-x-14 lg:max-xl:grid-cols-2">
                <TodayProgress />
                <TodayLeisure />
                <TodayFinance />
                <TodayAlarm />
              </div>
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}
