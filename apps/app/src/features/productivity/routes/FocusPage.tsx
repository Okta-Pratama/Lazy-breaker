import { useUndoable } from '@/shared/use-undoable';
import { can, type RowOf } from '@lazy-breaker/core';
import { Button, Skeleton } from '@lazy-breaker/ui';
import { ChartColumn, Settings2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { personalSpaceId } from '@/app/data/spaces';
import { SpaceSwitcher, useActiveSpace } from '@/features/spaces';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { BoardList } from '../components/BoardList';
import { ManualSheet, type ManualInput } from '../components/ManualSheet';
import { SessionSheet, type SessionPatch } from '../components/SessionSheet';
import { QuickStartBar, TimeLogList } from '../components/TimeLog';
import { useActivityTypes, useAllCards, useBoards, useDayOptions } from '../lib/hooks';
import { useManualCapMinutes } from '../lib/settings';
import { useCardSeconds } from '../lib/use-card-seconds';
import { useTimerStore } from '../lib/timer-store';
import { useMySessions } from '../lib/use-stats';

type View = 'log' | 'boards';
const views: View[] = ['log', 'boards'];

/**
 * Produktif ala Clockify + Trello (About #86): tab "Catatan waktu" (bar timer + sesi per hari,
 * bisa diubah) dan tab "Papan" (board tugas).
 */
export function Component() {
  const { t } = useTranslation();
  const { db, session } = useData();
  const [params, setParams] = useSearchParams();
  const view = views.find((v) => v === params.get('view')) ?? 'log';
  const active = useActiveSpace();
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
      <PageHeader
        title={t('focus.title')}
        description={t('focus.subtitle')}
        actions={
          <>
            <SpaceSwitcher />
            <Button asChild variant="outline">
              <Link to="/focus/stats">
                <ChartColumn aria-hidden="true" strokeWidth={1.75} />
                {t('focus.openStats')}
              </Link>
            </Button>
            {/* Di HP hanya ikon, jadi lingkaran: kapsul kosong membuatnya turun ke baris kedua. */}
            <Button asChild variant="outline" className="max-sm:size-11 max-sm:px-0">
              <Link to="/settings/productivity" aria-label={t('focus.settings.link')}>
                <Settings2 aria-hidden="true" strokeWidth={1.75} />
                <span className="hidden sm:inline">{t('common.settings')}</span>
              </Link>
            </Button>
          </>
        }
      />
      {notice ? (
        <p role="status" className="mt-3 rounded-md bg-secondary px-3 py-2 text-sm">
          {notice}
        </p>
      ) : null}

      {active?.kind === 'team' ? (
        <nav aria-label={t('focus.teamNav.label')} className="mt-4 flex flex-wrap gap-2">
          <span
            aria-current="page"
            className="flex min-h-11 items-center rounded-md border border-primary bg-accent px-5 text-sm font-medium text-accent-foreground"
          >
            {t('focus.teamNav.board')}
          </span>
          <Link
            to="/workspace"
            className="flex min-h-11 items-center rounded-md border border-input px-5 text-sm font-medium transition-colors duration-200 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {t('focus.teamNav.whiteboard')}
          </Link>
          <Link
            to={`/spaces/${active.space.id}/tracking`}
            className="flex min-h-11 items-center rounded-md border border-input px-5 text-sm font-medium transition-colors duration-200 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {t('focus.teamNav.tracking')}
          </Link>
        </nav>
      ) : null}

      <div className="mt-5">
        <QuickStartBar types={types} cards={cards} />
        {/* Catat manual dekat bar timer: di situlah pengguna sadar lupa menyalakannya. */}
        <p className="mt-2 text-sm text-muted-foreground">
          {t('focus.manual.prompt')}{' '}
          <button
            type="button"
            className="font-medium text-foreground underline underline-offset-4"
            onClick={() => {
              setNotice(null);
              setManualOpen(true);
            }}
          >
            {t('focus.manual.title')}
          </button>
        </p>
      </div>

      <div className="mt-5">
        <ChoiceGroup<View>
          name="focus-view"
          legend={t('focus.views.label')}
          variant="tabs"
          value={view}
          onChange={(next) => setParams(next === 'log' ? {} : { view: next }, { replace: true })}
          options={views.map((v) => ({ value: v, labelKey: `focus.views.${v}` }))}
        />
      </div>

      <div className="mt-5">
        {view === 'log' ? (
          <TimeLogList
            sessions={sessions}
            types={types}
            cards={cards}
            options={options}
            onEdit={setEditing}
          />
        ) : (
          <BoardList
            boards={boards}
            cards={cards}
            cardSeconds={cardSeconds}
            spaceId={active?.space.id}
            readOnly={!can(active?.role, 'edit_content', active?.kind)}
          />
        )}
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
