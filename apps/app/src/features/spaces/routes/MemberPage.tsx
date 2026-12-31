import { useLiveRows } from '@lazy-breaker/db';
import { ListRow, ROW_LINK_CLASS, Section, Skeleton } from '@lazy-breaker/ui';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { PAGE_CLASS } from '@/shared/Page';
import { ProfileHeader } from '@/shared/ProfileHeader';
import { ProfileNumbers } from '@/shared/ProfileNumbers';
import { useBackTo } from '@/shared/use-back-to';
import { useDocumentTitle } from '@/shared/use-document-title';
import { MemberStatus } from '../components/MemberStatus';
import { SpaceNotFound } from '../components/SpaceNotFound';
import { useMemberProfiles, useMySpace, useSpaceLive, useSpaceMembers } from '../lib/hooks';
import { peopleHome } from '../lib/team-link';
import { useMinute, useStatusText } from '../lib/use-status-text';

const DONE_LIMIT = 3;

/** Profil teman setim: hanya hal yang memang dibagikan ke tim ini (About #179). */
export function Component() {
  const { t, i18n } = useTranslation();
  const { spaceId = '', userId = '' } = useParams();
  const { db, session, spaces } = useData();
  const mine = useMySpace(spaceId);
  const members = useSpaceMembers(spaceId);
  const basic = useMemberProfiles(spaceId).find((p) => p.userId === userId);
  const backTo = useBackTo(peopleHome(spaceId));
  useDocumentTitle(basic?.displayName);
  const now = useMinute();
  const { statuses, connected } = useSpaceLive(spaceId);
  const status = statuses?.find((s) => s.userId === userId);
  const statusText = useStatusText(spaceId, now, connected);
  const detail = useQuery({
    queryKey: ['member-profile', spaceId, userId],
    queryFn: () => spaces.memberProfile(spaceId, userId),
    retry: false,
  });
  const cards = useLiveRows(async () => {
    const [rows, boards] = await Promise.all([
      db.rows('cards').where('space_id').equals(spaceId).toArray(),
      db.rows('boards').where('space_id').equals(spaceId).toArray(),
    ]);
    const active = new Set(
      boards.filter((b) => b.deleted_at === null && !b.is_archived).map((b) => b.id),
    );
    const theirs = rows.filter(
      (c) => c.assignee_id === userId && c.deleted_at === null && active.has(c.board_id),
    );
    return [
      ...theirs
        .filter((c) => c.completed_at === null)
        .sort((a, b) => (a.due_at ?? '9999').localeCompare(b.due_at ?? '9999')),
      ...theirs
        .filter((c) => c.completed_at !== null)
        .sort((a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? ''))
        .slice(0, DONE_LIMIT),
    ];
  }, [db, spaceId, userId]);

  if (userId === session?.userId) return <Navigate to="/profile" replace />;
  if (mine === null) return <SpaceNotFound />;
  if (!mine || !members || !cards) {
    return (
      <div className={PAGE_CLASS}>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  const gone = !members.some((m) => m.user_id === userId);
  const profile = gone ? null : detail.data;
  const name =
    profile?.displayName || (gone ? '' : basic?.displayName) || t('spaces.detail.unknownMember');
  const dueDate = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className={PAGE_CLASS}>
      <ProfileHeader
        cover={profile?.cover ?? 'charcoal'}
        photoPath={gone ? null : (profile?.avatarPath ?? basic?.avatarPath ?? null)}
        name={name}
        headline={profile?.headline ?? null}
        bio={profile?.bio ?? null}
        backTo={backTo}
      >
        {gone ? (
          <p className="mt-2 text-sm text-muted-foreground">{t('profile.gone')}</p>
        ) : (
          <p className="mt-3 text-sm">
            <MemberStatus status={status} text={statusText(status)} />
          </p>
        )}
        {!gone && detail.isError ? (
          <p role="status" className="mt-2 text-sm text-muted-foreground">
            {t('profile.offline')}
          </p>
        ) : null}
      </ProfileHeader>
      {gone ? null : (
        <div className="mt-6 flex max-w-2xl flex-col gap-10 sm:px-6">
          {profile?.numbers ? <ProfileNumbers numbers={profile.numbers} /> : null}
          <Section id="member-tasks" title={t('profile.tasksIn', { space: mine.space.name })}>
            {cards.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('profile.noTasks')}</p>
            ) : (
              <ul className="divide-y">
                {cards.map((card) => (
                  <ListRow
                    key={card.id}
                    title={
                      <Link
                        to={`/focus/boards/${card.board_id}?card=${card.id}`}
                        className={`wrap-break-word ${ROW_LINK_CLASS}`}
                      >
                        {card.title}
                      </Link>
                    }
                    note={
                      card.completed_at !== null
                        ? t('profile.taskDone')
                        : card.due_at
                          ? dueDate.format(new Date(card.due_at))
                          : null
                    }
                  />
                ))}
              </ul>
            )}
          </Section>
          <p className="text-sm text-muted-foreground">{t('profile.privacy')}</p>
        </div>
      )}
    </div>
  );
}
