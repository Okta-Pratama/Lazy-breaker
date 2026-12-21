import { parseInviteToken } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { Button, Skeleton, TextField } from '@lazy-breaker/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Mail, Plus } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { CreateSpaceSheet } from '../components/CreateSpaceSheet';
import { SpaceBadge } from '../components/SpaceBadge';
import { spaceErrorMessage } from '../lib/errors';
import { useMySpaces, useSpaceName } from '../lib/hooks';

/** Daftar ruang + undangan untukku + buat ruang tim + buka tautan undangan (11-fitur-tim §8). */
export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { spaces: remote } = useData();
  const spaces = useMySpaces();
  const nameOf = useSpaceName();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [link, setLink] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const invites = useQuery({
    queryKey: ['my-space-invites'],
    queryFn: () => remote.myInvites(),
    retry: false,
  });
  const memberCounts = useMemberCounts();

  const openLink = (e: SyntheticEvent) => {
    e.preventDefault();
    const token = parseInviteToken(link);
    if (!token) {
      setLinkError(t('spaces.join.invalid'));
      return;
    }
    void navigate(`/invite/${token}`);
  };

  const decline = async (inviteId: string) => {
    try {
      await remote.declineInvite(inviteId);
      setNotice(t('spaces.list.declined'));
      await queryClient.invalidateQueries({ queryKey: ['my-space-invites'] });
    } catch (error) {
      setNotice(spaceErrorMessage(t, error));
    }
  };

  if (!spaces) {
    return (
      <div className={PAGE_CLASS} aria-busy="true">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-32 w-full" />
      </div>
    );
  }

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={t('spaces.title')}
        description={t('spaces.subtitle')}
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('spaces.create.action')}
          </Button>
        }
      />
      {notice ? (
        <p role="status" className="mt-3 rounded-md bg-secondary px-3 py-2 text-sm">
          {notice}
        </p>
      ) : null}

      {invites.data && invites.data.length > 0 ? (
        <section aria-labelledby="my-invites" className="mt-6">
          <h2 id="my-invites" className="text-[17px] font-semibold tracking-tight">
            {t('spaces.list.invitesTitle')}
          </h2>
          <ul className="mt-2 flex flex-col gap-2">
            {invites.data.map((invite) => (
              <li
                key={invite.invite_id}
                className="flex flex-wrap items-center gap-3 rounded-xl border p-3"
              >
                <Mail aria-hidden="true" className="text-muted-foreground" strokeWidth={1.75} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{invite.space_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {t('spaces.list.invitedBy', {
                      inviter: invite.inviter_name || t('spaces.detail.unknownMember'),
                      role: t(`spaces.roles.${invite.role}`),
                    })}
                  </p>
                </div>
                <Button asChild size="sm">
                  <Link to={`/invite/by-id/${invite.invite_id}`}>{t('spaces.list.review')}</Link>
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void decline(invite.invite_id)}>
                  {t('spaces.list.decline')}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {invites.isError ? (
        <p className="mt-4 text-sm text-muted-foreground">{t('spaces.list.invitesOffline')}</p>
      ) : null}

      <section aria-labelledby="my-spaces" className="mt-6">
        <h2 id="my-spaces" className="text-[17px] font-semibold tracking-tight">
          {t('spaces.list.mine')}
        </h2>
        <ul className="mt-2 flex flex-col gap-2">
          {spaces.map((s) => {
            const body = (
              <>
                <SpaceBadge space={s.space} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{nameOf(s)}</p>
                  <p className="text-sm text-muted-foreground">
                    {s.kind === 'team'
                      ? `${t('spaces.list.memberCount', { count: memberCounts?.get(s.space.id) ?? 1 })} · ${t('spaces.list.yourRole', { role: t(`spaces.roles.${s.role}`) })}`
                      : t('spaces.roles.owner')}
                  </p>
                </div>
              </>
            );
            return (
              <li key={s.space.id}>
                {s.kind === 'team' ? (
                  <Link
                    to={`/spaces/${s.space.id}`}
                    className="flex items-center gap-3 rounded-xl border p-3 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {body}
                    <ChevronRight
                      aria-hidden="true"
                      className="text-muted-foreground"
                      strokeWidth={1.75}
                    />
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 rounded-xl border p-3">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="join-link" className="mt-8">
        <h2 id="join-link" className="text-[17px] font-semibold tracking-tight">
          {t('spaces.join.title')}
        </h2>
        <form onSubmit={openLink} className="mt-2 flex flex-wrap items-end gap-2">
          <TextField
            className="min-w-64 flex-1"
            label={t('spaces.join.label')}
            value={link}
            error={linkError ?? undefined}
            onChange={(e) => {
              setLink(e.target.value);
              setLinkError(null);
            }}
          />
          <Button type="submit" variant="outline" disabled={!link.trim()}>
            {t('spaces.join.submit')}
          </Button>
        </form>
      </section>

      <CreateSpaceSheet
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false);
          void navigate(`/spaces/${id}`);
        }}
      />
    </div>
  );
}

/** Jumlah anggota aktif per ruang (dari sync). */
function useMemberCounts(): Map<string, number> | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    const counts = new Map<string, number>();
    for (const m of await db.rows('space_members').toArray()) {
      if (m.deleted_at === null) counts.set(m.space_id, (counts.get(m.space_id) ?? 0) + 1);
    }
    return counts;
  }, [db]);
}
