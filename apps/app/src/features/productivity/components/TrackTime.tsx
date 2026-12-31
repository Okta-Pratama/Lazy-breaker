import {
  productiveDay,
  weekStart,
  zonedDateTimeToInstant,
  type Occurrence,
  type RowOf,
} from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { RingMark } from '@/shared/TimeRing';
import { SCENE_BUTTON } from '@/shared/scene-button';
import { formatClockDuration } from '../lib/duration';
import { useActivityTypes, useDayOptions } from '../lib/hooks';
import { formatSpent } from '../lib/spent';
import { belongsTo, savedSeconds, TRACKED_CATEGORY } from '../lib/tracking';
import { useRunningTimer } from '../lib/use-running-timer';
import { useMySessions } from '../lib/use-stats';
import { useRunningSession, useTimerActions } from '../lib/use-timer';
import { isTracked, useTrackSchedule } from '../lib/use-track-schedule';

/**
 * Tombol catat waktu di panel sekarang: untuk jadwal Belajar, untuk jadwal lain yang sedang dicatat, dan
 * saat waktu luang. Satu putaran penuh lingkarannya = lamanya jadwal.
 */
export function TrackTime({ occurrence }: { occurrence: Occurrence | null }) {
  const running = useRunningSession();
  if (running === undefined) return null;
  if (occurrence === null) {
    // Yang sedang dicatat sudah punya bilahnya sendiri di atas halaman.
    return running === null ? <FreeButton /> : null;
  }
  const mine = running !== null && belongsTo(running, occurrence);
  if (!mine && !isTracked(occurrence)) return null;
  return <ScheduleButton occurrence={occurrence} />;
}

function FreeButton() {
  const { t } = useTranslation();
  const track = useTrackSchedule();
  return (
    <TrackButton
      text={t('focus.track.start')}
      label={t('focus.track.start')}
      onClick={() => track(null)}
    />
  );
}

function ScheduleButton({ occurrence }: { occurrence: Occurrence }) {
  const { t } = useTranslation();
  const timer = useRunningTimer();
  const sessions = useMySessions();
  const types = useActivityTypes();
  const options = useDayOptions();
  const actions = useTimerActions();
  const track = useTrackSchedule();
  if (timer === undefined || !sessions || !types || !options) return null;
  const { title, start, end } = occurrence;
  const now = timer?.now ?? new Date();
  const mine = timer && belongsTo(timer.session, occurrence) ? timer : null;
  const saved = savedSeconds(sessions, now, (s) => belongsTo(s, occurrence));
  const seconds = saved + (mine?.seconds ?? 0);
  const length = (end.getTime() - start.getTime()) / 1000;
  const active = mine !== null && mine.pausedAt === null;

  let big: string | null = null;
  let small = t('focus.track.start');
  if (mine) {
    big = formatClockDuration(seconds);
    small = mine.pausedAt
      ? t('focus.timer.paused')
      : t('focus.track.of', { time: formatMinutes(length / 60, t) });
  } else if (saved > 0) {
    const type = types.find((x) => x.slug === TRACKED_CATEGORY);
    const monday = zonedDateTimeToInstant(
      weekStart(productiveDay(now, options)),
      options.dayStart,
      options.timeZone,
    );
    const week = savedSeconds(sessions, now, (s) => inWeek(s, type?.id, monday));
    big = formatSpent(saved, t);
    small = t('focus.track.week', { time: formatSpent(Math.max(week, saved), t) });
  }

  return (
    <TrackButton
      big={big}
      text={small}
      value={seconds / length}
      running={active}
      label={t(active ? 'focus.track.pauseNamed' : 'focus.track.startNamed', { title })}
      disabled={!actions.ready}
      onClick={() => {
        if (!mine) track(occurrence);
        else if (active) actions.pause(mine.session);
        else void actions.resume(mine.session);
      }}
    />
  );
}

const inWeek = (s: RowOf<'activity_sessions'>, typeId: string | undefined, monday: Date) =>
  s.activity_type_id === typeId && Date.parse(s.started_at) >= monday.getTime();

/** Yang terlihat tombol pendek supaya tidak menutupi langitnya; bidang sentuhnya tetap 44 px. */
function TrackButton({
  big = null,
  text,
  value = 0,
  running = false,
  label,
  onClick,
  disabled = false,
}: {
  big?: string | null;
  text: string;
  value?: number;
  running?: boolean;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const detail = useId();
  return (
    <Button
      variant="outline"
      className={SCENE_BUTTON}
      aria-label={label}
      aria-describedby={big ? detail : undefined}
      disabled={disabled}
      onClick={onClick}
    >
      <RingMark box={22} stroke={2} value={value} running={running} />
      <span id={detail}>
        {big ? <span className="font-semibold tabular-nums">{big} </span> : null}
        <span className={big ? 'font-normal text-muted-foreground' : undefined}>{text}</span>
      </span>
    </Button>
  );
}
