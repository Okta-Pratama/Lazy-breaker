import { checkLongSession, type RowOf } from '@lazy-breaker/core';
import { ChoiceDialog, ConfirmDialog } from '@lazy-breaker/ui';
import { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { useBreakReminderStore } from '@/app/stores/break-reminder-store';
import { useMyPresenceStore } from '@/app/stores/my-presence-store';
import { breakReminders } from '../lib/break-reminders';
import { useActivityTypes, useAllCards, useDoneColumns } from '../lib/hooks';
import { useProductivitySettings } from '../lib/settings';
import { localOf, useTimerStore } from '../lib/timer-store';
import { useIdleMinutes, useIdleWatch } from '../lib/use-idle-watch';
import { useMoveTo } from '../lib/use-move-to';
import { useRunningTimer } from '../lib/use-running-timer';
import { useTakeUp } from '../lib/use-take-up';
import { useRunningSession, useTimerActions } from '../lib/use-timer';
import { focusViewOf, teamViewOf } from '../lib/views';
import { FinishSheet } from './FinishSheet';
import { StartSheet } from './StartSheet';
import { TimerBar } from './TimerBar';

const INTERACTION_THROTTLE_MS = 30_000;
const HOUR_MS = 3_600_000;

/**
 * Timer global (05 §3): bilah di atas semua halaman selama timer berjalan, lembar mulai dan selesai,
 * "simpan dulu yang sedang berjalan", pengingat istirahat, dan pengaman lupa mematikan. Dipasang
 * sekali di AppShell.
 */
export function TimerHost() {
  const { t, i18n } = useTranslation();
  const running = useRunningSession();
  const types = useActivityTypes();
  const cards = useAllCards();
  const doneColumns = useDoneColumns();
  const moveTo = useMoveTo();
  const takeUp = useTakeUp();
  const settings = useProductivitySettings();
  const actions = useTimerActions();
  const local = useTimerStore((s) => s.local);
  const patchLocal = useTimerStore((s) => s.patchLocal);
  const startRequest = useTimerStore((s) => s.startRequest);
  const clearStartRequest = useTimerStore((s) => s.clearStartRequest);
  const finishOpen = useTimerStore((s) => s.finishOpen);
  const setFinishOpen = useTimerStore((s) => s.setFinishOpen);
  const breaks = useTimerStore((s) => s.breaks);
  const timer = useRunningTimer();
  const { pathname, search } = useLocation();
  const params = new URLSearchParams(search);
  // Papan pribadi dan papan tim sudah menampilkan timernya sendiri di atas papan.
  const onTimerTab =
    pathname === '/focus'
      ? focusViewOf(params) === 'boards'
      : /^\/spaces\/[^/]+$/.test(pathname) && teamViewOf(params) === 'boards';

  const mine = localOf(local, running?.id);
  const idleMinutes = useIdleMinutes(running);
  // Diam selama istirahat memang seharusnya, jadi baru dihitung sejak fokusnya mulai lagi.
  const phase = timer?.phase;
  const idle = useIdleWatch(running, phase && phase.phase !== 'focus' ? null : idleMinutes, {
    since: running && phase ? phaseStart(running, phase.startSeconds) : running?.started_at,
  });
  useBreakPlan(running, mine.pausedAt, mine.confirmedAt);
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

  const now = timer?.now;
  const longCheck = useMemo(() => {
    if (!running || !settings || !now) return { state: 'ok' as const };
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
    actions
      .start({
        activityTypeId: request.activityTypeId as string,
        cardId: request.cardId,
        spaceId: request.spaceId,
        pomodoro: breaks,
        note: request.note ?? null,
      })
      .then(() => takeUp(request.cardId))
      .catch((error: unknown) => console.error('Timer gagal dimulai', error));
  }, [startRequest, running, immediate, actions, breaks, clearStartRequest, takeUp]);
  // Selain itu, lembar pilihan jenis dibuka (bila tidak ada sesi lain yang berjalan).
  const startSheetOpen = startRequest !== null && running === null && !immediate;

  const cardOf = (id: string | null | undefined) =>
    id ? cards?.find((c) => c.id === id) : undefined;

  const runningCard = cardOf(running?.card_id);
  const doneColumn =
    runningCard && runningCard.completed_at === null
      ? doneColumns?.get(runningCard.board_id)
      : undefined;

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
      {running && timer ? (
        <TimerBar
          timer={timer}
          alertOnly={onTimerTab}
          longCheck={longCheck}
          idleSince={idle.idleFrom && !idle.idleReturnedAt ? clockOf(idle.idleFrom) : null}
          maxHours={settings?.maxSessionHours ?? 4}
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
        description={t('focus.timer.endPreviousBody', { title: timer?.title ?? '' })}
        confirmLabel={t('focus.timer.endPreviousConfirm')}
        cancelLabel={t('focus.cancel')}
        onConfirm={() => void endPrevious()}
      />

      <StartSheet
        open={startSheetOpen}
        request={startRequest}
        types={types ?? []}
        card={cardOf(startRequest?.cardId)}
        onClose={clearStartRequest}
        onStart={async (options) => {
          // Permintaan dihapus dulu supaya dialog "akhiri sesi sebelumnya" tidak sempat muncul.
          clearStartRequest();
          await actions.start({ ...options, pomodoro: breaks });
          await takeUp(options.cardId);
        }}
      />

      <FinishSheet
        open={finishOpen && Boolean(running)}
        session={running ?? null}
        cardTitle={runningCard?.title}
        canComplete={doneColumn !== undefined}
        pausedAt={mine.pausedAt}
        pomodoro={settings?.pomodoro ?? null}
        onClose={() => setFinishOpen(false)}
        onSave={async (session, details, taskDone) => {
          await actions.finish(session, details);
          setFinishOpen(false);
          if (taskDone && runningCard && doneColumn) await moveTo(runningCard, doneColumn);
        }}
        onDiscard={async (session) => {
          await actions.discard(session);
          setFinishOpen(false);
        }}
      />
    </>
  );
}

/** Saat fase fokus atau istirahat yang sekarang dimulai; tidak berubah selama fasenya sama. */
function phaseStart(session: RowOf<'activity_sessions'>, startSeconds: number): string {
  const running = (session.paused_seconds + startSeconds) * 1000;
  return new Date(Date.parse(session.started_at) + running).toISOString();
}

/** Pengingat istirahat ikut rencana notifikasi, jadi di HP tetap muncul saat layarnya mati. */
function useBreakPlan(
  session: RowOf<'activity_sessions'> | null | undefined,
  pausedAt: string | null,
  confirmedAt: string | null,
) {
  const { t } = useTranslation();
  const settings = useProductivitySettings();
  const setItems = useBreakReminderStore((s) => s.setItems);
  const active = session?.source === 'pomodoro' && !pausedAt ? session : null;
  const { id, started_at, paused_seconds } = active ?? {};
  useEffect(() => {
    if (!id || !started_at || paused_seconds === undefined || !settings) {
      setItems([]);
      return;
    }
    // Setelah menjawab "Masih", timernya boleh jalan selama itu lagi.
    const confirmed = Date.parse(confirmedAt ?? started_at) - Date.parse(started_at);
    const hours = confirmed / HOUR_MS + settings.maxSessionHours;
    setItems(breakReminders({ id, started_at, paused_seconds }, settings.pomodoro, hours, t));
  }, [id, started_at, paused_seconds, confirmedAt, settings, setItems, t]);
}
