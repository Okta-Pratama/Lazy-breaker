import type { Occurrence, RowOf } from '@lazy-breaker/core';
import { Badge, Button, cn } from '@lazy-breaker/ui';
import { BedDouble, Ellipsis, Footprints, Lock, MoonStar, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { CheckinStatus } from '../lib/actions';
import { detailHref } from '../lib/links';
import { formatClock } from '../lib/time';
import { useCheckin } from '../lib/use-checkin';

const STATUS_VARIANT: Record<CheckinStatus, 'default' | 'secondary' | 'outline'> = {
  done: 'default',
  late: 'secondary',
  skipped: 'outline',
  missed: 'outline',
};

function KindIcon({ kind }: { kind: Occurrence['kind'] }) {
  const props = { 'aria-hidden': true, className: 'size-4 shrink-0', strokeWidth: 1.75 } as const;
  if (kind === 'prayer') return <MoonStar {...props} />;
  if (kind === 'sleep') return <BedDouble {...props} />;
  if (kind === 'step') return <Footprints {...props} />;
  return null;
}

/**
 * Satu kejadian di linimasa/agenda: jam, judul, mode Guard, dan check-in.
 * Tombol check-in muncul setelah kejadian dimulai (03 §3.5); sholat bisa dimatikan di pengaturan.
 */
function zoneName(timeZone: string, locale: string): string {
  return (
    new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: 'short' })
      .formatToParts(new Date())
      .find((part) => part.type === 'timeZoneName')?.value ?? timeZone
  );
}

export function OccurrenceItem({
  occurrence,
  checkin,
  now,
  timeZone,
  showCheckin,
  current,
}: {
  occurrence: Occurrence;
  checkin: RowOf<'checkins'> | undefined;
  now: Date;
  timeZone: string;
  showCheckin: boolean;
  current?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { save, undo } = useCheckin();
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(false);
  const href = detailHref(occurrence);
  const time = occurrence.allDay
    ? t('schedule.allDay')
    : `${formatClock(occurrence.start, timeZone, i18n.language)}–${formatClock(occurrence.end, timeZone, i18n.language)}`;
  const started = occurrence.start <= now;
  // Jadwal dibuat di zona lain (mis. WITA saat pengguna di WIB): tampil di zona pengguna,
  // ditambah label jam aslinya (03 §8).
  const otherZone =
    !occurrence.allDay && occurrence.timeZone && occurrence.timeZone !== timeZone
      ? t('schedule.otherZone', {
          time: formatClock(occurrence.start, occurrence.timeZone, i18n.language),
          zone: zoneName(occurrence.timeZone, i18n.language),
        })
      : null;

  function run(action: Promise<void>) {
    setFailed(false);
    action.catch((error: unknown) => {
      console.error('Check-in gagal', error);
      setFailed(true);
    });
  }

  const checkinButton = (status: 'done' | 'late' | 'skipped') => (
    <Button
      size="sm"
      variant="outline"
      aria-label={t(`schedule.checkin.label.${status}`, { title: occurrence.title })}
      onClick={() => run(save(occurrence, status))}
    >
      {t(`schedule.checkin.${status}`)}
    </Button>
  );

  const title = (
    <span className="flex min-w-0 items-center gap-2">
      <KindIcon kind={occurrence.kind} />
      <span className="truncate text-[15px] font-medium">{occurrence.title}</span>
    </span>
  );

  return (
    <li
      className={cn(
        // Baris bergaris tipis (bukan kotak bertumpuk); yang sedang berjalan disorot biru langit.
        'relative flex flex-col gap-2 border-b px-2 py-3.5 last:border-b-0',
        current &&
          'rounded-md border-transparent bg-gradient-to-r from-sky-soft to-transparent before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-full before:bg-sky',
      )}
      aria-current={current ? 'true' : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              'text-[13px] tabular-nums text-muted-foreground',
              current && 'font-semibold text-sky',
            )}
          >
            {time}
            {otherZone ? <span className="ml-1.5 rounded bg-muted px-1">{otherZone}</span> : null}
          </p>
          {href ? (
            <Link to={href} className="hover:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
          {/* Tidur selalu Wajib: lencananya tidak menambah informasi. */}
          {occurrence.priority === 3 &&
          occurrence.kind !== 'prayer' &&
          occurrence.kind !== 'sleep' ? (
            <Badge variant="outline">
              <ShieldAlert aria-hidden="true" className="size-3" />
              {t('schedule.form.priorities.3')}
            </Badge>
          ) : null}
          {occurrence.guardMode !== 'none' ? (
            <Badge variant="secondary">
              <Lock aria-hidden="true" className="size-3" />
              {t(`schedule.form.guardModes.${occurrence.guardMode}`)}
            </Badge>
          ) : null}
          {checkin ? (
            <Badge variant={STATUS_VARIANT[checkin.status]}>
              {t(`schedule.checkin.status.${checkin.status}`)}
            </Badge>
          ) : null}
          {/* Satu tombol per baris; Telat & Lewati jarang dipakai, jadi disembunyikan di "…". */}
          {showCheckin && started ? (
            checkin ? (
              <Button size="sm" variant="ghost" onClick={() => run(undo(checkin))}>
                {t('schedule.checkin.undo')}
              </Button>
            ) : (
              <>
                {checkinButton('done')}
                <Button
                  size="icon"
                  variant="ghost"
                  aria-expanded={more}
                  aria-label={t('schedule.checkin.more', { title: occurrence.title })}
                  onClick={() => setMore((open) => !open)}
                >
                  <Ellipsis aria-hidden="true" strokeWidth={1.75} />
                </Button>
              </>
            )
          ) : null}
        </div>
      </div>
      {showCheckin && started && !checkin && more ? (
        <div className="flex justify-end gap-2">
          {checkinButton('late')}
          {checkinButton('skipped')}
        </div>
      ) : null}
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          {t('schedule.checkin.failed')}
        </p>
      ) : null}
    </li>
  );
}
