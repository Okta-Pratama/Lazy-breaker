import type { Occurrence, RowOf } from '@lazy-breaker/core';
import { Button, Menu, MenuContent, MenuItem, MenuTrigger, Panel } from '@lazy-breaker/ui';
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

const BACK: BackState = { back: '/' };

/**
 * Yang sedang berjalan, di dalam alur hari: apa dan sampai kapan. `action`: tombol dari modul lain.
 * `onTrack`: mencatat waktunya, untuk kegiatan yang tidak dicatat dengan sendirinya.
 */
export function TodayNow({
  today,
  action,
  onTrack,
}: {
  today: TodaySchedule;
  action?: ReactNode;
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

  return (
    <Panel aria-labelledby="now-label now-title" className="relative p-4 sm:px-5">
      <span id="now-label" className="sr-only">
        {t('today.now')}
      </span>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <div className="min-w-0 flex-[1_1_11rem]">
          <h2
            id="now-title"
            className="text-xl leading-[1.3] font-semibold tracking-tight text-balance max-sm:pr-8"
          >
            {href ? (
              <Link to={href} state={BACK} className="hover:underline">
                {title}
              </Link>
            ) : (
              title
            )}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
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
        </div>
        {link ? (
          <Button asChild size="lg" className="max-sm:h-auto max-sm:min-h-12 max-sm:flex-1">
            <a href={link} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden="true" strokeWidth={1.75} />
              {t('meetings.join')}
            </a>
          </Button>
        ) : null}
        {action}
        {main ? (
          <NowMenu
            key={main.key}
            main={main}
            checkable={canCheckIn(main, ctx)}
            checkin={today.checkins.get(main.key)}
            onTrack={onTrack}
          />
        ) : null}
      </div>
    </Panel>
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
    <>
      <Menu>
        <MenuTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className="-mr-2 text-muted-foreground max-sm:absolute max-sm:top-2 max-sm:right-3"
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
        <p className="w-full text-sm text-muted-foreground">
          {t('schedule.checkin.marked', {
            status: t(`schedule.checkin.status.${status}`).toLocaleLowerCase(i18n.language),
          })}
        </p>
      ) : null}
      {failed ? (
        <p role="alert" className="w-full text-sm text-destructive">
          {t('schedule.checkin.failed')}
        </p>
      ) : null}
    </>
  );
}
