import {
  checkLongSession,
  elapsedSeconds,
  pausedSecondsAt,
  pomodoroState,
  type RowOf,
} from '@lazy-breaker/core';
import { Button, ChoiceDialog, ConfirmDialog, cn } from '@lazy-breaker/ui';
import { Pause, Play, Square } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMyPresenceStore } from '@/app/stores/my-presence-store';
import { formatClockDuration } from '../lib/duration';
import { useActivityTypes, useAllCards } from '../lib/hooks';
import { useProductivitySettings } from '../lib/settings';
import { localOf, useTimerStore } from '../lib/timer-store';
import { useIdleMinutes, useIdleWatch } from '../lib/use-idle-watch';
import { useRunningSession, useTimerActions } from '../lib/use-timer';
import { ActivityIcon } from './ActivityIcon';
import { FinishSheet } from './FinishSheet';
import { StartSheet } from './StartSheet';

type Session = RowOf<'activity_sessions'>;

const INTERACTION_THROTTLE_MS = 30_000;

function useTick(active: boolean): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

/**
 * Timer global (05 §3): bar selalu terlihat saat sesi berjalan, lembar mulai/selesai, konfirmasi
 * "akhiri sesi sebelumnya", dan pengaman lupa matikan. Dipasang sekali di AppShell.
 */
export function TimerHost() {
  const { t, i18n } = useTranslation();
  const running = useRunningSession();
  const types = useActivityTypes();
  const cards = useAllCards();
  const settings = useProductivitySettings();
  const actions = useTimerActions();
  const local = useTimerStore((s) => s.local);
  const patchLocal = useTimerStore((s) => s.patchLocal);
  const startRequest = useTimerStore((s) => s.startRequest);
  const clearStartRequest = useTimerStore((s) => s.clearStartRequest);
  const finishOpen = useTimerStore((s) => s.finishOpen);
  const setFinishOpen = useTimerStore((s) => s.setFinishOpen);
  const now = useTick(Boolean(running));

  const mine = localOf(local, running?.id);
  const idleMinutes = useIdleMinutes(running);
  const idle = useIdleWatch(running, idleMinutes);
  const setMyPresence = useMyPresenceStore((s) => s.setTimer);
  const idleNow = Boolean(mine.pausedAt) || Boolean(idle.idleFrom && !idle.idleReturnedAt);
  // Status langsung ruang tim: hanya saat timer jalan (11 §6: tanpa pelacakan diam-diam).
  useEffect(() => {
    setMyPresence(
      running
        ? {
            spaceId: running.space_id,
            cardId: running.card_id,
            startedAt: running.started_at,
            idle: idleNow,
          }
        : null,
    );
  }, [running, idleNow, setMyPresence]);
  const clockOf = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(
      new Date(iso),
    );

  // Interaksi terakhir: dipakai untuk menghentikan sesi yang lupa dimatikan.
  useEffect(() => {
    if (!running) return;
    let last = 0;
    const onInteract = () => {
      const ms = Date.now();
      if (ms - last < INTERACTION_THROTTLE_MS) return;
      last = ms;
      patchLocal(running.id, { lastInteractionAt: new Date(ms).toISOString() });
    };
    window.addEventListener('pointerdown', onInteract);
    window.addEventListener('keydown', onInteract);
    return () => {
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('keydown', onInteract);
    };
  }, [running, patchLocal]);

  const longCheck = useMemo(() => {
    if (!running || !settings) return { state: 'ok' as const };
    return checkLongSession({
      started_at: running.started_at,
      lastInteractionAt: mine.lastInteractionAt ?? running.started_at,
      maxSessionHours: settings.maxSessionHours,
      confirmedAt: mine.confirmedAt,
      now,
    });
  }, [running, settings, mine.lastInteractionAt, mine.confirmedAt, now]);

  // Satu kali per sesi: tick berikutnya bisa datang sebelum Dexie memperbarui `running`.
  const stopping = useRef<string | null>(null);
  useEffect(() => {
    if (running && longCheck.state === 'stop' && actions.ready && stopping.current !== running.id) {
      stopping.current = running.id;
      actions.finish(running, { endedAt: longCheck.endedAt }).catch((error: unknown) => {
        console.error('Sesi lupa dimatikan gagal dihentikan', error);
      });
    }
  }, [running, longCheck, actions]);

  // Permintaan mulai dari kartu yang sudah punya jenis: langsung mulai (setelah sesi lama diakhiri).
  const immediate = Boolean(startRequest?.immediate && startRequest.activityTypeId);
  useEffect(() => {
    if (!startRequest || running !== null || !immediate || !actions.ready) return;
    const request = startRequest;
    clearStartRequest();
    void actions.start({
      activityTypeId: request.activityTypeId as string,
      cardId: request.cardId,
      spaceId: request.spaceId,
      pomodoro: false,
      note: request.note ?? null,
    });
  }, [startRequest, running, immediate, actions, clearStartRequest]);
  // Selain itu, lembar pilihan jenis dibuka (bila tidak ada sesi lain yang berjalan).
  const startSheetOpen = startRequest !== null && running === null && !immediate;

  const typeOf = (id: string | undefined) => types?.find((x) => x.id === id);
  const cardOf = (id: string | null | undefined) =>
    id ? cards?.find((c) => c.id === id) : undefined;

  // ConfirmDialog menutup diri setelah konfirmasi; permintaan mulai harus bertahan agar sesi
  // baru (atau lembar pilih jenis) muncul setelah sesi lama tersimpan.
  const confirmingEnd = useRef(false);
  const endPrevious = async () => {
    confirmingEnd.current = true;
    try {
      if (running) await actions.finish(running);
    } finally {
      confirmingEnd.current = false;
    }
  };

  return (
    <>
      {running ? (
        <TimerBar
          session={running}
          now={now}
          pausedAt={mine.pausedAt}
          typeName={typeOf(running.activity_type_id)?.name ?? ''}
          typeIcon={typeOf(running.activity_type_id)?.icon ?? null}
          typeColor={typeOf(running.activity_type_id)?.color ?? null}
          cardTitle={cardOf(running.card_id)?.title ?? null}
          longCheck={longCheck}
          idleSince={idle.idleFrom && !idle.idleReturnedAt ? clockOf(idle.idleFrom) : null}
          maxHours={settings?.maxSessionHours ?? 4}
          pomodoro={settings?.pomodoro ?? null}
          onPause={() => actions.pause(running)}
          onResume={() => void actions.resume(running)}
          onStop={() => setFinishOpen(true)}
          onStillRunning={() => patchLocal(running.id, { confirmedAt: new Date().toISOString() })}
        />
      ) : null}

      <ChoiceDialog
        open={Boolean(running && idle.idleFrom && idle.idleReturnedAt)}
        title={t('focus.timer.idle.title')}
        description={
          idle.idleFrom && idle.idleReturnedAt
            ? t('focus.timer.idle.body', {
                clock: clockOf(idle.idleFrom),
                minutes: Math.max(
                  1,
                  Math.round(
                    (Date.parse(idle.idleReturnedAt) - Date.parse(idle.idleFrom)) / 60_000,
                  ),
                ),
              })
            : undefined
        }
        options={[
          {
            label: t('focus.timer.idle.discardContinue'),
            onSelect: () => running && void actions.answerIdle(running, 'discard_continue'),
          },
          {
            label: t('focus.timer.idle.keep'),
            variant: 'outline',
            onSelect: () => running && void actions.answerIdle(running, 'keep'),
          },
          {
            label: t('focus.timer.idle.discardStop'),
            variant: 'ghost',
            onSelect: () => running && void actions.answerIdle(running, 'discard_stop'),
          },
        ]}
      />

      <ConfirmDialog
        open={Boolean(startRequest && running)}
        onOpenChange={(open) => {
          if (!open && !confirmingEnd.current) clearStartRequest();
        }}
        title={t('focus.timer.endPreviousTitle')}
        description={t('focus.timer.endPreviousBody', {
          type: typeOf(running?.activity_type_id)?.name ?? '',
        })}
        confirmLabel={t('focus.timer.endPreviousConfirm')}
        cancelLabel={t('focus.cancel')}
        onConfirm={() => void endPrevious()}
      />

      <StartSheet
        open={startSheetOpen}
        request={startRequest}
        types={types ?? []}
        card={cardOf(startRequest?.cardId)}
        pomodoro={settings?.pomodoro ?? null}
        onClose={clearStartRequest}
        onStart={async (options) => {
          // Permintaan dihapus dulu supaya dialog "akhiri sesi sebelumnya" tidak sempat muncul.
          clearStartRequest();
          await actions.start(options);
        }}
      />

      <FinishSheet
        open={finishOpen && Boolean(running)}
        session={running ?? null}
        pausedAt={mine.pausedAt}
        types={types ?? []}
        pomodoro={settings?.pomodoro ?? null}
        onClose={() => setFinishOpen(false)}
        onSave={async (session, details) => {
          await actions.finish(session, details);
          setFinishOpen(false);
        }}
        onDiscard={async (session) => {
          await actions.discard(session);
          setFinishOpen(false);
        }}
      />
    </>
  );
}

function TimerBar({
  session,
  now,
  pausedAt,
  typeName,
  typeIcon,
  typeColor,
  cardTitle,
  longCheck,
  idleSince,
  maxHours,
  pomodoro,
  onPause,
  onResume,
  onStop,
  onStillRunning,
}: {
  session: Session;
  now: Date;
  pausedAt: string | null;
  typeName: string;
  typeIcon: string | null;
  typeColor: string | null;
  cardTitle: string | null;
  longCheck: ReturnType<typeof checkLongSession>;
  /** Jam mulai idle yang belum dijawab (status 🟡 idle). */
  idleSince: string | null;
  maxHours: number;
  pomodoro: { focus: number; shortBreak: number; longBreak: number; every: number } | null;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onStillRunning: () => void;
}) {
  const { t, i18n } = useTranslation();
  const paused = pausedSecondsAt(session.paused_seconds, pausedAt, now);
  const runningSeconds = Math.max(0, elapsedSeconds(session, now) - paused);
  const phase =
    session.source === 'pomodoro' && pomodoro ? pomodoroState(runningSeconds, pomodoro) : null;
  const shown = phase ? phase.remainingSeconds : runningSeconds;
  const isBreak = phase !== null && phase.phase !== 'focus';

  return (
    <div
      role="region"
      aria-label={t('focus.timer.region')}
      className="sticky top-0 z-30 border-b bg-background/95 px-4 py-2 backdrop-blur sm:px-6"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span
          aria-hidden="true"
          className={cn(
            'size-2.5 rounded-full',
            pausedAt ? 'bg-muted-foreground' : 'animate-pulse bg-primary',
          )}
        />
        <ActivityIcon icon={typeIcon} color={typeColor} />
        <span className="min-w-0 flex-1 truncate text-sm">
          <span className="font-semibold">{typeName}</span>
          {cardTitle ? <span className="text-muted-foreground"> · {cardTitle}</span> : null}
          {phase ? (
            <span
              className={cn('ml-2 text-xs', isBreak ? 'text-primary' : 'text-muted-foreground')}
            >
              {t(`focus.timer.phase.${phase.phase}`, { cycle: phase.cycle })}
            </span>
          ) : null}
          {pausedAt ? (
            <span className="ml-2 text-xs text-muted-foreground">{t('focus.timer.paused')}</span>
          ) : null}
          {idleSince ? (
            <span className="ml-2 text-xs text-muted-foreground">
              {t('focus.timer.idle.badge', { clock: idleSince })}
            </span>
          ) : null}
        </span>
        <span className="font-mono text-base tabular-nums" aria-live="off">
          {formatClockDuration(shown)}
        </span>
        {pausedAt ? (
          <Button
            size="icon"
            variant="ghost"
            aria-label={t('focus.timer.resume')}
            onClick={onResume}
          >
            <Play aria-hidden="true" strokeWidth={1.75} />
          </Button>
        ) : (
          <Button size="icon" variant="ghost" aria-label={t('focus.timer.pause')} onClick={onPause}>
            <Pause aria-hidden="true" strokeWidth={1.75} />
          </Button>
        )}
        <Button size="icon" variant="ghost" aria-label={t('focus.timer.stop')} onClick={onStop}>
          <Square aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </div>
      {longCheck.state === 'ask' ? (
        <div
          role="alert"
          className="mt-2 flex flex-wrap items-center gap-2 rounded-md bg-secondary px-3 py-2 text-sm"
        >
          <span className="flex-1">
            {t('focus.timer.stillRunning', {
              hours: maxHours,
              clock: new Intl.DateTimeFormat(i18n.language, {
                hour: '2-digit',
                minute: '2-digit',
              }).format(longCheck.stopAt),
            })}
          </span>
          <Button size="sm" onClick={onStillRunning}>
            {t('focus.timer.stillYes')}
          </Button>
          <Button size="sm" variant="outline" onClick={onStop}>
            {t('focus.timer.stop')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
