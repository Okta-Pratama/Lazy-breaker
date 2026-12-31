import { can } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { Section, Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { Page } from '@/shared/Page';
import { HourglassPicture } from '@/shared/pictures/HourglassPicture';
import { SpaceActivityList } from '../components/SpaceActivityList';
import { SpaceNotFound } from '../components/SpaceNotFound';
import { TeamReportSection } from '../components/TeamReportSection';
import { useMemberNames, useMemberProfiles, useMySpace } from '../lib/hooks';
import { peopleHome } from '../lib/team-link';

/** `/spaces/:id/tracking`: laporan jam dan riwayat lengkap (11-fitur-tim §5.4). Status anggota ada di tab Anggota. */
export function Component() {
  const { t } = useTranslation();
  const { spaceId } = useParams();
  const { db, session } = useData();
  const profile = useProfile();
  const mine = useMySpace(spaceId);
  const nameOf = useMemberNames(spaceId);
  const profiles = useMemberProfiles(spaceId);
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

  if (mine === null || mine?.kind === 'personal') return <SpaceNotFound />;
  // Pembaca tidak melihat laporan jam (11-fitur-tim §3): baginya halaman ini hanya riwayat.
  const seesReport = mine !== undefined && can(mine.role, 'use_timer');
  const seeAll = mine !== undefined && can(mine.role, 'see_all_reports');
  const titles = new Map((cards ?? []).map((c) => [c.id, c.title]));
  const cardTitleOf = (id: string | null) => (id ? (titles.get(id) ?? null) : null);

  return (
    <Page
      picture={<HourglassPicture />}
      title={
        mine
          ? t(seesReport ? 'spaces.tracking.titleOf' : 'spaces.tracking.historyOf', {
              name: mine.space.name,
            })
          : t('spaces.tracking.reportTitle')
      }
      description={seesReport ? t('spaces.tracking.privacy') : undefined}
      backTo={peopleHome(spaceId ?? '')}
    >
      {!mine || !sessions || !session ? (
        <Skeleton className="h-40 w-full" aria-busy="true" />
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
          {seesReport ? (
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
          ) : null}
          <Section id="activity-title" title={t('spaces.activity.title')}>
            <SpaceActivityList spaceId={mine.space.id} />
          </Section>
        </div>
      )}
    </Page>
  );
}
