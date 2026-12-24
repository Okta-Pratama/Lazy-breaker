import { useUndoable } from '@/shared/use-undoable';
import { can, type RowOf } from '@lazy-breaker/core';
import { Skeleton } from '@lazy-breaker/ui';
import { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { personalSpaceId } from '@/app/data/spaces';
import { MyInvites, SpaceSwitcher, TeamPanel, useActiveSpace } from '@/features/spaces';
import { WhiteboardsPanel } from '@/features/workspace';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { PAGE_CLASS } from '@/shared/Page';
import { BoardList } from '../components/BoardList';
import { FocusSettingsButton } from '../components/FocusSettingsButton';
import { ManualSheet, type ManualInput } from '../components/ManualSheet';
import { SessionSheet, type SessionPatch } from '../components/SessionSheet';
import { QuickStartBar, TimeLogList } from '../components/TimeLog';
import { useActivityTypes, useAllCards, useBoards, useDayOptions } from '../lib/hooks';
import { useManualCapMinutes } from '../lib/settings';
import { useCardSeconds } from '../lib/use-card-seconds';
import { useTimerStore } from '../lib/timer-store';
import { useMySessions } from '../lib/use-stats';

type View = 'log' | 'boards' | 'whiteboards' | 'team';
const personalViews: View[] = ['log', 'boards', 'whiteboards'];
const teamViews: View[] = [...personalViews, 'team'];

/**
 * Produktif: satu pintu untuk timer, papan tugas, papan tulis, dan ruang tim (About #166). Tab
 * Tugas, Papan tulis, dan Tim mengikuti ruang aktif; tab Fokus selalu catatan waktu milikku.
 */
export function Component() {
  const { t } = useTranslation();
  const { db, session } = useData();
  const [params, setParams] = useSearchParams();
  const active = useActiveSpace();
  const views = active?.kind === 'team' ? teamViews : personalViews;
  const view = views.find((v) => v === params.get('view')) ?? 'log';
  const spaceBoards = useBoards(active?.space.id);
  // Hasil kueri lama (ruang sebelumnya) masih terpakai sesaat setelah berganti ruang; saring lagi
  // supaya board ruang lain tidak sempat tampil.
  const boards = active ? spaceBoards?.filter((b) => b.space_id === active.space.id) : undefined;
  const cards = useAllCards();
  const sessions = useMySessions();
  const cardSeconds = useCardSeconds();
  const [manualOpen, setManualOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const undoable = useUndoable();
  const [editing, setEditing] = useState<RowOf<'activity_sessions'> | null>(null);
  const types = useActivityTypes();
  const options = useDayOptions();
  const capMinutes = useManualCapMinutes();
  const sessionsRepo = useRepository('activity_sessions');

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

  // `/focus?start=25` dari layar blokir Lazy Guard: buka lembar mulai sesi, lalu hapus parameter.
  const requestStart = useTimerStore((s) => s.requestStart);
  const startParam = params.get('start');
  useEffect(() => {
    if (startParam === null) return;
    requestStart({ cardId: null, activityTypeId: null, spaceId: null, immediate: false });
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('start');
        return next;
      },
      { replace: true },
    );
  }, [startParam, requestStart, setParams]);

  const deleteSession = async (row: RowOf<'activity_sessions'>) => {
    if (!sessionsRepo) return;
    await undoable(t('focus.log.entry'), ['activity_sessions'], () =>
      sessionsRepo.softDelete(row.id),
    );
    setEditing(null);
  };

  if (!boards || !cards || !sessions || !types || !options) {
    return (
      <div className={PAGE_CLASS} aria-busy="true">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-32 w-full" />
      </div>
    );
  }

  return (
    <div className={PAGE_CLASS}>
      {/* Di HP pemilih ruang punya baris sendiri selebar layar; di PC sejajar judul. */}
      <header className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 sm:grid-cols-[1fr_auto_auto]">
        <h1 className="text-2xl leading-[1.2] font-semibold tracking-tight">{t('focus.title')}</h1>
        <SpaceSwitcher className="max-sm:order-1 max-sm:col-span-2 max-sm:w-full" />
        <FocusSettingsButton active={active} />
      </header>
      <MyInvites />
      <div className="mt-3 sm:mt-6">
        <ChoiceGroup<View>
          name="focus-view"
          legend={t('focus.views.label')}
          variant="tabs"
          value={view}
          onChange={(next) => setParams(next === 'log' ? {} : { view: next }, { replace: true })}
          options={views.map((v) => ({ value: v, labelKey: `focus.views.${v}` }))}
        />
      </div>
      {notice ? (
        <p role="status" className="mt-4 rounded-md bg-secondary px-3 py-2 text-sm">
          {notice}
        </p>
      ) : null}

      <div className="mt-5 sm:mt-6">
        {view === 'log' ? (
          <>
            <QuickStartBar types={types} cards={cards} />
            <div className="mt-7 sm:mt-10">
              <TimeLogList
                sessions={sessions}
                types={types}
                cards={cards}
                options={options}
                ownOnly={active?.kind === 'team'}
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
          </>
        ) : null}
        {view === 'boards' ? (
          <BoardList
            boards={boards}
            cards={cards}
            cardSeconds={cardSeconds}
            timeZone={options.timeZone}
            spaceId={active?.space.id}
            readOnly={!can(active?.role, 'edit_content', active?.kind)}
          />
        ) : null}
        <Suspense fallback={<Skeleton className="h-32 w-full" />}>
          {view === 'whiteboards' ? <WhiteboardsPanel /> : null}
          {view === 'team' && active ? <TeamPanel key={active.space.id} mine={active} /> : null}
        </Suspense>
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
    </div>
  );
}
