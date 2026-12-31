import { Button, EmptyState, Skeleton } from '@lazy-breaker/ui';
import { useQuery } from '@tanstack/react-query';
import { CloudOff } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { InviteConsent } from './InviteConsent';
import { InviteProblem } from './InviteProblem';
import { spaceErrorMessage } from '../lib/errors';
import { useJoinSpace } from '../lib/use-join-space';

/** Pratinjau undangan dari token lalu layar persetujuan. */
export function TokenInvite({ token }: { token: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { spaces } = useData();
  const join = useJoinSpace();
  const [error, setError] = useState<string | null>(null);
  const preview = useQuery({
    queryKey: ['invite-preview', token],
    queryFn: () => spaces.previewInvite(token),
    retry: false,
  });

  if (preview.isPending) {
    return (
      <div aria-busy="true">
        <span className="sr-only">{t('spaces.accept.loading')}</span>
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (preview.isError) {
    return (
      <div role="alert">
        <EmptyState
          icon={CloudOff}
          title={spaceErrorMessage(t, preview.error)}
          action={{ label: t('spaces.accept.retry'), onClick: () => void preview.refetch() }}
        >
          <Button asChild variant="ghost">
            <Link to="/focus">{t('spaces.detail.back')}</Link>
          </Button>
        </EmptyState>
      </div>
    );
  }
  const data = preview.data;
  if (!data) return <InviteProblem status="notFound" />;
  if (data.status !== 'valid') {
    return <InviteProblem status={data.status} spaceId={data.space_id} />;
  }
  return (
    <InviteConsent
      spaceName={data.space_name}
      inviterName={data.inviter_name}
      role={data.role}
      busy={join.busy}
      error={error}
      onLater={() => void navigate('/focus')}
      onJoin={() => {
        setError(null);
        void join
          .run(() => spaces.acceptInvite(token))
          .catch((e: unknown) => {
            setError(spaceErrorMessage(t, e));
          });
      }}
    />
  );
}
