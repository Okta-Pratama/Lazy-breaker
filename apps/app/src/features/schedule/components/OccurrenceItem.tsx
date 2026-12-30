import type { Occurrence, RowOf } from '@lazy-breaker/core';
import { cn, ListRow, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { DoneToggle } from '@/shared/DoneToggle';
import { formatMinutes } from '@/shared/format-minutes';
import type { BackState } from '@/shared/use-back-to';
import { detailHref } from '../lib/links';
import { formatClock, minutesUntil, otherZoneClock } from '../lib/time';
import { useMarking } from '../lib/use-marking';
import type { Mark } from '../lib/use-marks';
import { OccurrenceMarks } from './OccurrenceMarks';
import { RailMark } from './Rail';

/**
 * Satu kejadian di daftar: jam, judul utuh, keterangan kecil, dan lingkaran untuk menandainya selesai.
 * Lingkarannya muncul setelah kejadian dimulai (03 §3.5). Telat dan Lewati ada di halaman jadwalnya.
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
  last = false,
}: {
  occurrence: Occurrence;
  checkin: RowOf<'checkins'> | undefined;
  now: Date;
  timeZone: string;
  showCheckin: boolean;
  /** `today`: alur Hari Ini, lamanya di kanan. `day`: halaman Jadwal, "sampai jam …" di bawah. */
  view: 'today' | 'day';
  /** Bertabrakan dengan jadwal lain. */
  conflict?: boolean;
  /** Keterangan tambahan, huruf kecil: digabung menjadi satu kalimat. */
  notes?: readonly string[];
  /** Ikon kecil di samping judul: mengunci aplikasi, HP senyap, ada alarm. */
  marks?: readonly Mark[];
  /** Halaman ini, supaya Kembali di halaman detailnya pulang ke sini. */
  back: string;
  /** `today`: baris terakhir, garis alurnya berhenti di sini. */
  last?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { failed, status, done, skipped, toggle } = useMarking(occurrence, checkin);
  const locale = i18n.language;
  const { kind, allDay, start, end, title, meeting } = occurrence;

  const started = start <= now;
  const past = !allDay && end <= now;
  const current = !allDay && started && !past;
  const daily = kind === 'prayer' || kind === 'sleep';
  // Sholat dan tidur ada tiap hari, jadi di kalender cukup satu baris tipis.
  const quiet = view === 'day' && daily && !current;

  const flow = view === 'today';
  const prayer = kind === 'prayer';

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
      // Selesai sudah terlihat dari lingkarannya.
      ...(status && status !== 'done'
        ? [t(`schedule.checkin.status.${status}`).toLocaleLowerCase(locale)]
        : []),
    ],
    locale,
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
      mark={
        flow ? (
          <RailMark dot={current ? 'now' : prayer || allDay ? 'quiet' : 'plan'} end={last} />
        ) : undefined
      }
      title={
        <span
          className={cn(
            (past || quiet || (flow && prayer)) && 'text-muted-foreground',
            quiet && 'text-sm font-normal',
            flow && prayer && 'font-normal',
          )}
        >
          {href ? (
            <Link to={href} state={{ back } satisfies BackState} className={ROW_LINK_CLASS}>
              {title}
            </Link>
          ) : (
            title
          )}
          <OccurrenceMarks marks={marks} />
        </span>
      }
      note={
        note || conflict || failed ? (
          <>
            {note ? <p className={cn(current && 'font-medium text-sky')}>{note}</p> : null}
            {conflict ? (
              <p className="font-medium text-destructive">{t('schedule.conflicts.mark')}</p>
            ) : null}
            {failed ? (
              <p role="alert" className="text-destructive">
                {t('schedule.checkin.failed')}
              </p>
            ) : null}
          </>
        ) : null
      }
      trailing={duration}
      control={
        showCheckin && started ? (
          <DoneToggle
            done={done}
            skipped={skipped}
            label={t('schedule.checkin.label.done', { title })}
            onToggle={toggle}
          />
        ) : null
      }
      className={cn(
        view === 'day' && (quiet ? 'py-2 lg:py-2' : 'py-3'),
        flow && 'gap-x-3 py-2.5 sm:gap-x-4 lg:py-2.5',
        !flow &&
          current &&
          'py-4 before:absolute before:inset-y-2 before:-left-5 before:w-1 before:bg-sky sm:before:-left-4 lg:py-4',
      )}
      aria-current={current ? 'true' : undefined}
    />
  );
}

/** ["sampai 12.30", "wajib"] → "Sampai 12.30, wajib". */
function sentence(parts: readonly string[], locale: string): string {
  const text = parts.join(', ');
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}
