import { Skeleton } from '@lazy-breaker/ui';
import { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useSearchParams } from 'react-router';
import { ReadingPanel } from '@/features/books';
import { NotebooksPanel } from '@/features/notebooks';
import { SchedulePanel } from '@/features/schedule';
import { MyInvites, SpaceSwitcher, TeamPanel, useActiveSpace } from '@/features/spaces';
import { WhiteboardsPanel } from '@/features/workspace';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { PAGE_CLASS } from '@/shared/Page';
import { useDocumentTitle } from '@/shared/use-document-title';
import { FocusSettingsButton } from '../components/FocusSettingsButton';
import { LogPanel } from '../components/LogPanel';
import { TasksPanel } from '../components/TasksPanel';
import { TeamSchedule } from '../components/TeamSchedule';
import { useTimerStore } from '../lib/timer-store';
import { focusViewOf, focusViews, type FocusView } from '../lib/views';

/**
 * Produktif: satu pintu untuk jadwal, timer, papan tugas, buku, dan ruang tim (About #166, #172).
 * Jadwal, Tugas, papan tulis, dan Tim mengikuti ruang aktif; Fokus dan Bacaan selalu milikku.
 */
export function Component() {
  const { t } = useTranslation();
  useDocumentTitle(t('focus.title'));
  const [params, setParams] = useSearchParams();
  const { pathname, search } = useLocation();
  const here = `${pathname}${search}`;
  const active = useActiveSpace();
  const team = active?.kind === 'team';
  const view = focusViewOf(params, team);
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
      {/* Di HP nama ruangnya satu baris kecil di bawah judul; di PC tombol di sampingnya. */}
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[1fr_auto_auto]">
        <h1 className="text-2xl leading-[1.2] font-semibold tracking-tight">{t('focus.title')}</h1>
        <SpaceSwitcher className="max-sm:order-1" />
        <FocusSettingsButton active={active} view={view} back={here} />
      </header>
      <MyInvites />
      <div className="mt-4 flex items-center justify-between gap-6 sm:mt-6">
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
            {view === 'boards' ? <TasksPanel key={active.space.id} active={active} /> : null}
            {view === 'books' ? (
              <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
                <div className="flex min-w-0 flex-col gap-10">
                  <NotebooksPanel />
                  <WhiteboardsPanel />
                </div>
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
