import { Button, Skeleton } from '@lazy-breaker/ui';
import { Settings2 } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useSearchParams } from 'react-router';
import { ReadingPanel } from '@/features/books';
import { SchedulePanel } from '@/features/schedule';
import { MyInvites, useMySpaces } from '@/features/spaces';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { settingsPath } from '@/shared/settings-sections';
import { PageHeader, PAGE_CLASS } from '@/shared/Page';
import type { BackState } from '@/shared/use-back-to';
import { ShelfPanel } from '../components/ShelfPanel';
import { TasksPanel } from '../components/TasksPanel';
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
  const settings = view === 'schedule' ? 'prayer' : 'focus';
  // Di PC tombol milik isi tab duduk di kepala halaman; diisi lewat portal.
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
        section={t(`focus.views.${view}`)}
        actions={
          <>
            <div ref={setActions} className="hidden items-center gap-3 empty:hidden lg:flex" />
            <Button
              asChild
              variant="outline"
              size="icon"
              className="max-sm:-mr-3 max-sm:border-transparent max-sm:bg-transparent"
            >
              <Link
                to={settingsPath(settings)}
                state={back}
                aria-label={t('settings.open', { name: t(`settings.sections.${settings}`) })}
              >
                <Settings2 aria-hidden="true" className="size-5" strokeWidth={1.75} />
              </Link>
            </Button>
          </>
        }
      />
      <MyInvites />
      {/* Di layar bersidebar bagiannya dipilih di sidebar (About #258). */}
      <div className="mt-4 sm:hidden">
        <ChoiceGroup
          variant="tabs"
          className="[&>label]:px-1"
          name="focus-view"
          legend={t('focus.views.label')}
          value={view}
          onChange={(next) =>
            setParams(next === 'schedule' ? {} : { view: next }, { replace: true })
          }
          options={FOCUS_VIEWS.map((v) => ({ value: v, labelKey: `focus.views.${v}` }))}
        />
      </div>

      <div className="mt-4 sm:mt-6">
        {personal ? (
          <Suspense fallback={<Skeleton className="h-32 w-full" />}>
            {view === 'schedule' ? <SchedulePanel actions={actions} /> : null}
            {view === 'boards' ? <TasksPanel mine={personal} /> : null}
            {view === 'books' ? (
              <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
                <ShelfPanel mine={personal} />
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
