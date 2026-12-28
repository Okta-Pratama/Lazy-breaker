import { Button, Skeleton } from '@lazy-breaker/ui';
import { Settings2 } from 'lucide-react';
import { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useSearchParams } from 'react-router';
import { NotebooksPanel } from '@/features/notebooks';
import { SpaceBadge, TeamPanel, type MySpace } from '@/features/spaces';
import { WhiteboardsPanel } from '@/features/workspace';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { PageHeader, PAGE_CLASS } from '@/shared/Page';
import type { BackState } from '@/shared/use-back-to';
import { SpaceBoard, type WhoFilter } from './SpaceBoard';
import { TeamSchedule } from './TeamSchedule';
import { ViewTabs } from './ViewTabs';
import { useTeamBoard } from '../lib/use-team-board';
import { TEAM_VIEWS, teamViewOf } from '../lib/views';

const WHO: readonly WhoFilter[] = ['all', 'mine', 'free'];

/** Halaman satu tim: tugas, rapat, buku, dan anggotanya. */
export function TeamHome({ mine }: { mine: MySpace }) {
  const { t } = useTranslation();
  useTeamBoard(mine);
  const [params, setParams] = useSearchParams();
  const { pathname, search } = useLocation();
  const view = teamViewOf(params);
  const [actions, setActions] = useState<HTMLElement | null>(null);
  const [who, setWho] = useState<WhoFilter>('all');
  const back: BackState = { back: `${pathname}${search}` };
  const { name, id } = mine.space;

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        compact
        documentTitle={name}
        title={
          <span className="flex items-center gap-3">
            <SpaceBadge space={mine.space} />
            <span className="min-w-0">{name}</span>
          </span>
        }
        actions={
          <Button
            asChild
            variant="outline"
            size="icon"
            className="max-sm:-mr-3 max-sm:border-transparent max-sm:bg-transparent"
          >
            <Link
              to={`/spaces/${id}/settings`}
              state={back}
              aria-label={t('focus.settings.ofSpace', { name })}
            >
              <Settings2 aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </Link>
          </Button>
        }
      />
      <ViewTabs
        name="team-view"
        legend={t('spaces.views.label')}
        value={view}
        onChange={(next) => setParams(next === 'boards' ? {} : { view: next }, { replace: true })}
        options={TEAM_VIEWS.map((v) => ({ value: v, labelKey: `spaces.views.${v}` }))}
        actionsRef={setActions}
      />

      <div className="mt-4 sm:mt-6">
        <Suspense fallback={<Skeleton className="h-32 w-full" />}>
          {view === 'boards' ? (
            <SpaceBoard
              mine={mine}
              who={who}
              onWhoReset={() => setWho('all')}
              lead={
                <div className="max-sm:min-w-56 max-sm:flex-1">
                  <ChoiceGroup<WhoFilter>
                    name="team-who"
                    legend={t('focus.who.label')}
                    variant="tabs"
                    // Pilihan terakhir paling panjang: dua baris, tidak pernah tiga.
                    className="max-sm:[&>label]:px-1 [&>label:last-child]:min-w-22"
                    value={who}
                    onChange={setWho}
                    options={WHO.map((v) => ({ value: v, labelKey: `focus.who.${v}` }))}
                  />
                </div>
              }
            />
          ) : null}
          {view === 'meetings' ? <TeamSchedule mine={mine} actions={actions} /> : null}
          {view === 'books' ? (
            <div className="flex min-w-0 flex-col gap-10">
              <NotebooksPanel mine={mine} />
              <WhiteboardsPanel mine={mine} />
            </div>
          ) : null}
          {view === 'people' ? <TeamPanel mine={mine} /> : null}
        </Suspense>
      </div>
    </div>
  );
}
