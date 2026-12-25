import type { Occurrence, RowOf } from '@lazy-breaker/core';
import { Button, cn, Panel } from '@lazy-breaker/ui';
import { Ellipsis, ExternalLink } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatMinutes } from '@/shared/format-minutes';
import type { CheckinStatus } from '../lib/actions';
import { canCheckIn } from '../lib/hooks';
import { detailHref } from '../lib/links';
import { formatClock, minutesUntil, otherZoneClock } from '../lib/time';
import { useCheckin } from '../lib/use-checkin';
import { useOccurrenceMarks } from '../lib/use-marks';
import type { TodaySchedule } from '../lib/use-today';
import { DayRuler } from './DayRuler';

/** Di atas ini judul 32px memakan empat baris di HP dan di PC kecil. */
const LONG_TITLE = 24;

/**
 * Panel utama Hari Ini: sedang apa sekarang, sampai kapan, dan letaknya di hari ini.
 * `action`: tombol dari modul lain di samping "Tandai selesai".
 */
export function TodayNow({ today, action }: { today: TodaySchedule; action?: ReactNode }) {
  const { t, i18n } = useTranslation();
  const { main, next, now, ctx, dayEnd } = today;
  const locale = i18n.language;
  // Waktu luang berakhir saat kegiatan berikutnya mulai.
  const until = main ? main.end : next && next.start < dayEnd ? next.start : null;
  const title = main?.title ?? t('today.free');
  const href = main ? detailHref(main) : null;
  const zone = main ? otherZoneClock(main, ctx.timeZone, locale) : null;
  const checkin = main ? today.checkins.get(main.key) : undefined;
  const marksOf = useOccurrenceMarks();
  // Alarmnya sudah lewat; yang masih terasa hanya HP senyap dan aplikasi yang terkunci.
  const effects = main
    ? marksOf(main).flatMap((m) => (m === 'alarm' ? [] : [t(`guard.during.${m}`)]))
    : [];
  const link = main?.meeting?.link;
  const hasPlans = today.todays.some((o) => o.kind !== 'prayer');

  return (
    <Panel
      aria-labelledby="now-label now-title"
      className="relative grid grid-cols-[minmax(0,1fr)] items-start gap-x-4 lg:grid-cols-[minmax(0,1fr)_auto_auto]"
    >
      <div className="min-w-0">
        <p id="now-label" className="text-sm font-medium text-sky">
          {t('today.now')}
        </p>
        <h2
          id="now-title"
          className={cn(
            'my-1 leading-[1.2] font-semibold tracking-tight text-balance',
            title.length > LONG_TITLE ? 'text-2xl' : 'text-2xl',
          )}
        >
          {href ? (
            <Link to={href} className="hover:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </h2>
        <p className="text-sm text-muted-foreground">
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
        {checkin ? (
          <p className="text-sm text-muted-foreground">
            {t('schedule.checkin.marked', {
              status: t(`schedule.checkin.status.${checkin.status}`).toLocaleLowerCase(locale),
            })}
          </p>
        ) : null}
      </div>
      <NowActions
        key={main?.key ?? 'free'}
        main={main && canCheckIn(main, ctx) ? main : null}
        checkin={checkin}
        action={
          link ? (
            <>
              {action}
              <Button asChild size="lg" className="lg:order-last">
                <a href={link} target="_blank" rel="noopener noreferrer">
                  <ExternalLink aria-hidden="true" strokeWidth={1.75} />
                  {t('meetings.join')}
                </a>
              </Button>
            </>
          ) : (
            action
          )
        }
      />
      <div className="col-span-full mt-4 max-lg:order-1">
        <DayRuler today={today} />
      </div>
    </Panel>
  );
}

function NowActions({
  main,
  checkin,
  action,
}: {
  main: Occurrence | null;
  checkin: RowOf<'checkins'> | undefined;
  action: ReactNode;
}) {
  const { t } = useTranslation();
  const { save, undo } = useCheckin();
  const [more, setMore] = useState(false);
  const [failed, setFailed] = useState(false);

  function run(result: Promise<void>) {
    setFailed(false);
    setMore(false);
    result.catch((error: unknown) => {
      console.error('Check-in gagal', error);
      setFailed(true);
    });
  }
  const mark = (status: CheckinStatus) => () => main && run(save(main, status));
  const open = main !== null && !checkin;

  if (!main && !action) return null;
  return (
    <>
      <div
        className={cn(
          'flex flex-wrap gap-4 max-lg:order-2 max-lg:mt-6 max-lg:*:flex-[1_1_7.5rem] max-lg:*:px-2 lg:justify-end',
          // Tanpa "…" kolomnya kosong; tombol tetap rata dengan ujung garis di bawahnya.
          !open && 'lg:col-span-2',
        )}
      >
        {open ? (
          <Button
            size="lg"
            className="lg:order-last"
            aria-describedby="now-title"
            onClick={mark('done')}
          >
            {t('schedule.checkin.markDone')}
          </Button>
        ) : null}
        {checkin ? (
          <Button size="lg" variant="outline" onClick={() => run(undo(checkin))}>
            {t('schedule.checkin.undo')}
          </Button>
        ) : null}
        {action}
        {open && more
          ? (['late', 'skipped'] as const).map((status) => (
              <Button
                key={status}
                size="lg"
                variant="outline"
                aria-label={t(`schedule.checkin.label.${status}`, { title: main.title })}
                onClick={mark(status)}
              >
                {t(`schedule.checkin.${status}`)}
              </Button>
            ))
          : null}
      </div>
      {open ? (
        // Telat & Lewati jarang dipakai, jadi disembunyikan di "…". Di HP menempel di pojok
        // supaya judul memakai lebar penuh.
        <Button
          size="icon"
          variant="ghost"
          className="max-lg:absolute max-lg:top-3 max-lg:right-3 lg:mt-0.5 lg:-mr-2"
          aria-expanded={more}
          aria-label={t('schedule.checkin.more', { title: main.title })}
          onClick={() => setMore((shown) => !shown)}
        >
          <Ellipsis aria-hidden="true" strokeWidth={1.75} />
        </Button>
      ) : null}
      {failed ? (
        <p role="alert" className="col-span-full mt-4 text-sm text-destructive max-lg:order-3">
          {t('schedule.checkin.failed')}
        </p>
      ) : null}
    </>
  );
}
