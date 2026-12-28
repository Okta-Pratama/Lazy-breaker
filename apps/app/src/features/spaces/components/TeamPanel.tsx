import {
  assignableRoles,
  can,
  canLeave,
  canManageMember,
  reportRange,
  teamReport,
  type SpaceMemberRow,
  type SpaceRole,
} from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import {
  Button,
  ConfirmDialog,
  ListRow,
  ROW_LINK_CLASS,
  Section,
  Sheet,
  SheetContent,
  SheetHeader,
  Skeleton,
} from '@lazy-breaker/ui';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, Trash2, UserPlus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile, useRepository } from '@/app/data/hooks';
import { formatMinutes } from '@/shared/format-minutes';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { SelectField } from '@/shared/SelectField';
import { useUndoStore } from '@/shared/undo-store';
import type { BackState } from '@/shared/use-back-to';
import { spaceErrorMessage } from '../lib/errors';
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
import { Failure, TeamSettings } from './TeamSettings';

const RECENT = 5;

type Confirm =
  | { kind: 'remove'; member: SpaceMemberRow }
  | { kind: 'transfer'; userId: string }
  | { kind: 'leave' }
  | { kind: 'delete' };

/**
 * Panel di kanan halaman tim: anggota beserta perannya, waktu fokus, yang terakhir terjadi, lalu
 * pengaturan tim. Satu tempat untuk semuanya, tanpa halaman tersendiri (About #248).
 */
export function TeamPanel({
  mine,
  open,
  onClose,
}: {
  mine: MySpace;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <SheetContent
        side="right"
        aria-describedby={undefined}
        className="w-full gap-10 overflow-y-auto pb-10 sm:w-[32rem] sm:max-w-[32rem] sm:pb-10"
      >
        <SheetHeader closeLabel={t('common.close')}>{t('spaces.panel.title')}</SheetHeader>
        <PanelBody mine={mine} />
      </SheetContent>
    </Sheet>
  );
}

function PanelBody({ mine }: { mine: MySpace }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { engine, spaces } = useData();
  const spaceRepo = useRepository('spaces');
  const memberRepo = useRepository('space_members');
  const { space, role: myRole } = mine;
  const nameOf = useMemberNames(space.id);
  const show = useUndoStore((s) => s.show);
  const now = useMinute();
  const [inviting, setInviting] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  // Pesan gagal tampil di bagian yang tombolnya ditekan, bukan di puncak halaman yang sudah tergulir.
  const [failed, setFailed] = useState<{ at: 'members' | 'exit'; text: string } | null>(null);

  const attempt = async (at: 'members' | 'exit', action: () => Promise<string | null>) => {
    setFailed(null);
    try {
      const message = await action();
      if (message) show({ message });
    } catch (err) {
      setFailed({ at, text: spaceErrorMessage(t, err) });
    }
  };

  const changeRole = (member: SpaceMemberRow, role: SpaceRole) => {
    // Pemilik cuma satu: memilihnya berarti menyerahkan kepemilikan, jadi ditanya dulu.
    if (role === 'owner') {
      setConfirm({ kind: 'transfer', userId: member.user_id });
      return;
    }
    void attempt('members', async () => {
      if (!memberRepo) return null;
      await memberRepo.update(member.id, { role });
      void engine.syncNow();
      return t('spaces.detail.roleSaved', {
        name: nameOf(member.user_id),
        role: t(`spaces.roles.${role}`),
      });
    });
  };

  const leaveToList = () => void navigate('/spaces', { replace: true });

  const runConfirm = (c: Confirm) =>
    attempt(c.kind === 'remove' || c.kind === 'transfer' ? 'members' : 'exit', async () => {
      if (c.kind === 'remove') {
        if (!memberRepo) return null;
        await memberRepo.softDelete(c.member.id);
        void engine.syncNow();
        return t('spaces.detail.removed', { name: nameOf(c.member.user_id) });
      }
      if (c.kind === 'transfer') {
        await spaces.transferOwnership(space.id, c.userId);
        await engine.syncNow();
        return t('spaces.detail.transferred', { name: nameOf(c.userId) });
      }
      if (c.kind === 'leave') {
        await spaces.leaveSpace(space.id);
        // Sync mendeteksi keanggotaan berakhir lalu membersihkan data ruang dari perangkat.
        await engine.syncNow();
        await queryClient.invalidateQueries({ queryKey: ['space-profiles', space.id] });
        leaveToList();
        return null;
      }
      if (!spaceRepo) return null;
      await spaceRepo.softDelete(space.id);
      await engine.syncNow();
      leaveToList();
      return t('undo.deleted', { name: space.name });
    });

  const confirmText = (c: Confirm) => {
    const name =
      c.kind === 'remove'
        ? nameOf(c.member.user_id)
        : c.kind === 'transfer'
          ? nameOf(c.userId)
          : space.name;
    return {
      title: t(`spaces.detail.ask.${c.kind}.title`, { name }),
      description: t(`spaces.detail.ask.${c.kind}.description`, { name }),
      yes: t(`spaces.detail.ask.${c.kind}.yes`),
      destructive: c.kind !== 'transfer',
    };
  };
  const dialog = confirm ? confirmText(confirm) : null;

  return (
    <>
      <Section
        id="team-members"
        title={t('spaces.detail.members')}
        headerClassName="min-h-11"
        action={
          can(myRole, 'invite') ? (
            <Button onClick={() => setInviting(true)}>
              <UserPlus aria-hidden="true" strokeWidth={1.75} />
              {t('spaces.team.invite')}
            </Button>
          ) : null
        }
      >
        <Members
          mine={mine}
          now={now}
          onRole={changeRole}
          onRemove={(member) => setConfirm({ kind: 'remove', member })}
        />
        <Failure text={failed?.at === 'members' ? failed.text : null} />
      </Section>
      {/* Pembaca tidak melihat laporan jam (11-fitur-tim §3). */}
      {can(myRole, 'use_timer') ? <WeekHours mine={mine} now={now} /> : null}
      <Section
        id="team-activity"
        title={t('spaces.activity.title')}
        action={
          <Button asChild variant="link" size="link">
            <Link to={`/spaces/${space.id}/tracking`}>{t('spaces.activity.all')}</Link>
          </Button>
        }
      >
        <SpaceActivityList spaceId={space.id} limit={RECENT} />
      </Section>
      {can(myRole, 'manage_settings') ? <TeamSettings mine={mine} /> : null}
      <div className="border-t pt-6">
        <p className="mb-4 text-sm text-muted-foreground">
          {t('spaces.detail.myRole', {
            role: t(`spaces.roles.${myRole}`),
            can: t(`spaces.roleHints.${myRole}`),
          })}
        </p>
        {canLeave(myRole) ? (
          <Button variant="outline" onClick={() => setConfirm({ kind: 'leave' })}>
            <LogOut aria-hidden="true" strokeWidth={1.75} />
            {t('spaces.detail.leave')}
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">{t('spaces.detail.ownerCannotLeave')}</p>
        )}
        {can(myRole, 'delete_space') ? (
          <Button
            variant="ghost"
            className="mt-2 -ml-4 text-destructive"
            onClick={() => setConfirm({ kind: 'delete' })}
          >
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
            {t('spaces.detail.delete')}
          </Button>
        ) : null}
        <Failure text={failed?.at === 'exit' ? failed.text : null} />
      </div>

      <Sheet open={inviting} onOpenChange={setInviting}>
        <SheetContent desktop="right" aria-describedby={undefined}>
          <SheetHeader closeLabel={t('common.close')}>{t('spaces.invite.title')}</SheetHeader>
          <InviteSection spaceId={space.id} spaceName={space.name} myRole={myRole} />
        </SheetContent>
      </Sheet>
      {confirm && dialog ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => (open ? undefined : setConfirm(null))}
          title={dialog.title}
          description={dialog.description}
          destructive={dialog.destructive}
          confirmLabel={dialog.yes}
          cancelLabel={t('spaces.detail.cancel')}
          onConfirm={() => {
            setConfirm(null);
            void runConfirm(confirm);
          }}
        />
      ) : null}
    </>
  );
}

function Members({
  mine,
  now,
  onRole,
  onRemove,
}: {
  mine: MySpace;
  now: Date;
  onRole: (member: SpaceMemberRow, role: SpaceRole) => void;
  onRemove: (member: SpaceMemberRow) => void;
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
  if (members === undefined) return <Skeleton className="h-32 w-full" />;

  const roles: SpaceRole[] = assignableRoles(mine.role);
  const canManage = (m: SpaceMemberRow) =>
    m.user_id !== session?.userId && canManageMember(mine.role, m.role);
  return (
    <>
      <ul className="divide-y">
        {members.map((m) => {
          const who = nameOf(m.user_id);
          const status = statuses?.find((s) => s.userId === m.user_id);
          const profile = profiles.find((p) => p.userId === m.user_id);
          return (
            <ListRow
              key={m.id}
              align="center"
              lead={
                <ProfilePhoto
                  path={profile?.avatarPath ?? null}
                  name={profile?.displayName || who}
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
                  {who}
                </Link>
              }
              note={<MemberStatus status={status} text={statusText(status)} />}
              trailing={
                canManage(m) ? (
                  <SelectField
                    hideLabel
                    label={t('spaces.detail.roleOf', { name: who })}
                    value={m.role}
                    onChange={(v) => onRole(m, v as SpaceRole)}
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {t(`spaces.roles.${r}`)}
                      </option>
                    ))}
                    {can(mine.role, 'transfer_ownership') ? (
                      <option value="owner">{t('spaces.roles.owner')}</option>
                    ) : null}
                  </SelectField>
                ) : (
                  t(`spaces.roles.${m.role}`)
                )
              }
              control={
                canManage(m) ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="-mr-3 text-muted-foreground"
                    aria-label={t('spaces.detail.removeWho', { name: who })}
                    onClick={() => onRemove(m)}
                  >
                    <X aria-hidden="true" strokeWidth={1.75} />
                  </Button>
                ) : null
              }
            />
          );
        })}
      </ul>
      {members.some(canManage) ? (
        <p className="mt-2 max-w-[70ch] text-sm text-muted-foreground">
          {t('spaces.detail.rolesHint')}
        </p>
      ) : null}
    </>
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
