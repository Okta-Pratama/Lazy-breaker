import type { Occurrence, RowOf } from '@lazy-breaker/core';
import { Button, cn, ListRow, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { Ellipsis } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatMinutes } from '@/shared/format-minutes';
import type { BackState } from '@/shared/use-back-to';
import type { CheckinStatus } from '../lib/actions';
import { detailHref } from '../lib/links';
import { formatClock, minutesUntil, otherZoneClock } from '../lib/time';
import { useCheckin } from '../lib/use-checkin';
import type { Mark } from '../lib/use-marks';
import { OccurrenceMarks } from './OccurrenceMarks';

/**
 * Satu kejadian di daftar: jam, judul utuh, keterangan kecil, dan check-in.
 * Tombol check-in muncul setelah kejadian dimulai (03 §3.5); sholat bisa dimatikan di pengaturan.
 */
export function OccurrenceItem({
  occurrence,
  checkin,
  now,
  timeZone,
  showCheckin,
  view,
  conflict = false,
  notes = [],
  marks = [],
  back,
}: {
  occurrence: Occurrence;
  checkin: RowOf<'checkins'> | undefined;
  now: Date;
  timeZone: string;
  showCheckin: boolean;
  /** `today`: daftar Hari Ini, lamanya di kanan. `day`: halaman Jadwal, "sampai jam …" di bawah. */
  view: 'today' | 'day';
  /** Bertabrakan dengan jadwal lain. */
  conflict?: boolean;
  /** Keterangan tambahan, huruf kecil: digabung menjadi satu kalimat. */
  notes?: readonly string[];
  /** Ikon kecil di samping judul: mengunci aplikasi, HP senyap, ada alarm. */
  marks?: readonly Mark[];
  /** Halaman ini, supaya Kembali di halaman detailnya pulang ke sini. */
  back?: string;
}) {
  const { t, i18n } = useTranslation();
  const { save, undo } = useCheckin();
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(false);
  const locale = i18n.language;
  const { kind, allDay, start, end, title, meeting } = occurrence;

  const started = start <= now;
  const past = !allDay && end <= now;
  const current = !allDay && started && !past;
  const daily = kind === 'prayer' || kind === 'sleep';
  // Sholat dan tidur ada tiap hari, jadi di kalender cukup satu baris tipis.
  const quiet = view === 'day' && daily && !current;
  const checkable = showCheckin && started;
  // Di kalender, tombol langsung hanya untuk yang sedang berjalan; yang lewat ditandai lewat "…".
  const quickDone = checkable && !checkin && (view === 'today' || current);

  function run(result: Promise<void>) {
    setFailed(false);
    result.catch((error: unknown) => {
      console.error('Check-in gagal', error);
      setFailed(true);
    });
  }
  const mark = (status: CheckinStatus) => () => {
    run(save(occurrence, status));
    // Baris tetap terbuka supaya "Urungkan" langsung ada bila salah tekan.
    setMore(true);
  };

  const until = t('schedule.until', { time: formatClock(end, timeZone, locale) });
  const zone = otherZoneClock(occurrence, timeZone, locale);
  const note = sentence(
    [
      ...(current ? [t('schedule.now')] : []),
      ...(allDay ? [t('schedule.allDay').toLocaleLowerCase(locale)] : []),
      // Waktu sholat bukan kegiatan yang berlangsung sampai jam tertentu.
      ...(!allDay && kind !== 'prayer' && (current || (view === 'day' && !quiet)) ? [until] : []),
      // Tidur selalu Wajib: menuliskannya tidak menambah informasi.
      ...(meeting
        ? [
            t('meetings.rowNote', { space: meeting.spaceName }),
            t(`meetings.mine.${meeting.answer ?? 'none'}`),
          ]
        : []),
      ...(occurrence.priority === 3 && !daily && !meeting ? [t('schedule.mandatory')] : []),
      ...(zone ? [zone] : []),
      ...notes,
      ...(checkin
        ? [t(`schedule.checkin.status.${checkin.status}`).toLocaleLowerCase(locale)]
        : []),
    ],
    locale,
  );

  const button = (status: 'done' | 'late' | 'skipped') => (
    <Button
      size="sm"
      variant="outline"
      className="relative"
      aria-label={t(`schedule.checkin.label.${status}`, { title })}
      onClick={mark(status)}
    >
      {t(`schedule.checkin.${status}`)}
    </Button>
  );
  const moreButton = (
    <Button
      size="icon"
      variant="ghost"
      className="relative"
      aria-expanded={more}
      aria-label={t(quickDone || checkin ? 'schedule.checkin.more' : 'schedule.checkin.mark', {
        title,
      })}
      onClick={() => setMore((open) => !open)}
    >
      <Ellipsis aria-hidden="true" strokeWidth={1.75} />
    </Button>
  );
  const href = detailHref(occurrence);
  const duration =
    view === 'today' && !started && !allDay && kind !== 'prayer'
      ? formatMinutes(minutesUntil(start, end), t)
      : null;

  return (
    <ListRow
      lead={
        allDay ? (
          ''
        ) : (
          <span className={cn(current && 'font-semibold text-foreground')}>
            {formatClock(start, timeZone, locale)}
          </span>
        )
      }
      title={
        <span
          className={cn((past || quiet) && 'text-muted-foreground', quiet && 'text-sm font-normal')}
        >
          {href ? (
            <Link
              to={href}
              state={back === undefined ? undefined : ({ back } satisfies BackState)}
              className={ROW_LINK_CLASS}
            >
              {title}
            </Link>
          ) : (
            title
          )}
          <OccurrenceMarks marks={marks} />
        </span>
      }
      note={
        note || conflict ? (
          <>
            {note ? <p className={cn(current && 'font-medium text-sky')}>{note}</p> : null}
            {conflict ? (
              <p className="font-medium text-destructive">{t('schedule.conflicts.mark')}</p>
            ) : null}
          </>
        ) : null
      }
      trailing={
        checkable ? (
          <div className={cn('flex', !quickDone && '-my-3')}>
            {quickDone ? button('done') : null}
            {/* Baris yang sedang berjalan cukup satu tombol; pilihan lainnya ada di panel Hari Ini. */}
            {current && !checkin ? null : moreButton}
          </div>
        ) : (
          duration
        )
      }
      align={current ? 'center' : 'baseline'}
      className={cn(
        view === 'day' && (quiet ? 'py-2 lg:py-2' : 'py-3'),
        current &&
          'py-4 before:absolute before:inset-y-2 before:-left-5 before:w-1 before:bg-sky sm:before:-left-4 lg:py-4',
      )}
      aria-current={current ? 'true' : undefined}
    >
      {checkable && more ? (
        <div className="flex flex-wrap gap-2">
          {checkin ? (
            <Button
              size="sm"
              variant="outline"
              className="relative"
              onClick={() => {
                run(undo(checkin));
                setMore(false);
              }}
            >
              {t('schedule.checkin.undo')}
            </Button>
          ) : (
            <>
              {quickDone ? null : button('done')}
              {button('late')}
              {button('skipped')}
            </>
          )}
        </div>
      ) : null}
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          {t('schedule.checkin.failed')}
        </p>
      ) : null}
    </ListRow>
  );
}

/** ["sampai 12.30", "wajib"] → "Sampai 12.30, wajib". */
function sentence(parts: readonly string[], locale: string): string {
  const text = parts.join(', ');
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}
