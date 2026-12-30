import { can } from '@lazy-breaker/core';
import { Button, cn, Skeleton } from '@lazy-breaker/ui';
import { Settings2 } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import {
  isTeamPanelOpen,
  MemberFaces,
  SpaceBadge,
  TeamPanel,
  type MySpace,
} from '@/features/spaces';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { PageHeader } from '@/shared/Page';
import { ShelfPanel } from './ShelfPanel';
import { SpaceBoard } from './SpaceBoard';
import { TeamSchedule } from './TeamSchedule';
import { TeamTimer } from './TeamTimer';
import { useTeamBoard } from '../lib/use-team-board';
import { TEAM_VIEWS, teamViewOf } from '../lib/views';

// Dimuat saat tabnya dibuka: isian uang dan notanya tidak ikut memberatkan papan tugas.
const TeamMoneyPanel = lazy(async () => ({
  default: (await import('@/features/team-money')).TeamMoneyPanel,
}));

/**
 * Halaman satu tim, selebar layar: tugas, rapat, buku, atau keuangannya. Di layar bersidebar bagiannya dipilih
 * di sidebar; di HP lewat baris tab. Anggota dan pengaturan ada di panel kanan (About #248).
 */
export function TeamHome({ mine }: { mine: MySpace }) {
  const { t } = useTranslation();
  useTeamBoard(mine);
  const [params, setParams] = useSearchParams();
  const view = teamViewOf(params);
  // Tombol milik isi halaman duduk di kepala halaman; diisi lewat portal.
  const [actions, setActions] = useState<HTMLElement | null>(null);
  const { name, id } = mine.space;

  const togglePanel = (open: boolean) => {
    const next = new URLSearchParams(params);
    next.delete('panel');
    if (next.get('view') === 'people') next.delete('view');
    if (open) next.set('panel', 'people');
    setParams(next, { replace: true, preventScrollReset: true });
  };

  // Jarak tepinya sama dengan `PAGE_CLASS`: papan melebar sampai tepi layar sebesar jarak itu.
  return (
    <div className="w-full px-5 py-6 sm:px-10 sm:py-8 lg:px-14">
      <PageHeader
        compact
        documentTitle={name}
        section={t(`spaces.views.${view}`)}
        title={
          <span className="flex items-center gap-3">
            <SpaceBadge space={mine.space} />
            <span className="min-w-0">{name}</span>
          </span>
        }
        actions={
          <>
            <div ref={setActions} className="flex items-center gap-2 empty:hidden sm:gap-3" />
            <Button
              variant="outline"
              className="h-11 gap-3 px-1.5 py-0 sm:pr-3"
              aria-label={t('spaces.panel.open', { name })}
              aria-haspopup="dialog"
              onClick={() => togglePanel(true)}
            >
              <MemberFaces spaceId={id} />
              <Settings2 aria-hidden="true" className="size-5 max-sm:hidden" strokeWidth={1.75} />
            </Button>
          </>
        }
      />
      <div className="mt-4 sm:hidden">
        <ChoiceGroup
          variant="tabs"
          className="[&>label]:px-1"
          name="team-view"
          legend={t('spaces.views.label')}
          value={view}
          onChange={(next) => setParams(next === 'boards' ? {} : { view: next }, { replace: true })}
          options={TEAM_VIEWS.map((v) => ({ value: v, labelKey: `spaces.views.${v}` }))}
        />
      </div>

      <div className={cn('mt-4 sm:mt-6', view === 'meetings' && 'max-w-[1280px]')}>
        <Suspense fallback={<Skeleton className="h-32 w-full" />}>
          {view === 'boards' ? (
            <div className="flex flex-col gap-4 sm:gap-6">
              {can(mine.role, 'use_timer') ? <TeamTimer spaceId={id} /> : null}
              <div className="min-w-0">
                <SpaceBoard mine={mine} actions={actions} />
              </div>
            </div>
          ) : null}
          {view === 'meetings' ? <TeamSchedule mine={mine} actions={actions} /> : null}
          {view === 'books' ? <ShelfPanel mine={mine} /> : null}
          {view === 'money' ? <TeamMoneyPanel mine={mine} actions={actions} /> : null}
        </Suspense>
      </div>
      <Suspense>
        <TeamPanel mine={mine} open={isTeamPanelOpen(params)} onClose={() => togglePanel(false)} />
      </Suspense>
    </div>
  );
}
