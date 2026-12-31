import { Skeleton } from '@lazy-breaker/ui';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { SailboatPicture } from '@/shared/pictures/SailboatPicture';
import { InviteConsent } from '../components/InviteConsent';
import { InviteProblem } from '../components/InviteProblem';
import { spaceErrorMessage } from '../lib/errors';
import { useJoinSpace } from '../lib/use-join-space';

/** Undangan email dari daftar "Undangan untukmu" (penerima tidak memegang token). */
export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { inviteId } = useParams();
  const { spaces } = useData();
  const join = useJoinSpace();
  const [error, setError] = useState<string | null>(null);
  const invites = useQuery({
    queryKey: ['my-space-invites'],
    queryFn: () => spaces.myInvites(),
    retry: false,
  });
  const invite = invites.data?.find((i) => i.invite_id === inviteId);

  return (
    <div className={`${PAGE_CLASS} max-w-2xl`}>
      <PageHeader picture={<SailboatPicture />} title={t('spaces.accept.title')} backTo="/focus" />
      <div className="mt-5">
        {invites.isPending ? (
          <Skeleton className="h-24 w-full" />
        ) : invites.isError ? (
          <p role="alert">{spaceErrorMessage(t, invites.error)}</p>
        ) : !invite ? (
          <InviteProblem status="notFound" />
        ) : (
          <InviteConsent
            spaceName={invite.space_name}
            inviterName={invite.inviter_name}
            role={invite.role}
            busy={join.busy}
            error={error}
            onLater={() => void navigate('/focus')}
            onJoin={() => {
              setError(null);
              void join
                .run(() => spaces.acceptInviteById(invite.invite_id))
                .catch((e: unknown) => {
                  setError(spaceErrorMessage(t, e));
                });
            }}
          />
        )}
      </div>
    </div>
  );
}
