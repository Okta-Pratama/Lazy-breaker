import type { Occurrence } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import { formatClock } from '../lib/time';
import { useCheckin } from '../lib/use-checkin';
import type { TodaySchedule } from '../lib/use-today';
import { Note } from './Note';
import { ReminderCard } from './ReminderCard';
import { ZoneNote } from './ZoneNote';

const MAX_QUESTIONS = 3;
const BACK: BackState = { back: '/' };

/** Hal yang perlu dijawab atau diketahui hari ini. Kosong = tidak memakan tempat. */
export function TodayNotes({ today }: { today: TodaySchedule }) {
  const { t } = useTranslation();
  const { ctx } = today;
  const healthy = ctx.settings.sleep.minHealthyMinutes;
  const hours = (minutes: number) => Math.round((minutes / 60) * 10) / 10;
  return (
    <div className="flex flex-col gap-4 empty:hidden">
      <ZoneNote now={today.now} />
      {today.ask.length > 0 ? (
        <AskDone occurrences={today.ask.slice(0, MAX_QUESTIONS)} today={today} />
      ) : null}
      {today.hasEvents ? <ReminderCard /> : null}
      {today.sleepShortBy === null ? null : (
        <Note
          role="note"
          text={t('today.sleepShort', {
            hours: hours(healthy - today.sleepShortBy),
            min: hours(healthy),
          })}
        />
      )}
      {!today.hasSleepEvent && ctx.sleepDraft ? (
        <Note
          text={t('today.sleepDraft', {
            sleep: ctx.sleepDraft.sleepTime,
            wake: ctx.sleepDraft.wakeTime,
          })}
        >
          <Button asChild variant="outline">
            <Link to="/schedule/new?kind=sleep" state={BACK}>
              {t('today.sleepDraftYes')}
            </Link>
          </Button>
        </Note>
      ) : null}
    </div>
  );
}

/**
 * Pertanyaan sekali untuk jadwal Wajib yang belum ditandai 2 jam setelah selesai (03 §3.5). Satu
 * kotak untuk semuanya: beberapa kotak berturut-turut mendorong isi halaman terlalu jauh ke bawah.
 */
function AskDone({ occurrences, today }: { occurrences: Occurrence[]; today: TodaySchedule }) {
  const { t, i18n } = useTranslation();
  const { save } = useCheckin();
  const [failed, setFailed] = useState(false);
  const { timeZone } = today.ctx;
  const answer = (occurrence: Occurrence, status: 'done' | 'missed') => () => {
    setFailed(false);
    save(occurrence, status).catch((error: unknown) => {
      console.error('Check-in gagal', error);
      setFailed(true);
    });
  };
  return (
    <section
      aria-labelledby="ask-title"
      className="rounded-lg border bg-card px-6 pt-4 pb-2 text-sm"
    >
      <h2 id="ask-title" className="font-medium">
        {t('today.askTitle')}
      </h2>
      <ul className="divide-y">
        {occurrences.map((o) => (
          <li
            key={o.key}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2"
          >
            <p className="min-w-0 flex-[1_1_10rem]">
              {o.title}
              <span className="text-muted-foreground">
                {', '}
                {formatClock(o.start, timeZone, i18n.language)}
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                aria-label={t('schedule.checkin.label.done', { title: o.title })}
                onClick={answer(o, 'done')}
              >
                {t('schedule.checkin.done')}
              </Button>
              <Button
                size="sm"
                variant="outline"
                aria-label={t('schedule.checkin.label.missed', { title: o.title })}
                onClick={answer(o, 'missed')}
              >
                {t('schedule.checkin.no')}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {failed ? (
        <p role="alert" className="pb-2 text-destructive">
          {t('schedule.checkin.failed')}
        </p>
      ) : null}
    </section>
  );
}
