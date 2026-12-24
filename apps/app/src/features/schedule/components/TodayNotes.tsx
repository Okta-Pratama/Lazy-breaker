import type { Occurrence } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useCheckin } from '../lib/use-checkin';
import type { TodaySchedule } from '../lib/use-today';
import { Note } from './Note';
import { ReminderCard } from './ReminderCard';

const MAX_QUESTIONS = 3;

/** Hal yang perlu dijawab atau diketahui hari ini. Kosong = tidak memakan tempat. */
export function TodayNotes({ today }: { today: TodaySchedule }) {
  const { t } = useTranslation();
  const { ctx } = today;
  const healthy = ctx.settings.sleep.minHealthyMinutes;
  const hours = (minutes: number) => Math.round((minutes / 60) * 10) / 10;
  return (
    <div className="flex flex-col gap-4 empty:hidden">
      {today.ask.length > 0 ? (
        <ul className="flex flex-col gap-4" aria-label={t('today.askTitle')}>
          {today.ask.slice(0, MAX_QUESTIONS).map((o) => (
            <AskAttendance key={o.key} occurrence={o} />
          ))}
        </ul>
      ) : null}
      {today.hasEvents ? <ReminderCard compact /> : null}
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
            <Link to="/schedule/new?kind=sleep">{t('today.sleepDraftYes')}</Link>
          </Button>
        </Note>
      ) : null}
    </div>
  );
}

/** Pertanyaan sekali untuk event Wajib yang belum di-check-in 2 jam setelah selesai (03 §3.5). */
function AskAttendance({ occurrence }: { occurrence: Occurrence }) {
  const { t } = useTranslation();
  const { save } = useCheckin();
  const [failed, setFailed] = useState(false);
  const answer = (status: 'done' | 'missed') => () => {
    save(occurrence, status).catch((error: unknown) => {
      console.error('Check-in gagal', error);
      setFailed(true);
    });
  };
  return (
    <li>
      <Note text={t('schedule.checkin.ask', { title: occurrence.title })}>
        <Button variant="outline" onClick={answer('done')}>
          {t('schedule.checkin.yes')}
        </Button>
        <Button variant="outline" onClick={answer('missed')}>
          {t('schedule.checkin.no')}
        </Button>
      </Note>
      {failed ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {t('schedule.checkin.failed')}
        </p>
      ) : null}
    </li>
  );
}
