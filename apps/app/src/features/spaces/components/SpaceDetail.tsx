import {
  assignableRoles,
  can,
  canLeave,
  canManageMember,
  clampIdleMinutes,
  MAX_IDLE_MINUTES,
  MIN_IDLE_MINUTES,
  normalizeSpaceName,
  type SpaceMemberRow,
  type SpaceRole,
} from '@lazy-breaker/core';
import { Button, ConfirmDialog, Skeleton, TextField } from '@lazy-breaker/ui';
import { useQueryClient } from '@tanstack/react-query';
import { Activity, LogOut, Trash2, UserMinus } from 'lucide-react';
import { useMemo, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { SpaceFields } from './CreateSpaceSheet';
import { InviteSection } from './InviteSection';
import { SelectField } from '@/shared/SelectField';
import { SpaceActivityList } from './SpaceActivityList';
import { SpaceBadge } from './SpaceBadge';
import { useActiveSpaceStore } from '../lib/active-space-store';
import { spaceErrorMessage } from '../lib/errors';
import { useMemberNames, useSpaceMembers, type MySpace } from '../lib/hooks';

type Confirm =
  | { kind: 'remove'; member: SpaceMemberRow }
  | { kind: 'transfer'; userId: string }
  | { kind: 'leave' }
  | { kind: 'delete' };

/** Isi halaman ruang tim untuk anggota aktif. */
export function SpaceDetail({ mine }: { mine: MySpace }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { engine, spaces, session } = useData();
  const spaceRepo = useRepository('spaces');
  const memberRepo = useRepository('space_members');
  const { space, role: myRole } = mine;
  const members = useSpaceMembers(space.id);
  const nameOf = useMemberNames(space.id);
  const setActiveSpace = useActiveSpaceStore((s) => s.setActiveSpace);
  const activeId = useActiveSpaceStore((s) => s.activeSpaceId);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(space.name);
  const [color, setColor] = useState(space.color ?? '');
  const currentSettings = space.settings;
  const [idleMinutes, setIdleMinutes] = useState(
    String(clampIdleMinutes(currentSettings.idleMinutes)),
  );
  const idleValue = Number(idleMinutes);
  const idleValid =
    Number.isInteger(idleValue) && idleValue >= MIN_IDLE_MINUTES && idleValue <= MAX_IDLE_MINUTES;
  const [transferTo, setTransferTo] = useState('');
  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }),
    [i18n.language],
  );
  const others = (members ?? []).filter((m) => m.user_id !== session?.userId);

  const report = (message: string) => {
    setError(null);
    setNotice(message);
  };
  const fail = (err: unknown) => {
    setNotice(null);
    setError(spaceErrorMessage(t, err));
  };

  const changeRole = async (member: SpaceMemberRow, role: SpaceRole) => {
    if (!memberRepo) return;
    try {
      await memberRepo.update(member.id, { role });
      void engine.syncNow();
      report(t('spaces.detail.roleSaved'));
    } catch (err) {
      fail(err);
    }
  };

  const saveSettings = async (e: SyntheticEvent) => {
    e.preventDefault();
    const valid = normalizeSpaceName(name);
    if (!spaceRepo || !valid || !idleValid) return;
    try {
      await spaceRepo.update(space.id, {
        name: valid,
        color: color || null,
        settings: { ...currentSettings, idleMinutes: idleValue },
      });
      void engine.syncNow();
      report(t('spaces.detail.saved'));
    } catch (err) {
      fail(err);
    }
  };

  const leaveToList = () => {
    if (activeId === space.id) setActiveSpace(null);
    void navigate('/spaces', { replace: true });
  };

  const runConfirm = async (c: Confirm) => {
    try {
      if (c.kind === 'remove') {
        if (!memberRepo) return;
        await memberRepo.softDelete(c.member.id);
        void engine.syncNow();
        report(t('spaces.detail.removed', { name: nameOf(c.member.user_id) }));
      } else if (c.kind === 'transfer') {
        await spaces.transferOwnership(space.id, c.userId);
        await engine.syncNow();
        setTransferTo('');
        report(t('spaces.detail.transferred', { name: nameOf(c.userId) }));
      } else if (c.kind === 'leave') {
        await spaces.leaveSpace(space.id);
        // Sync mendeteksi keanggotaan berakhir lalu membersihkan data ruang dari perangkat.
        await engine.syncNow();
        await queryClient.invalidateQueries({ queryKey: ['space-profiles', space.id] });
        leaveToList();
      } else {
        if (!spaceRepo) return;
        await spaceRepo.softDelete(space.id);
        await engine.syncNow();
        leaveToList();
      }
    } catch (err) {
      fail(err);
    }
  };

  const confirmText = (c: Confirm) => {
    switch (c.kind) {
      case 'remove': {
        const who = nameOf(c.member.user_id);
        return {
          title: t('spaces.detail.removeTitle', { name: who }),
          description: t('spaces.detail.removeDescription', { name: who }),
          destructive: true,
        };
      }
      case 'transfer':
        return {
          title: t('spaces.detail.transferConfirmTitle', { name: nameOf(c.userId) }),
          description: t('spaces.detail.transferDescription'),
          destructive: false,
        };
      case 'leave':
        return {
          title: t('spaces.detail.leaveTitle', { name: space.name }),
          description: t('spaces.detail.leaveDescription'),
          destructive: true,
        };
      case 'delete':
        return {
          title: t('spaces.detail.deleteTitle', { name: space.name }),
          description: t('spaces.detail.deleteDescription'),
          destructive: true,
        };
    }
  };
  const dialog = confirm ? confirmText(confirm) : null;

  return (
    <div className={`${PAGE_CLASS} max-w-3xl`}>
      <PageHeader
        title={space.name}
        description={t(`spaces.roleHints.${myRole}`)}
        backTo="/spaces"
        actions={<SpaceBadge space={space} />}
      />

      <div className="mt-5 flex flex-col gap-5">
        {error ? (
          <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p role="status" className="rounded-md bg-secondary px-3 py-2 text-sm">
            {notice}
          </p>
        ) : null}

        <Button asChild variant="secondary" className="self-start">
          <Link to={`/spaces/${space.id}/tracking`}>
            <Activity aria-hidden="true" strokeWidth={1.75} />
            {t('spaces.tracking.open')}
          </Link>
        </Button>

        <section aria-labelledby="members-title" className="rounded-lg border bg-card p-5">
          <h2 id="members-title" className="text-[17px] font-semibold tracking-tight">
            {t('spaces.detail.members')}
          </h2>
          {members === undefined ? (
            <Skeleton className="mt-3 h-16 w-full" />
          ) : (
            <ul className="mt-3 flex flex-col divide-y">
              {members.map((m) => {
                const who = nameOf(m.user_id);
                const manageable = m.user_id !== session?.userId && canManageMember(myRole, m.role);
                return (
                  <li key={m.id} className="flex flex-wrap items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{who}</p>
                      <p className="text-sm text-muted-foreground">
                        {t('spaces.detail.joined', {
                          date: dateFormat.format(new Date(m.joined_at)),
                        })}
                      </p>
                    </div>
                    {manageable ? (
                      <>
                        <SelectField
                          hideLabel
                          label={t('spaces.detail.roleOf', { name: who })}
                          value={m.role}
                          onChange={(v) => void changeRole(m, v as SpaceRole)}
                        >
                          {assignableRoles(myRole).map((r) => (
                            <option key={r} value={r}>
                              {t(`spaces.roles.${r}`)}
                            </option>
                          ))}
                        </SelectField>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`${t('spaces.detail.remove')} ${who}`}
                          onClick={() => setConfirm({ kind: 'remove', member: m })}
                        >
                          <UserMinus aria-hidden="true" strokeWidth={1.75} />
                        </Button>
                      </>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        {t(`spaces.roles.${m.role}`)}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <SpaceActivityList spaceId={space.id} />

        {can(myRole, 'invite') ? (
          <InviteSection spaceId={space.id} spaceName={space.name} myRole={myRole} />
        ) : null}

        {can(myRole, 'manage_settings') ? (
          <section aria-labelledby="settings-title" className="rounded-lg border bg-card p-5">
            <h2 id="settings-title" className="text-[17px] font-semibold tracking-tight">
              {t('spaces.detail.settings')}
            </h2>
            <form onSubmit={(e) => void saveSettings(e)} className="mt-3 flex flex-col gap-4">
              <SpaceFields name={name} color={color} onName={setName} onColor={setColor} />
              <TextField
                type="number"
                inputMode="numeric"
                label={t('spaces.detail.idleMinutes')}
                hint={t('spaces.detail.idleMinutesHint', {
                  min: MIN_IDLE_MINUTES,
                  max: MAX_IDLE_MINUTES,
                })}
                min={MIN_IDLE_MINUTES}
                max={MAX_IDLE_MINUTES}
                value={idleMinutes}
                onChange={(e) => setIdleMinutes(e.target.value)}
                {...(idleValid ? {} : { error: t('spaces.detail.idleMinutesInvalid') })}
              />
              <div>
                <Button type="submit" disabled={!normalizeSpaceName(name) || !idleValid}>
                  {t('spaces.detail.save')}
                </Button>
              </div>
            </form>
          </section>
        ) : null}

        <section
          aria-labelledby="danger-title"
          className="rounded-lg border border-destructive/40 bg-card p-5"
        >
          <h2 id="danger-title" className="text-[17px] font-semibold tracking-tight">
            {t('spaces.detail.dangerZone')}
          </h2>

          {can(myRole, 'transfer_ownership') ? (
            <div className="mt-3">
              <h3 className="text-sm font-semibold">{t('spaces.detail.transfer')}</h3>
              <p className="text-sm text-muted-foreground">
                {t('spaces.detail.transferDescription')}
              </p>
              {others.length === 0 ? (
                <p className="mt-2 text-sm">{t('spaces.detail.noOtherMembers')}</p>
              ) : (
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <SelectField
                    label={t('spaces.detail.transferTo')}
                    value={transferTo}
                    onChange={setTransferTo}
                  >
                    <option value="">{t('spaces.detail.transferChoose')}</option>
                    {others.map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {nameOf(m.user_id)}
                      </option>
                    ))}
                  </SelectField>
                  <Button
                    variant="outline"
                    disabled={!transferTo}
                    onClick={() => setConfirm({ kind: 'transfer', userId: transferTo })}
                  >
                    {t('spaces.detail.transfer')}
                  </Button>
                </div>
              )}
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            {canLeave(myRole) ? (
              <Button variant="outline" onClick={() => setConfirm({ kind: 'leave' })}>
                <LogOut aria-hidden="true" strokeWidth={1.75} />
                {t('spaces.detail.leave')}
              </Button>
            ) : (
              <p className="w-full text-sm text-muted-foreground">
                {t('spaces.detail.ownerCannotLeave')}
              </p>
            )}
            {can(myRole, 'delete_space') ? (
              <Button variant="destructive" onClick={() => setConfirm({ kind: 'delete' })}>
                <Trash2 aria-hidden="true" strokeWidth={1.75} />
                {t('spaces.detail.delete')}
              </Button>
            ) : null}
          </div>
        </section>
      </div>

      {confirm && dialog ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => (open ? undefined : setConfirm(null))}
          title={dialog.title}
          description={dialog.description}
          destructive={dialog.destructive}
          confirmLabel={t('spaces.detail.confirm')}
          cancelLabel={t('spaces.detail.cancel')}
          onConfirm={() => {
            const c = confirm;
            setConfirm(null);
            void runConfirm(c);
          }}
        />
      ) : null}
    </div>
  );
}
