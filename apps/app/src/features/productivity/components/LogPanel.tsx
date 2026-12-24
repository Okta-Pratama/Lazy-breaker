import type { RowOf } from '@lazy-breaker/core';
import { Skeleton } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { personalSpaceId } from '@/app/data/spaces';
import { useUndoable } from '@/shared/use-undoable';
import { useActivityTypes, useAllCards, useDayOptions } from '../lib/hooks';
import { useManualCapMinutes } from '../lib/settings';
import { useMySessions } from '../lib/use-stats';
import { ManualSheet, type ManualInput } from './ManualSheet';
import { SessionSheet, type SessionPatch } from './SessionSheet';
import { QuickStartBar, TimeLogList } from './TimeLog';

/** Tab "Fokus": timer dan catatan waktu milikku. `inTeam` = ruang tim sedang dipilih. */
export function LogPanel({ inTeam }: { inTeam: boolean }) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const cards = useAllCards();
  const sessions = useMySessions();
  const types = useActivityTypes();
  const options = useDayOptions();
  const capMinutes = useManualCapMinutes();
  const sessionsRepo = useRepository('activity_sessions');
  const undoable = useUndoable();
  const [manualOpen, setManualOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<RowOf<'activity_sessions'> | null>(null);

  const saveManual = async (input: ManualInput) => {
    if (!sessionsRepo || !session) return;
    const spaceId = await personalSpaceId(db, session.userId);
    if (!spaceId) return;
    const seconds = input.durationMinutes * 60;
    await sessionsRepo.create({
      space_id: spaceId,
      device_id: null,
      activity_type_id: input.activityTypeId,
      card_id: null,
      book_id: null,
      whiteboard_id: null,
      source: 'manual',
      started_at: input.startedAt.toISOString(),
      ended_at: new Date(input.startedAt.getTime() + seconds * 1000).toISOString(),
      paused_seconds: 0,
      active_seconds: seconds,
      note: input.note,
      focus_rating: null,
      idle_seconds: 0,
      idle_kept_seconds: 0,
    });
    setManualOpen(false);
    setNotice(t('focus.manual.saved'));
  };

  const saveEdit = async (row: RowOf<'activity_sessions'>, patch: SessionPatch) => {
    if (!sessionsRepo) return;
    await sessionsRepo.update(row.id, patch);
    setEditing(null);
    setNotice(t('focus.log.saved'));
  };

  const deleteSession = async (row: RowOf<'activity_sessions'>) => {
    if (!sessionsRepo) return;
    await undoable(t('focus.log.entry'), ['activity_sessions'], () =>
      sessionsRepo.softDelete(row.id),
    );
    setEditing(null);
  };

  if (!cards || !sessions || !types || !options) {
    return <Skeleton className="h-32 w-full" aria-busy="true" />;
  }

  return (
    <>
      {notice ? (
        <p role="status" className="mb-4 rounded-md bg-secondary px-3 py-2 text-sm">
          {notice}
        </p>
      ) : null}
      <QuickStartBar types={types} cards={cards} />
      <div className="mt-7 sm:mt-10">
        <TimeLogList
          sessions={sessions}
          types={types}
          cards={cards}
          options={options}
          ownOnly={inTeam}
          onEdit={setEditing}
          afterFirst={
            <p className="text-sm text-muted-foreground">
              {t('focus.manual.prompt')}{' '}
              <button
                type="button"
                className="font-medium text-foreground underline-offset-4 hover:underline"
                onClick={() => {
                  setNotice(null);
                  setManualOpen(true);
                }}
              >
                {t('focus.manual.title')}
              </button>
            </p>
          }
        />
      </div>
      <ManualSheet
        open={manualOpen}
        types={types}
        options={options}
        capMinutes={capMinutes}
        onClose={() => setManualOpen(false)}
        onSave={saveManual}
      />
      <SessionSheet
        session={editing}
        types={types}
        options={options}
        cardTitle={cards.find((c) => c.id === editing?.card_id)?.title ?? null}
        onClose={() => setEditing(null)}
        onSave={saveEdit}
        onDelete={deleteSession}
      />
    </>
  );
}
