import {
  assignableRoles,
  can,
  canLeave,
  canManageMember,
  clampIdleMinutes,
  defaultSpaceColor,
  MAX_IDLE_MINUTES,
  MIN_IDLE_MINUTES,
  normalizeSpaceName,
  type SpaceMemberRow,
  type SpaceRole,
} from '@lazy-breaker/core';
import { Button, ConfirmDialog, ListRow, Section, Skeleton, TextField } from '@lazy-breaker/ui';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, Trash2, X } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { Page } from '@/shared/Page';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { SelectField } from '@/shared/SelectField';
import { SheetActions } from '@/shared/SheetActions';
import { useUndoStore } from '@/shared/undo-store';
import { SpaceFields } from './CreateSpaceSheet';
import { useActiveSpaceStore } from '../lib/active-space-store';
import { spaceErrorMessage } from '../lib/errors';
import { useMemberNames, useMemberProfiles, useSpaceMembers, type MySpace } from '../lib/hooks';
import { useShortDate } from '../lib/use-short-date';

type Confirm =
  | { kind: 'remove'; member: SpaceMemberRow }
  | { kind: 'transfer'; userId: string }
  | { kind: 'leave' }
  | { kind: 'delete' };

/** Pengaturan ruang tim: anggota dan perannya, nama dan warna, lalu keluar atau hapus. */
export function SpaceDetail({ mine }: { mine: MySpace }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { engine, spaces } = useData();
  const spaceRepo = useRepository('spaces');
  const memberRepo = useRepository('space_members');
  const { space, role: myRole } = mine;
  const nameOf = useMemberNames(space.id);
  const setActiveSpace = useActiveSpaceStore((s) => s.setActiveSpace);
  const activeId = useActiveSpaceStore((s) => s.activeSpaceId);
  const show = useUndoStore((s) => s.show);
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

  const leaveToList = () => {
    if (activeId === space.id) setActiveSpace(null);
    void navigate('/focus', { replace: true });
  };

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
    <Page
      title={t('focus.settings.ofSpace', { name: space.name })}
      description={t('spaces.detail.myRole', {
        role: t(`spaces.roles.${myRole}`),
        can: t(`spaces.roleHints.${myRole}`),
      })}
      backTo={`/spaces/${space.id}`}
    >
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
        <Section id="members-title" title={t('spaces.detail.members')}>
          <Members
            mine={mine}
            onRole={changeRole}
            onRemove={(member) => setConfirm({ kind: 'remove', member })}
          />
          <Failure text={failed?.at === 'members' ? failed.text : null} />
        </Section>

        <div className="flex flex-col gap-10">
          {can(myRole, 'manage_settings') ? <Fields mine={mine} /> : null}
          <div className="border-t pt-6">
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
        </div>
      </div>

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
    </Page>
  );
}

function Failure({ text }: { text: string | null }) {
  return text ? (
    <p role="alert" className="mt-3 text-sm font-medium text-destructive">
      {text}
    </p>
  ) : null;
}

function Members({
  mine,
  onRole,
  onRemove,
}: {
  mine: MySpace;
  onRole: (member: SpaceMemberRow, role: SpaceRole) => void;
  onRemove: (member: SpaceMemberRow) => void;
}) {
  const { t } = useTranslation();
  const { session } = useData();
  const spaceId = mine.space.id;
  const members = useSpaceMembers(spaceId);
  const nameOf = useMemberNames(spaceId);
  const profiles = useMemberProfiles(spaceId);
  const shortDate = useShortDate();
  if (members === undefined) return <Skeleton className="h-32 w-full" />;

  const roles: SpaceRole[] = assignableRoles(mine.role);
  const canManage = (m: SpaceMemberRow) =>
    m.user_id !== session?.userId && canManageMember(mine.role, m.role);
  return (
    <>
      <ul className="divide-y">
        {members.map((m) => {
          const who = nameOf(m.user_id);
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
              title={<span className="wrap-break-word">{who}</span>}
              note={t('spaces.detail.joined', { date: shortDate(m.joined_at) })}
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

function Fields({ mine: { space } }: { mine: MySpace }) {
  const { t } = useTranslation();
  const { engine } = useData();
  const repo = useRepository('spaces');
  const show = useUndoStore((s) => s.show);
  const [name, setName] = useState(space.name);
  const current = space.color ?? defaultSpaceColor(space.id);
  const [color, setColor] = useState(current);
  const [idle, setIdle] = useState(String(clampIdleMinutes(space.settings.idleMinutes)));
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idleMinutes = Number(idle);
  const idleValid =
    Number.isInteger(idleMinutes) &&
    idleMinutes >= MIN_IDLE_MINUTES &&
    idleMinutes <= MAX_IDLE_MINUTES;
  const limits = { min: MIN_IDLE_MINUTES, max: MAX_IDLE_MINUTES };

  const save = async (e: SyntheticEvent) => {
    e.preventDefault();
    setTried(true);
    setError(null);
    const valid = normalizeSpaceName(name);
    if (!repo || !valid || !idleValid) return;
    try {
      await repo.update(space.id, {
        name: valid,
        color,
        settings: { ...space.settings, idleMinutes },
      });
      void engine.syncNow();
      show({ message: t('spaces.detail.saved') });
    } catch (err) {
      setError(spaceErrorMessage(t, err));
    }
  };

  return (
    <Section id="settings-title" title={t('spaces.detail.settings')}>
      <form noValidate onSubmit={(e) => void save(e)} className="mt-2 flex flex-col gap-6">
        <SpaceFields
          name={name}
          color={color}
          current={current}
          nameMissing={tried && !normalizeSpaceName(name)}
          onName={setName}
          onColor={setColor}
        />
        <TextField
          type="number"
          inputMode="numeric"
          inputClassName="max-w-24"
          label={t('spaces.detail.idleMinutes')}
          hint={t('spaces.detail.idleMinutesHint', limits)}
          min={limits.min}
          max={limits.max}
          value={idle}
          error={tried && !idleValid ? t('spaces.detail.idleMinutesInvalid', limits) : null}
          onChange={(e) => setIdle(e.target.value)}
        />
        <Failure text={error} />
        <SheetActions>
          <Button type="submit">{t('spaces.detail.save')}</Button>
        </SheetActions>
      </form>
    </Section>
  );
}
