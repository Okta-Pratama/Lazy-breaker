import { can } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { Button, Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { LiveStatusList } from '../components/LiveStatusList';
import { SpaceBadge } from '../components/SpaceBadge';
import { TeamReportSection } from '../components/TeamReportSection';
import { useMemberNames, useMemberProfiles, useMySpace, useSpaceLive } from '../lib/hooks';

/** `/spaces/:id/tracking`: status langsung anggota + laporan jam (11-fitur-tim §5.2, §5.4). */
export function Component() {
  const { t } = useTranslation();
  const { spaceId } = useParams();
  const { db, session } = useData();
  const profile = useProfile();
  const mine = useMySpace(spaceId);
  const nameOf = useMemberNames(spaceId);
  const profiles = useMemberProfiles(spaceId);
  const { statuses, connected } = useSpaceLive(spaceId);
  const cards = useLiveRows(
    () =>
      spaceId ? db.rows('cards').where('space_id').equals(spaceId).toArray() : Promise.resolve([]),
    [db, spaceId],
  );
  const sessions = useLiveRows(async () => {
    if (!spaceId) return [];
    const rows = await db.rows('activity_sessions').where('space_id').equals(spaceId).toArray();
    return rows.filter((s) => s.deleted_at === null);
  }, [db, spaceId]);

  if (mine === undefined || statuses === undefined) {
    return (
      <div className={`${PAGE_CLASS} max-w-3xl`} aria-busy="true">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="mt-5 h-40 w-full" />
      </div>
    );
  }
  if (mine === null || mine.kind === 'personal') {
    return (
      <div className={`${PAGE_CLASS} max-w-3xl`}>
        <PageHeader title={t('spaces.tracking.title')} backTo="/spaces" />
        <p role="alert" className="mt-5">
          {t('spaces.detail.notFound')}
        </p>
        <Button asChild variant="outline" className="mt-3">
          <Link to="/spaces">{t('spaces.detail.back')}</Link>
        </Button>
      </div>
    );
  }

  const titles = new Map((cards ?? []).map((c) => [c.id, c.title]));
  const cardTitleOf = (id: string | null) => (id ? (titles.get(id) ?? null) : null);
  const seeAll = can(mine.role, 'see_all_reports');
  const seeOwn = can(mine.role, 'use_timer');

  return (
    <div className={`${PAGE_CLASS} max-w-3xl`}>
      <PageHeader
        title={t('spaces.tracking.titleOf', { name: mine.space.name })}
        description={t('spaces.tracking.privacy')}
        backTo={`/spaces/${mine.space.id}`}
        actions={<SpaceBadge space={mine.space} />}
      />
      <div className="mt-5 flex flex-col gap-5">
        <section aria-labelledby="live-title" className="rounded-lg border bg-card p-5">
          <h2 id="live-title" className="text-[17px] font-semibold tracking-tight">
            {t('spaces.tracking.liveTitle')}
          </h2>
          <LiveStatusList
            statuses={statuses}
            connected={connected}
            nameOf={nameOf}
            cardTitleOf={cardTitleOf}
          />
        </section>
        <section aria-labelledby="report-title" className="rounded-lg border bg-card p-5">
          <h2 id="report-title" className="mb-3 text-base font-semibold">
            {t('spaces.tracking.reportTitle')}
          </h2>
          {seeOwn && sessions && session ? (
            <TeamReportSection
              spaceName={mine.space.name}
              sessions={sessions}
              timeZone={profile?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone}
              {...(seeAll ? {} : { onlyUserId: session.userId })}
              nameOf={nameOf}
              exportNameOf={(id) =>
                profiles.find((p) => p.userId === id)?.displayName ?? nameOf(id)
              }
              cardTitleOf={cardTitleOf}
            />
          ) : (
            <p role="note" className="text-sm text-muted-foreground">
              {t('spaces.tracking.viewerNoReport')}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
