import type { RowOf } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { TimeRing } from '@/shared/TimeRing';
import { formatClockDuration } from '../lib/duration';
import { useActivityTypes } from '../lib/hooks';
import { lastType } from '../lib/last-type';
import { formatSpent } from '../lib/spent';
import { useTimerStore } from '../lib/timer-store';
import { useRunningTimer } from '../lib/use-running-timer';
import { useMySessions } from '../lib/use-stats';
import { useTimerActions } from '../lib/use-timer';

type Card = RowOf<'cards'>;
/** Tugas tidak punya jam selesai, jadi satu putaran = 1 jam, seperti jam dinding. */
const TURN_SECONDS = 3600;

/** Lingkaran pencatat waktu di baris tugas, dengan lamanya tertulis di sebelahnya. */
export function TrackCard({
  card,
  spentSeconds,
  running,
}: {
  card: Card;
  spentSeconds: number;
  running: boolean;
}) {
  // Yang berjalan berdetak tiap detik; baris lain tidak perlu ikut digambar ulang.
  return running ? <RunningRing card={card} /> : <IdleRing card={card} spent={spentSeconds} />;
}

function IdleRing({ card, spent }: { card: Card; spent: number }) {
  const { t } = useTranslation();
  const requestStart = useTimerStore((s) => s.requestStart);
  const sessions = useMySessions();
  const types = useActivityTypes();
  return (
    <div className="flex items-center gap-3">
      {spent > 0 ? (
        <span className="text-sm text-muted-foreground tabular-nums">{formatSpent(spent, t)}</span>
      ) : null}
      <TimeRing
        size="sm"
        value={(spent % TURN_SECONDS) / TURN_SECONDS}
        running={false}
        label={t('focus.track.startNamed', { title: card.title })}
        disabled={!sessions || !types}
        onClick={() => {
          const typeId = card.activity_type_id ?? lastType(sessions ?? [], types ?? []);
          requestStart({
            cardId: card.id,
            activityTypeId: typeId || null,
            spaceId: card.space_id,
            immediate: typeId !== '',
          });
        }}
      />
    </div>
  );
}

function RunningRing({ card }: { card: Card }) {
  const { t } = useTranslation();
  const timer = useRunningTimer();
  const actions = useTimerActions();
  if (!timer) return null;
  const active = timer.pausedAt === null;
  return (
    <div className="flex items-center gap-3">
      <span className="font-medium text-sky tabular-nums">
        {formatClockDuration(timer.seconds)}
      </span>
      <TimeRing
        size="sm"
        value={(timer.seconds % TURN_SECONDS) / TURN_SECONDS}
        running={active}
        label={t(active ? 'focus.track.pauseNamed' : 'focus.track.startNamed', {
          title: card.title,
        })}
        disabled={!actions.ready}
        onClick={() => {
          if (active) actions.pause(timer.session);
          else void actions.resume(timer.session);
        }}
      />
    </div>
  );
}
