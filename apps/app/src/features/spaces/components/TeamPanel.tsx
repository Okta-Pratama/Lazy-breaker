import {
  can,
  elapsedSeconds,
  reportRange,
  spaceInitials,
  teamReport,
  type MemberLiveStatus,
} from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { Button, Sheet, SheetContent, SheetHeader, Skeleton, cn } from '@lazy-breaker/ui';
import { UserPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { formatMinutes } from '@/shared/format-minutes';
import {
  useMemberNames,
  useMemberProfiles,
  useSpaceLive,
  useSpaceMembers,
  type MySpace,
} from '../lib/hooks';
import { InviteSection } from './InviteSection';

/** Tab "Tim" di Produktif: siapa saja anggotanya, sedang apa, dan jam fokus pekan ini. */
export function TeamPanel({ mine }: { mine: MySpace }) {
  const { t } = useTranslation();
  const [inviting, setInviting] = useState(false);
  const spaceId = mine.space.id;
  const now = useMinute();
  // Pembaca tidak melihat laporan jam (11-fitur-tim §3), jadi daftar anggotanya selebar halaman.
  const seesHours = can(mine.role, 'use_timer');

  return (
    <div className={cn('grid gap-8 lg:gap-14', seesHours && 'lg:grid-cols-2')}>
      <Members
        mine={mine}
        now={now}
        onInvite={can(mine.role, 'invite') ? () => setInviting(true) : undefined}
      />
      {seesHours ? <WeekHours mine={mine} now={now} /> : null}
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
  const { db } = useData();
  const spaceId = mine.space.id;
  const members = useSpaceMembers(spaceId);
  const nameOf = useMemberNames(spaceId);
  const profiles = useMemberProfiles(spaceId);
  const { statuses } = useSpaceLive(spaceId);
  const cards = useLiveRows(
    () => db.rows('cards').where('space_id').equals(spaceId).toArray(),
    [db, spaceId],
  );

  const statusText = (s: MemberLiveStatus | undefined): string => {
    if (!s) return t('spaces.tracking.status.offline');
    if (s.status !== 'working') return t(`spaces.tracking.status.${s.status}`);
    const card = cards?.find((c) => c.id === s.cardId)?.title;
    const doing = card ? t('spaces.team.workingOn', { card }) : t('spaces.tracking.status.working');
    if (!s.startedAt) return doing;
    const seconds = elapsedSeconds({ started_at: s.startedAt, ended_at: null }, now);
    return `${doing}, ${formatMinutes(seconds / 60, t)}`;
  };

  return (
    <section aria-labelledby="team-members" className="min-w-0">
      <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
        <h2 id="team-members" className="text-base font-semibold tracking-tight">
          {t('spaces.detail.members')}
        </h2>
        {onInvite ? (
          <Button onClick={onInvite}>
            <UserPlus aria-hidden="true" strokeWidth={1.75} />
            {t('spaces.team.invite')}
          </Button>
        ) : null}
      </div>
      {members === undefined ? (
        <Skeleton className="h-32 w-full" />
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {members.map((m) => {
            const status = statuses?.find((s) => s.userId === m.user_id);
            const fullName = profiles.find((p) => p.userId === m.user_id)?.displayName;
            return (
              <li key={m.id} className="flex items-center gap-3.5 px-4 py-3.5 sm:px-5">
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-xs font-medium"
                >
                  {spaceInitials(fullName || nameOf(m.user_id))}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{nameOf(m.user_id)}</span>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'size-2 shrink-0 rounded-full',
                        status?.status === 'working' ? 'bg-sky' : 'bg-muted-foreground/40',
                      )}
                    />
                    <span className="truncate">{statusText(status)}</span>
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">{t(`spaces.roles.${m.role}`)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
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
  const most = Math.max(1, ...(rows ?? []).map((r) => r.seconds));

  return (
    <section aria-labelledby="team-week" className="min-w-0">
      <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
        <h2 id="team-week" className="text-base font-semibold tracking-tight">
          {t('spaces.team.weekTitle')}
        </h2>
        <Button asChild variant="ghost" className="-mr-3 px-3 text-muted-foreground">
          <Link to={`/spaces/${spaceId}/tracking`}>{t('spaces.team.fullReport')}</Link>
        </Button>
      </div>
      {rows === undefined ? (
        <Skeleton className="h-32 w-full" />
      ) : (
        <ul className="flex flex-col gap-3.5 rounded-lg border bg-card p-4 sm:p-5">
          {rows.map((r) => (
            <li key={r.id} className="text-sm">
              <span className="flex justify-between gap-3">
                <span className="truncate">{nameOf(r.id)}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {formatMinutes(r.seconds / 60, t)}
                </span>
              </span>
              {/* Batang membandingkan antaranggota; sendirian tidak ada yang dibandingkan. */}
              {rows.length > 1 ? (
                <span
                  aria-hidden="true"
                  className="mt-1.5 block h-1.5 overflow-hidden rounded-[2px] bg-secondary"
                >
                  <span
                    className="block h-full bg-primary"
                    style={{ width: `${String((r.seconds / most) * 100)}%` }}
                  />
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Sesi yang masih berjalan dihitung sampai "sekarang"; cukup diperbarui tiap menit. */
function useMinute(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
