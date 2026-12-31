import { EmptyState, Skeleton } from '@lazy-breaker/ui';
import type { RowOf } from '@lazy-breaker/core';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { Page, PAGE_CLASS } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import { TrailPicture } from '@/shared/pictures/TrailPicture';
import { ChooseAnchor } from '../components/ChooseAnchor';
import { EditSchedule } from '../components/EditSchedule';
import { NewSchedule } from '../components/NewSchedule';
import { ScheduleDetail } from '../components/ScheduleDetail';
import { StepsEditor } from '../components/StepsEditor';
import type { ScheduleRepos } from '../lib/actions';
import { useScheduleContext, useScheduleRows } from '../lib/hooks';
import { currentLocalDay } from '../lib/time';

function useScheduleRepos(): ScheduleRepos | null {
  const events = useRepository('events');
  const exceptions = useRepository('event_exceptions');
  return useMemo(
    () => (events && exceptions ? { events, exceptions } : null),
    [events, exceptions],
  );
}

function Loading() {
  return (
    <div className={PAGE_CLASS} aria-busy="true">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  );
}

function NotFound({ title }: { title: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const home = useBackTo('/schedule');
  return (
    <Page picture={<TrailPicture />} title={title} backTo={home}>
      <EmptyState
        title={t('schedule.detail.notFound')}
        description={t('schedule.detail.notFoundHint')}
        action={{
          label: t('schedule.detail.toList'),
          onClick: () => void navigate('/focus?view=schedule'),
        }}
      />
    </Page>
  );
}

/** `/schedule/new`; `?kind=sleep` untuk jam tidur, `?kind=chain` untuk persiapan. */
export function NewSchedulePage() {
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const repos = useScheduleRepos();
  const [params] = useSearchParams();
  const kind = params.get('kind');
  if (!rows || !ctx) return <Loading />;
  if (kind === 'chain') {
    const today = currentLocalDay(new Date(), ctx.timeZone, ctx.dayStart);
    return <ChooseAnchor events={rows.events} today={today} />;
  }
  const sleep = kind === 'sleep';
  // key: isian awalnya dihitung sekali saat dibuka, jadi pindah formulir berarti membukanya lagi.
  return <NewSchedule key={String(sleep)} {...{ sleep, rows, ctx, repos }} />;
}

/** `/schedule/:id?date=`; `&edit=1` langsung membuka formulirnya. */
export function ScheduleDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const repos = useScheduleRepos();
  const [leaving, setLeaving] = useState<RowOf<'events'> | null>(null);
  if (!rows || !ctx) return <Loading />;
  // Yang sedang dihapus tetap tampil sampai halamannya ditinggalkan, supaya tidak sempat terbaca
  // "tidak ditemukan".
  const event = rows.events.find((e) => e.id === id) ?? (leaving?.id === id ? leaving : undefined);
  if (!event) return <NotFound title={t('schedule.title')} />;
  const shared = { event, rows, ctx, repos };
  if (params.get('edit') === '1' && event.kind !== 'step') {
    return <EditSchedule key={event.id} {...shared} />;
  }
  return <ScheduleDetail key={event.id} {...shared} onLeave={setLeaving} />;
}

/** `/schedule/routine/:anchorId`: persiapan sebelum satu jadwal. */
export function RoutinePage() {
  const { t } = useTranslation();
  const { anchorId } = useParams<{ anchorId: string }>();
  const rows = useScheduleRows();
  if (!rows) return <Loading />;
  const anchor = rows.events.find((e) => e.id === anchorId);
  if (!anchor || anchor.kind === 'step') return <NotFound title={t('schedule.steps.title')} />;
  const steps = rows.events
    .filter((e) => e.kind === 'step' && e.anchor_event_id === anchor.id)
    .sort((a, b) => (a.chain_order ?? 0) - (b.chain_order ?? 0));
  // key: editor dibuat ulang saat baris langkah tersimpan berubah (mis. dari perangkat lain).
  return <StepsEditor key={steps.map((s) => s.id).join()} anchor={anchor} steps={steps} />;
}
