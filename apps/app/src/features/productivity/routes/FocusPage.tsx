import { Skeleton } from '@lazy-breaker/ui';
import { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { ReadingPanel } from '@/features/books';
import { NotebooksPanel } from '@/features/notebooks';
import { SchedulePanel } from '@/features/schedule';
import { MyInvites, SpaceSwitcher, TeamPanel, useActiveSpace } from '@/features/spaces';
import { WhiteboardsPanel } from '@/features/workspace';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { PAGE_CLASS } from '@/shared/Page';
import { BoardsPanel } from '../components/BoardsPanel';
import { FocusSettingsButton } from '../components/FocusSettingsButton';
import { LogPanel } from '../components/LogPanel';
import { TeamSchedule } from '../components/TeamSchedule';
import { useTimerStore } from '../lib/timer-store';
import { focusViewOf, focusViews, type FocusView } from '../lib/views';

/**
 * Produktif: satu pintu untuk jadwal, timer, papan tugas, buku, dan ruang tim (About #166, #172).
 * Jadwal, Tugas, papan tulis, dan Tim mengikuti ruang aktif; Fokus dan Bacaan selalu milikku.
 */
export function Component() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const active = useActiveSpace();
  const team = active?.kind === 'team';
  const view = focusViewOf(params, team);
  // Papan tulis dibuat dari tombol yang sama dengan buku.
  const [newBoard, setNewBoard] = useState(false);
  // Di PC tombol milik isi tab duduk sebaris dengan tabnya; isinya diisi lewat portal.
  const [actions, setActions] = useState<HTMLElement | null>(null);

  // `/focus?start=25` dari layar blokir: buka lembar mulai sesi, lalu hapus parameternya.
  const requestStart = useTimerStore((s) => s.requestStart);
  const startParam = params.get('start');
  useEffect(() => {
    if (startParam === null) return;
    requestStart({ cardId: null, activityTypeId: null, spaceId: null, immediate: false });
    setParams({ view: 'log' }, { replace: true });
  }, [startParam, requestStart, setParams]);

  return (
    <div className={PAGE_CLASS}>
      {/* Di HP pemilih ruang punya baris sendiri selebar layar; di PC sejajar judul. */}
      <header className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 sm:grid-cols-[1fr_auto_auto]">
        <h1 className="text-2xl leading-[1.2] font-semibold tracking-tight">{t('focus.title')}</h1>
        <SpaceSwitcher className="max-sm:order-1 max-sm:col-span-2 max-sm:w-full" />
        <FocusSettingsButton active={active} view={view} />
      </header>
      <MyInvites />
      <div className="mt-3 flex items-center justify-between gap-6 sm:mt-6">
        <div className="min-w-0 max-sm:flex-1">
          <ChoiceGroup<FocusView>
            name="focus-view"
            legend={t('focus.views.label')}
            variant="tabs"
            // Lima tab harus muat di layar 320px, juga dalam bahasa Inggris.
            className="max-sm:[&>label]:px-1"
            value={view}
            onChange={(next) =>
              setParams(next === 'schedule' ? {} : { view: next }, { replace: true })
            }
            options={focusViews(team).map((v) => ({ value: v, labelKey: `focus.views.${v}` }))}
          />
        </div>
        <div ref={setActions} className="hidden shrink-0 items-center gap-3 lg:flex" />
      </div>

      <div className="mt-4 sm:mt-6">
        {active ? (
          <Suspense fallback={<Skeleton className="h-32 w-full" />}>
            {view === 'schedule' && !team ? <SchedulePanel actions={actions} /> : null}
            {view === 'schedule' && team ? (
              <TeamSchedule key={active.space.id} active={active} actions={actions} />
            ) : null}
            {view === 'log' ? <LogPanel inTeam={team} /> : null}
            {view === 'boards' ? <BoardsPanel active={active} /> : null}
            {view === 'books' ? (
              <div className="flex flex-col gap-10 sm:gap-12">
                <NotebooksPanel onNewBoard={() => setNewBoard(true)} />
                <WhiteboardsPanel creating={newBoard} onCreatingChange={setNewBoard} />
                <ReadingPanel />
              </div>
            ) : null}
            {view === 'team' ? <TeamPanel key={active.space.id} mine={active} /> : null}
          </Suspense>
        ) : (
          <Skeleton className="h-32 w-full" aria-busy="true" />
        )}
      </div>
    </div>
  );
}
