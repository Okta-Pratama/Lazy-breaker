import { can, reportRange, teamReport } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import {
  Button,
  ListRow,
  ROW_LINK_CLASS,
  Section,
  Sheet,
  SheetContent,
  SheetHeader,
  Skeleton,
} from '@lazy-breaker/ui';
import { UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { formatMinutes } from '@/shared/format-minutes';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import type { BackState } from '@/shared/use-back-to';
import {
  useMemberNames,
  useMemberProfiles,
  useSpaceLive,
  useSpaceMembers,
  type MySpace,
} from '../lib/hooks';
import { peopleHome } from '../lib/team-link';
import { useMinute, useStatusText } from '../lib/use-status-text';
import { InviteSection } from './InviteSection';
import { MemberStatus } from './MemberStatus';
import { SpaceActivityList } from './SpaceActivityList';

const RECENT = 5;

/** Tab "Anggota" di halaman tim: siapa saja dan sedang apa, waktu fokusnya, lalu yang terakhir terjadi. */
export function TeamPanel({ mine }: { mine: MySpace }) {
  const { t } = useTranslation();
  const [inviting, setInviting] = useState(false);
  const spaceId = mine.space.id;
  const now = useMinute();

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
      <Members
        mine={mine}
        now={now}
        onInvite={can(mine.role, 'invite') ? () => setInviting(true) : undefined}
      />
      {/* Pembaca tidak melihat laporan jam (11-fitur-tim §3). */}
      {can(mine.role, 'use_timer') ? <WeekHours mine={mine} now={now} /> : null}
      <Section
        id="team-activity"
        title={t('spaces.activity.title')}
        className="lg:col-start-1"
        action={
          <Button asChild variant="link" size="link">
            <Link to={`/spaces/${spaceId}/tracking`}>{t('spaces.activity.all')}</Link>
          </Button>
        }
      >
        <SpaceActivityList spaceId={spaceId} limit={RECENT} />
      </Section>
      <Sheet open={inviting} onOpenChange={setInviting}>
        <SheetContent desktop="right" aria-describedby={undefined}>
          <SheetHeader closeLabel={t('common.close')}>{t('spaces.invite.title')}</SheetHeader>
          <InviteSection spaceId={spaceId} spaceName={mine.space.name} myRole={mine.role} />
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Members({
  mine,
  now,
  onInvite,
}: {
  mine: MySpace;
  now: Date;
  onInvite: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const { session } = useData();
  const spaceId = mine.space.id;
  const back: BackState = { back: peopleHome(spaceId) };
  const members = useSpaceMembers(spaceId);
  const nameOf = useMemberNames(spaceId);
  const profiles = useMemberProfiles(spaceId);
  const { statuses, connected } = useSpaceLive(spaceId);
  const statusText = useStatusText(spaceId, now, connected);

  return (
    <Section
      id="team-members"
      title={t('spaces.detail.members')}
      headerClassName="min-h-11"
      action={
        onInvite ? (
          <Button onClick={onInvite}>
            <UserPlus aria-hidden="true" strokeWidth={1.75} />
            {t('spaces.team.invite')}
          </Button>
        ) : null
      }
    >
      {members === undefined ? (
        <Skeleton className="h-32 w-full" />
      ) : (
        <ul className="divide-y">
          {members.map((m) => {
            const status = statuses?.find((s) => s.userId === m.user_id);
            const profile = profiles.find((p) => p.userId === m.user_id);
            return (
              <ListRow
                key={m.id}
                align="center"
                column
                lead={
                  <ProfilePhoto
                    path={profile?.avatarPath ?? null}
                    name={profile?.displayName || nameOf(m.user_id)}
                    className="size-10 text-xs"
                  />
                }
                title={
                  <Link
                    to={
                      m.user_id === session?.userId
                        ? '/profile'
                        : `/spaces/${spaceId}/members/${m.user_id}`
                    }
                    state={back}
                    className={`wrap-break-word ${ROW_LINK_CLASS}`}
                  >
                    {nameOf(m.user_id)}
                  </Link>
                }
                note={<MemberStatus status={status} text={statusText(status)} />}
                trailing={t(`spaces.roles.${m.role}`)}
              />
            );
          })}
        </ul>
      )}
    </Section>
  );
}

function WeekHours({ mine, now }: { mine: MySpace; now: Date }) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const profile = useProfile();
  const spaceId = mine.space.id;
  const userId = session?.userId;
  const members = useSpaceMembers(spaceId);
  const nameOf = useMemberNames(spaceId);
  const seeAll = can(mine.role, 'see_all_reports');
  const sessions = useLiveRows(async () => {
    const rows = await db.rows('activity_sessions').where('space_id').equals(spaceId).toArray();
    return rows.filter((s) => s.deleted_at === null);
  }, [db, spaceId]);
  const timeZone = profile?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;

  const rows = useMemo(() => {
    if (!sessions || !members || !userId) return undefined;
    const report = teamReport(sessions, {
      range: reportRange('week', now, timeZone),
      timeZone,
      now,
      groupBy: 'member',
      // Editor hanya melihat jamnya sendiri, sama seperti di laporan lengkap.
      ...(seeAll ? {} : { onlyUserId: userId }),
    });
    const seconds = new Map(report.groups.map((g) => [g.key, g.activeSeconds]));
    return members
      .filter((m) => seeAll || m.user_id === userId)
      .map((m) => ({ id: m.user_id, seconds: seconds.get(m.user_id) ?? 0 }))
      .sort((a, b) => b.seconds - a.seconds);
  }, [sessions, members, userId, seeAll, now, timeZone]);
  const most = Math.max(0, ...(rows ?? []).map((r) => r.seconds));

  return (
    <Section
      id="team-week"
      title={t('spaces.team.weekTitle')}
      headerClassName="lg:min-h-11"
      action={
        <Button asChild variant="link" size="link">
          <Link to={`/spaces/${spaceId}/tracking`}>{t('spaces.team.fullReport')}</Link>
        </Button>
      }
    >
      {rows === undefined ? (
        <Skeleton className="h-32 w-full" />
      ) : most === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">
          {t(seeAll ? 'spaces.team.weekEmpty' : 'spaces.team.weekEmptyMine')}
        </p>
      ) : (
        <ul className="flex flex-col gap-4 py-2">
          {rows.map((r) => (
            <li key={r.id} className="text-sm">
              <span className="flex items-baseline justify-between gap-4">
                <span className="min-w-0 wrap-break-word">{nameOf(r.id)}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {formatMinutes(r.seconds / 60, t)}
                </span>
              </span>
              {/* Batang membandingkan antaranggota; sendirian tidak ada yang dibandingkan. */}
              {rows.length > 1 ? <Share value={r.seconds / most} /> : null}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/** Batang tipis pembanding: yang terbanyak selebar penuh. */
export function Share({ value }: { value: number }) {
  return (
    <span aria-hidden="true" className="mt-2 block h-1 overflow-hidden rounded-[2px] bg-secondary">
      <span className="block h-full bg-primary" style={{ width: `${String(value * 100)}%` }} />
    </span>
  );
}
