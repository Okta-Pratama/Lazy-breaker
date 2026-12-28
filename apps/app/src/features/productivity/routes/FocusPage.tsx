import { Button, Skeleton } from '@lazy-breaker/ui';
import { Settings2 } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useSearchParams } from 'react-router';
import { ReadingPanel } from '@/features/books';
import { NotebooksPanel } from '@/features/notebooks';
import { SchedulePanel } from '@/features/schedule';
import { MyInvites, useMySpaces } from '@/features/spaces';
import { WhiteboardsPanel } from '@/features/workspace';
import { PageHeader, PAGE_CLASS } from '@/shared/Page';
import type { BackState } from '@/shared/use-back-to';
import { TasksPanel } from '../components/TasksPanel';
import { ViewTabs } from '../components/ViewTabs';
import { useTimerStore } from '../lib/timer-store';
import { FOCUS_VIEWS, focusViewOf } from '../lib/views';

/**
 * Produktif: jadwal, tugas beserta timernya, dan buku milikku. Tugas dan rapat dari tim ikut tampil
 * dengan nama timnya; pekerjaan tim selebihnya ada di halaman tim itu (About #243, #244).
 */
export function Component() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { pathname, search } = useLocation();
  const personal = useMySpaces()?.find((s) => s.kind === 'personal');
  const view = focusViewOf(params);
  // Di PC tombol milik isi tab duduk sebaris dengan tabnya; isinya diisi lewat portal.
  const [actions, setActions] = useState<HTMLElement | null>(null);

  // `/focus?start=25` dari layar blokir: buka lembar mulai sesi, lalu hapus parameternya.
  const requestStart = useTimerStore((s) => s.requestStart);
  const startParam = params.get('start');
  useEffect(() => {
    if (startParam === null) return;
    requestStart({ cardId: null, activityTypeId: null, spaceId: null, immediate: false });
    setParams({ view: 'boards' }, { replace: true });
  }, [startParam, requestStart, setParams]);

  const back: BackState = { back: `${pathname}${search}` };
  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        compact
        title={t('focus.title')}
        actions={
          <Button
            asChild
            variant="outline"
            size="icon"
            className="max-sm:-mr-3 max-sm:border-transparent max-sm:bg-transparent"
          >
            <Link
              to={`/settings/productivity${view === 'boards' ? '#focus-settings' : ''}`}
              state={back}
              aria-label={t('focus.settings.title')}
            >
              <Settings2 aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </Link>
          </Button>
        }
      />
      <MyInvites />
      <ViewTabs
        name="focus-view"
        legend={t('focus.views.label')}
        value={view}
        onChange={(next) => setParams(next === 'schedule' ? {} : { view: next }, { replace: true })}
        options={FOCUS_VIEWS.map((v) => ({ value: v, labelKey: `focus.views.${v}` }))}
        actionsRef={setActions}
      />

      <div className="mt-4 sm:mt-6">
        {personal ? (
          <Suspense fallback={<Skeleton className="h-32 w-full" />}>
            {view === 'schedule' ? <SchedulePanel actions={actions} /> : null}
            {view === 'boards' ? <TasksPanel mine={personal} /> : null}
            {view === 'books' ? (
              <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
                <div className="flex min-w-0 flex-col gap-10">
                  <NotebooksPanel mine={personal} />
                  <WhiteboardsPanel mine={personal} />
                </div>
                <ReadingPanel />
              </div>
            ) : null}
          </Suspense>
        ) : (
          <Skeleton className="h-32 w-full" aria-busy="true" />
        )}
      </div>
    </div>
  );
}
