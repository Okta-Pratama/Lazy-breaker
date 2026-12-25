import { Button } from '@lazy-breaker/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useUndoStore } from '@/shared/undo-store';
import { spaceErrorMessage } from '../lib/errors';

/** Undangan ruang tim yang menunggu jawabanku. Tanpa undangan = tidak tampil sama sekali. */
export function MyInvites() {
  const { t } = useTranslation();
  const { spaces: remote } = useData();
  const queryClient = useQueryClient();
  const show = useUndoStore((s) => s.show);
  const [error, setError] = useState<string | null>(null);
  const invites = useQuery({
    queryKey: ['my-space-invites'],
    queryFn: () => remote.myInvites(),
    retry: false,
  });

  const decline = async (inviteId: string) => {
    try {
      await remote.declineInvite(inviteId);
      show({ message: t('spaces.list.declined') });
      await queryClient.invalidateQueries({ queryKey: ['my-space-invites'] });
    } catch (err) {
      setError(spaceErrorMessage(t, err));
    }
  };

  const pending = invites.data ?? [];
  if (pending.length === 0) return null;
  return (
    <section aria-label={t('spaces.list.invitesTitle')} className="mt-4 flex flex-col gap-2">
      {pending.map((invite) => (
        <div
          key={invite.invite_id}
          className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4"
        >
          <Mail aria-hidden="true" className="size-5 text-muted-foreground" strokeWidth={1.75} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium wrap-break-word">{invite.space_name}</p>
            <p className="text-sm text-muted-foreground">
              {t('spaces.list.invitedBy', {
                inviter: invite.inviter_name || t('spaces.detail.unknownMember'),
                role: t(`spaces.roles.${invite.role}`),
              })}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => void decline(invite.invite_id)}>
              {t('spaces.list.decline')}
            </Button>
            <Button asChild variant="outline">
              <Link to={`/invite/by-id/${invite.invite_id}`}>{t('spaces.list.review')}</Link>
            </Button>
          </div>
        </div>
      ))}
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
