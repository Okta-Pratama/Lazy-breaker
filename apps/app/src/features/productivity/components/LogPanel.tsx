import { groupTimeLog, productiveDay, type RowOf } from '@lazy-breaker/core';
import { Button, EmptyState, Skeleton } from '@lazy-breaker/ui';
import { History } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { personalSpaceId } from '@/app/data/spaces';
import { useUndoable, useUndoableAction } from '@/shared/use-undoable';
import { useActivityTypes, useDayOptions } from '../lib/hooks';
import { useSessionNames } from '../lib/session-names';
import { formatSpent } from '../lib/spent';
import { useNow } from '../lib/use-now';
import { useMySessions } from '../lib/use-stats';
import { useRunningSession } from '../lib/use-timer';
import { ManualSheet, type ManualInput } from './ManualSheet';
import { RunningPanel } from './RunningPanel';
import { SessionSheet, type SessionPatch } from './SessionSheet';
import { StartForm } from './StartForm';
import { LogSection, OlderDays } from './TimeLog';

type Session = RowOf<'activity_sessions'>;

/** Tab "Fokus": timer dan catatan waktu milikku. `inTeam` = ruang tim sedang dipilih. */
export function LogPanel({ inTeam }: { inTeam: boolean }) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const running = useRunningSession();
  const sessions = useMySessions();
  const types = useActivityTypes();
  const names = useSessionNames();
  const options = useDayOptions();
  const now = useNow();
  const sessionsRepo = useRepository('activity_sessions');
  const undoable = useUndoableAction();
  const undoableDelete = useUndoable();
  const [manualOpen, setManualOpen] = useState(false);
  const [editing, setEditing] = useState<Session | null>(null);
  const days = useMemo(
    () => (sessions && options ? groupTimeLog(sessions, options, now) : []),
    [sessions, options, now],
  );

  const saveManual = async (input: ManualInput) => {
    if (!sessionsRepo || !session || !names) return;
    const spaceId = await personalSpaceId(db, session.userId);
    if (!spaceId) return;
    const seconds = Math.round((input.endedAt.getTime() - input.startedAt.getTime()) / 1000);
    const row = {
      space_id: spaceId,
      device_id: null,
      activity_type_id: input.activityTypeId,
      card_id: null,
      book_id: null,
      whiteboard_id: null,
      source: 'manual' as const,
      started_at: input.startedAt.toISOString(),
      ended_at: input.endedAt.toISOString(),
      paused_seconds: 0,
      active_seconds: seconds,
      note: input.note,
      focus_rating: null,
      idle_seconds: 0,
      idle_kept_seconds: 0,
    };
    await undoable(
      t('focus.manual.saved', { title: names(row).title, time: formatSpent(seconds, t) }),
      ['activity_sessions'],
      async () => {
        await sessionsRepo.create(row);
      },
    );
    setManualOpen(false);
  };

  const saveEdit = async (row: Session, patch: SessionPatch) => {
    if (!sessionsRepo) return;
    await undoable(t('focus.log.saved'), ['activity_sessions'], async () => {
      await sessionsRepo.update(row.id, patch);
    });
    setEditing(null);
  };

  const remove = async (row: Session) => {
    if (!sessionsRepo || !names) return;
    await undoableDelete(names(row).title, ['activity_sessions'], () =>
      sessionsRepo.softDelete(row.id),
    );
    setEditing(null);
  };

  if (!sessions || !types || !options || !names || running === undefined) {
    return <Skeleton className="h-32 w-full" aria-busy="true" />;
  }

  // Yang terakhir dicatat sendiri; membaca buku mencatat jenisnya otomatis.
  const latest = sessions
    .filter((s) => s.source !== 'reader' && types.some((x) => x.id === s.activity_type_id))
    .reduce<Session | null>((a, b) => (a && a.started_at > b.started_at ? a : b), null);
  const typeId =
    latest?.activity_type_id ?? types.find((x) => x.is_productive)?.id ?? types[0]?.id ?? '';

  const today = productiveDay(now, options);
  const [last, ...older] = days.filter((d) => d.day !== today);
  const log = { names, options, onEdit: setEditing };
  const byHand = (
    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
      {t('focus.manual.prompt')}
      <Button
        variant="link"
        size="link"
        className="my-0 text-foreground hover:underline"
        onClick={() => setManualOpen(true)}
      >
        {t('focus.manual.title')}
      </Button>
    </p>
  );

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
        <div className="flex min-w-0 flex-col gap-10">
          {running ? <RunningPanel /> : <StartForm types={types} typeId={typeId} />}
          {days.length > 0 ? (
            <>
              <LogSection
                group={days.find((d) => d.day === today) ?? { day: today, seconds: 0, entries: [] }}
                today={today}
                {...log}
              >
                {byHand}
                {inTeam ? (
                  <p className="text-sm text-muted-foreground">{t('focus.log.ownOnly')}</p>
                ) : null}
              </LogSection>
              {last ? <LogSection group={last} today={today} {...log} /> : null}
            </>
          ) : null}
        </div>
        {days.length === 0 ? (
          <EmptyState
            className="py-6"
            icon={History}
            title={t('focus.log.emptyTitle')}
            description={t('focus.log.emptyDescription')}
          >
            {byHand}
          </EmptyState>
        ) : null}
        {older.length > 0 ? <OlderDays days={older} {...log} /> : null}
      </div>
      <ManualSheet
        open={manualOpen}
        types={types}
        typeId={typeId}
        options={options}
        onClose={() => setManualOpen(false)}
        onSave={saveManual}
      />
      <SessionSheet
        session={editing}
        types={types}
        options={options}
        onClose={() => setEditing(null)}
        onSave={saveEdit}
        onDelete={remove}
      />
    </>
  );
}
