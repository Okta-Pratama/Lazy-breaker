import { localTimeOf, skyAt, type Occurrence, type RowOf } from '@lazy-breaker/core';
import { Button, cn, Menu, MenuContent, MenuItem, MenuTrigger } from '@lazy-breaker/ui';
import { Ellipsis, ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useGuardSettings } from '@/app/data/guard-settings';
import { usePlatform } from '@/app/use-platform';
import { formatMinutes } from '@/shared/format-minutes';
import type { BackState } from '@/shared/use-back-to';
import { canCheckIn } from '../lib/hooks';
import { detailHref } from '../lib/links';
import { formatClock, minutesUntil, otherZoneClock } from '../lib/time';
import { useMarking } from '../lib/use-marking';
import { useOccurrenceMarks, type Mark } from '../lib/use-marks';
import type { TodaySchedule } from '../lib/use-today';
import { SkyScene } from './SkyScene';

const BACK: BackState = { back: '/' };

/**
 * Yang sedang berjalan, di atas pemandangan langit jam ini: apa dan sampai kapan. `action` dan
 * `tracker` dari modul lain. `onTrack`: mencatat waktunya, untuk kegiatan yang tidak punya lingkaran.
 */
export function TodayNow({
  today,
  action,
  tracker,
  onTrack,
}: {
  today: TodaySchedule;
  action?: ReactNode;
  tracker?: ReactNode;
  onTrack?: (() => void) | undefined;
}) {
  const { t, i18n } = useTranslation();
  const { main, next, now, ctx, dayEnd } = today;
  const locale = i18n.language;
  // Waktu luang berakhir saat kegiatan berikutnya mulai.
  const until = main ? main.end : next && next.start < dayEnd ? next.start : null;
  const title = main?.title ?? t('today.free');
  const href = main ? detailHref(main) : null;
  const zone = main ? otherZoneClock(main, ctx.timeZone, locale) : null;
  const marksOf = useOccurrenceMarks();
  const happensHere = useEffectsHere();
  const effects = main
    ? marksOf(main).flatMap((m) => (happensHere(m) ? [t(`guard.during.${m}`)] : []))
    : [];
  const link = main?.meeting?.link;
  const hasPlans = today.todays.some((o) => o.kind !== 'prayer');

  const minutes = localTimeOf(now, ctx.timeZone).minutes;

  return (
    <section
      aria-labelledby="now-label now-title"
      className={cn(
        'relative @container overflow-hidden rounded-xl',
        skyAt(minutes).phase === 'day' ? 'scene-day' : 'scene-night',
      )}
    >
      <SkyScene minutes={minutes} />
      <div className="relative flex items-start justify-between gap-3 p-5 pb-31 @2xl:min-h-57 @2xl:p-6 @2xl:pb-18">
        <div className="min-w-0 @2xl:max-w-[42%]">
          <p className="text-sm text-muted-foreground">
            <span id="now-label">{t('today.now')}</span>
            {`, ${formatClock(now, ctx.timeZone, locale)}`}
          </p>
          <h2
            id="now-title"
            className="mt-1 text-2xl leading-tight font-semibold tracking-tight text-balance @2xl:text-[1.75rem]"
          >
            {href ? (
              <Link to={href} state={BACK} className="hover:underline">
                {title}
              </Link>
            ) : (
              title
            )}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {until
              ? t('today.until', {
                  time: formatClock(until, ctx.timeZone, locale),
                  left: formatMinutes(minutesUntil(now, until), t),
                })
              : t(hasPlans ? 'today.nothingLeft' : 'today.empty')}
          </p>
          {effects.length > 0 ? (
            <p className="text-sm text-muted-foreground">{effects.join(', ')}</p>
          ) : null}
          {zone ? <p className="text-sm text-muted-foreground">{zone}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2 empty:hidden">
            {link ? (
              <Button asChild size="lg">
                <a href={link} target="_blank" rel="noopener noreferrer">
                  <ExternalLink aria-hidden="true" strokeWidth={1.75} />
                  {t('meetings.join')}
                </a>
              </Button>
            ) : null}
            {action}
          </div>
        </div>
        <div className="flex shrink-0 items-start">
          {tracker}
          {main ? (
            <NowMenu
              // `tracker` di sebelahnya sudah memakai kunci kejadian yang sama.
              key={`menu:${main.key}`}
              main={main}
              checkable={canCheckIn(main, ctx)}
              checkin={today.checkins.get(main.key)}
              onTrack={onTrack}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * Yang benar-benar terjadi di perangkat ini. Di web tidak ada yang dikunci atau disenyapkan, jadi
 * tidak boleh ditulis seolah-olah terjadi. Alarmnya sudah lewat saat jadwalnya berlangsung.
 */
function useEffectsHere(): (mark: Mark) => boolean {
  const { guard, soundMode } = usePlatform();
  const locking = useGuardSettings()?.enabled === true && guard.isSupported();
  const silencing = soundMode.isSupported();
  return (mark) => (mark === 'locks' ? locking : mark !== 'alarm' && silencing);
}

/**
 * Menandai kegiatan yang belum selesai jarang perlu: setelah lewat ada lingkarannya sendiri. Jadi
 * pilihannya di "…", dan panelnya cukup berisi yang sedang berjalan.
 */
function NowMenu({
  main,
  checkable,
  checkin,
  onTrack,
}: {
  main: Occurrence;
  checkable: boolean;
  checkin: RowOf<'checkins'> | undefined;
  onTrack: (() => void) | undefined;
}) {
  const { t, i18n } = useTranslation();
  const { failed, status, mark, clear } = useMarking(main, checkin);
  if (!checkable && !onTrack) return null;
  return (
    <div className="flex flex-col items-end">
      <Menu>
        <MenuTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className="-mt-2 -mr-2"
            aria-label={t('schedule.checkin.more', { title: main.title })}
          >
            <Ellipsis aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </MenuTrigger>
        <MenuContent>
          {onTrack ? <MenuItem onSelect={onTrack}>{t('focus.track.start')}</MenuItem> : null}
          {checkable && !status ? (
            <>
              <MenuItem onSelect={() => mark('done')}>{t('schedule.checkin.markDone')}</MenuItem>
              <MenuItem onSelect={() => mark('late')}>{t('schedule.checkin.late')}</MenuItem>
              <MenuItem onSelect={() => mark('skipped')}>{t('schedule.checkin.skipped')}</MenuItem>
            </>
          ) : null}
          {checkable && status ? (
            <MenuItem onSelect={clear}>{t('schedule.checkin.undo')}</MenuItem>
          ) : null}
        </MenuContent>
      </Menu>
      {status ? (
        <p className="max-w-24 text-right text-sm text-muted-foreground">
          {t('schedule.checkin.marked', {
            status: t(`schedule.checkin.status.${status}`).toLocaleLowerCase(i18n.language),
          })}
        </p>
      ) : null}
      {failed ? (
        <p role="alert" className="max-w-24 text-right text-sm text-destructive">
          {t('schedule.checkin.failed')}
        </p>
      ) : null}
    </div>
  );
}
